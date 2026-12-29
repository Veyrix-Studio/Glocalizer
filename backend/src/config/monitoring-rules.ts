// Sentry로 무엇을 보내고 무엇을 지울지 정하는 규칙. 초기화(monitoring.ts)와 나눠 env 없이 테스트한다.
import type { ErrorEvent } from '@sentry/node';
import { AppError } from '../errors/app-error.js';
import { safeLogError } from '../utils/log-error.js';

export type ReportContext = {
  area: string;
  level?: 'error' | 'warning';
  tags?: { requestId?: string; jobId?: string; assetId?: string };
};

const REPEAT_WINDOW_MS = 5 * 60_000;
const DAY_MS = 24 * 60 * 60_000;
const DAILY_LIMIT = 100;
/** 설정이 꺼져 있거나 점검 중이라 생기는 5xx. 고칠 것이 없다. */
const EXPECTED_CODES = new Set(['MAINTENANCE', 'GENERATION_DISABLED', 'NOT_IMPLEMENTED', 'AI_REVIEW_UNAVAILABLE', 'CULTURE_RISK_UNAVAILABLE']);
const IGNORED_NAMES = new Set(['LeaseLostError', 'DisallowedOriginError', 'MulterError']);
const ALLOWED_TAGS = ['area', 'code', 'status', 'requestId', 'jobId', 'assetId'];

export function shouldReport(error: unknown, { aborted }: { aborted: boolean }): boolean {
  if (aborted) return false;
  if (!error || typeof error !== 'object') return true;
  const { name, expose, status } = error as { name?: unknown; expose?: unknown; status?: unknown };
  if (typeof name === 'string' && IGNORED_NAMES.has(name)) return false;
  if (error instanceof AppError) {
    return error.statusCode >= 500 && !EXPECTED_CODES.has(error.code) && !error.code.endsWith('_NOT_CONFIGURED');
  }
  // 잘못 보낸 본문·업로드(http-errors는 expose를 붙인다)나 주소 인코딩 오류. 상류 API의 4xx(키 만료 등)는 남긴다.
  const badRequest = typeof status === 'number' && status >= 400 && status < 500;
  return !(badRequest && (typeof expose === 'boolean' || name === 'URIError'));
}

/** 주소의 쿼리·해시와 공유 토큰을 지운다. 인라인 스크립트 오류는 파일 이름이 페이지 주소다. */
function scrubPath(path: string): string {
  return path.replace(/[?#].*$/, '').replace(/(\/share\/)[^/]+/g, '$1[token]');
}

const optionalPath = (path: string | undefined) => (path === undefined ? undefined : scrubPath(path));

/** stack에서 메시지 뒤, 곧 실제 호출 위치만 남긴다. 메시지를 만든 뒤 바꿔 stack에 없으면 가를 수 없어 비운다. */
function callSites(error: object): string | undefined {
  const { stack, message } = error as { stack?: unknown; message?: unknown };
  if (typeof stack !== 'string') return undefined;
  const text = typeof message === 'string' ? message : '';
  const start = stack.indexOf(text);
  return start < 0 ? '' : stack.slice(start + text.length);
}

/** 원인(cause)과 묶음(AggregateError)까지의 호출 위치. stack 있는 오류가 없으면 undefined. */
function chainCallSites(original: unknown): string | undefined {
  const queue = [original];
  const seen = new Set<unknown>();
  const sites: string[] = [];
  while (queue.length > 0 && seen.size < 20) {
    const item = queue.shift();
    if (!item || typeof item !== 'object' || seen.has(item)) continue;
    seen.add(item);
    const site = callSites(item);
    if (site !== undefined) sites.push(site);
    const { cause, errors } = item as { cause?: unknown; errors?: unknown };
    queue.push(cause, ...(Array.isArray(errors) ? errors : []));
  }
  return sites.length > 0 ? sites.join('\n') : undefined;
}

/** 허용한 항목만 새 이벤트에 옮긴다. 메시지·요청·사용자·변수·소스 줄은 옮기지 않는다. */
export function scrubEvent(event: ErrorEvent, original?: unknown): ErrorEvent {
  // Sentry는 메시지 안의 "at …"도 프레임으로 읽어, 실제 호출 위치에 있는 것만 남긴다.
  const sites = chainCallSites(original);
  // 태그 값도 식별자 모양만 남긴다(x-request-id는 요청한 쪽이 정할 수 있다).
  const tags = Object.fromEntries(Object.entries(event.tags ?? {}).filter(([key, value]) => ALLOWED_TAGS.includes(key) && /^[\w-]{1,64}$/.test(String(value))));
  const code = typeof tags.code === 'string' && /^[A-Z][A-Z0-9_]*$/.test(tags.code) ? tags.code : '[removed]';
  return {
    type: undefined,
    event_id: event.event_id,
    timestamp: event.timestamp,
    platform: event.platform,
    level: event.level,
    release: event.release,
    dist: event.dist,
    environment: event.environment,
    sdk: event.sdk,
    fingerprint: event.fingerprint,
    // 소스맵을 맞추는 데 필요하다.
    debug_meta: event.debug_meta && {
      images: event.debug_meta.images?.map((image) =>
        'code_file' in image && typeof image.code_file === 'string' ? { ...image, code_file: scrubPath(image.code_file) } : image),
    },
    tags,
    exception: event.exception && {
      values: event.exception.values?.map(({ type, stacktrace, mechanism }) => ({
        type: type && /^[A-Za-z]*Error$/.test(type) ? type : 'Error',
        value: code,
        mechanism: mechanism && {
          type: mechanism.type,
          handled: mechanism.handled,
          source: mechanism.source,
          exception_id: mechanism.exception_id,
          parent_id: mechanism.parent_id,
          is_exception_group: mechanism.is_exception_group,
        },
        stacktrace: stacktrace && {
          frames: stacktrace.frames?.filter(({ filename, lineno, colno }) => sites === undefined || sites.includes(`${filename}:${lineno}:${colno}`)).map(({ filename, abs_path, function: name, module, lineno, colno, in_app }) => ({
            filename: optionalPath(filename),
            abs_path: optionalPath(abs_path),
            function: name,
            module,
            lineno,
            colno,
            in_app,
          })),
        },
      })),
    },
  };
}

type Capture = (error: unknown, hint: { level: 'error' | 'warning'; tags: Record<string, string | number> }) => void;

/** 거르기·반복 제한·하루 상한을 거쳐 보낸다. 보내다 실패해도 호출한 쪽에는 영향이 없다. */
export function createReporter({ capture, aborted, now = Date.now }: { capture: Capture; aborted(): boolean; now?: () => number }) {
  const lastSent = new Map<string, number>();
  let dayStart = now();
  let sentToday = 0;

  return (error: unknown, { area, level = 'error', tags }: ReportContext): void => {
    try {
      // 종료 마감이 지나면 작업 신호는 항상 취소 상태라, 종료 실패 자체는 따로 통과시킨다.
      if (!shouldReport(error, { aborted: area !== 'lifecycle' && aborted() })) return;
      const time = now();
      if (time - dayStart >= DAY_MS) {
        dayStart = time;
        sentToday = 0;
      }
      if (sentToday >= DAILY_LIMIT) return;

      const safe = safeLogError(error);
      // 한 줄만 보면 공용 도우미(unwrapRow 등)를 지난 서로 다른 실패가 하나로 묶인다.
      const sites = error instanceof Error ? callSites(error) : undefined;
      const where = sites?.split('\n').map((line) => line.trim()).filter((line) => line.startsWith('at ')).slice(0, 3);
      const key = [area, safe.type, safe.code, ...(where ?? [])].join('|');
      const previous = lastSent.get(key);
      if (previous !== undefined && time - previous < REPEAT_WINDOW_MS) return;
      lastSent.set(key, time);
      sentToday += 1;

      capture(error, {
        level,
        tags: { area, ...(safe.code !== undefined ? { code: safe.code } : {}), ...(safe.status ? { status: safe.status } : {}), ...tags },
      });
    } catch {
      // 오류 수집이 원래 처리를 깨면 안 된다.
    }
  };
}

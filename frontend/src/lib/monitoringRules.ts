// Sentry로 무엇을 보내고 무엇을 지울지 정하는 규칙. SDK 없이 검사할 수 있게 타입만 가져온다(check:monitoring).
import type { ErrorEvent } from '@sentry/react'

const CHUNK_MESSAGES = ['dynamically imported module', 'Importing a module script failed', 'Unable to preload CSS']

/** API의 5xx는 백엔드가 이미 보내고, 취소한 요청은 고칠 것이 없다. */
export function shouldReportClientError(error: unknown): boolean {
  const name = error && typeof error === 'object' ? (error as { name?: unknown }).name : undefined
  return name !== 'RequestError' && name !== 'AbortError'
}

/** 주소의 쿼리·해시와 공유 토큰을 지운다. 인라인 스크립트 오류는 파일 이름이 페이지 주소다. */
function scrubPath(path: string): string {
  return path.replace(/[?#].*$/, '').replace(/(\/share\/)[^/]+/g, '$1[token]')
}

const optionalPath = (path: string | undefined) => (path === undefined ? undefined : scrubPath(path))

/** 허용한 항목만 새 이벤트에 옮긴다. 메시지·요청·사용자·변수·소스 줄은 옮기지 않는다. */
export function scrubEvent(event: ErrorEvent, original: unknown): ErrorEvent {
  // 배포 뒤 옛 파일을 못 불러온 오류는 메시지를 지우면 알아볼 수 없어 태그로 남긴다.
  const message = original instanceof Error ? original.message : ''
  const chunk = CHUNK_MESSAGES.some((part) => message.includes(part))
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
    // 소스맵을 맞추는 데 필요하다.
    debug_meta: event.debug_meta && {
      images: event.debug_meta.images?.map((image) =>
        'code_file' in image && typeof image.code_file === 'string' ? { ...image, code_file: scrubPath(image.code_file) } : image),
    },
    tags: chunk ? { chunk: 'load-failed' } : {},
    exception: event.exception && {
      values: event.exception.values?.map(({ type, stacktrace, mechanism }) => ({
        type: type && /^[A-Za-z]*Error$/.test(type) ? type : 'Error',
        value: '[removed]',
        mechanism: mechanism && {
          type: mechanism.type,
          handled: mechanism.handled,
          source: mechanism.source,
          exception_id: mechanism.exception_id,
          parent_id: mechanism.parent_id,
          is_exception_group: mechanism.is_exception_group,
        },
        stacktrace: stacktrace && {
          frames: stacktrace.frames?.map(({ filename, abs_path, function: name, module, lineno, colno, in_app }) => ({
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
  }
}

/** 처음 max번만 true. 반복되는 화면 오류가 한도를 다 쓰지 않게 한다. */
export function createLimiter(max: number): () => boolean {
  let used = 0
  return () => {
    if (used >= max) return false
    used += 1
    return true
  }
}

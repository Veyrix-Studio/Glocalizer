// Sentry로 무엇을 보내고 무엇을 지울지 정하는 규칙. SDK 없이 검사할 수 있게 타입만 가져온다(check:monitoring).
import type { ErrorEvent } from '@sentry/react'

const CSS_MESSAGE = 'Unable to preload CSS'
const CHUNK_MESSAGES = ['dynamically imported module', 'Importing a module script failed', CSS_MESSAGE]

const messageOf = (error: unknown) => (error instanceof Error ? error.message : '')

/** 화면 코드 파일을 내려받지 못한 오류인지 본다. */
export const isChunkLoadError = (error: unknown) => CHUNK_MESSAGES.some((part) => messageOf(error).includes(part))
export const isCssLoadError = (error: unknown) => messageOf(error).includes(CSS_MESSAGE)

// RequestError와 이름을 바꾸는 하위 클래스들. 새로 만들면 check:monitoring이 알려 준다.
const IGNORED_NAMES = new Set(['RequestError', 'ApiError', 'AuthApiError', 'AbortError'])

/** API의 5xx는 백엔드가 이미 보내고, 취소한 요청은 고칠 것이 없다. */
export function shouldReportClientError(error: unknown): boolean {
  const name = error && typeof error === 'object' ? (error as { name?: unknown }).name : undefined
  return typeof name !== 'string' || !IGNORED_NAMES.has(name)
}

/** 주소의 쿼리·해시와 공유 토큰을 지운다. 인라인 스크립트 오류는 파일 이름이 페이지 주소다. */
function scrubPath(path: string): string {
  return path.replace(/[?#].*$/, '').replace(/(\/share\/)[^/]+/g, '$1[token]')
}

const optionalPath = (path: string | undefined) => (path === undefined ? undefined : scrubPath(path))

/**
 * Chromium의 stack은 메시지로 시작해, 메시지 뒤(실제 호출 위치)만 남긴다. 만든 뒤 메시지를 바꾼 오류는 가를 수 없어 비운다.
 * Safari·Firefox의 stack에는 메시지가 없어 거를 것이 없다(undefined).
 */
function callSites(error: object): string | undefined {
  const { stack, message } = error as { stack?: unknown; message?: unknown }
  if (typeof stack !== 'string' || !/^\s+at /m.test(stack)) return undefined
  // React의 컴포넌트 스택은 머리글 없이 "at"부터라 메시지가 섞일 자리가 없다.
  if (/^\n\s+at /.test(stack)) return stack
  const text = typeof message === 'string' ? message : ''
  const start = stack.indexOf(text)
  return start < 0 ? '' : stack.slice(start + text.length)
}

/** 원인(cause)과 묶음(AggregateError)까지의 호출 위치. 거를 stack이 없으면 undefined. */
function chainCallSites(original: unknown): string | undefined {
  const queue = [original]
  const seen = new Set<unknown>()
  const sites: string[] = []
  while (queue.length > 0 && seen.size < 20) {
    const item = queue.shift()
    if (!item || typeof item !== 'object' || seen.has(item)) continue
    seen.add(item)
    const site = callSites(item)
    if (site !== undefined) sites.push(site)
    const { cause, errors } = item as { cause?: unknown; errors?: unknown }
    queue.push(cause, ...(Array.isArray(errors) ? errors : []))
  }
  return sites.length > 0 ? sites.join('\n') : undefined
}

/** 허용한 항목만 새 이벤트에 옮긴다. 메시지·요청·사용자·변수·소스 줄은 옮기지 않는다. */
export function scrubEvent(event: ErrorEvent, original: unknown): ErrorEvent {
  // 배포 뒤 옛 파일을 못 불러온 오류는 메시지를 지우면 알아볼 수 없어 태그로 남긴다.
  const chunk = isChunkLoadError(original)
  // Sentry는 메시지 안의 "at …"도 프레임으로 읽어, 실제 호출 위치에 있는 것만 남긴다.
  const sites = chainCallSites(original)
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

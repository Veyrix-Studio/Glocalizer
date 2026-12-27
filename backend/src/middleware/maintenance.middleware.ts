import type { NextFunction, Request, Response } from 'express';
import { ERROR_CODES } from '../errors/error-codes.js';
import { currentSiteStatus } from '../services/site-status.service.js';
import { hasAdminAccess } from './admin.middleware.js';
import { authenticateSession } from './auth.middleware.js';

const READ_METHODS: ReadonlySet<string> = new Set(['GET', 'HEAD']);

/**
 * 점검과 상관없이 여는 경로. 로그인과 관리자 화면이 막히면 점검을 끌 수 없고,
 * health가 막히면 Render가 서버를 고장으로 보고 다시 시작한다.
 */
const ALWAYS_OPEN = /^\/(?:(?:auth|admin|health)\/.|(?:health|site-status)\/?$)/i;

/**
 * 점검 중에도 받는 쓰기 요청. 여기 없는 쓰기는 모두 막으므로, 새 기능은 기본으로 점검 대상이 된다.
 * AI를 부르거나 새 작업을 시작하는 경로는 넣지 않는다.
 */
const ALLOWED_WRITES: ReadonlyArray<readonly [method: string, path: RegExp]> = [
  ['POST', /^\/(events|feedback)\/?$/i],
  // 이미 결제창에서 돈을 낸 사람의 승인. 막으면 돈만 나가고 멤버십이 붙지 않는다.
  ['POST', /^\/payments\/confirm\/?$/i],
  // 점검 전에 편집하던 사람이 작업을 저장하고 내려받을 수 있게 한다.
  ['PUT', /^\/projects\/[^/]+\/assets\/[^/]+\/editor-state\/?$/i],
  ['POST', /^\/projects\/[^/]+\/(finish|downloads)\/?$/i],
  ['PATCH', /^\/generation\/projects\/[^/]+\/images\/[^/]+\/?$/i],
  // 자기 데이터 삭제와 공유 끄기.
  ['DELETE', /^\/projects\/[^/]+(\/share)?\/?$/i],
  ['DELETE', /^\/generation\/projects\/[^/]+\/?$/i],
];

const isAllowedWrite = (req: Request) => ALLOWED_WRITES.some(([method, path]) => method === req.method && path.test(req.path));

async function isAdminRequest(req: Request): Promise<boolean> {
  try {
    const { user, sid } = await authenticateSession(req.header('authorization'));
    return hasAdminAccess(user, sid);
  } catch {
    return false;
  }
}

/** 점검 중에는 관리자가 아닌 사람의 쓰기 요청을 503으로 막는다. 범위가 전체(all)면 읽기도 막는다. */
export async function maintenanceMiddleware(req: Request, res: Response, next: NextFunction) {
  if (req.method === 'OPTIONS' || ALWAYS_OPEN.test(req.path) || isAllowedWrite(req)) return next();
  const { maintenance, scope } = await currentSiteStatus();
  if (!maintenance || (scope !== 'all' && READ_METHODS.has(req.method)) || (await isAdminRequest(req))) return next();
  // 의도한 응답이라 오류 로그를 남기는 errorMiddleware로 넘기지 않는다.
  res.status(ERROR_CODES.MAINTENANCE.status).json({
    error: { code: 'MAINTENANCE', message: ERROR_CODES.MAINTENANCE.message, requestId: req.id },
  });
}

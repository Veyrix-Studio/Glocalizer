import type { NextFunction, Request, Response } from 'express';
import { env } from '../config/env.js';
import { notFoundHandler } from './error.middleware.js';

/**
 * authMiddleware 뒤에서 관리자 계정만 통과시킨다. 나머지는 없는 주소와 똑같이 응답한다.
 * sid가 없는 옛 토큰은 기기별 로그아웃으로 끊을 수 없으므로 관리자 계정이어도 거절한다.
 */
export function adminMiddleware(req: Request, res: Response, next: NextFunction) {
  const { account, sid } = req;
  if (!account || !sid || account.deleting_at || !env.ADMIN_USER_IDS.includes(account.id)) {
    return notFoundHandler(req, res);
  }
  res.setHeader('Cache-Control', 'no-store');
  next();
}

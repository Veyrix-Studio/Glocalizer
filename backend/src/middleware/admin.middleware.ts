import type { NextFunction, Request, Response } from 'express';
import { env } from '../config/env.js';
import type { AuthUserRow } from '../repositories/user.repository.js';
import { notFoundHandler } from './error.middleware.js';

/** 이메일로 관리자를 인정하는 가입 방식. 이메일 가입은 주소 주인인지 확인하지 않아 제외한다. */
const EMAIL_ADMIN_METHODS: ReadonlySet<string> = new Set(['google', 'naver']);

/** 이 계정이 관리자로 지정됐는지. 요청의 권한은 세션까지 보는 hasAdminAccess로 확인한다. */
export function isAdminAccount(account: Pick<AuthUserRow, 'id' | 'email' | 'signup_method'>): boolean {
  if (env.ADMIN_USER_IDS.includes(account.id)) return true;
  return Boolean(account.email) && EMAIL_ADMIN_METHODS.has(account.signup_method) && env.ADMIN_EMAILS.includes(account.email!.toLowerCase());
}

/** sid가 없는 옛 토큰은 기기별 로그아웃으로 끊을 수 없으므로 관리자 계정이어도 인정하지 않는다. */
export function hasAdminAccess(account: AuthUserRow | undefined, sid: string | undefined): boolean {
  return Boolean(account && sid && !account.deleting_at && isAdminAccount(account));
}

/**
 * authMiddleware 뒤에서 관리자 계정만 통과시킨다. 나머지는 없는 주소와 똑같이 응답한다.
 */
export function adminMiddleware(req: Request, res: Response, next: NextFunction) {
  if (!hasAdminAccess(req.account, req.sid)) return notFoundHandler(req, res);
  res.setHeader('Cache-Control', 'no-store');
  next();
}

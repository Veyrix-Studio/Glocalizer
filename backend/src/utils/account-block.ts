import { AppError } from '../errors/app-error.js';

interface BlockState { blocked_at?: string | null; blocked_until?: string | null }

/** 기간이 지난 차단은 따로 풀지 않아도 차단이 아닌 것으로 본다. */
export function isBlocked({ blocked_at, blocked_until }: BlockState): boolean {
  return Boolean(blocked_at) && (!blocked_until || new Date(blocked_until).getTime() > Date.now());
}

/** 화면에서 해제일을 알려주도록 날짜만 함께 보낸다. 사유는 보내지 않는다. */
export function assertNotBlocked(user: BlockState): void {
  if (isBlocked(user)) throw new AppError('ACCOUNT_BLOCKED', { blockedUntil: user.blocked_until ?? null });
}

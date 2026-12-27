export interface UsageCounts {
  localizations: number;
  downloads: number;
  paidCount: number;
  paidAmount: number;
}

/** admin_usage_stats(p_days)의 결과. 날짜는 한국 시간 기준이고 오래된 날부터 온다. */
export interface UsageStats {
  totals: UsageCounts & { users: number };
  daily: Array<UsageCounts & { date: string; signups: number }>;
}

export interface AdminUser {
  id: string;
  email: string | null;
  name: string | null;
  signupMethod: string;
  plan: string | null;
  planExpiresAt: string | null;
  createdAt: string;
  deleting: boolean;
  blocked: boolean;
  projectCount: number;
}

export interface AdminPayment {
  orderId: string;
  userId: string;
  userEmail: string | null;
  plan: string;
  amount: number;
  status: string;
  method: string | null;
  approvedAt: string | null;
  createdAt: string;
}

/** 차단할 사용자를 고르는 목록의 한 줄. */
export interface AdminUserOption {
  id: string;
  email: string | null;
  name: string | null;
  signupMethod: string;
  /** 지금 쓸 수 있는 멤버십. 없거나 만료됐으면 null. */
  activePlan: string | null;
  blocked: boolean;
  admin: boolean;
}

export interface AdminBlock {
  id: string;
  email: string | null;
  name: string | null;
  blockedAt: string;
  /** null이면 해제할 때까지. */
  blockedUntil: string | null;
  reason: string | null;
}

/** admin_ai_usage(p_days)의 결과. 비용은 이미지 생성만 기록되어 있다. */
export interface AiUsage {
  totals: { users: number; images: number; failedImages: number; costUsd: number; localizations: number };
  users: Array<{ id: string; name: string | null; email: string | null; images: number; failedImages: number; costUsd: number; localizations: number; lastAt: string }>;
}

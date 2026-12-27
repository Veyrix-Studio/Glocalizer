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

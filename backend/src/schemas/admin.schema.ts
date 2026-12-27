import { z } from 'zod';
import { NOTICE_CATEGORIES } from '../repositories/site-settings.repository.js';

export const adminPageSchema = z.object({ page: z.coerce.number().int().min(1).max(100_000).default(1) }).strict();
export const adminOverviewSchema = z.object({ days: z.coerce.number().int().min(1).max(90).default(30) }).strict();
/** days를 빼면 전체 기간. */
export const adminAiUsageSchema = z.object({ days: z.coerce.number().int().min(1).max(365).optional() }).strict();
export const maintenanceSchema = z.object({
  maintenance: z.boolean(),
  message: z.string().trim().max(200),
  scope: z.enum(['features', 'all']).default('features'),
}).strict();
export const noticeSchema = z.object({ enabled: z.boolean(), text: z.string().trim().max(100), category: z.enum(NOTICE_CATEGORIES).default('caution') }).strict()
  .refine((notice) => !notice.enabled || notice.text !== '', { path: ['text'], message: '공지 문구를 입력해주세요.' });
export const adminUserSearchSchema = z.object({ query: z.string().trim().max(100) }).strict();
export const adminUserParamsSchema = z.object({ userId: z.string().uuid() });
export const userBlockSchema = z.discriminatedUnion('blocked', [
  z.object({ blocked: z.literal(true), days: z.union([z.literal(1), z.literal(7), z.literal(30), z.null()]), reason: z.string().trim().max(200) }).strict(),
  z.object({ blocked: z.literal(false) }).strict(),
]);

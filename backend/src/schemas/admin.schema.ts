import { z } from 'zod';

export const adminPageSchema = z.object({ page: z.coerce.number().int().min(1).max(100_000).default(1) }).strict();
export const adminOverviewSchema = z.object({ days: z.coerce.number().int().min(1).max(90).default(30) }).strict();
export const maintenanceSchema = z.object({ maintenance: z.boolean(), message: z.string().trim().max(200) }).strict();

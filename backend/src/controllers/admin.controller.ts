import type { Request, Response } from 'express';
import { requireAuth } from '../middleware/auth.middleware.js';
import type { z } from 'zod';
import type { maintenanceSchema, noticeSchema, userBlockSchema } from '../schemas/admin.schema.js';
import { changeMaintenance, changeNotice, readSiteStatus, type SiteStatus } from '../services/site-status.service.js';
import { changeUserBlock, findAdminUsers, getAdminAiUsage, getAdminBlocks, getAdminOverview, getAdminPayments, getAdminUsers } from '../services/admin.service.js';
import { requireParam } from '../utils/request-params.js';

const pageOf = (req: Request) => (req.query as unknown as { page: number }).page;

export async function adminOverviewHandler(req: Request, res: Response) {
  res.json(await getAdminOverview((req.query as unknown as { days: number }).days));
}

export async function adminUsersHandler(req: Request, res: Response) {
  res.json(await getAdminUsers(pageOf(req)));
}

export async function adminPaymentsHandler(req: Request, res: Response) {
  res.json(await getAdminPayments(pageOf(req)));
}

export async function adminAiUsageHandler(req: Request, res: Response) {
  res.json(await getAdminAiUsage((req.query as unknown as { days?: number }).days ?? null));
}

export async function searchUsersHandler(req: Request, res: Response) {
  res.json(await findAdminUsers((req.body as { query: string }).query));
}

export async function adminBlocksHandler(_req: Request, res: Response) {
  res.json(await getAdminBlocks());
}

export async function updateUserBlockHandler(req: Request, res: Response) {
  const adminId = requireAuth(req).sub;
  const userId = requireParam(req, 'userId');
  const body = req.body as z.infer<typeof userBlockSchema>;
  const result = await changeUserBlock(adminId, userId, body.blocked ? { days: body.days, reason: body.reason } : null);
  req.log?.warn({ adminId, userId, blocked: body.blocked }, 'User block changed');
  res.json(result);
}

const maintenanceOf = ({ maintenance, scope, message, updatedAt }: SiteStatus) => ({ maintenance, scope, message, updatedAt });

export async function adminMaintenanceHandler(_req: Request, res: Response) {
  res.json(maintenanceOf(await readSiteStatus()));
}

export async function updateMaintenanceHandler(req: Request, res: Response) {
  const adminId = requireAuth(req).sub;
  const next = req.body as z.infer<typeof maintenanceSchema>;
  const status = await changeMaintenance(adminId, next);
  req.log?.warn({ adminId, maintenance: next.maintenance, scope: next.scope }, 'Maintenance mode changed');
  res.json(maintenanceOf(status));
}

export async function adminNoticeHandler(_req: Request, res: Response) {
  res.json((await readSiteStatus()).notice);
}

export async function updateNoticeHandler(req: Request, res: Response) {
  const adminId = requireAuth(req).sub;
  const next = req.body as z.infer<typeof noticeSchema>;
  const status = await changeNotice(adminId, next);
  req.log?.warn({ adminId, enabled: next.enabled }, 'Site notice changed');
  res.json(status.notice);
}

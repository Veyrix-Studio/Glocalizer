import type { Request, Response } from 'express';
import { requireAuth } from '../middleware/auth.middleware.js';
import { changeMaintenance, readMaintenance } from '../services/site-status.service.js';
import { getAdminOverview, getAdminPayments, getAdminUsers } from '../services/admin.service.js';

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

export async function adminMaintenanceHandler(_req: Request, res: Response) {
  res.json(await readMaintenance());
}

export async function updateMaintenanceHandler(req: Request, res: Response) {
  const { maintenance, message } = req.body as { maintenance: boolean; message: string };
  const status = await changeMaintenance(requireAuth(req).sub, maintenance, message);
  req.log?.warn({ adminId: requireAuth(req).sub, maintenance }, 'Maintenance mode changed');
  res.json(status);
}

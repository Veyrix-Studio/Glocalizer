import type { Request, Response } from 'express';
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

import { Router } from 'express';
import { adminMaintenanceHandler, adminOverviewHandler, adminPaymentsHandler, adminUsersHandler, updateMaintenanceHandler } from '../controllers/admin.controller.js';
import { adminMiddleware } from '../middleware/admin.middleware.js';
import { authMiddleware } from '../middleware/auth.middleware.js';
import { validate } from '../middleware/validate.middleware.js';
import { adminOverviewSchema, adminPageSchema, maintenanceSchema } from '../schemas/admin.schema.js';
import { asyncHandler } from '../utils/async-handler.js';

export const adminRouter = Router();

// /admin 아래 모든 경로에 한 번에 건다. 새 경로를 추가해도 기본으로 보호된다.
adminRouter.use('/admin', authMiddleware, adminMiddleware);

adminRouter.get('/admin/me', (_req, res) => {
  res.json({ admin: true });
});

adminRouter.get('/admin/overview', validate(adminOverviewSchema, 'query'), asyncHandler(adminOverviewHandler));
adminRouter.get('/admin/users', validate(adminPageSchema, 'query'), asyncHandler(adminUsersHandler));
adminRouter.get('/admin/payments', validate(adminPageSchema, 'query'), asyncHandler(adminPaymentsHandler));

adminRouter.get('/admin/maintenance', asyncHandler(adminMaintenanceHandler));
adminRouter.put('/admin/maintenance', validate(maintenanceSchema), asyncHandler(updateMaintenanceHandler));

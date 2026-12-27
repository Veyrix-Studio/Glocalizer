import { Router } from 'express';
import { adminAiUsageHandler, adminBlocksHandler, adminMaintenanceHandler, adminNoticeHandler, adminOverviewHandler, adminPaymentsHandler, adminUsersHandler, searchUsersHandler, updateMaintenanceHandler, updateNoticeHandler, updateUserBlockHandler } from '../controllers/admin.controller.js';
import { adminMiddleware } from '../middleware/admin.middleware.js';
import { authMiddleware } from '../middleware/auth.middleware.js';
import { validate } from '../middleware/validate.middleware.js';
import { adminAiUsageSchema, adminOverviewSchema, adminPageSchema, adminUserParamsSchema, adminUserSearchSchema, maintenanceSchema, noticeSchema, userBlockSchema } from '../schemas/admin.schema.js';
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
adminRouter.get('/admin/ai-usage', validate(adminAiUsageSchema, 'query'), asyncHandler(adminAiUsageHandler));

// 검색어에 이메일이 들어가므로 주소(요청 로그에 남는다)가 아니라 본문으로 받는다.
adminRouter.post('/admin/users/search', validate(adminUserSearchSchema), asyncHandler(searchUsersHandler));
adminRouter.get('/admin/blocks', asyncHandler(adminBlocksHandler));
adminRouter.put('/admin/users/:userId/block', validate(adminUserParamsSchema, 'params'), validate(userBlockSchema), asyncHandler(updateUserBlockHandler));

adminRouter.get('/admin/notice', asyncHandler(adminNoticeHandler));
adminRouter.put('/admin/notice', validate(noticeSchema), asyncHandler(updateNoticeHandler));
adminRouter.get('/admin/maintenance', asyncHandler(adminMaintenanceHandler));
adminRouter.put('/admin/maintenance', validate(maintenanceSchema), asyncHandler(updateMaintenanceHandler));

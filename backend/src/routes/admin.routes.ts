import { Router } from 'express';
import { adminMiddleware } from '../middleware/admin.middleware.js';
import { authMiddleware } from '../middleware/auth.middleware.js';

export const adminRouter = Router();

// /admin 아래 모든 경로에 한 번에 건다. 새 경로를 추가해도 기본으로 보호된다.
adminRouter.use('/admin', authMiddleware, adminMiddleware);

adminRouter.get('/admin/me', (_req, res) => {
  res.json({ admin: true });
});

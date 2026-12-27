import { Router } from 'express';
import { currentSiteStatus } from '../services/site-status.service.js';
import { asyncHandler } from '../utils/async-handler.js';

export const siteStatusRouter = Router();

// 로그인 없이 읽는 점검 여부와 공지. 화면 안내용이고, 실제 차단은 maintenance.middleware.ts가 한다.
siteStatusRouter.get('/site-status', asyncHandler(async (_req, res) => {
  const { maintenance, scope, message, notice } = await currentSiteStatus();
  res.json({
    maintenance,
    scope,
    message: maintenance ? message : '',
    notice: notice.enabled ? { version: notice.version, text: notice.text, category: notice.category } : null,
  });
}));

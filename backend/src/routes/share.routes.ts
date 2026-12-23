import { Router } from 'express';
import { getSharedResultHandler } from '../controllers/share.controller.js';
import { asyncHandler } from '../utils/async-handler.js';

export const shareRouter = Router();

shareRouter.get('/share/:token', asyncHandler(getSharedResultHandler));

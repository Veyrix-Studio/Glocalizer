import { Router } from 'express';
import { z } from 'zod';
import { supabase } from '../config/supabase.js';
import { AppError } from '../errors/app-error.js';
import { authMiddleware, requireAuth } from '../middleware/auth.middleware.js';
import { asyncHandler } from '../utils/async-handler.js';

const scope = z.union([z.enum(['all', 'unfiled']), z.uuid()]);
const key = z.string().refine(value => {
  const [kind, id, extra] = value.split(':');
  return (kind === 'localization' || kind === 'generation') && extra === undefined && z.uuid().safeParse(id).success;
});
const command = z.discriminatedUnion('action', [
  z.object({ action: z.literal('create'), name: z.string().trim().min(1).max(60) }),
  z.object({ action: z.literal('rename'), folderId: z.uuid(), name: z.string().trim().min(1).max(60) }),
  z.object({ action: z.literal('delete'), folderId: z.uuid() }),
  z.object({ action: z.literal('move'), key, folderId: z.uuid().nullable() }),
  z.object({ action: z.literal('view'), scope, sort: z.enum(['newest', 'oldest', 'name', 'custom']), keys: z.array(key).max(10000).optional() }),
]);

export const libraryRouter = Router();
libraryRouter.use('/library', authMiddleware);
libraryRouter.get('/library', asyncHandler(async (req, res) => {
  const { data, error } = await supabase.rpc('library_snapshot', { p_owner: requireAuth(req).sub });
  if (error) throw new AppError('INTERNAL_ERROR', { cause: error.message });
  res.json(data);
}));
libraryRouter.post('/library', asyncHandler(async (req, res) => {
  const { version, ...input } = z.object({ version: z.number().int().nonnegative() }).passthrough().parse(req.body);
  const parsed = command.parse(input);
  if (parsed.action === 'view' && (parsed.sort === 'custom') !== (parsed.keys !== undefined)) throw new AppError('INVALID_REQUEST');
  if (parsed.action === 'view' && parsed.keys && new Set(parsed.keys).size !== parsed.keys.length) throw new AppError('INVALID_REQUEST');
  const { data, error } = await supabase.rpc('library_change', { p_owner: requireAuth(req).sub, p_version: version, p_command: parsed });
  if (error?.code === 'PT409') throw new AppError('LIBRARY_CONFLICT');
  if (error?.code === 'PT404') throw new AppError('NOT_FOUND');
  if (error?.code === 'PT400') throw new AppError('INVALID_REQUEST');
  if (error) throw new AppError('INTERNAL_ERROR', { cause: error.message });
  res.json(data);
}));

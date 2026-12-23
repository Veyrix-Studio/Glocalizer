import type { Request, Response } from 'express';
import { AppError } from '../errors/app-error.js';
import { findProjectByShareTokenHash } from '../repositories/project.repository.js';
import { getProjectResults } from '../services/result.service.js';
import { requireParam } from '../utils/request-params.js';
import { hashProjectToken } from '../utils/hash.js';

/** 로그인도 소유권도 필요 없는 공개 링크다. 꺼졌거나 없는 토큰, 아직 완성되지 않은 작업은 모두 같은 404로 묶어
 *  유효한 토큰인지 아닌지를 추측할 단서를 주지 않는다. */
export async function getSharedResultHandler(req: Request, res: Response) {
  const token = requireParam(req, 'token');
  const project = await findProjectByShareTokenHash(hashProjectToken(token));
  if (!project || !project.result_ready) {
    throw new AppError('PROJECT_NOT_FOUND');
  }
  res.setHeader('Cache-Control', 'private, no-store');
  res.json({ name: project.name ?? null, ...(await getProjectResults(project.id)) });
}

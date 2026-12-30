import { randomUUID } from 'node:crypto';
import { env } from '../config/env.js';
import { supabase } from '../config/supabase.js';
import { AppError } from '../errors/app-error.js';
import { deleteDraftAssets, findAssetsByProjectId, findAssetsByProjectIds, insertAssets } from '../repositories/asset.repository.js';
import { findProjectsByOwner, updateDraftProject } from '../repositories/project.repository.js';
import { createSignedUrls, removeFromStorage, thumbnailPathForOriginal } from '../repositories/storage.repository.js';
import type { DraftProjectInput } from '../schemas/project.schema.js';
import type { ProjectRow } from '../types/project.js';
import { mapWithConcurrency } from '../utils/concurrency.js';
import { groupBy } from '../utils/paged-list.js';
import { createProject } from './project.service.js';
import { getProjectResults } from './result.service.js';
import { getProjectStatus } from './processing.service.js';

export async function createDraft(input: DraftProjectInput, ownerId: string) {
  if (!input.files.length) throw new AppError('INVALID_REQUEST', undefined, '이미지를 먼저 선택해주세요.');
  return createProject(input, ownerId, input.selectedClientIds);
}

export async function updateDraft(project: ProjectRow, input: DraftProjectInput) {
  if (!project.owner_id || project.status !== 'created') throw new AppError('INVALID_REQUEST', undefined, '업로드 초안만 변경할 수 있습니다.');
  const existing = await findAssetsByProjectId(project.id);
  for (const file of input.files) {
    const asset = existing.find(asset => asset.client_id === file.clientId);
    if (asset && (asset.original_name !== file.name || asset.mime_type !== file.mimeType || asset.byte_size !== file.size)) {
      throw new AppError('INVALID_REQUEST', undefined, '기존 이미지의 정보를 변경할 수 없습니다.');
    }
  }
  await updateDraftProject(project.id, input.targetLanguages, input.selectedClientIds);
  const newAssets = input.files.filter(file => !existing.some(asset => asset.client_id === file.clientId)).map(file => ({
    id: randomUUID(), projectId: project.id, clientId: file.clientId, originalName: file.name,
    mimeType: file.mimeType, byteSize: file.size,
    originalPath: `projects/${project.id}/original/${randomUUID()}.${file.mimeType === 'image/png' ? 'png' : 'jpg'}`,
  }));
  if (newAssets.length) await insertAssets(newAssets);
  const removed = existing.filter(asset => !input.files.some(file => file.clientId === asset.client_id));
  // Drop only images the user removed from this upload draft, never another project's assets.
  await removeFromStorage(removed.flatMap(asset => asset.original_path ? [asset.original_path] : []));
  await deleteDraftAssets(project.id, removed.map(asset => asset.id));
  const assets = await findAssetsByProjectId(project.id);
  return {
    projectId: project.id, projectToken: 'account',
    assets: await mapWithConcurrency(assets, 4, async asset => {
      if (asset.status === 'uploaded') return { assetId: asset.id, clientId: asset.client_id, uploadUrl: null };
      const { data, error } = await supabase.storage.from(env.SUPABASE_STORAGE_BUCKET).createSignedUploadUrl(asset.original_path!, { upsert: true });
      if (error || !data) throw new AppError('INTERNAL_ERROR', undefined, '업로드 URL 생성에 실패했습니다.');
      return { assetId: asset.id, clientId: asset.client_id, uploadUrl: data.signedUrl.startsWith('http') ? data.signedUrl : `${env.SUPABASE_URL}/storage/v1${data.signedUrl}` };
    }),
  };
}

/** 화면마다 알림을 위해 부르는 목록이라, 작업 수가 늘어도 요청 수가 늘지 않게 한꺼번에 읽는다. */
export async function listWorkspaces(ownerId: string) {
  const projects = await findProjectsByOwner(ownerId);
  const assetsByProject = groupBy(await findAssetsByProjectIds(projects.map(project => project.id)), asset => asset.project_id);
  const listed = projects.map(project => {
    const assets = assetsByProject.get(project.id) ?? [];
    const visible = project.status === 'created' || !project.selected_client_ids ? assets : assets.filter(asset => project.selected_client_ids!.includes(asset.client_id ?? ''));
    return { project, visible, originalPath: visible[0]?.original_path ?? null };
  });
  const originals = listed.flatMap(({ originalPath }) => originalPath ? [originalPath] : []);
  const thumbnails = await createSignedUrls(originals.map(thumbnailPathForOriginal));
  // 작은 그림이 없는 예전 이미지만 원본 주소를 받는다.
  const fallbacks = await createSignedUrls(originals.filter(path => !thumbnails.has(thumbnailPathForOriginal(path))));
  return listed.map(({ project, visible, originalPath }) => ({
    id: project.id, name: project.name ?? visible[0]?.original_name ?? 'Untitled', status: project.status,
    resultReady: project.result_ready ?? false, targetLanguages: project.target_languages,
    imageCount: visible.length, createdAt: project.created_at, updatedAt: project.updated_at,
    thumbnailUrl: originalPath ? thumbnails.get(thumbnailPathForOriginal(originalPath)) ?? fallbacks.get(originalPath) ?? null : null,
  }));
}

export async function restoreWorkspace(project: ProjectRow) {
  const [results, status, assets] = await Promise.all([getProjectResults(project.id), getProjectStatus(project.id), findAssetsByProjectId(project.id)]);
  return {
    projectId: project.id, projectToken: 'account', resultReady: project.result_ready ?? false,
    selectedClientIds: project.selected_client_ids ?? assets.map(asset => asset.client_id ?? asset.id),
    files: assets.map(asset => ({ id: asset.client_id ?? asset.id, assetId: asset.id, name: asset.original_name, type: asset.mime_type, size: asset.byte_size })),
    results, status,
  };
}

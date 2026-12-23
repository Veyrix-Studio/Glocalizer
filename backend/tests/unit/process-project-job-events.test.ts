import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('../../src/pipelines/localization.pipeline.js', () => ({ runLocalizationPipeline: vi.fn() }));
vi.mock('../../src/analytics/analytics.service.js', () => ({ recordJobEvent: vi.fn() }));
vi.mock('../../src/repositories/asset.repository.js', () => ({ findAssetsByIds: vi.fn(), updateAsset: vi.fn() }));
vi.mock('../../src/services/ocr-review.service.js', () => ({ createOcrRegionAndReprocess: vi.fn(), reviseOcrAndReprocess: vi.fn() }));
vi.mock('../../src/repositories/storage.repository.js', () => ({ withStorageDownloadCache: (work: () => Promise<unknown>) => work() }));
vi.mock('../../src/repositories/project.repository.js', () => ({ findProjectById: vi.fn() }));
vi.mock('../../src/repositories/user.repository.js', () => ({ findUserById: vi.fn() }));
vi.mock('../../src/services/email.service.js', () => ({ sendLocalizationCompleteEmail: vi.fn() }));

const { handleProcessProjectJob } = await import('../../src/workers/process-project.job.js');
const pipeline = await import('../../src/pipelines/localization.pipeline.js');
const analytics = await import('../../src/analytics/analytics.service.js');
const assets = await import('../../src/repositories/asset.repository.js');
const projects = await import('../../src/repositories/project.repository.js');
const users = await import('../../src/repositories/user.repository.js');
const email = await import('../../src/services/email.service.js');

const job = (payload: Record<string, unknown> = {}) => ({ id: 'job-1', project_id: 'project-1', payload, attempts: 1 }) as never;

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(pipeline.runLocalizationPipeline).mockResolvedValue({ projectId: 'project-1', status: 'completed', completedAssetCount: 22, failedAssetCount: 2, stageDurationsMs: { recognizing: 3000, translating: 5000, cleaning: 2000 } });
  vi.mocked(assets.findAssetsByIds).mockResolvedValue([]);
  vi.mocked(projects.findProjectById).mockResolvedValue({ owner_id: 'user-1', name: '테스트 프로젝트' } as never);
  vi.mocked(users.findUserById).mockResolvedValue({ id: 'user-1', email: 'user@example.com' } as never);
});

describe('handleProcessProjectJob 분석 이벤트', () => {
  it('프로젝트 전체 처리는 시작·완료 이벤트를 남기고, 완료에는 소요 시간과 완료된 이미지 수를 담는다', async () => {
    await handleProcessProjectJob(job());
    const calls = vi.mocked(analytics.recordJobEvent).mock.calls;
    expect(calls.map(([, name]) => name)).toEqual(['localization_started', 'localization_completed']);
    expect(calls[1]![2]).toEqual({ durationMs: expect.any(Number), imageCount: 22, stageDurationsMs: { recognizing: 3000, translating: 5000, cleaning: 2000 } });
    expect(calls[1]![2]!.durationMs).toBeGreaterThanOrEqual(0);
  });

  it('이미지 한 장 재시도·수정 작업은 현지화 1회로 세지 않는다', async () => {
    await handleProcessProjectJob(job({ assetId: 'asset-1', operation: 'retry' }));
    expect(analytics.recordJobEvent).not.toHaveBeenCalled();
  });

  it('파이프라인이 실패하면 완료 이벤트 없이 오류를 그대로 올린다', async () => {
    vi.mocked(pipeline.runLocalizationPipeline).mockRejectedValue(new Error('boom'));
    await expect(handleProcessProjectJob(job())).rejects.toThrow('boom');
    expect(vi.mocked(analytics.recordJobEvent).mock.calls.map(([, name]) => name)).toEqual(['localization_started']);
  });
});

describe('handleProcessProjectJob 완료 메일', () => {
  it('계정이 있는 프로젝트가 완료되면 소유자에게 완료 메일을 보낸다', async () => {
    await handleProcessProjectJob(job());
    expect(projects.findProjectById).toHaveBeenCalledWith('project-1');
    expect(users.findUserById).toHaveBeenCalledWith('user-1');
    expect(email.sendLocalizationCompleteEmail).toHaveBeenCalledWith({ id: 'user-1', email: 'user@example.com' }, '테스트 프로젝트', 22);
  });

  it('소유자 없는(게스트) 프로젝트는 완료 메일을 보내지 않는다', async () => {
    vi.mocked(projects.findProjectById).mockResolvedValue({ owner_id: null, name: null } as never);
    await handleProcessProjectJob(job());
    expect(users.findUserById).not.toHaveBeenCalled();
    expect(email.sendLocalizationCompleteEmail).not.toHaveBeenCalled();
  });

  it('완료된 이미지가 없어 파이프라인이 실패 처리되면 완료 메일을 보내지 않는다', async () => {
    vi.mocked(pipeline.runLocalizationPipeline).mockResolvedValue({ projectId: 'project-1', status: 'failed', completedAssetCount: 0, failedAssetCount: 3, stageDurationsMs: {} });
    await handleProcessProjectJob(job());
    expect(email.sendLocalizationCompleteEmail).not.toHaveBeenCalled();
  });

  it('이미지 한 장 재시도·수정 작업은 완료 메일 대상이 아니다', async () => {
    await handleProcessProjectJob(job({ assetId: 'asset-1', operation: 'retry' }));
    expect(email.sendLocalizationCompleteEmail).not.toHaveBeenCalled();
  });
});

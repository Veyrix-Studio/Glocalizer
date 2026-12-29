import { beforeEach, describe, expect, it, vi } from 'vitest';

const translator = vi.hoisted(() => ({ name: 'test-provider', model: 'test-model', localizeBatch: vi.fn() }));
const ocr = vi.hoisted(() => ({ provider: { name: 'luna', recognize: vi.fn() }, fallback: undefined as undefined | { name: string; recognize: ReturnType<typeof vi.fn> } }));

vi.mock('../../src/config/monitoring.js', () => ({ reportError: vi.fn(), flushMonitoring: vi.fn() }));
vi.mock('../../src/translation/translation-provider.js', () => ({ getTranslationProvider: () => translator }));
vi.mock('../../src/ocr/ocr-provider.js', () => ({
  getOcrProvider: () => ocr.provider,
  getOcrFallbackProvider: () => ocr.fallback,
  getShadowOcrProvider: () => undefined,
}));
vi.mock('../../src/image/vision-image-preprocessor.js', () => ({
  preparePrimaryOcrImage: vi.fn(async () => ({ content: Buffer.from('image'), width: 10, height: 10 })),
  prepareOcrFallbackVariants: vi.fn(async () => []),
}));
vi.mock('../../src/repositories/asset.repository.js', () => ({ findAssetsByProjectAndStatus: vi.fn(), findAssetsByIds: vi.fn(), findAssetsByProjectId: vi.fn(), updateAsset: vi.fn() }));
vi.mock('../../src/repositories/ocr.repository.js', () => ({ findRegionById: vi.fn(), findRegionsByAssetId: vi.fn(), replaceOcrRegions: vi.fn(), updateRegionCleanupMetadata: vi.fn() }));
vi.mock('../../src/repositories/storage.repository.js', () => ({ downloadFromStorage: vi.fn(), uploadToStorage: vi.fn(), withStorageDownloadCache: (work: () => unknown) => work() }));
vi.mock('../../src/repositories/translation.repository.js', () => ({ findTranslation: vi.fn(), incrementRegenerateCount: vi.fn(), upsertTranslation: vi.fn(), findTranslationsByOcrRegionIds: vi.fn() }));
vi.mock('../../src/repositories/job.repository.js', () => ({ claimNextQueuedJob: vi.fn(), markJobCompleted: vi.fn(), markJobFailedOrRequeue: vi.fn(async () => 'requeued'), touchJobLease: vi.fn(async () => true) }));
vi.mock('../../src/workers/process-project.job.js', () => ({ handleProcessProjectJob: vi.fn() }));

const { reportError } = await import('../../src/config/monitoring.js');
const assets = await import('../../src/repositories/asset.repository.js');
const regions = await import('../../src/repositories/ocr.repository.js');
const storage = await import('../../src/repositories/storage.repository.js');
const translations = await import('../../src/repositories/translation.repository.js');
const jobHandler = await import('../../src/workers/process-project.job.js');
const { localizeRegionForLanguages } = await import('../../src/ai/localization/localization.service.js');
const { runOcrPipeline } = await import('../../src/ocr/ocr-pipeline.service.js');
const { runCleanupForAsset } = await import('../../src/image/cleanup.service.js');
const { processClaimedJob } = await import('../../src/workers/job-runner.js');
const { LeaseLostError } = await import('../../src/repositories/job-mutation.js');
const { clearOcrRecognitionCacheForTests } = await import('../../src/ocr/ocr-recognition-cache.js');

const region = { id: 'region-1', asset_id: 'asset-1', detected_text: '고마워', contains_korean: true, bbox: { x: 1, y: 1, width: 5, height: 5 } };
const asset = { id: 'asset-1', project_id: 'project-1', original_path: 'p/a.png', width: 10, height: 10 };
const options = { tone: 'funny', audience: 'teen', translationStyle: 'trendy', highQualityReview: false } as const;
const translated = new Map([['en', {
  sourceText: '고마워', targetLanguage: 'en',
  candidates: [
    { text: 'Thanks!', tone: 'trendy', meaning: '고마워', best: true },
    { text: 'Thank you', tone: 'casual', meaning: '감사해', best: false },
    { text: 'You rock', tone: 'funny', meaning: '최고야', best: false },
  ],
  recommendedStyle: { fontCategory: 'bold', alignment: 'center', strokeRecommended: false, shadowRecommended: false },
}]]);
const translate = () => localizeRegionForLanguages(region as never, ['en'], options);

beforeEach(() => {
  vi.clearAllMocks();
  translator.localizeBatch.mockReset();
  ocr.provider.recognize.mockReset();
  ocr.fallback = undefined;
  clearOcrRecognitionCacheForTests();
});

describe('translation failures', () => {
  it('does not report a language that recovers on retry', async () => {
    translator.localizeBatch.mockRejectedValueOnce(new Error('first')).mockResolvedValueOnce(translated);
    expect((await translate())[0].status).toBe('translated');
    expect(reportError).not.toHaveBeenCalled();
  });

  it('reports a language that fails twice, with the last error', async () => {
    const last = new Error('second');
    translator.localizeBatch.mockRejectedValueOnce(new Error('first')).mockRejectedValueOnce(last);
    const results = await translate();
    expect(reportError).toHaveBeenCalledTimes(1);
    expect(reportError).toHaveBeenCalledWith(last, { area: 'translation' });
    expect(Object.keys(results[0]).sort()).toEqual(['errorCode', 'errorMessage', 'languageCode', 'status']);
  });

  it('reports a save that keeps failing', async () => {
    const failure = new Error('db');
    translator.localizeBatch.mockResolvedValue(translated);
    vi.mocked(translations.upsertTranslation).mockRejectedValue(failure);
    await translate();
    expect(reportError).toHaveBeenCalledWith(failure, { area: 'translation' });
  });
});

describe('image failures', () => {
  it('reports an OCR failure with the asset id', async () => {
    const failure = new Error('storage down');
    vi.mocked(assets.findAssetsByProjectAndStatus).mockResolvedValue([asset] as never);
    vi.mocked(storage.downloadFromStorage).mockRejectedValue(failure);
    await runOcrPipeline('project-1');
    expect(reportError).toHaveBeenCalledWith(failure, { area: 'ocr', tags: { assetId: 'asset-1' } });
  });

  it('warns when the primary OCR provider is replaced', async () => {
    const failure = new Error('luna down');
    vi.mocked(assets.findAssetsByProjectAndStatus).mockResolvedValue([asset] as never);
    vi.mocked(storage.downloadFromStorage).mockResolvedValue(Buffer.from('image'));
    ocr.provider.recognize.mockRejectedValue(failure);
    ocr.fallback = { name: 'paddle', recognize: vi.fn().mockResolvedValue([]) };
    await runOcrPipeline('project-1');
    expect(reportError).toHaveBeenCalledWith(failure, { area: 'ocr-fallback', level: 'warning', tags: { assetId: 'asset-1' } });
  });

  it('reports a cleanup failure with the asset id', async () => {
    const failure = new Error('storage down');
    vi.mocked(regions.findRegionsByAssetId).mockResolvedValue([region] as never);
    vi.mocked(storage.downloadFromStorage).mockRejectedValue(failure);
    await runCleanupForAsset(asset as never);
    expect(reportError).toHaveBeenCalledWith(failure, { area: 'cleanup', tags: { assetId: 'asset-1' } });
  });
});

describe('job failures', () => {
  const job = { id: 'job-1', project_id: 'project-1', lease_token: 'lease', attempts: 1, payload: {} };

  it('reports a failed job with its id', async () => {
    const failure = new Error('boom');
    vi.mocked(jobHandler.handleProcessProjectJob).mockRejectedValue(failure);
    await processClaimedJob(job as never);
    expect(reportError).toHaveBeenCalledWith(failure, { area: 'job', tags: { jobId: 'job-1' } });
  });

  it('does not report a job whose lease was lost', async () => {
    vi.mocked(jobHandler.handleProcessProjectJob).mockRejectedValue(new LeaseLostError());
    await processClaimedJob(job as never);
    expect(reportError).not.toHaveBeenCalled();
  });
});

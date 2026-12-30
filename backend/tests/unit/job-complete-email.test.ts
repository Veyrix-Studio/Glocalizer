import { describe, expect, it } from 'vitest';
import { renderLocalizationCompleteEmail } from '../../src/emails/job-complete-email.js';

describe('renderLocalizationCompleteEmail', () => {
  it('names the project and image count, and links to the dashboard', () => {
    const email = renderLocalizationCompleteEmail({ projectName: '여름 이모티콘', imageCount: 24, siteUrl: 'https://glocalizer.vercel.app/' });
    expect(email.subject).toBe('"여름 이모티콘" 현지화가 끝났어요');
    expect(email.html).toContain('이미지 24장의 번역과 정리가 끝나서');
    expect(email.html).toContain('href="https://glocalizer.vercel.app/dashboard"');
    expect(email.text).toContain('결과 확인하기: https://glocalizer.vercel.app/dashboard');
    expect(email.text).not.toContain('<');
  });

  it('falls back to a generic name when the project has none', () => {
    const email = renderLocalizationCompleteEmail({ projectName: null, imageCount: 5, siteUrl: 'http://localhost:5173' });
    expect(email.html).toMatch(/>프로젝트<\/td><td[^>]*>제목 없는 프로젝트<\/td>/);
    expect(email.text).toContain('프로젝트: 제목 없는 프로젝트');
  });

  it('escapes the project name so it cannot inject markup', () => {
    const { html } = renderLocalizationCompleteEmail({ projectName: '<img src=x onerror=alert(1)>', imageCount: 1, siteUrl: 'http://localhost:5173' });
    expect(html).toContain('&lt;img src=x onerror=alert(1)&gt;');
    expect(html).not.toContain('<img src=x');
  });
});

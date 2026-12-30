import { statSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { renderWelcomeEmail } from '../../src/emails/welcome-email.js';

describe('renderWelcomeEmail', () => {
  it('greets the user by name and links into the site', () => {
    const email = renderWelcomeEmail({ name: '소연', siteUrl: 'https://glocalizer.vercel.app/' });
    expect(email.subject).toBe('Glocalizer에 오신 것을 환영합니다');
    expect(email.html).toContain('소연님, 환영합니다');
    expect(email.html).toContain('href="https://glocalizer.vercel.app/dashboard"');
    for (const path of ['/generate', '/localize', '/review', '/service', '/privacy']) {
      expect(email.html).toContain(`href="https://glocalizer.vercel.app${path}"`);
    }
    expect(email.text).toContain('워크스페이스 열기: https://glocalizer.vercel.app/dashboard');
    expect(email.text).not.toContain('<');
  });

  it('only references small PNG or JPG images that the site actually serves', () => {
    const { html } = renderWelcomeEmail({ name: null, siteUrl: 'https://glocalizer.vercel.app' });
    const images = [...html.matchAll(/<img src="https:\/\/glocalizer\.vercel\.app\/([^"]+)"/g)].map(match => match[1]!);
    expect(images).toEqual(['favicon.png', 'email/welcome-hero.png', 'email/feature-generate.jpg', 'email/feature-localize.jpg', 'email/feature-review.jpg']);
    expect(html.match(/<img /g)).toHaveLength(images.length);
    for (const image of images) expect(statSync(resolve(process.cwd(), '../frontend/public', image)).size, image).toBeLessThanOrEqual(100 * 1024);
  });

  it('loads images from the production site when the site itself is not public', () => {
    const { html } = renderWelcomeEmail({ name: null, siteUrl: 'http://localhost:5173' });
    expect(html).toContain('src="https://glocalizer.vercel.app/email/welcome-hero.png"');
    expect(html).toContain('href="http://localhost:5173/dashboard"');
  });

  it('describes every feature image, so blocked images still make sense', () => {
    const { html } = renderWelcomeEmail({ name: null, siteUrl: 'https://glocalizer.vercel.app' });
    for (const [tag] of html.matchAll(/<img src="[^"]*\/email\/[^>]*>/g)) expect(tag).toMatch(/alt="[^"]{5,}"/);
  });

  it('falls back to a generic greeting without a name', () => {
    for (const name of [null, '   ']) {
      expect(renderWelcomeEmail({ name, siteUrl: 'http://localhost:5173' }).html).toContain('Glocalizer에 오신 것을 환영합니다</h1>');
    }
  });

  it('escapes the name so it cannot inject markup', () => {
    const { html } = renderWelcomeEmail({ name: '<img src=x onerror=alert(1)>', siteUrl: 'http://localhost:5173' });
    expect(html).toContain('&lt;img src=x onerror=alert(1)&gt;님, 환영합니다');
    expect(html).not.toContain('<img src=x');
  });
});

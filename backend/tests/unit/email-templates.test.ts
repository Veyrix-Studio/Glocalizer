import { describe, expect, it } from 'vitest';
import { renderDataExportEmail } from '../../src/emails/data-export-email.js';
import { html } from '../../src/emails/email-layout.js';
import { renderLocalizationCompleteEmail } from '../../src/emails/job-complete-email.js';
import { renderNewDeviceLoginEmail, renderOtherSessionsSignedOutEmail, renderPasswordChangedEmail } from '../../src/emails/security-email.js';
import { renderVerificationCodeEmail } from '../../src/emails/verification-code-email.js';
import { renderWelcomeEmail } from '../../src/emails/welcome-email.js';

const siteUrl = 'https://glocalizer.vercel.app/';
const site = 'https://glocalizer.vercel.app';
const downloadUrl = 'https://api.example.com/api/v1/auth/me/export.zip?token=abc.def&x="1"';
const HOSTILE = `<b>&"'</b>`;
const ESCAPED = '&lt;b&gt;&amp;&quot;&#39;&lt;/b&gt;';

const code = (purpose: 'change-password' | 'delete-account') => renderVerificationCodeEmail({ code: '048291', purpose, siteUrl, ttlMinutes: 10 });
const dataExport = () => renderDataExportEmail({ downloadUrl, siteUrl, expiresAt: new Date('2026-12-30T16:40:00Z') });
const hrefs = (body: string) => [...body.matchAll(/href="([^"]*)"/g)].map(match => match[1]);

const ALL = {
  welcome: renderWelcomeEmail({ name: '소연', siteUrl }),
  code: code('change-password'),
  device: renderNewDeviceLoginEmail({ deviceLabel: 'Chrome · macOS', ipMasked: '203.0.113.x', siteUrl }),
  password: renderPasswordChangedEmail({ siteUrl }),
  sessions: renderOtherSessionsSignedOutEmail({ siteUrl }),
  job: renderLocalizationCompleteEmail({ projectName: '여름', imageCount: 24, siteUrl }),
  export: dataExport(),
};

describe('shared email layout', () => {
  it.each(Object.entries(ALL))('%s uses only markup that mail clients support', (_name, email) => {
    expect(email.html.startsWith('<!doctype html>')).toBe(true);
    expect(email.html).not.toMatch(/<(style|script|link|svg|video|form)\b/i);
    expect(email.html).not.toMatch(/display:\s*(flex|grid)|box-shadow|@font-face|\.webp|class=/i);
    expect(email.html.match(/<h1/g)).toHaveLength(1);
    expect(email.html).not.toContain('undefined');
    expect(email.html).not.toContain('[object Object]');
    expect(email.text).not.toContain('<');
    for (const [, width] of email.html.matchAll(/(?:max-width:|[^-]width:|width=")(\d+)(?:px|")/g)) expect(Number(width)).toBeLessThanOrEqual(600);
  });

  it.each(Object.entries(ALL))('%s sets a text color wherever it sets a font size, so dark mode cannot hide it', (_name, email) => {
    for (const [, style] of email.html.matchAll(/style="([^"]*font-size:[^"]*)"/g)) expect(style).toMatch(/(^|;)color:#/);
  });

  it('escapes every interpolated value exactly once, including nested fragments', () => {
    expect(html`<p>${html`<i>${HOSTILE}</i>`}${[html`${HOSTILE}`]}</p>`.value).toBe(`<p><i>${ESCAPED}</i>${ESCAPED}</p>`);
  });
});

describe('user input in emails', () => {
  it.each([
    ['name', renderWelcomeEmail({ name: HOSTILE, siteUrl }), 1],
    // 작업 이름은 <title>의 제목과 본문 표에 한 번씩 나온다.
    ['project name', renderLocalizationCompleteEmail({ projectName: HOSTILE, imageCount: 1, siteUrl }), 2],
    ['device label', renderNewDeviceLoginEmail({ deviceLabel: HOSTILE, ipMasked: null, siteUrl }), 1],
    ['ip', renderNewDeviceLoginEmail({ deviceLabel: null, ipMasked: HOSTILE, siteUrl }), 1],
  ] as const)('escapes the %s once and never emits it raw', (_field, email, count) => {
    expect(email.html.split(ESCAPED)).toHaveLength(count + 1);
    expect(email.html).not.toContain(HOSTILE);
    expect(email.html).not.toContain('&amp;lt;');
  });

  it('cannot break out of an attribute through the download address', () => {
    const { html: body } = dataExport();
    const escaped = 'https://api.example.com/api/v1/auth/me/export.zip?token=abc.def&amp;x=&quot;1&quot;';
    expect(hrefs(body)).toContain(escaped);
    expect(body).toContain(`>${escaped}</span>`);
    expect(body).not.toContain('x="1"');
  });
});

describe('email links', () => {
  it('sends security actions to the security settings and nothing else', () => {
    for (const email of [ALL.device, ALL.password, ALL.sessions, code('change-password'), code('delete-account')]) {
      expect(hrefs(email.html)).toEqual([`${site}/account#security`]);
      expect(email.text).toContain(`: ${site}/account#security`);
    }
  });

  it('separates the data settings link from the password link in the export email', () => {
    const email = dataExport();
    expect(hrefs(email.html).slice(1)).toEqual([`${site}/account#privacy`, `${site}/account#security`]);
    expect(email.text).toContain(`"내 컴퓨터로 받기"에서 받을 수 있어요: ${site}/account#privacy`);
    expect(email.text).toContain(`계정 보안 설정에서 비밀번호를 바꿔 주세요: ${site}/account#security`);
    expect(email.text).toContain(downloadUrl);
  });

  it('links the job email only to the dashboard', () => {
    expect(hrefs(ALL.job.html)).toEqual([`${site}/dashboard`]);
  });
});

describe('verification code and export details', () => {
  it.each([
    ['change-password', '[Glocalizer] 비밀번호 변경 인증코드', '비밀번호를 바꾸려면'],
    ['delete-account', '[Glocalizer] 계정 탈퇴 인증코드', '계정을 탈퇴하려면'],
  ] as const)('shows the code, its lifetime and the warning for %s', (purpose, subject, when) => {
    const email = code(purpose);
    expect(email.subject).toBe(subject);
    for (const body of [email.html, email.text]) {
      expect(body).toContain('048291');
      expect(body).toContain(`${when} 아래 인증코드를 입력해 주세요. 코드는 10분 동안 쓸 수 있어요.`);
      expect(body).toContain('이 코드를 아무에게도 알려주지 말고');
    }
    expect(email.subject).not.toContain('048291');
  });

  it('states when and why the export link stops working', () => {
    const email = dataExport();
    for (const body of [email.html, email.text]) {
      expect(body).toContain('2026년 12월 31일 오전 1:40 (24시간)');
      expect(body).toContain('비밀번호를 바꾸거나 다른 기기에서 로그아웃하거나 계정을 탈퇴하면 이 링크는 더 이상 쓸 수 없어요.');
    }
  });
});

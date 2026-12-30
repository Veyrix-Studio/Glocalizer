import { describe, expect, it } from 'vitest';
import { renderNewDeviceLoginEmail, renderOtherSessionsSignedOutEmail, renderPasswordChangedEmail } from '../../src/emails/security-email.js';

describe('security email templates', () => {
  const siteUrl = 'https://glocalizer.vercel.app/';

  it('includes only safe new-device details and an account link', () => {
    const email = renderNewDeviceLoginEmail({ deviceLabel: 'Chrome · macOS', ipMasked: '203.0.113.x', siteUrl, occurredAt: new Date('2026-10-28T12:00:00Z') });
    expect(email.subject).toContain('새 브라우저');
    expect(email.html).toContain('Chrome · macOS');
    expect(email.text).toContain('203.0.113.x');
    expect(email.html).toContain('href="https://glocalizer.vercel.app/account#security"');
    expect(email.text).toContain('계정 보안 설정: https://glocalizer.vercel.app/account#security');
    expect(email.text).not.toContain('203.0.113.42');
  });

  it('renders password and other-session notices as text alternatives', () => {
    for (const email of [renderPasswordChangedEmail({ siteUrl }), renderOtherSessionsSignedOutEmail({ siteUrl })]) {
      expect(email.html).toContain('<html lang="ko">');
      expect(email.html).toContain('href="https://glocalizer.vercel.app/account#security"');
      expect(email.text).toContain('계정 보안 설정: https://glocalizer.vercel.app/account#security');
      expect(email.text.length).toBeGreaterThan(50);
    }
  });

  it('keeps the time and the what-if-it-was-not-me advice in both versions', () => {
    const occurredAt = new Date('2026-10-28T12:00:00Z');
    const device = renderNewDeviceLoginEmail({ deviceLabel: null, ipMasked: null, siteUrl, occurredAt });
    const password = renderPasswordChangedEmail({ siteUrl, occurredAt });
    for (const body of [device.html, device.text]) {
      expect(body).toContain('알 수 없는 기기');
      expect(body).toContain('본인이 아니라면');
      expect(body).not.toContain('IP');
    }
    for (const body of [password.html, password.text]) expect(body).toContain('본인이 변경하지 않았다면');
    for (const email of [device, password]) for (const body of [email.html, email.text]) expect(body).toContain('2026년 10월 28일 오후 9:00');
  });
});

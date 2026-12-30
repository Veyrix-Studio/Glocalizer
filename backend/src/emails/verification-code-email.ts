import type { VerificationPurpose } from '../utils/verification-code.js';
import { codeBox, html, INK, paragraph, renderEmailDocument, siteLink, standaloneLink, type EmailContent } from './email-layout.js';

const ACTION: Record<VerificationPurpose, { name: string; when: string }> = {
  'delete-account': { name: '계정 탈퇴', when: '계정을 탈퇴하려면' },
  'change-password': { name: '비밀번호 변경', when: '비밀번호를 바꾸려면' },
};

/** 탈퇴·비밀번호 변경 전에 본인 확인용 6자리 코드를 보낸다. 코드는 10분 동안 쓸 수 있다. */
export function renderVerificationCodeEmail({ code, purpose, siteUrl, ttlMinutes }: { code: string; purpose: VerificationPurpose; siteUrl: string; ttlMinutes: number }): EmailContent {
  const action = ACTION[purpose];
  const subject = `[Glocalizer] ${action.name} 인증코드`;
  const title = `${action.name} 인증코드`;
  const securityUrl = siteLink(siteUrl, '/account#security');
  const message = `${action.when} 아래 인증코드를 입력해 주세요. 코드는 ${ttlMinutes}분 동안 쓸 수 있어요.`;
  const warningWhen = '직접 요청하지 않았다면';
  const warningAction = '누군가 계정에 로그인해 있을 수 있어요. 이 코드를 아무에게도 알려주지 말고, 계정 설정에서 비밀번호를 바꾸고 다른 기기를 로그아웃해 주세요.';
  return {
    subject,
    html: renderEmailDocument({
      subject, title, siteUrl,
      footer: '계정 탈퇴와 비밀번호 변경 전에 본인인지 확인하려고 보내는 메일입니다.',
      body: [
        paragraph(message),
        codeBox(code),
        paragraph(html`<b style="color:${INK}">${warningWhen}</b> ${warningAction}`, 28),
        standaloneLink(securityUrl, '계정 보안 설정 열기'),
      ],
    }),
    text: [title, '', message, '', code, '', `${warningWhen} ${warningAction}`, `계정 보안 설정: ${securityUrl}`].join('\n'),
  };
}

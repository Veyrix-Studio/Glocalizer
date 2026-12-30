import { button, detailTable, formatKoreanDate, html, INK, paragraph, renderEmailDocument, siteLink, type EmailContent } from './email-layout.js';

const FOOTER = '이 메일은 Glocalizer 계정 보안을 위해 발송된 서비스 알림입니다. 계정 설정에서 보안 이메일 알림을 끌 수 있습니다.';

function renderSecurityEmail({ subject, title, message, warning, details, siteUrl }: {
  subject: string;
  title: string;
  message: string;
  /** 본인이 한 일이 아닐 때의 안내. 앞부분을 굵게 보여 준다. */
  warning?: { when: string; action: string };
  details: Array<[label: string, value: string]>;
  siteUrl: string;
}): EmailContent {
  const securityUrl = siteLink(siteUrl, '/account#security');
  return {
    subject,
    html: renderEmailDocument({
      subject, title, siteUrl, footer: FOOTER,
      body: [
        paragraph(message),
        ...(warning ? [paragraph(html`<b style="color:${INK}">${warning.when}</b> ${warning.action}`)] : []),
        button(securityUrl, '계정 보안 설정 열기'),
        detailTable(details),
      ],
    }),
    text: [
      title, '', warning ? `${message} ${warning.when} ${warning.action}` : message, '',
      ...details.map(([label, value]) => `- ${label}: ${value}`), '',
      `계정 보안 설정: ${securityUrl}`, '', FOOTER,
    ].join('\n'),
  };
}

export function renderNewDeviceLoginEmail({ deviceLabel, ipMasked, siteUrl, occurredAt = new Date() }: {
  deviceLabel: string | null;
  ipMasked: string | null;
  siteUrl: string;
  occurredAt?: Date;
}): EmailContent {
  return renderSecurityEmail({
    subject: '새 브라우저에서 Glocalizer에 로그인했어요',
    title: '새 브라우저에서 로그인했어요',
    message: '등록되지 않은 브라우저에서 계정 로그인에 성공했어요.',
    warning: { when: '본인이 아니라면', action: '계정 보안 설정에서 다른 기기를 로그아웃하세요.' },
    details: [['시간', formatKoreanDate(occurredAt)], ['기기', deviceLabel ?? '알 수 없는 기기'], ...(ipMasked ? [['IP', ipMasked] as [string, string]] : [])],
    siteUrl,
  });
}

export function renderPasswordChangedEmail({ siteUrl, occurredAt = new Date() }: { siteUrl: string; occurredAt?: Date }): EmailContent {
  return renderSecurityEmail({
    subject: 'Glocalizer 비밀번호가 변경되었어요',
    title: '비밀번호를 변경했어요',
    message: '비밀번호가 변경되어 다른 기기의 로그인 세션이 종료되었어요.',
    warning: { when: '본인이 변경하지 않았다면', action: '즉시 계정 보안 설정을 확인하세요.' },
    details: [['시간', formatKoreanDate(occurredAt)]],
    siteUrl,
  });
}

export function renderOtherSessionsSignedOutEmail({ siteUrl, occurredAt = new Date() }: { siteUrl: string; occurredAt?: Date }): EmailContent {
  return renderSecurityEmail({
    subject: '다른 기기에서 Glocalizer 로그아웃이 완료되었어요',
    title: '다른 기기에서 모두 로그아웃했어요',
    message: '현재 기기를 제외한 로그인 세션을 모두 종료했어요.',
    details: [['시간', formatKoreanDate(occurredAt)]],
    siteUrl,
  });
}

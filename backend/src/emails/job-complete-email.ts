import { button, detailTable, paragraph, renderEmailDocument, siteLink, type EmailContent } from './email-layout.js';

const FOOTER = '이 메일은 Glocalizer 작업 완료를 알리기 위해 발송된 서비스 알림입니다.';

/** 현지화 작업 완료 알림. 보안 알림과는 별개 카테고리라 security-email.ts와 나눠 둔다. */
export function renderLocalizationCompleteEmail({ projectName, imageCount, siteUrl }: {
  projectName: string | null;
  imageCount: number;
  siteUrl: string;
}): EmailContent {
  const name = projectName?.trim() || '제목 없는 프로젝트';
  const subject = `"${name}" 현지화가 끝났어요`;
  const title = '현지화가 끝났어요';
  const message = `이미지 ${imageCount}장의 번역과 정리가 끝나서 결과를 바로 확인할 수 있어요.`;
  const dashboardUrl = siteLink(siteUrl, '/dashboard');
  return {
    subject,
    html: renderEmailDocument({
      subject, title, siteUrl, footer: FOOTER,
      body: [
        paragraph(message),
        button(dashboardUrl, '결과 확인하기'),
        detailTable([['프로젝트', name], ['이미지', `${imageCount}장`]]),
      ],
    }),
    text: [title, '', message, `프로젝트: ${name}`, '', `결과 확인하기: ${dashboardUrl}`, '', FOOTER].join('\n'),
  };
}

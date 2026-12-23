interface JobCompleteEmail {
  subject: string;
  html: string;
  text: string;
}

const INK = '#191f28';
const SUB = '#56616e';
const BRAND = '#15803d';

function escapeHtml(value: string): string {
  return value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

/** 현지화 작업 완료 알림. security-email.ts의 카드 레이아웃과 같은 톤을 쓰되, 보안 알림과는 별개 카테고리라 분리했다. */
export function renderLocalizationCompleteEmail({ projectName, imageCount, siteUrl }: {
  projectName: string | null;
  imageCount: number;
  siteUrl: string;
}): JobCompleteEmail {
  const site = siteUrl.replace(/\/+$/, '');
  const name = projectName?.trim() || '제목 없는 프로젝트';
  const subject = `"${name}" 현지화가 끝났어요`;
  const message = `이미지 ${imageCount}장의 번역과 정리가 끝나서 결과를 바로 확인할 수 있어요.`;
  const dashboardUrl = `${site}/dashboard`;

  const html = `<!doctype html>
<html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${escapeHtml(subject)}</title></head>
<body style="margin:0;padding:0;background:#fafbfc;font-family:-apple-system,BlinkMacSystemFont,'Apple SD Gothic Neo','Malgun Gothic',sans-serif;color:${INK}">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:32px 16px">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#fff;border:1px solid #e5e8eb;border-radius:12px"><tr><td style="padding:32px">
      <h1 style="margin:0;font-size:22px;line-height:32px">현지화 완료</h1>
      <p style="margin:14px 0 0;font-size:15px;line-height:24px;color:${SUB}">${escapeHtml(message)}</p>
      <p style="margin:8px 0 0;font-size:14px;line-height:22px;color:${SUB}">프로젝트: ${escapeHtml(name)}</p>
      <a href="${dashboardUrl}" style="display:inline-block;margin-top:20px;padding:12px 18px;border-radius:6px;background:${BRAND};color:#fff;font-size:14px;font-weight:700;text-decoration:none">결과 확인하기</a>
      <p style="margin:24px 0 0;font-size:12px;line-height:19px;color:${SUB}">이 메일은 Glocalizer 작업 완료를 알리기 위해 발송된 서비스 알림입니다.</p>
    </td></tr></table>
  </td></tr></table>
</body></html>`;

  const text = [
    '현지화 완료', '', message, `프로젝트: ${name}`, '', `결과 확인하기: ${dashboardUrl}`, '',
    '이 메일은 Glocalizer 작업 완료를 알리기 위해 발송된 서비스 알림입니다.',
  ].join('\n');

  return { subject, html, text };
}

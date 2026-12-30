/** 메일 7종이 함께 쓰는 뼈대와 부품. 메일 앱이 지원하는 것만 쓴다: 표와 인라인 스타일(DESIGN.md의 Email). */

export interface EmailContent {
  subject: string;
  html: string;
  text: string;
}

// DESIGN.md의 색. 메일 앱이 다크 모드에서 색을 바꿔도 글자와 바탕이 함께 바뀌도록 둘 다 항상 적는다.
export const INK = '#111111';
export const SUB = '#636363';
const CANVAS = '#ffffff';
const MAT = '#f4f4f4';
export const LINE = '#e5e5e5';
const FONT = "-apple-system,BlinkMacSystemFont,'Apple SD Gothic Neo','Malgun Gothic','Noto Sans KR',sans-serif";
const PRODUCTION_ORIGIN = 'https://glocalizer.vercel.app';

/** 이미 이스케이프를 마친 HTML. `html` 태그로만 만든다. */
class SafeHtml {
  constructor(readonly value: string) {}
}
export type { SafeHtml };
type Part = string | number | SafeHtml | readonly SafeHtml[];

export function escapeHtml(value: string): string {
  return value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

function renderPart(part: Part): string {
  if (part instanceof SafeHtml) return part.value;
  if (typeof part === 'object') return part.map(item => item.value).join('');
  return escapeHtml(String(part));
}

/** 끼워 넣은 값을 모두 이스케이프한다. 이름이나 작업 이름을 넣을 때 이스케이프를 빠뜨릴 수 없게 하려는 것이다. */
export function html(strings: TemplateStringsArray, ...parts: Part[]): SafeHtml {
  return new SafeHtml(strings.reduce((out, chunk, index) => out + renderPart(parts[index - 1]!) + chunk));
}

export function formatKoreanDate(value: Date): string {
  return new Intl.DateTimeFormat('ko-KR', { timeZone: 'Asia/Seoul', dateStyle: 'long', timeStyle: 'short' }).format(value);
}

export function siteLink(siteUrl: string, path: string): string {
  return `${siteUrl.replace(/\/+$/, '')}${path}`;
}

/** 그림 주소. 메일 앱은 개발용 http://localhost 그림을 못 불러오므로 그때는 운영 사이트의 그림을 쓴다. */
export function assetLink(siteUrl: string, path: string): string {
  return siteLink(siteUrl.startsWith('https://') ? siteUrl : PRODUCTION_ORIGIN, path);
}

export function paragraph(content: string | SafeHtml, marginTop = 12): SafeHtml {
  return html`<p style="margin:${marginTop}px 0 0;font-size:16px;line-height:26px;color:${INK}">${content}</p>`;
}

/** 문장 속 링크. */
export function link(url: string, label: string): SafeHtml {
  return html`<a href="${url}" style="color:${INK};font-weight:700;text-decoration:underline">${label}</a>`;
}

/** 혼자 있는 링크. 휴대폰에서 누르기 쉽게 높이를 44px로 맞춘다. */
export function standaloneLink(url: string, label: string): SafeHtml {
  return html`<a href="${url}" style="display:inline-block;padding:11px 0;font-size:15px;line-height:22px;color:${INK};font-weight:700;text-decoration:underline">${label}</a>`;
}

/** 메일마다 하나만 쓰는 주요 버튼. 회색 테두리는 메일 앱이 바탕만 어둡게 바꿨을 때 검정 버튼의 모양을 남긴다. mso-padding-alt는 링크의 안쪽 여백을 무시하는 Windows용 Outlook을 위한 것이다. */
export function button(url: string, label: string): SafeHtml {
  return html`<table role="presentation" cellpadding="0" cellspacing="0" style="margin-top:28px"><tr><td bgcolor="${INK}" style="border:1px solid ${SUB};border-radius:14px;background:${INK};mso-padding-alt:14px 24px"><a href="${url}" style="display:inline-block;padding:14px 24px;border-radius:14px;background:${INK};color:${CANVAS};font-size:16px;line-height:22px;font-weight:700;text-decoration:none">${label}</a></td></tr></table>`;
}

/** 시간, 기기처럼 이름과 값으로 된 자세한 내용. */
export function detailTable(rows: ReadonlyArray<readonly [label: string, value: string | SafeHtml]>): SafeHtml {
  const cell = `border-top:1px solid ${LINE};font-size:15px;line-height:22px`;
  return html`<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-top:28px;table-layout:fixed">${rows.map(([label, value]) => html`<tr><td valign="top" width="96" style="width:96px;padding:14px 12px 14px 0;${cell};color:${SUB}">${label}</td><td valign="top" style="padding:14px 0;${cell};color:${INK};word-wrap:break-word;overflow-wrap:break-word">${value}</td></tr>`)}</table>`;
}

export function codeBox(code: string): SafeHtml {
  return html`<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-top:28px"><tr><td align="center" bgcolor="${MAT}" style="padding:22px 8px;border-radius:14px;background:${MAT};font-size:34px;line-height:42px;font-weight:700;letter-spacing:8px;color:${INK}">${code}</td></tr></table>`;
}

/** 그림. 그림이 막히면 alt가 같은 자리에 보인다. */
export function image({ src, alt, width, height, radius }: { src: string; alt: string; width: number; height?: number; radius: number }): SafeHtml {
  const size = height ? html`width="${width}" height="${height}"` : html`width="${width}"`;
  const fit = height ? `width:${width}px;height:${height}px` : 'width:100%;height:auto';
  return html`<img src="${src}" ${size} alt="${alt}" style="display:block;${fit};border:0;border-radius:${radius}px;background:${MAT};color:${SUB};font-size:13px;line-height:18px">`;
}

/** 로고, 제목, 본문, 바닥글을 한 장으로 묶는다. 폭은 560px까지이고 휴대폰에서는 화면에 맞춰 줄어든다. */
export function renderEmailDocument({ subject, title, body, footer, siteUrl, hero, preheader }: {
  subject: string;
  title: string;
  body: readonly SafeHtml[];
  footer: string | SafeHtml;
  siteUrl: string;
  hero?: SafeHtml;
  preheader?: string;
}): string {
  // color-scheme을 light로 알리면 Apple 메일이 색을 뒤집지 않는다. mso 표는 max-width를 모르는 Windows용 Outlook의 폭을 정한다.
  return html`<!doctype html>
<html lang="ko">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="color-scheme" content="light">
<meta name="supported-color-schemes" content="light">
<title>${subject}</title>
</head>
<body bgcolor="${CANVAS}" style="margin:0;padding:0;background:${CANVAS};color:${INK}">
${preheader ? html`<div style="display:none;max-height:0;overflow:hidden">${preheader}</div>` : ''}
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" bgcolor="${CANVAS}" style="table-layout:fixed;background:${CANVAS};color:${INK};font-family:${new SafeHtml(FONT)};word-break:keep-all;word-wrap:break-word;overflow-wrap:break-word"><tr><td align="center" style="padding:40px 20px">
<!--[if mso]><table role="presentation" width="560" cellpadding="0" cellspacing="0"><tr><td><![endif]-->
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;table-layout:fixed;text-align:left"><tr><td>
<table role="presentation" cellpadding="0" cellspacing="0"><tr><td style="padding-right:8px"><img src="${assetLink(siteUrl, '/favicon.png')}" width="28" height="28" alt="" style="display:block;border:0"></td><td style="font-size:18px;line-height:28px;font-weight:700;letter-spacing:-0.02em;color:${INK}">Glocalizer</td></tr></table>
${hero ? html`<div style="margin-top:28px">${hero}</div>` : ''}
<h1 style="margin:${hero ? 28 : 40}px 0 0;font-size:26px;line-height:36px;font-weight:700;letter-spacing:-0.035em;color:${INK}">${title}</h1>
${body}
<p style="margin:40px 0 0;padding-top:20px;border-top:1px solid ${LINE};font-size:13px;line-height:21px;color:${SUB}">${footer}</p>
</td></tr></table>
<!--[if mso]></td></tr></table><![endif]-->
</td></tr></table>
</body>
</html>`.value;
}

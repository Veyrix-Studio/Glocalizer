/** 신규 가입 환영 메일. 서비스 안내만 담고 광고성 문구는 넣지 않는다(정보통신망법상 광고 수신 동의 대상이 아님). */
import { assetLink, button, html, image, INK, LINE, link, paragraph, renderEmailDocument, siteLink, standaloneLink, SUB, type EmailContent } from './email-layout.js';

// frontend/src/i18n/legal.ts의 LEGAL_CONTACT와 같은 주소.
const SUPPORT_EMAIL = 'veyrix0816@gmail.com';

// 문구는 frontend/src/i18n/service.ts(ko)의 주요 기능·안내와 맞춘다. 그림은 frontend/public/email에 있다.
// 같은 폴더의 welcome-*.gif는 이미 보낸 메일이 불러오므로 지우지 않는다.
const FEATURES = [
  { title: '이모티콘 생성', description: '캐릭터 설명과 참고 이미지로 24종 이모티콘을 생성합니다.', path: '/generate', action: '이모티콘 생성하기', image: 'feature-generate.jpg', alt: '이모티콘을 생성하는 화면' },
  { title: '다국어 현지화', description: 'PNG·JPG 이미지의 한국어 문구를 인식하고 영어·일본어·중국어 표현으로 바꿉니다.', path: '/localize', action: '현지화 시작하기', image: 'feature-localize.jpg', alt: '문구를 중국어로 바꾼 이모티콘' },
  { title: '출시 전 검토', description: 'OGQ 규격과 이미지·문구를 확인합니다.', path: '/review', action: '출시 검토하기', image: 'feature-review.jpg', alt: '규격 항목을 확인하는 화면' },
] as const;

const NOTICE = '규격 검사와 AI 피드백은 OGQ 공식 심사나 출시 승인이 아닙니다. AI 번역·생성 결과는 직접 확인한 뒤 제출해 주세요.';

export function renderWelcomeEmail({ name, siteUrl }: { name: string | null; siteUrl: string }): EmailContent {
  const displayName = name?.trim() || null;
  const greeting = displayName ? `${displayName}님, 환영합니다` : 'Glocalizer에 오신 것을 환영합니다';
  const subject = 'Glocalizer에 오신 것을 환영합니다';
  const intro = 'Glocalizer에 가입해 주셔서 감사합니다. 이모티콘 생성·다국어 현지화·출시 전 검토를 한곳에서 시작할 수 있어요.';
  const dashboardUrl = siteLink(siteUrl, '/dashboard');
  const serviceUrl = siteLink(siteUrl, '/service');
  const privacyUrl = siteLink(siteUrl, '/privacy');

  const featureRows = FEATURES.map(feature => html`<tr>
<td valign="top" width="96" style="width:96px;padding:20px 0;border-top:1px solid ${LINE}">${image({ src: assetLink(siteUrl, `/email/${feature.image}`), alt: feature.alt, width: 80, height: 80, radius: 12 })}</td>
<td valign="top" style="padding:20px 0 9px;border-top:1px solid ${LINE}"><p style="margin:0;font-size:17px;line-height:24px;font-weight:700;color:${INK}">${feature.title}</p><p style="margin:4px 0 0;font-size:15px;line-height:23px;color:${SUB}">${feature.description}</p>${standaloneLink(siteLink(siteUrl, feature.path), feature.action)}</td>
</tr>`);

  return {
    subject,
    html: renderEmailDocument({
      subject, title: greeting, siteUrl,
      preheader: '이모티콘 생성부터 다국어 현지화, 출시 전 검토까지 한곳에서 시작해 보세요.',
      hero: image({ src: assetLink(siteUrl, '/email/welcome-hero.png'), alt: '타일로 그린 햄스터가 안녕이라고 인사하는 그림', width: 560, radius: 20 }),
      footer: html`사용법과 자주 묻는 질문은 ${link(serviceUrl, '서비스 소개')}에서 볼 수 있어요. 궁금한 점은 ${link(`mailto:${SUPPORT_EMAIL}`, SUPPORT_EMAIL)}로 문의해 주세요.<br><br>이 메일은 Glocalizer 가입 안내를 위해 발송된 서비스 메일입니다. ${link(privacyUrl, '개인정보처리방침')}`,
      body: [
        paragraph(intro),
        button(dashboardUrl, '워크스페이스 열기'),
        html`<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-top:40px;table-layout:fixed">${featureRows}</table>`,
        html`<p style="margin:12px 0 0;font-size:14px;line-height:22px;color:${SUB}">${NOTICE}</p>`,
      ],
    }),
    text: [
      greeting, '', intro, '',
      '이렇게 시작해 보세요',
      ...FEATURES.map(feature => `- ${feature.title}: ${feature.description} ${siteLink(siteUrl, feature.path)}`), '',
      `워크스페이스 열기: ${dashboardUrl}`, '',
      NOTICE, '',
      `사용법과 자주 묻는 질문: ${serviceUrl}`,
      `문의: ${SUPPORT_EMAIL}`, '',
      `이 메일은 Glocalizer 가입 안내를 위해 발송된 서비스 메일입니다. 개인정보처리방침: ${privacyUrl}`,
    ].join('\n'),
  };
}

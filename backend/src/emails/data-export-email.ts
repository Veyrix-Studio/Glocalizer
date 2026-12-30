import { button, detailTable, formatKoreanDate, html, link, paragraph, renderEmailDocument, siteLink, type EmailContent } from './email-layout.js';

/** 내 데이터 받기 링크 메일. 링크는 24시간 동안 쓸 수 있고, 비밀번호를 바꾸거나 탈퇴하면 무효가 된다. */
export function renderDataExportEmail({ downloadUrl, siteUrl, expiresAt }: { downloadUrl: string; siteUrl: string; expiresAt: Date }): EmailContent {
  const subject = 'Glocalizer 내 데이터 다운로드 링크';
  const title = '내 데이터가 준비됐어요';
  // "내 컴퓨터로 받기"는 데이터·개인정보 묶음에, 비밀번호 변경은 보안 묶음에 있다.
  const privacyUrl = siteLink(siteUrl, '/account#privacy');
  const securityUrl = siteLink(siteUrl, '/account#security');
  const expiry = `${formatKoreanDate(expiresAt)} (24시간)`;
  const contents = '프로필, 프로젝트 원본 이미지와 글자를 지운 이미지, 번역 문구와 편집 설정, 생성한 이모티콘, 로그인·결제 기록';
  const revoked = '비밀번호를 바꾸거나 다른 기기에서 로그아웃하거나 계정을 탈퇴하면 이 링크는 더 이상 쓸 수 없어요.';
  return {
    subject,
    html: renderEmailDocument({
      subject, title, siteUrl,
      footer: html`직접 요청하지 않았다면 이 메일을 무시하고 ${link(securityUrl, '계정 보안 설정')}에서 비밀번호를 바꿔 주세요. 버튼이 열리지 않으면 아래 주소를 복사해 브라우저에 붙여 넣으세요.<br><span style="word-break:break-all">${downloadUrl}</span>`,
      body: [
        paragraph('아래 버튼을 누르면 Glocalizer 계정의 데이터를 ZIP 파일로 받을 수 있어요.'),
        button(downloadUrl, '내 데이터 받기 (ZIP)'),
        detailTable([
          ['링크 만료', expiry],
          ['담긴 내용', contents],
          ['완성 이미지', html`번역 글자까지 합성한 완성 이미지는 ${link(privacyUrl, '설정 페이지')}의 "내 컴퓨터로 받기"에서 받을 수 있어요.`],
        ]),
        paragraph(revoked, 20),
      ],
    }),
    text: [
      title, '',
      '아래 주소에서 Glocalizer 계정의 데이터를 ZIP 파일로 받을 수 있어요.', downloadUrl, '',
      `- 링크 만료: ${expiry}`,
      `- 담긴 내용: ${contents}`,
      `- 번역 글자까지 합성한 완성 이미지는 설정 페이지의 "내 컴퓨터로 받기"에서 받을 수 있어요: ${privacyUrl}`,
      `- ${revoked}`, '',
      `직접 요청하지 않았다면 이 메일을 무시하고 계정 보안 설정에서 비밀번호를 바꿔 주세요: ${securityUrl}`,
    ].join('\n'),
  };
}

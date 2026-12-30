// 예외 화면. 문구는 지금 서비스의 것을 옮겼다.
const EXN = { nf: '없는 페이지', crash: '화면 오류', maint: '점검 중', closed: '사이트 닫힘', blocked: '이용 제한 계정', session: '로그인 확인 실패', social: '소셜 로그인 중', socialfail: '소셜 로그인 실패', payfail: '결제 실패', payerr: '결제 확인 실패', share: '공유 링크 없음', load: '번역 기다리는 중', toast: '잠깐 뜨는 안내' }
const bubble = t => `<div class="dv exp" aria-hidden="true"><img src="${A('hero-blank')}" alt=""><span class="txt"><em>${t}</em></span></div>`
const btn = (t, p) => `<button type="button" class="b ${p ? 'p' : ''}">${t}</button>`
const lnk = t => `<button type="button" class="ln2">${t}</button>`
const exc = ({ pic = '', t, d = '', body = '', acts = '', links = '', role = '' }) => `<main class="ex" ${role && `role="${role}"`}>${pic}<h1>${t}</h1>${d ? `<p>${d}</p>` : ''}${body}${acts ? `<div class="acts">${acts}</div>` : ''}${links ? `<div class="exl">${links}</div>` : ''}</main>`
const tnote = '<p class="hint">TossPayments 테스트 모드예요. 실제 결제나 청구는 일어나지 않아요.</p>'
const TOASTS = [['x', '서버 응답이 지연되고 있어요. 입력을 유지한 채 다시 시도해주세요.'], ['x', '연결 상태를 확인한 뒤 다시 시도해주세요.'], ['x', '요청이 많아요. 잠시 후 다시 시도해주세요.'], ['x', '지금은 점검 중이에요. 점검이 끝난 뒤 다시 시도해주세요.'], ['ok', '프로필을 저장했어요.']]
const EXS = {
  nf: () => header() + exc({ pic: bubble('여긴 어디?'), t: '페이지를 찾을 수 없어요', d: '주소가 바뀌었거나 없는 페이지예요.', acts: btn('홈으로 돌아가기', 1) }) + foot(),
  crash: () => exc({ t: '화면을 불러오지 못했어요', d: '새로고침하거나 작업실로 돌아가 다시 시도해주세요. 저장되지 않은 변경 사항은 복구되지 않을 수 있어요.', acts: btn('작업실') + btn('새로고침', 1), role: 'alert' }),
  maint: () => appHeader() + exc({ pic: bubble('잠깐만요!'), t: '지금은 점검 중이에요', d: '점검하는 동안에는 업로드, 번역, 편집, 결제를 쓸 수 없어요. 저장된 작업은 그대로 있고, 완성본은 보관함에서 받을 수 있어요.', body: '<p class="exm">오전 3시까지 서버를 점검합니다.</p>', acts: btn('다시 확인', 1), links: lnk('보관함에서 완성본 받기') + lnk('서비스 소개 보기') }),
  closed: () => `<header class="hd app"><span class="logo"><img src="${A('logo')}" alt="">Glocalizer</span><label class="lang">${I('globe')}<select aria-label="언어 바꾸기">${LANG4.map(x => `<option>${x}</option>`).join('')}</select>${I('chevron-down')}</label></header>` + exc({ pic: bubble('잠깐만요!'), t: '지금은 점검 중이에요', d: '점검하는 동안에는 사이트를 이용할 수 없어요. 저장된 작업은 그대로 있고, 완성본은 보관함에서 받을 수 있어요.', body: '<p class="exm">오전 3시까지 서버를 점검합니다.</p>', acts: btn('다시 확인', 1) }),
  blocked: () => `${login()}<div class="veil exv"><section class="dlg" role="dialog" aria-modal="true" aria-label="이용이 제한된 계정이에요"><header><h2>이용이 제한된 계정이에요</h2><button type="button" class="ib" data-shut aria-label="닫기">${I('x')}</button></header><p>이 계정은 2027년 1월 7일까지 이용할 수 없어요. 궁금한 점은 고객지원으로 문의해주세요.</p><div class="row"><button type="button" class="b" data-shut>닫기</button><button type="button" class="b p">고객지원에 문의하기</button></div></section></div>`,
  session: () => { const [h, b] = jitter().split('<div class="jd">'); return `${h}<div class="exs"><p role="alert">${I('triangle-alert')}로그인 상태를 확인하지 못했어요. 다시 시도해주세요.</p><button type="button" class="b s">다시 시도</button></div><div class="jd">${b}` },
  social: () => header() + exc({ pic: `<i class="wspin big"></i>`, t: '네이버 로그인 처리 중이에요…', role: 'status' }),
  socialfail: () => header() + exc({ t: '네이버 로그인에 실패했어요.', acts: btn('로그인 화면으로 돌아가기', 1), role: 'alert' }),
  payfail: () => appHeader() + exc({ t: '테스트 결제가 완료되지 않았어요', d: '결제가 취소되었거나 카드사에서 거절했을 때 그 이유가 여기에 나와요.', acts: btn('요금제로 돌아가기', 1), links: tnote }) + foot(),
  payerr: () => appHeader() + exc({ t: '결제 확인을 마치지 못했어요', d: '결제 상태를 확인하지 못했습니다. 잠시 후 다시 시도해주세요.', acts: btn('요금제로 돌아가기') + btn('승인 확인 다시 시도', 1), links: tnote, role: 'alert' }) + foot(),
  share: () => header() + exc({ t: '이 링크는 찾을 수 없어요', d: '꺼졌거나 잘못된 링크일 수 있어요.', acts: btn('서비스 소개 보기') }) + foot(),
  load: () => appHeader() + exc({ t: '자연스러운 표현을 고르고 있어요…', d: 'AI 서버 상황에 따라 최대 몇 분 정도 걸릴 수 있어요', body: '<div class="bar" role="progressbar" aria-valuenow="60" aria-valuemin="0" aria-valuemax="100" aria-label="진행률"><i style="width:60%"></i></div>', acts: btn('작업실') }),
  toast: () => `${jitter()}<div class="tos" aria-live="polite">${TOASTS.map(([k, t]) => `<p class="to">${k === 'x' ? I('triangle-alert') : I('check')}<span>${t}</span><button type="button" class="ib" aria-label="닫기">${I('x')}</button></p>`).join('')}</div>`,
}
const errors = () => EXS[state.ex]()

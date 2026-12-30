// 설정 화면. 항목과 문구는 지금 서비스(pages/Account.tsx, i18n/account.ts)의 것을 옮겼다.
const ACS = { profile: ['프로필', 'user'], plan: ['플랜', 'credit-card'], security: ['보안', 'lock-keyhole'], prefs: ['환경설정', 'settings-2'], privacy: ['데이터·개인정보', 'shield-check'] }
const sec = (t, d, body, act = '') => `<section class="as"><header><div><h3>${t}</h3>${d ? `<p>${d}</p>` : ''}</div>${act}</header>${body}</section>`
const kv = (k, v) => `<div><dt>${k}</dt><dd>${v}</dd></div>`
const swt = (t, on = true, x = '') => `<button type="button" class="sw" role="switch" aria-checked="${on}" aria-label="${t}" ${x}><i></i></button>`
// 서버에서 불러오는 묶음은 모두 같은 방식으로 불러오는 중, 실패, 없음을 보여 준다.
const fetched = (list, none) => ({
  load: `<div role="status" aria-label="불러오는 중">${'<div class="sk"></div>'.repeat(2)}</div>`,
  fail: '<div class="aw" role="alert"><p>불러오지 못했어요.</p><button type="button" class="b s">다시 시도</button></div>',
  none: none ? `<p class="as0">${none}</p>` : list,
}[state.av] ?? list)
const code = (cta = '인증코드 보내기') => `<div class="fl"><label for="code">이메일 인증코드 (6자리)</label><div class="cd"><span class="f"><input id="code" inputmode="numeric" autocomplete="one-time-code" placeholder="000000" disabled data-code></span><button type="button" class="b" data-send>${cta}</button></div><p class="hint" data-sent aria-live="polite" hidden>yu****@example.com로 인증코드를 보냈어요. 10분 안에 입력해 주세요.</p></div>`
const fin = (l, id, x = '') => `<label class="fl">${l}<span class="f"><input id="${id}" ${x}></span></label>`

const face = edit => edit
  ? `<form class="aform"><div class="face"><span class="av">윤</span><div class="acts"><button type="button" class="b s">${I('camera')}사진 변경</button><button type="button" class="b s">기본 이미지로</button></div></div><p class="hint">PNG·JPG·WebP, 10MB까지 올릴 수 있어요.</p>
    <label class="fl">닉네임<span class="f"><input value="윤재" maxlength="30" data-nick><em data-len>2/30</em></span></label><div class="acts end"><button type="button" class="b" data-as="face:0">취소</button><button type="button" class="b p" data-as="face:0">저장</button></div></form>`
  : `<div class="face"><span class="av">윤</span><p><b>윤재</b><small>yunjae@example.com</small></p><button type="button" class="b s" data-as="face:1">프로필 수정</button></div>`
const passForm = m => m === '0' ? '' : `<form class="aform">${m === 'code' ? code() + '<button type="button" class="ln2" data-as="pass:now">현재 비밀번호로 확인</button>' : fin('현재 비밀번호', 'p0', 'type="password" autocomplete="current-password"') + '<button type="button" class="ln2" data-as="pass:code">현재 비밀번호가 기억나지 않나요? 이메일 인증코드로 확인</button>'}
  ${fin('새 비밀번호', 'p1', 'type="password" autocomplete="new-password" placeholder="8자 이상"')}${fin('새 비밀번호 확인', 'p2', 'type="password" autocomplete="new-password"')}
  <div class="acts end"><button type="button" class="b" data-as="pass:0">취소</button><button type="button" class="b p" data-as="pass:0">변경하기</button></div></form>`

const here = '<span class="hr0">이 기기</span>'
const dev = (ic, t, d, end) => `<li>${I(ic)}<p><b>${t}</b><small>${d}</small></p>${end}</li>`
const bye = t => `<button type="button" class="b s" data-ask="device" aria-label="${t} 로그아웃">로그아웃</button>`
const LOGS = [['Chrome · macOS', '12월 31일 오전 12:12 · Google · 211.36.***.***', 1, here], ['Safari · iOS', '12월 30일 오후 9:40 · 이메일 · 175.223.***.***', 1, ''], ['Chrome · Windows', '12월 28일 오후 2:05 · 네이버 · 121.134.***.***', 0, ''], ['Safari · iOS', '12월 24일 오전 11:18 · 이메일 · 175.223.***.***', 0, ''], ['Chrome · macOS', '12월 20일 오후 6:52 · Google · 211.36.***.***', 0, '']]
const logs = all => `<ul class="al">${LOGS.slice(0, all ? 5 : 3).map(([t, d, on, h]) => `<li><p><b>${t} ${h}</b><small>${d}</small></p><span class="${on ? 'done' : 'off'}">${on ? '로그인 중' : '로그아웃됨'}</span></li>`).join('')}</ul><button type="button" class="ln2" data-as="logs:${all ? 0 : 1}">${all ? '접기' : '더 보기'}</button>`
const mails = on => `${on ? `<ul class="al sws">${['새 브라우저 로그인', '비밀번호 변경', '다른 기기 로그아웃 완료'].map(t => `<li><p>${t}</p>${swt(t)}</li>`).join('')}</ul>` : '<p class="hint warn">끄면 세 종류의 보안 이메일을 모두 받지 않아요.</p>'}`

const AC = {
  profile: () => `<div data-part="face">${face(false)}</div>
    ${sec('계정 정보', '', `<dl class="kv">${kv('가입일', '2026년 9월 14일')}${kv('연결된 로그인 수단', `<span class="lw">${I('mail')}이메일 로그인</span><span class="lw">${N}네이버 로그인</span><span class="lw">${G}Google 로그인</span>`)}</dl>`)}
    ${sec('내 작업 요약', '', fetched(`<dl class="kv num">${kv('프로젝트', '12')}${kv('결과 완료', '7')}${kv('처리한 이미지', '184')}${kv('다운로드', '31')}${kv('마지막 작업', '2026년 12월 30일')}</dl>`))}`,
  plan: () => sec('무료/베타 이용 중', '현재 이용 중인 플랜이에요.', '<div class="acts"><button type="button" class="b p">가격 안내 보기</button><button type="button" class="b" disabled>플랜 관리, 준비 중</button></div>')
    + sec('결제 내역', '지금은 테스트 결제만 지원해요. 실제 청구는 일어나지 않아요.', fetched(`<ul class="al pay">${[['12월 18일 · 카드', '9,900원', '결제 완료', 'done'], ['12월 18일 · 카드', '9,900원', '결제 실패', 'warn'], ['11월 18일 · 간편결제', '9,900원', '취소됨', 'off']].map(([d, w, st, c]) => `<li><p><b>테스트 플랜</b><small>${d}</small></p><p class="amt"><b>${w}</b><small class="${c}">${st}</small></p></li>`).join('')}</ul>`, '아직 결제 내역이 없어요.')),
  security: () => sec('비밀번호', '이메일로 가입한 계정의 비밀번호를 변경할 수 있어요.', '<div data-part="pass"></div>', '<button type="button" class="b s" data-as="pass:now">비밀번호 변경</button>')
    + sec('로그인된 기기', '모르는 기기가 보이면 바로 로그아웃하세요.', fetched(`<ul class="al">${dev('laptop', `Chrome · macOS ${here}`, '지금 활동 중 · 211.36.***.***', '')}${dev('smartphone', 'Safari · iOS', '마지막 활동 3시간 전 · 175.223.***.***', bye('Safari · iOS'))}${dev('laptop', '이전 방식으로 로그인한 기기', '활동 기록이 없어요', bye('이전 방식으로 로그인한 기기'))}</ul>
      <p class="hint">이전 방식으로 로그인한 다른 기기는 목록에 보이지 않을 수 있어요. 아래 버튼을 누르면 함께 로그아웃돼요.</p><button type="button" class="b" data-ask="devices">다른 기기 모두 로그아웃</button>`))
    + sec('로그인 기록', '모르는 기록이 있으면 비밀번호를 바꾸고 다른 기기를 로그아웃하세요.', fetched(`<div data-part="logs">${logs(false)}</div>`, '아직 로그인 기록이 없어요.'))
    + sec('보안 이메일 알림', '중요한 계정 활동을 등록된 이메일로 알려드려요.', `<div data-part="mails">${mails(true)}</div>`, swt('보안 이메일 알림', true, 'data-mails')),
  prefs: () => sec('사이트 언어', '이 브라우저에서 사용할 표시 언어예요.', '', `<label class="f lsel">${I('globe')}<select aria-label="사이트 언어">${LANG4.map(x => `<option>${x}</option>`).join('')}</select>${I('chevron-down')}</label>`)
    + sec('화면 테마', '라이트 모드와 다크 모드 중에서 골라 주세요.', '', `<div class="seg" role="group" aria-label="화면 테마">${[['light', '라이트'], ['dark', '다크']].map(([v, t]) => `<button type="button" data-th="${v}" aria-pressed="${state.theme === v}">${t}</button>`).join('')}</div>`)
    + sec('기본 번역 언어', '새 작업을 시작할 때 미리 선택돼 있어요. 이 브라우저에만 저장돼요.', `<div class="chips">${['English', '日本語', '中文 (简体)'].map((t, n) => `<button type="button" class="chip" data-multi aria-pressed="${n < 2}">${t}</button>`).join('')}</div>`),
  privacy: () => sec('내 데이터 내려받기', '프로필, 프로젝트 원본과 완성 이미지, 번역 문구와 편집 설정, 생성한 이모티콘, 로그인·결제 기록을 ZIP 파일로 받아요.', `<div data-part="zip">${zip(0)}</div>`)
    + sec('정책 및 약관', '', `<ul class="al lk">${[['shield-check', '개인정보처리방침'], ['file-text', '서비스 이용약관']].map(([i, t]) => `<li><button type="button">${I(i)}<span>${t}</span>${I('chevron-right')}</button></li>`).join('')}</ul>`)
    + sec('계정 탈퇴', '저장된 모든 프로젝트와 이미지, 프로필 정보가 영구적으로 삭제되고 되돌릴 수 없어요.', '<button type="button" class="b dl0" data-ask="quit">계정 탈퇴</button>'),
}
const zip = on => on ? `<p role="status"><b>완성 이미지 만드는 중 (36/184)</b></p><div class="bar"><i style="width:20%"></i></div><p class="hint">이미지가 많으면 몇 분 걸릴 수 있어요. 다른 페이지로 이동해도 계속 받으니, 이 탭만 닫지 마세요.</p>`
  : `<div class="acts"><button type="button" class="b" data-as="zip:1">${I('download')}내 컴퓨터로 받기</button><button type="button" class="b">${I('mail')}이메일로 링크 받기</button></div><p class="hint">이메일로는 yu****@example.com에 24시간 동안 쓸 수 있는 링크를 보내요. 이메일로 받는 ZIP에는 완성 이미지가 빠져요.</p>`
const PARTS = { face: v => face(v === '1'), pass: passForm, logs: v => logs(v === '1'), zip: v => zip(v === '1') }

const account = () => `${appHeader()}<div class="jd ac"><h1>설정</h1><nav class="jn" aria-label="설정 목록">${Object.entries(ACS).map(([k, [t, i]]) => `<button type="button" data-ac="${k}" aria-pressed="${state.ac === k}">${I(i)}<span>${t}</span></button>`).join('')}</nav><div class="am"><h2 class="${state.ac === 'profile' ? 'sr' : ''}">${ACS[state.ac][0]}</h2>${AC[state.ac]()}</div></div>`

// 확인 창
const QUIT = [
  ['탈퇴 전에 내 데이터를 받아 두세요', `<p>탈퇴하면 프로젝트와 이미지가 모두 지워지고 되돌릴 수 없어요. 먼저 내 컴퓨터로 받아 두는 걸 권해요.</p><button type="button" class="b" data-got>${'{dl}'}내 컴퓨터로 받기</button><p class="hint">이메일 링크는 탈퇴하면 쓸 수 없어서 여기서는 내 컴퓨터로 받기만 할 수 있어요.</p>`, '<button type="button" class="b" data-quit="1" data-skip>받지 않고 계속</button><button type="button" class="b p" data-quit="1" data-next disabled>다음</button>'],
  ['계정 탈퇴', '<p>저장된 모든 프로젝트와 이미지가 함께 삭제되며, 되돌릴 수 없어요.</p><label class="ag"><input type="checkbox" data-ack><span>저장된 모든 프로젝트와 이미지, 프로필 정보가 영구적으로 삭제되며 복구할 수 없음을 확인했습니다.</span></label><label class="ag"><input type="checkbox" data-ack><span>탈퇴 후 같은 이메일/계정으로 다시 가입할 수는 있지만, 이전 데이터는 복구되지 않음을 확인했습니다.</span></label>{code}', '<button type="button" class="b" data-quit="0">이전</button><button type="button" class="b dz" data-shut data-end disabled>탈퇴하기</button>'],
]
const quit = n => { const [t, body, row] = QUIT[n]; return `<header><h2>${t}</h2><button type="button" class="ib" data-shut aria-label="닫기">${I('x')}</button></header>${body.replace('{dl}', I('download')).replace('{code}', code())}<div class="row">${row}</div>` }

// 이 화면에서만 쓰는 동작. 처리했으면 true를 돌려준다.
function accountClick(s, b, d) {
  if (b.textContent === '계정 설정' || 'ac' in d) { state.screen = 'account'; if (d.ac) state.ac = d.ac; history.replaceState(null, '', '#' + new URLSearchParams(state)); render(); document.querySelector(`[data-ac=${state.ac}]`).focus(); return true }
  if ('as' in d) { const [k, v] = d.as.split(':'), p = s.querySelector(`[data-part=${k}]`); p.innerHTML = PARTS[k](v); if (k === 'pass') { const t = s.querySelector('.as>header [data-as="pass:now"]'); t.hidden = v !== '0'; if (v === '0') t.focus() } (p.querySelector('input:not([disabled]),[data-send],[data-as]'))?.focus(); fit(); return true }
  if ('mails' in d) { const on = b.getAttribute('aria-checked') !== 'true'; b.setAttribute('aria-checked', on); s.querySelector('[data-part=mails]').innerHTML = mails(on); fit(); return true }
  if (b.matches('.sws .sw')) { b.setAttribute('aria-checked', b.getAttribute('aria-checked') !== 'true'); return true }
  if ('multi' in d) { b.setAttribute('aria-pressed', b.getAttribute('aria-pressed') !== 'true'); return true }
  if ('th' in d) { state.theme = d.th; history.replaceState(null, '', '#' + new URLSearchParams(state)); render(); document.querySelector(`[data-th=${d.th}]`).focus(); return true }
  if ('send' in d) { const x = b.closest('.fl'); x.querySelector('input').disabled = false; x.querySelector('[data-sent]').hidden = false; b.disabled = true; b.textContent = '60초 후 다시 보내기'; x.querySelector('input').focus(); return true }
  if ('got' in d) { const g = b.closest('.dlg'); b.innerHTML = I('check') + '받기 완료'; g.querySelector('[data-next]').disabled = false; g.querySelector('[data-skip]').hidden = true; return true }
  if ('quit' in d) { const g = b.closest('.dlg'); g.innerHTML = quit(+d.quit); g.querySelector('h2').tabIndex = -1; g.querySelector('h2').focus(); return true }
}
function accountInput(e) {
  const x = e.target
  if ('nick' in x.dataset) x.nextElementSibling.textContent = x.value.length + '/30'
  if ('code' in x.dataset) x.value = x.value.replace(/\D/g, '').slice(0, 6)
  const g = x.closest('.dlg'), end = g?.querySelector('[data-end]')
  if (end) end.disabled = ![...g.querySelectorAll('[data-ack]')].every(c => c.checked) || g.querySelector('[data-code]').value.length < 6
}

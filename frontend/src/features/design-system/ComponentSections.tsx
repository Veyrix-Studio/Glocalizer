import { useState, type ReactNode } from 'react'
import { Download, Loader2 } from 'lucide-react'
import AILocalizationBadge from '../../components/AILocalizationBadge'
import { AccountCard, CardLoadFailed, CardSkeleton } from '../../components/AccountCard'
import Button from '../../components/Button'
import LanguageSelect from '../../components/LanguageSelect'
import Logo from '../../components/Logo'
import Modal from '../../components/Modal'
import StateNotice from '../../components/StateNotice'
import { useToast } from '../../components/Toast'
import UploadSpecBadge from '../../components/UploadSpecBadge'
import WorkflowSteps from '../../components/WorkflowSteps'
import { qaCopy } from '../../i18n/qa'
import SeverityBadge, { VerdictBadge } from '../qa/SeverityBadge'
import { Measured, Section, Specimen } from './parts'
import { allInputs, cardStyles, componentFiles, importers, jsxUse, rawButtons, selectedStyles, sharedButtons, sharedInputs, switches } from './usage'

const BUTTON_VARIANTS = ['primary', 'secondary', 'outline', 'ghost', 'danger', 'naver'] as const
const BUTTON_SIZES = ['xs', 'sm', 'md', 'lg'] as const
const noop = () => {}

function from(path: string, name = path.split('/').at(-1)!) {
  return `${path}.tsx, ${jsxUse(name).total}번 사용`
}

function ButtonSpecimen() {
  return (
    <Specimen title="버튼" source={from('components/Button')} issue="xs, sm, md는 이름이 다르지만 높이가 모두 같고, 좌우 여백과 글자 크기만 다릅니다.">
      <div className="ds-stack">
        {BUTTON_VARIANTS.map(variant => (
          <div key={variant} className="ds-row">
            <span className="ds-row-label">{variant}</span>
            <Button variant={variant}>시작하기</Button>
            <Button variant={variant}><Download size={18} aria-hidden="true" />내려받기</Button>
            <Button variant={variant} disabled>비활성</Button>
          </div>
        ))}
        <div className="ds-row ds-row-end">
          {BUTTON_SIZES.map(size => <Measured key={size} label={size}><Button size={size}>시작하기</Button></Measured>)}
        </div>
      </div>
    </Specimen>
  )
}

function OverlaySpecimens() {
  const toast = useToast()
  const [open, setOpen] = useState(false)
  return (
    <>
      <Specimen title="모달" source={from('components/Modal')}>
        <Button variant="outline" onClick={() => setOpen(true)}>모달 열기</Button>
        {open && (
          <Modal onClose={() => setOpen(false)} labelledBy="ds-modal-title" closeLabel="닫기">
            <h2 id="ds-modal-title" className="text-lg font-extrabold">프로젝트를 삭제할까요?</h2>
            <p className="mt-2 text-sm leading-6 text-sub">견본이라 실제로 삭제되는 것은 없습니다.</p>
            <div className="mt-5 flex justify-end gap-2">
              <Button variant="outline" onClick={() => setOpen(false)}>취소</Button>
              <Button variant="danger" onClick={() => setOpen(false)}>삭제</Button>
            </div>
          </Modal>
        )}
      </Specimen>
      <Specimen title="토스트" source={`components/Toast.tsx, ${importers('Toast').length}개 파일에서 사용`}>
        <div className="ds-row">
          <Button variant="outline" onClick={() => toast('저장했어요.', 'success')}>성공 알림 띄우기</Button>
          <Button variant="outline" onClick={() => toast('파일을 불러오지 못했어요.')}>경고 알림 띄우기</Button>
        </div>
      </Specimen>
    </>
  )
}

export function ComponentSection() {
  const copy = qaCopy('ko')
  return (
    <Section id="components" title="공용 컴포넌트" intro="여러 화면이 함께 쓰는 부품입니다. 실제 파일을 불러와 그리므로, 컴포넌트를 고치면 여기서도 바로 바뀝니다.">
      <ButtonSpecimen />
      <OverlaySpecimens />
      <Specimen title="상태 안내" source={from('components/StateNotice')}>
        <div className="ds-stack">
          <StateNotice>번역할 이미지를 먼저 올려주세요.</StateNotice>
          <StateNotice error action={<Button variant="outline" size="sm">다시 시도</Button>}>로그인 상태를 확인하지 못했어요.</StateNotice>
        </div>
      </Specimen>
      <Specimen title="작업 단계" source={from('components/WorkflowSteps')}>
        <WorkflowSteps steps={['캐릭터 만들기', '구성 확인', '이미지 생성']} current={1} />
      </Specimen>
      <Specimen title="배지" source="AILocalizationBadge, UploadSpecBadge, SeverityBadge" issue="나란히 놓이는 배지인데 모서리, 여백, 테두리 색이 서로 다릅니다.">
        <div className="ds-row">
          <AILocalizationBadge />
          <UploadSpecBadge />
          <SeverityBadge severity="pass" copy={copy} />
          <SeverityBadge severity="review" copy={copy} />
          <SeverityBadge severity="fail" copy={copy} />
          <VerdictBadge verdict="pending" copy={copy} />
        </div>
      </Specimen>
      <Specimen title="입력창과 선택 상자" source={`experience.css의 .ui-input, ${sharedInputs.total}번 사용`}>
        <div className="ds-fields">
          <label>프로젝트 이름<input className="ui-input" placeholder="이름을 입력해주세요" /></label>
          <label>정렬<select className="ui-input" defaultValue="recent"><option value="recent">최근 작업순</option><option value="name">이름순</option></select></label>
        </div>
      </Specimen>
      <Specimen title="언어 선택" source={`${from('components/LanguageSelect')}. 여기서 바꾸면 사이트 언어도 바뀝니다.`}>
        <LanguageSelect />
      </Specimen>
      <Specimen title="설정 카드" source={from('components/AccountCard')} issue="이름은 설정 화면용이지만, 제목과 내용을 담는 공용 카드로는 유일합니다.">
        <div className="ds-columns">
          <AccountCard title="최근 로그인" description="불러오는 중일 때의 모습입니다."><CardSkeleton label="불러오는 중" /></AccountCard>
          <AccountCard title="결제 내역" description="불러오지 못했을 때의 모습입니다."><CardLoadFailed onRetry={noop} /></AccountCard>
        </div>
      </Specimen>
      <Specimen title="로고와 글자 링크" source="components/Logo.tsx, experience.css의 .ui-link">
        <div className="ds-row"><Logo /><Logo small /><a className="ui-link" href="#components">자세히 보기</a></div>
      </Specimen>
    </Section>
  )
}

/** 에디터 안에서만 적용되는 CSS(버튼 색, 모바일 최소 높이)가 견본에도 똑같이 걸리게 한다. */
function Context({ source, children }: { source: string; children: ReactNode }) {
  return <div className={source.startsWith('Editor') ? 'studio-editor' : undefined}>{children}</div>
}

const ON = 'border-brand bg-brand-soft text-brand-dark'

const CHIPS = [
  { source: 'QaBoardPage', base: 'inline-flex min-h-10 items-center gap-2 rounded-full border px-4 text-sm font-bold transition', on: 'border-brand bg-brand-soft text-ink', off: 'border-gray-200 text-sub hover:border-brand/50' },
  { source: 'DefaultTargetLanguages', base: 'flex min-h-11 items-center gap-2 rounded-full border-2 px-4 py-2 text-sm font-bold transition-colors', on: ON, off: 'border-line text-ink hover:border-gray-200' },
  { source: 'Generate, 만들기 방식', base: 'rounded-control border px-4 py-2 text-sm font-bold', on: ON, off: 'border-gray-200 text-sub' },
  { source: 'Generate, 문구 크기', base: 'rounded-control border-2 px-3 py-1.5 font-bold', on: ON, off: 'border-gray-200 text-sub' },
  { source: 'CaptionSuggest', base: 'flex shrink-0 items-center gap-2 rounded-lg border p-2 text-left text-xs font-bold', on: 'border-brand bg-brand-soft', off: 'border-gray-200 bg-white' },
  { source: 'Editor, 글자 굵기', base: 'h-9 rounded-control border-2 text-xs font-bold transition-colors ds-pad', on: ON, off: 'border-gray-100 bg-white text-sub hover:border-gray-200' },
  { source: 'Editor, 지우기 도구', base: 'h-10 rounded-control border-2 text-sm font-bold ds-pad', on: ON, off: 'border-gray-100 text-sub' },
]

function ChipSpecimen() {
  const [selected, setSelected] = useState(0)
  return (
    <Specimen
      title="선택 버튼"
      source={`border-brand bg-brand-soft 조합, ${selectedStyles.total}번, 파일 ${selectedStyles.files.length}개`}
      issue="하는 일은 모두 '여러 개 중 고르기'인데 모서리, 테두리 두께, 높이가 제각각입니다. 업로드 영역처럼 선택 버튼이 아닌 곳도 같은 색 조합을 씁니다."
    >
      <div className="ds-variants">
        {CHIPS.map(chip => (
          <Context key={chip.source} source={chip.source}><Measured label={chip.source}>
            <div className="ds-pair">
              {['선택', '미선택'].map((label, index) => (
                <button key={label} type="button" aria-pressed={selected === index} onClick={() => setSelected(index)} className={`${chip.base} ${selected === index ? chip.on : chip.off}`}>{label}</button>
              ))}
            </div>
          </Measured></Context>
        ))}
      </div>
    </Specimen>
  )
}

const RAW_BUTTONS = [
  { source: 'Button (공용)', className: '' },
  { source: 'Account, DeviceSessions', className: 'flex items-center gap-1.5 rounded-control bg-action px-5 py-2.5 text-sm font-bold text-white transition-opacity hover:opacity-90 disabled:opacity-60' },
  { source: 'DataExportCard', className: 'flex items-center gap-1.5 rounded-control bg-action px-4 py-2.5 text-sm font-bold text-white transition-opacity hover:opacity-90 disabled:opacity-60' },
  { source: 'Editor, 다시 저장', className: 'mt-2 rounded-control bg-brand px-3 py-1.5 text-xs font-extrabold text-white disabled:opacity-40' },
]
const RAW_OUTLINES = [
  { source: 'Button outline (공용)', className: '' },
  { source: 'Account, 취소', className: 'rounded-control border border-gray-200 px-5 py-2.5 text-sm font-bold text-ink transition-colors hover:bg-surface disabled:opacity-50' },
  { source: 'Account, 수정', className: 'shrink-0 rounded-control border border-gray-200 px-4 py-2 text-sm font-bold text-ink transition-colors hover:bg-surface' },
  { source: 'Editor, 전체 적용', className: 'min-h-11 w-full rounded-control border border-gray-200 px-3 py-2 text-sm font-bold disabled:opacity-40' },
  { source: 'JapaneseSpeech', className: 'flex min-h-11 items-center gap-2 rounded-control border border-gray-200 px-3 text-sm font-bold disabled:opacity-50' },
]

function RawButtonSpecimen() {
  const worst = rawButtons.files.slice(0, 5)
  return (
    <Specimen
      title="직접 만든 버튼"
      source={`<button> ${rawButtons.total}번, 공용 Button ${sharedButtons.total}번`}
      issue={<>같은 역할인데 높이와 누를 때 반응이 다릅니다. 많은 곳은 {worst.map(file => `${file.path.split('/').at(-1)!.replace('.tsx', '')} ${file.count}번`).join(', ')}입니다. 아이콘만 있는 버튼처럼 공용 Button이 아직 다루지 않는 모양도 포함한 수입니다.</>}
    >
      <div className="ds-stack">
        <div className="ds-variants">
          {RAW_BUTTONS.map(item => <Context key={item.source} source={item.source}><Measured label={item.source}>{item.className ? <button type="button" className={item.className}>저장하기</button> : <Button>저장하기</Button>}</Measured></Context>)}
        </div>
        <div className="ds-variants">
          {RAW_OUTLINES.map(item => <Context key={item.source} source={item.source}><Measured label={item.source}>{item.className ? <button type="button" className={item.className}>취소하기</button> : <Button variant="outline">취소하기</Button>}</Measured></Context>)}
        </div>
      </div>
    </Specimen>
  )
}

function CardSpecimen() {
  return (
    <Specimen title="카드" source={`테두리와 여백 조합 ${cardStyles.length}가지`} issue="테두리 색 4종은 눈으로 구분하기 어려울 만큼 비슷합니다. 코드에서 찾은 조합을 그대로 그린 것이라, 정리하면 견본 수도 줄어듭니다.">
      <ul className="ds-cards">
        {cardStyles.map(card => (
          <li key={card.value}>
            <div className={card.value}>카드 내용</div>
            <p><b>{card.value.replace('rounded-panel border ', '')}</b></p>
            <p>{card.count}번, {card.files.map(file => file.split('/').at(-1)!.replace('.tsx', '')).join(', ')}</p>
          </li>
        ))}
      </ul>
    </Specimen>
  )
}

function SwitchSpecimen() {
  const [on, setOn] = useState(true)
  const toggle = () => setOn(value => !value)
  return (
    <Specimen title="스위치" source={`role="switch", ${switches.total}곳`} issue="공용 컴포넌트가 없어 크기가 3가지입니다. Editor의 44px은 누를 수 있는 영역의 높이입니다. 다크 모드에서는 손잡이 색도 서로 달라집니다.">
      <div className="ds-variants">
        <Measured label="Account, 보안 메일">
          <button type="button" role="switch" aria-checked={on} aria-label="보안 메일 견본" onClick={toggle} className={`relative inline-flex h-8 w-14 shrink-0 items-center rounded-full transition-colors ${on ? 'bg-action' : 'bg-gray-200'}`}>
            <span className={`inline-block h-6 w-6 transform rounded-full bg-white shadow transition-transform ${on ? 'translate-x-7' : 'translate-x-1'}`} />
          </button>
        </Measured>
        <Measured label="Account, 테마">
          <button type="button" role="switch" aria-checked={on} aria-label="테마 견본" onClick={toggle} className={`relative inline-flex h-8 w-14 shrink-0 items-center rounded-full transition-colors ${on ? 'bg-action' : 'bg-gray-200'}`}>
            <span className={`inline-block h-6 w-6 transform rounded-full bg-[#ffffff] shadow transition-transform ${on ? 'translate-x-7' : 'translate-x-1'}`} />
          </button>
        </Measured>
        <Measured label="Account, 메일 종류">
          <button type="button" role="switch" aria-checked={on} aria-label="메일 종류 견본" onClick={toggle} className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full transition-colors ${on ? 'bg-action' : 'bg-gray-200'}`}>
            <span className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition-transform ${on ? 'translate-x-6' : 'translate-x-1'}`} />
          </button>
        </Measured>
        <div className="studio-editor">
          <Measured label="Editor">
            <button type="button" role="switch" aria-checked={on} aria-label="에디터 견본" onClick={toggle} className="flex h-11 w-11 items-center justify-center">
              <span aria-hidden="true" className={`flex h-6 w-11 items-center rounded-full p-0.5 transition-colors ${on ? 'justify-end bg-brand' : 'justify-start bg-gray-200'}`}><span className="h-5 w-5 rounded-full bg-white" /></span>
            </button>
          </Measured>
        </div>
      </div>
    </Specimen>
  )
}

const INPUTS = [
  { source: '.ui-input (공용)', className: 'ui-input' },
  { source: 'PersonaFields', className: 'w-full rounded-control border border-gray-200 px-4 py-3 text-[15px] font-medium text-ink outline-none transition-colors focus:border-brand' },
  { source: 'CaptionSuggest', className: 'w-full rounded-lg border border-gray-200 px-3 py-2 text-sm' },
  { source: 'Editor, 인식 문구', className: 'h-9 w-full rounded-control border border-gray-200 bg-white px-2 text-sm font-semibold outline-none focus:border-brand' },
  { source: 'Editor, 글꼴', className: 'h-11 w-full rounded-control border-2 border-gray-100 bg-white px-3 text-[15px] font-semibold outline-none focus:border-brand' },
]

function InputSpecimen() {
  return (
    <Specimen title="직접 만든 입력창" source={`입력 요소 ${allInputs.total}개 중 공용 .ui-input ${sharedInputs.total}개`} issue="눌러서 비교해 보세요. 어떤 입력창은 바깥 테두리가 생기고, 어떤 입력창은 테두리 색만 바뀝니다. 입력 요소 수에는 파일 선택, 체크박스, 슬라이더도 들어 있습니다.">
      <div className="ds-variants ds-variants-wide">
        {INPUTS.map(input => <Measured key={input.source} label={input.source}><input aria-label={`${input.source} 견본`} defaultValue="안녕하세요" className={input.className} /></Measured>)}
      </div>
    </Specimen>
  )
}

function LoadingSpecimen() {
  return (
    <Specimen title="불러오는 중" source="lucide 아이콘, index.css의 .sticker-shimmer와 .sticker-dot, 회색 자리 표시" issue="기다림을 나타내는 방식이 네 가지입니다. 어떤 상황에 무엇을 쓰는지 정해진 기준은 없습니다.">
      <div className="ds-variants">
        <figure className="ds-measured"><Loader2 className="h-6 w-6 animate-spin text-sub" aria-hidden="true" /><figcaption>회전 아이콘</figcaption></figure>
        <figure className="ds-measured"><div className="ds-loading sticker-shimmer bg-brand-soft" /><figcaption>빛이 지나가는 칸</figcaption></figure>
        <figure className="ds-measured"><div className="ds-loading animate-pulse bg-surface" /><figcaption>깜빡이는 칸</figcaption></figure>
        <figure className="ds-measured"><div className="ds-row">{[0, 1, 2].map(index => <span key={index} className="sticker-dot ds-dot" style={{ animationDelay: `${index * 0.15}s` }} />)}</div><figcaption>점 세 개</figcaption></figure>
      </div>
    </Specimen>
  )
}

export function PatternSection() {
  return (
    <Section id="patterns" title="복사된 패턴" intro="공용 컴포넌트가 없거나 쓰이지 않아 화면마다 따로 만든 모양입니다. 오른쪽 치수는 지금 화면에 그려진 실제 높이입니다.">
      <RawButtonSpecimen />
      <ChipSpecimen />
      <CardSpecimen />
      <SwitchSpecimen />
      <InputSpecimen />
      <LoadingSpecimen />
    </Section>
  )
}

const SHOWN = ['Button', 'Modal', 'Toast', 'StateNotice', 'WorkflowSteps', 'AILocalizationBadge', 'UploadSpecBadge', 'SeverityBadge', 'LanguageSelect', 'AccountCard', 'Logo']
const DESCRIPTION: Record<string, string> = {
  AccountMenu: '헤더의 프로필 메뉴와 의견 보내기',
  AccountSummaryCard: '만든 프로젝트 수와 마지막 작업 시각',
  AppErrorBoundary: '화면 오류가 났을 때의 안내 화면',
  AuthBackdrop: '로그인 화면 배경 그림',
  CreatorVoices: '랜딩의 창작자 후기',
  DataExportCard: '내 데이터 내려받기',
  DefaultTargetLanguages: '기본 번역 언어 고르기',
  DeviceSessions: '로그인된 기기 목록',
  EvidenceDrawer: 'QA 판정 근거',
  Footer: '사이트 하단',
  GoogleIcon: '구글 로고',
  Header: '사이트 상단',
  InstagramIcon: '인스타그램 로고',
  JapaneseMeaning: '일본어 문구 뜻 확인',
  JapaneseSpeech: '일본어 문구 듣기',
  KakaoIcon: '카카오 로고',
  LandingEnding: '랜딩 마지막 구역',
  LandingSceneMocks: '랜딩에 넣은 작업 화면 모형',
  LaunchPreview: '출시 화면 미리보기',
  LegalDocument: '약관과 개인정보처리방침 본문',
  LoginHistoryCard: '최근 로그인 기록',
  NavMenu: '헤더 메뉴',
  NaverIcon: '네이버 로고',
  NoticeBanner: '개발 기간 공지',
  OgqSamplePicker: 'OGQ 예시 이미지 고르기',
  OgqSpecChecker: 'OGQ 규격 검사',
  OgqStickerGallery: '랜딩의 스티커 모음',
  PaymentHistoryCard: '최근 결제 내역',
  PersonaFields: '캐릭터 말투 입력',
  PngPreview: '완성 이미지 미리보기',
  ProjectLibrary: '프로젝트 목록, 검색, 이름 변경',
  ProofPage: '성능 측정 결과 화면',
  QaBoardPage: 'QA 검사 화면',
  QaGrid: 'QA 이미지 목록',
  QaHistory: 'QA 재검사 기록',
  RollingText: '굴러 올라오는 제목 글자',
  SessionNotice: '로그인 확인 실패 안내',
  ShareSection: '서비스 공유하기',
  StickerThumbnail: '문구를 얹은 스티커 썸네일',
  VerificationCodeField: '이메일 인증번호 입력',
}

export function InventorySection() {
  const rest = componentFiles.filter(file => !SHOWN.includes(file.name))
  return (
    <Section id="inventory" title="화면 전용 컴포넌트" intro="로그인이나 작업 데이터가 필요하거나 한두 화면에서만 쓰는 부품입니다. 여기서는 목록만 보여줍니다.">
      <div className="ds-table-wrap" tabIndex={0} role="region" aria-label="화면 전용 컴포넌트 표">
        <table className="ds-table">
          <thead><tr><th scope="col">이름</th><th scope="col">하는 일</th><th scope="col">쓰는 곳</th></tr></thead>
          <tbody>
            {rest.map(file => {
              const users = importers(file.name)
              return <tr key={file.path}><th scope="row" title={file.path}>{file.name}</th><td>{DESCRIPTION[file.name] ?? ''}</td><td>{users.length > 0 ? users.join(', ') : <span className="ds-flag">쓰는 곳 없음</span>}</td></tr>
            })}
          </tbody>
        </table>
      </div>
    </Section>
  )
}

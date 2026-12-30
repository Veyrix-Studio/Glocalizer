import { useState } from 'react'
import { Bell, Download, Ellipsis } from 'lucide-react'
import AILocalizationBadge from '../../components/AILocalizationBadge'
import { AccountCard, CardLoadFailed, CardSkeleton } from '../../components/AccountCard'
import Button from '../../components/Button'
import { RangeRow, Segment, Toggle } from '../../components/editor/controls'
import LanguagePicker from '../../components/LanguagePicker'
import Logo from '../../components/Logo'
import Modal from '../../components/Modal'
import StateNotice from '../../components/StateNotice'
import { useToast } from '../../components/Toast'
import UploadSpecBadge from '../../components/UploadSpecBadge'
import WorkflowSteps from '../../components/WorkflowSteps'
import { qaCopy } from '../../i18n/qa'
import SeverityBadge, { VerdictBadge } from '../qa/SeverityBadge'
import { Measured, Section, Specimen } from './parts'
import { componentFiles, importers, jsxUse, sharedInputs } from './usage'

const BUTTON_VARIANTS = ['primary', 'secondary', 'outline', 'ghost', 'danger'] as const
const BUTTON_SIZES = ['xs', 'sm', 'md', 'lg'] as const
const noop = () => {}

function from(path: string, name = path.split('/').at(-1)!) {
  return `${path}.tsx, ${jsxUse(name).total}번 사용`
}

function ButtonSpecimen() {
  return (
    <Specimen title="버튼" source={from('components/Button')}>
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

function ControlSpecimens() {
  const [view, setView] = useState('auto')
  const [on, setOn] = useState(true)
  const [size, setSize] = useState(28)
  return (
    <>
      <Specimen title="하나만 고르기" source="components/editor/controls.tsx의 Segment">
        <Segment label="보기 방식 견본" value={view} onPick={setView} options={[['original', '원본'], ['auto', '자동'], ['edit', '편집']]} />
      </Specimen>
      <Specimen title="스위치와 슬라이더" source="components/editor/controls.tsx의 Toggle, RangeRow">
        <div className="ds-stack">
          <div className="ds-row">글자 테두리<Toggle label="글자 테두리 견본" on={on} onToggle={() => setOn(value => !value)} /></div>
          <RangeRow label="글자 크기" min={10} max={96} value={size} onBegin={noop} onLive={setSize} />
        </div>
      </Specimen>
      <Specimen title="아이콘 버튼과 진행 막대" source="styles/chrome.css의 .site-icon-button, styles/ui.css의 .ui-progress">
        <div className="ds-stack">
          <div className="ds-row">
            <button type="button" className="site-icon-button" aria-label="알림 견본"><Bell aria-hidden="true" /></button>
            <button type="button" className="site-icon-button" aria-label="메뉴 견본"><Ellipsis aria-hidden="true" /></button>
          </div>
          <span className="ui-progress"><i style={{ width: '40%' }} /></span>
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
      <Specimen title="배지" source="AILocalizationBadge, UploadSpecBadge, SeverityBadge">
        <div className="ds-row">
          <AILocalizationBadge />
          <UploadSpecBadge />
          <SeverityBadge severity="pass" copy={copy} />
          <SeverityBadge severity="review" copy={copy} />
          <SeverityBadge severity="fail" copy={copy} />
          <VerdictBadge verdict="pending" copy={copy} />
        </div>
      </Specimen>
      <Specimen title="입력창과 선택 상자" source={`styles/ui.css의 .ui-input, ${sharedInputs.total}번 사용`}>
        <div className="ds-fields">
          <label>프로젝트 이름<input className="ui-input" placeholder="이름을 입력해주세요" /></label>
          <label>정렬<select className="ui-input" defaultValue="recent"><option value="recent">최근 작업순</option><option value="name">이름순</option></select></label>
        </div>
      </Specimen>
      <ControlSpecimens />
      <Specimen title="언어 선택" source={`${from('components/LanguagePicker')}. 여기서 바꾸면 사이트 언어도 바뀝니다.`}>
        <LanguagePicker />
      </Specimen>
      <Specimen title="설정 카드" source={from('components/AccountCard')}>
        <div className="ds-columns">
          <AccountCard title="최근 로그인" description="불러오는 중일 때의 모습입니다."><CardSkeleton label="불러오는 중" /></AccountCard>
          <AccountCard title="결제 내역" description="불러오지 못했을 때의 모습입니다."><CardLoadFailed onRetry={noop} /></AccountCard>
        </div>
      </Specimen>
      <Specimen title="로고와 글자 링크" source="components/Logo.tsx, styles/ui.css의 .ui-link">
        <div className="ds-row"><Logo /><Logo small /><a className="ui-link" href="#components">자세히 보기</a></div>
      </Specimen>
    </Section>
  )
}

const SHOWN = ['Button', 'Modal', 'Toast', 'StateNotice', 'WorkflowSteps', 'AILocalizationBadge', 'UploadSpecBadge', 'SeverityBadge', 'LanguagePicker', 'AccountCard', 'Logo']
const DESCRIPTION: Record<string, string> = {
  AccountMenu: '헤더의 프로필 메뉴와 의견 보내기',
  AccountSummaryCard: '만든 프로젝트 수와 마지막 작업 시각',
  AppErrorBoundary: '화면 오류가 났을 때의 안내 화면',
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
  StickyCta: '랜딩 휴대폰 하단 버튼',
  HeroWindow: '랜딩 첫 화면의 앱 창 데모',
  WorkflowStack: '랜딩의 쌓이는 작업 과정',
  LegalDocument: '약관과 개인정보처리방침 본문',
  LoginHistoryCard: '최근 로그인 기록',
  NavMenu: '헤더 메뉴',
  NaverIcon: '네이버 로고',
  NoticeBanner: '공지·점검 배너',
  OgqSamplePicker: 'OGQ 예시 이미지 고르기',
  OgqSpecChecker: 'OGQ 규격 검사',
  OgqStickerGallery: '랜딩의 스티커 모음',
  PaymentHistoryCard: '최근 결제 내역',
  PersonaFields: '캐릭터 말투 입력',
  PngPreview: '완성 이미지 미리보기',
  ProjectGrid: '작업 카드, 열기, 이름 변경, 삭제',
  ProjectControls: '작업 검색, 정렬, 조건 초기화',
  ProjectLibrary: '보관함 목록',
  Notifications: '헤더의 알림 창',
  LoginMosaic: '로그인 옆 타일 햄스터',
  MiniFooter: '작은 바닥글',
  ProofPage: '성능 측정 결과 화면',
  QaBoardPage: 'QA 검사 화면',
  QaGrid: 'QA 이미지 목록',
  QaHistory: 'QA 재검사 기록',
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

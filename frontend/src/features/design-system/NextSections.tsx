import { useState, type ReactNode } from 'react'
import { Check, ChevronDown, Copy, Download, Ellipsis, Eye, Megaphone, Plus, Search, Trash2, TriangleAlert } from 'lucide-react'
import Button from '../../components/Button'
import helloEn from '../../assets/landing/hello-en.webp'
import helloJa from '../../assets/landing/hello-ja.webp'
import helloKo from '../../assets/landing/hello-ko.webp'
import { Section, Specimen } from './parts'

// 값은 next.css의 토큰과 같아야 한다. 견본의 색은 변수에서 읽고, 글자로 적은 값만 여기에 둔다.
const COLORS = [
  { name: '주요 버튼', variable: '--color-action', light: '#111111', dark: '#f4f4f4', use: '검정. 다크 모드에서는 흰색으로 뒤집힙니다.' },
  { name: '선택과 진행', variable: '--color-brand', light: '#22c55e', dark: '#22c55e', use: '선택 테두리, 진행 막대, 켜진 스위치' },
  { name: '완료', variable: '--color-brand-dark', light: '#15803d', dark: '#4ade80', use: '완료 글자와 아이콘' },
  { name: '확인 필요', variable: '--nx-warn', light: '#a34a07', dark: '#f5a45b', use: '경고 글자와 아이콘' },
  { name: '본문 글자', variable: '--color-ink', light: '#111111', dark: '#f4f4f4', use: '제목과 본문' },
  { name: '보조 글자', variable: '--color-sub', light: '#636363', dark: '#a6a6a6', use: '설명, 날짜' },
  { name: '테두리', variable: '--color-line', light: '#e5e5e5', dark: '#303030', use: '보조 버튼, 입력창, 구분선' },
  { name: '이모티콘 받침', variable: '--nx-mat', light: '#f4f4f4', dark: '#ececec', use: '다크 모드에서도 밝게 둡니다.' },
]

const TYPE = [
  { px: 40, weight: 700, use: '화면 제목. 휴대폰에서는 28px' },
  { px: 22, weight: 700, use: '구역 제목. 휴대폰에서는 20px' },
  { px: 16, weight: 600, use: '항목 이름, 고를 수 있는 문구' },
  { px: 15, weight: 550, use: '버튼, 메뉴' },
  { px: 14, weight: 400, use: '설명' },
  { px: 13, weight: 400, use: '가장 작은 글자' },
]

const RADII = [
  { px: 12, use: '작은 버튼, 메뉴 항목' },
  { px: 14, use: '버튼, 입력창' },
  { px: 20, use: '이모티콘 받침, 떠 있는 창' },
  { px: 99, use: '배지, 프로필' },
]

export function NextFoundation({ dark }: { dark: boolean }) {
  return (
    <>
      <Section id="next-color" title="색" intro="검정은 누르는 버튼에, 초록은 선택·진행·완료에만 씁니다. 그래서 화면에서 가장 화려한 것은 이모티콘 그림이 됩니다.">
        <ul className="nx-colors">
          {COLORS.map(color => (
            <li key={color.name}>
              <span style={{ background: `var(${color.variable})` }} />
              <b>{color.name}</b>
              <small>{dark ? color.dark : color.light}</small>
              <small>{color.use}</small>
            </li>
          ))}
        </ul>
      </Section>
      <Section id="next-type" title="글자" intro="여섯 가지 크기만 씁니다. 글꼴은 지금과 같은 Pretendard입니다.">
        <ul className="nx-type">
          {TYPE.map(type => (
            <li key={type.px}>
              <span style={{ fontSize: type.px, fontWeight: type.weight }}>이모티콘 문구를 현지 말로</span>
              <small>{type.px}px, 굵기 {type.weight}. {type.use}</small>
            </li>
          ))}
        </ul>
      </Section>
      <Section id="next-shape" title="모서리" intro="큰 상자일수록 더 둥글게 합니다. 그림자는 화면 위에 떠 있는 창에만 씁니다.">
        <ul className="ds-shapes">
          {RADII.map(radius => <li key={radius.px}><span style={{ borderRadius: radius.px }} /><b>{radius.px === 99 ? '완전히 둥글게' : `${radius.px}px`}</b><small>{radius.use}</small></li>)}
        </ul>
      </Section>
    </>
  )
}

/** 여러 개 중 하나를 고르는 묶음. 눌러 보는 견본이라 상태를 안에 둔다. */
function Pick({ className, items, label }: { className: string; items: string[]; label: string }) {
  const [on, setOn] = useState(0)
  return (
    <div className={className} role="group" aria-label={label}>
      {items.map((item, index) => <button key={item} type="button" aria-pressed={index === on} onClick={() => setOn(index)}>{item}</button>)}
    </div>
  )
}

const CAPTIONS = [
  { text: 'Hi there!', tone: '친근한 인사, 추천' },
  { text: 'Hey, you!', tone: '가볍고 장난스러운 말투' },
  { text: "What's good?", tone: '아주 편한 사이의 말투', risky: true },
]

function CaptionPick() {
  const [on, setOn] = useState(0)
  return (
    <div className="nx-options">
      {CAPTIONS.map((caption, index) => (
        <button key={caption.text} type="button" aria-pressed={index === on} onClick={() => setOn(index)}>
          <span><b>{caption.text}</b><small>{caption.tone}</small>{caption.risky && <small className="nx-warn"><TriangleAlert aria-hidden="true" />확인 필요</small>}</span>
          {index === on && <Check aria-hidden="true" />}
        </button>
      ))}
    </div>
  )
}

function Switch({ label }: { label: string }) {
  const [on, setOn] = useState(true)
  return <div className="nx-setting"><span>{label}</span><button type="button" role="switch" aria-checked={on} aria-label={label} onClick={() => setOn(value => !value)} className="nx-switch"><i /></button></div>
}

const FILES: { image: string; name: string; status: ReactNode; tone?: string; detail: string; day: string; progress?: number }[] = [
  { image: helloKo, name: '햄스터의 하루', status: '편집 중, 이미지 24개', detail: '현지화, 영어, 일본어', day: '12월 30일' },
  { image: helloJa, name: '일본어 인사 모음', status: <><TriangleAlert aria-hidden="true" />확인 필요, 이미지 16개</>, tone: 'nx-warn', detail: '현지화, 일본어', day: '12월 29일' },
  { image: helloEn, name: '지구 여행 햄스터', status: <><Check aria-hidden="true" />완료, 24/24</>, tone: 'nx-done', detail: '생성', day: '12월 27일' },
  { image: helloKo, name: '출근하는 햄스터', status: '생성 중, 6/24', detail: '생성', day: '12월 18일', progress: 25 },
]

export function NextParts() {
  return (
    <Section id="next-parts" title="새로 만들 부품" intro="지금은 화면마다 따로 만든 모양입니다. 각각 한 가지로 합칩니다. 아직 견본이고, 실제 화면에는 쓰이지 않습니다.">
      <Specimen title="아이콘 버튼" source="복사, 삭제처럼 뜻이 분명한 곳에만">
        <div className="ds-row">{[[Copy, '복사'], [Trash2, '삭제'], [Eye, '미리보기'], [Download, '다운로드'], [Ellipsis, '더 보기']].map(([Icon, label]) => {
          const Glyph = Icon as typeof Copy
          return <button key={label as string} type="button" className="nx-icon" aria-label={label as string} title={label as string}><Glyph aria-hidden="true" /></button>
        })}</div>
      </Specimen>
      <Specimen title="하나만 고르기" source="보기 방식, 언어, 굵기">
        <div className="ds-stack"><Pick className="nx-segment" label="보기 방식" items={['원본', '자동', '편집']} /><Pick className="nx-tabs" label="편집 도구" items={['번역', '폰트', '스타일']} /><Pick className="nx-chips" label="찾은 문구" items={['안녕!', '짠!', '고마워']} /></div>
      </Specimen>
      <Specimen title="번역 고르기" source="선택한 것만 초록 테두리와 체크로 표시"><CaptionPick /></Specimen>
      <Specimen title="입력창" source="글자 크기 16px. 아이폰에서 화면이 저절로 확대되지 않습니다.">
        <div className="ds-fields">
          <label>이메일<span className="nx-field"><input type="email" placeholder="name@example.com" /></span></label>
          <label>프로젝트 찾기<span className="nx-field"><Search aria-hidden="true" /><input placeholder="이름으로 찾기" /></span></label>
          <label>폰트<span className="nx-field"><select defaultValue="Pretendard"><option>Pretendard</option><option>배민 주아체</option></select><ChevronDown aria-hidden="true" /></span></label>
          <label>직접 쓰기<textarea className="nx-field" rows={2} placeholder="원하는 문구를 입력해 주세요" /></label>
        </div>
      </Specimen>
      <Specimen title="스위치와 슬라이더" source="지금 세 가지 크기를 하나로">
        <div className="ds-fields"><div><Switch label="보안 메일 받기" /><Switch label="글자 테두리" /></div><label className="nx-range">글자 크기<input type="range" min="10" max="96" defaultValue="28" /></label></div>
      </Specimen>
      <Specimen title="작업 카드" source="테두리 대신 그림 받침으로 구분">
        <ul className="nx-files">
          {FILES.map(file => (
            <li key={file.name}>
              <button type="button"><span className="nx-mat"><img src={file.image} alt="" />{file.progress && <span className="nx-bar"><i style={{ width: `${file.progress}%` }} /></span>}</span><b>{file.name}</b><small className={file.tone}>{file.status}</small><small>{file.detail}<span>{file.day}</span></small></button>
              <button type="button" className="nx-icon" aria-label={`${file.name} 작업 메뉴`}><Ellipsis aria-hidden="true" /></button>
            </li>
          ))}
        </ul>
      </Specimen>
      <Specimen title="알림과 메뉴" source="화면 위에 떠 있는 창">
        <div className="nx-floats">
          <div className="nx-float">
            <h4>알림</h4>
            <button type="button" className="nx-news"><span className="nx-mat"><img src={helloEn} alt="" /></span><span><b>지구 여행 햄스터</b><small className="nx-done">24개 모두 완료했어요</small></span><i><span className="sr-only">읽지 않음</span></i></button>
            <button type="button" className="nx-news"><span className="nx-mat"><img src={helloJa} alt="" /></span><span><b>일본어 인사 모음</b><small className="nx-warn">확인이 필요한 이미지가 있어요</small></span></button>
            <button type="button" className="nx-news"><span className="nx-mat"><Megaphone aria-hidden="true" /></span><span><b>중국어 번역이 더 자연스러워졌어요</b><small>업데이트 소식</small></span></button>
          </div>
          <div className="nx-float nx-menu">{['QA 검사 결과 보기', '이름 변경', '삭제'].map(item => <button key={item} type="button" className={item === '삭제' ? 'nx-danger' : undefined}>{item}</button>)}</div>
        </div>
      </Specimen>
      <Specimen title="비어 있을 때" source="다음에 할 일을 함께 알려줍니다."><div className="nx-empty"><b>아직 만든 작업이 없어요</b><p>이모티콘을 만들거나 가지고 있는 그림을 올려 보세요.</p><Button><Plus size={18} aria-hidden="true" />이모티콘 생성</Button></div></Specimen>
    </Section>
  )
}

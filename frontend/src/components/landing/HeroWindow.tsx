import { Archive, Check, Globe2, MessageSquareText, Pause, Play, ShieldCheck, SmilePlus } from 'lucide-react'
import { useCallback, useEffect, useRef, useState } from 'react'
import helloEn from '../../assets/landing/hello-en.webp'
import helloJa from '../../assets/landing/hello-ja.webp'
import helloKo from '../../assets/landing/hello-ko.webp'
import heroBlank from '../../assets/landing/hero-blank.webp'
import type { landingCopy, LandingFeature } from '../../i18n/landing'
import '../../landing-window.css'

const NAV: { id: LandingFeature; icon: typeof Globe2 }[] = [
  { id: 'create', icon: SmilePlus },
  { id: 'caption', icon: MessageSquareText },
  { id: 'localize', icon: Globe2 },
  { id: 'review', icon: ShieldCheck },
]

// 예시 문구는 어느 언어로 봐도 같다. 서비스가 한국어 문구를 다른 언어로 바꾸기 때문이다.
const CAPTIONS = ['안녕!', '반가워!', '나 왔어!']
const ENGLISH = ['Hi there!', 'Hey, you!', 'Hello!']
const JAPANESE = ['こんにちは！', 'やっほー！', 'どうも！']

type Step = {
  feature: LandingFeature
  view: 'home' | 'work' | 'done'
  /** 이 장면이 보이는 시간 */
  ms: number
  /** 커서가 가서 누르는 곳. 누르면 장면의 결과(applied)가 나온다. */
  press?: 'make' | 'option' | 'language'
  type?: boolean
  waiting?: boolean
  /** 그림만 크게 보이고 선택지는 없다. */
  solo?: boolean
  before?: { options: string[]; language?: 'en' | 'ja'; text: string; chosen?: boolean }
  after?: { options: string[]; language?: 'en' | 'ja'; text: string }
}

const STEPS: Step[] = [
  { feature: 'create', view: 'home', ms: 1100 },
  { feature: 'create', view: 'home', ms: 3400, type: true, press: 'make' },
  { feature: 'create', view: 'work', ms: 1500, waiting: true, solo: true },
  { feature: 'create', view: 'work', ms: 1300, solo: true },
  { feature: 'caption', view: 'work', ms: 2400, press: 'option', before: { options: CAPTIONS, text: '' }, after: { options: CAPTIONS, text: CAPTIONS[0] } },
  { feature: 'localize', view: 'work', ms: 2400, press: 'option', before: { options: ENGLISH, language: 'en', text: CAPTIONS[0] }, after: { options: ENGLISH, language: 'en', text: ENGLISH[0] } },
  { feature: 'localize', view: 'work', ms: 2400, press: 'language', before: { options: ENGLISH, language: 'en', text: ENGLISH[0], chosen: true }, after: { options: JAPANESE, language: 'ja', text: JAPANESE[0] } },
  { feature: 'review', view: 'work', ms: 2600 },
  { feature: 'review', view: 'done', ms: 3600 },
]
/** 동작 줄이기에서 멈춰 보여 줄 장면: 번역을 고른 모습 */
const STILL_STEP = 5
const TYPE_MS = 1700

const isLong = (text: string) => [...text].length > 5 && /[ぁ-ヿ]/.test(text)

/** 랜딩 첫 화면의 제품 데모. 영상 대신 화면 조각을 움직여서 네 언어와 모든 폭에서 또렷하다.
 *  그림으로 된 데모라 스크린 리더에는 기능 단추와 멈춤 단추만 읽힌다. */
export default function HeroWindow({ copy, reduceMotion, onFeature }: {
  copy: (typeof landingCopy)['ko']['demo']
  reduceMotion: boolean
  onFeature: (feature: LandingFeature) => void
}) {
  const [index, setIndex] = useState(0)
  const [applied, setApplied] = useState(false)
  const [typed, setTyped] = useState('')
  const [wantsPlay, setWantsPlay] = useState(true)
  const [onScreen, setOnScreen] = useState(true)
  const [cursor, setCursor] = useState<{ x: number; y: number; seen: boolean; down: boolean }>({ x: 0, y: 0, seen: false, down: false })
  const rootRef = useRef<HTMLDivElement>(null)
  const playing = wantsPlay && !reduceMotion
  const running = playing && onScreen
  const step = STEPS[index]

  useEffect(() => { if (reduceMotion) { setIndex(STILL_STEP); setApplied(true) } }, [reduceMotion])
  useEffect(() => { onFeature(step.feature) }, [step.feature, onFeature])

  // 화면 밖이거나 다른 탭을 보는 동안에는 멈춘다.
  useEffect(() => {
    const root = rootRef.current
    if (!root) return
    let visible = true
    const sync = () => setOnScreen(visible && !document.hidden)
    const observer = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; sync() })
    observer.observe(root)
    document.addEventListener('visibilitychange', sync)
    return () => { observer.disconnect(); document.removeEventListener('visibilitychange', sync) }
  }, [])

  useEffect(() => {
    if (!running) return
    const timers: number[] = []
    const later = (ms: number, run: () => void) => { timers.push(window.setTimeout(run, ms)) }
    const { type, press, ms } = STEPS[index]
    setApplied(false)
    setTyped('')
    const letters = [...copy.say]
    if (type) letters.forEach((_, count) => later((TYPE_MS / letters.length) * (count + 1), () => setTyped(letters.slice(0, count + 1).join(''))))
    if (press) {
      // 커서는 창 가운데 아래에서 나타난다.
      const frame = rootRef.current
      if (frame) setCursor(current => current.seen ? current : { ...current, x: frame.offsetWidth * .6, y: frame.offsetHeight * .8 })
      const start = type ? TYPE_MS + 250 : 350
      later(start, () => {
        const root = rootRef.current, target = root?.querySelector(`[data-press="${press}"]`)
        if (!root || !target) return
        const frame = root.getBoundingClientRect(), box = target.getBoundingClientRect()
        setCursor({ x: box.left - frame.left + box.width * .6, y: box.top - frame.top + box.height * .55, seen: true, down: false })
      })
      later(start + 640, () => { setCursor(current => ({ ...current, down: true })); setApplied(true) })
      later(start + 820, () => setCursor(current => ({ ...current, down: false })))
    } else setCursor(current => ({ ...current, seen: false }))
    later(ms, () => setIndex(current => (current + 1) % STEPS.length))
    return () => timers.forEach(clearTimeout)
  }, [index, running, copy.say])

  const jump = useCallback((feature: LandingFeature) => {
    const next = STEPS.findIndex(item => item.feature === feature)
    // 재생 중에 지금 장면을 다시 누르면 그대로 둔다. 타이머는 다시 시작하지 않아 결과만 사라지게 된다.
    if (playing && next === index) return
    setIndex(next)
    setTyped('')
    // 멈춘 상태에서는 고른 결과가 바로 보여야 한다.
    setApplied(!playing)
    if (!playing) setCursor(current => ({ ...current, seen: false }))
  }, [playing, index])

  const choice = (applied ? step.after : step.before) ?? step.after
  const text = step.feature === 'review' ? JAPANESE[0] : choice?.text ?? ''
  const chosen = applied || Boolean(step.before?.chosen)
  const showsText = step.view === 'work' && !step.solo
  const hellos = [[helloKo, copy.languages.ko], [helloEn, copy.languages.en], [helloJa, copy.languages.ja]] as const

  return (
    <div ref={rootRef} className="hero-window" data-view={step.view} data-waiting={Boolean(step.waiting)} data-solo={Boolean(step.solo)} data-started={index > 1} data-finished={step.view === 'done'}>
      <div className="hero-window-side">
        <div className="hero-window-logo" aria-hidden="true"><img src="/favicon.png" alt="" width={24} height={24} />Glocalizer</div>
        <div className="hero-window-nav" role="group" aria-label={copy.navLabel}>
          {NAV.map(({ id, icon: Icon }) => (
            <button key={id} type="button" aria-pressed={step.feature === id} aria-label={copy.nav[id]} title={copy.nav[id]} onClick={() => jump(id)}><Icon aria-hidden="true" /><span>{copy.nav[id]}</span></button>
          ))}
        </div>
        <div className="hero-window-works" aria-hidden="true">
          <small>{copy.works}</small>
          <p className="hero-window-new"><span>{copy.titles.work}</span>{step.view === 'done' ? <Check /> : <i className="hero-window-spin" />}</p>
          {copy.recent.slice(1).map(([name]) => <p key={name}><span>{name}</span></p>)}
          <p className="hero-window-archive"><Archive /><span>{copy.archive}</span></p>
        </div>
      </div>

      <div className="hero-window-main">
        <div className="hero-window-bar">
          <b aria-hidden="true">{copy.titles[step.view]}</b>
          {!reduceMotion && <button type="button" aria-label={playing ? copy.pause : copy.play} onClick={() => setWantsPlay(value => !value)}>{playing ? <Pause aria-hidden="true" /> : <Play aria-hidden="true" />}</button>}
        </div>

        <div className="hero-window-home" aria-hidden="true">
          <p className="hero-window-question">{copy.question}</p>
          <div className="hero-window-input"><span data-empty={!typed}>{typed || copy.placeholder}</span><b data-press="make">{copy.make}</b></div>
          <div className="hero-window-recent">
            {copy.recent.map(([name, status], order) => (
              <div key={name}><b>{name}</b><small data-tone={['done', 'plain', 'warn'][order]}>{status}</small><span className="hero-window-mat"><img src={hellos[order][0]} alt="" /></span></div>
            ))}
          </div>
        </div>

        <div className="hero-window-work" aria-hidden="true">
          <div className="hero-window-canvas">
            <div className="hero-window-art">
              <img src={heroBlank} alt="" />
              {showsText && <span className="hero-window-text" data-selected={Boolean(choice)} data-long={isLong(text)}>{text}<u /><u /><u /><u /></span>}
            </div>
            <span className="hero-window-drawing"><i className="hero-window-spin" />{copy.drawing}</span>
          </div>
          <div className="hero-window-pane">
            {choice && <>
              <small>{choice.language ? copy.translationHeading : copy.captionHeading}</small>
              {choice.language && <div className="hero-window-languages">{(['en', 'ja'] as const).map(code => <span key={code} data-press={code === 'ja' ? 'language' : undefined} data-on={code === choice.language}>{copy.languages[code]}</span>)}</div>}
              {choice.options.map((option, order) => <div key={order} className="hero-window-option" data-press={order === 0 ? 'option' : undefined} data-on={chosen && order === 0}>{option}{chosen && order === 0 && <Check />}</div>)}
            </>}
            {step.feature === 'review' && <>
              <small>{copy.specHeading}</small>
              {copy.specs.map(([label, value]) => <div key={label} className="hero-window-spec"><Check /><b>{label}</b><em>{value}</em></div>)}
            </>}
          </div>
        </div>

        <div className="hero-window-done" aria-hidden="true">
          {hellos.map(([src, language]) => <div key={language}><span className="hero-window-mat"><img src={src} alt="" /></span><b>{language}</b><small><Check />{copy.passed}</small></div>)}
        </div>
      </div>

      <svg className="hero-window-cursor" viewBox="0 0 24 24" aria-hidden="true" data-seen={cursor.seen && !reduceMotion} data-down={cursor.down} style={{ transform: `translate(${cursor.x}px, ${cursor.y}px)` }}><path d="M5 3l14 8-6.2 1.6L9.6 18z" /></svg>
    </div>
  )
}

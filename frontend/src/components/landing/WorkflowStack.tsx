import { ArrowRight, Pause, Play } from 'lucide-react'
import { useCallback, useEffect, useRef, useState, type CSSProperties } from 'react'
import { Link } from 'react-router-dom'
import checkMp4 from '../../assets/LandingAssets/Check.mp4'
import checkPoster from '../../assets/LandingAssets/Check-poster.jpg'
import checkWebm from '../../assets/LandingAssets/Check.webm'
import genMp4 from '../../assets/LandingAssets/Gen.mp4'
import genPoster from '../../assets/LandingAssets/Gen-poster.jpg'
import genWebm from '../../assets/LandingAssets/Gen.webm'
import localMp4 from '../../assets/LandingAssets/Local.mp4'
import localPoster from '../../assets/LandingAssets/Local-poster.jpg'
import localWebm from '../../assets/LandingAssets/Local.webm'
import heroBlank from '../../assets/landing/hero-blank.webp'
import type { landingCopy, LandingFeature } from '../../i18n/landing'
import '../../landing-flow.css'

const STEPS: { id: LandingFeature; route: string; video?: { webm: string; mp4: string; poster: string } }[] = [
  { id: 'create', route: '/generate', video: { webm: genWebm, mp4: genMp4, poster: genPoster } },
  { id: 'localize', route: '/localize', video: { webm: localWebm, mp4: localMp4, poster: localPoster } },
  { id: 'caption', route: '/caption-suggest' },
  { id: 'review', route: '/review', video: { webm: checkWebm, mp4: checkMp4, poster: checkPoster } },
]
const SUGGESTIONS = ['안녕!', '반가워!', '나 왔어!']
const WIDE = '(min-width: 1001px)'

/** 문구 추천은 원래 영상이 없어, 다른 영상과 같은 정사각형 그림으로 맞춘다. */
function SuggestionArt({ playing }: { playing: boolean }) {
  const [picked, setPicked] = useState(0)
  useEffect(() => {
    if (!playing) { setPicked(0); return }
    const timers = [1, 2, 0].map((next, order) => window.setTimeout(() => setPicked(next), 1500 * (order + 1)))
    return () => timers.forEach(clearTimeout)
  }, [playing])
  return (
    <div className="landing-flow-suggest">
      <div className="landing-flow-sticker"><img src={heroBlank} alt="" loading="lazy" decoding="async" /><span>{SUGGESTIONS[picked]}</span></div>
      <div className="landing-flow-options">{SUGGESTIONS.map((text, order) => <span key={text} data-on={order === picked}>{text}</span>)}</div>
    </div>
  )
}

function StepVideo({ video, playing, still }: { video: { webm: string; mp4: string; poster: string }; playing: boolean; still: boolean }) {
  const ref = useRef<HTMLVideoElement>(null)
  useEffect(() => {
    const element = ref.current
    if (!element) return
    const sync = () => {
      if (playing && !document.hidden) void element.play().catch(() => { /* 자동 재생이 막히면 첫 그림이 그대로 보인다. */ })
      else element.pause()
    }
    sync()
    document.addEventListener('visibilitychange', sync)
    return () => document.removeEventListener('visibilitychange', sync)
  }, [playing])
  if (still) return <img src={video.poster} alt="" width={720} height={720} loading="lazy" decoding="async" />
  return <video ref={ref} poster={video.poster} width={720} height={720} muted loop playsInline preload="none"><source src={video.webm} type="video/webm" /><source src={video.mp4} type="video/mp4" /></video>
}

/** 스크롤하면 다음 카드가 앞 카드 위로 올라와 쌓인다. 고정은 CSS(position: sticky)가 하고,
 *  여기서는 뒤로 간 카드의 크기와 지금 보이는 설명만 바꾼다. */
export default function WorkflowStack({ copy, reduceMotion }: { copy: (typeof landingCopy)['ko']; reduceMotion: boolean }) {
  const [active, setActive] = useState(0)
  const [inView, setInView] = useState(false)
  const [paused, setPaused] = useState(false)
  // 화면이 카드보다 낮으면 쌓지 않고 이어서 보여 준다.
  const [flat, setFlat] = useState(false)
  const rootRef = useRef<HTMLElement>(null)
  const screenRef = useRef<HTMLElement>(null)
  const still = reduceMotion || flat

  const boxes = useCallback(() => {
    const root = rootRef.current
    if (!root) return []
    return [...root.querySelectorAll<HTMLElement>(window.matchMedia(WIDE).matches ? '.landing-flow-card' : '.landing-flow-list > article')]
  }, [])

  useEffect(() => {
    const root = rootRef.current
    if (!root) return
    let frame = 0
    const place = () => {
      frame = 0
      const wide = window.matchMedia(WIDE).matches
      const items = boxes()
      const header = document.querySelector('.site-header')?.getBoundingClientRect().height ?? 72
      const height = (wide ? parseFloat(getComputedStyle(root).getPropertyValue('--flow-full')) : items[0]?.offsetHeight) || 0
      // 휴대폰에서는 하단 버튼이 가리는 만큼 뺀다. 버튼 위의 옅어지는 부분은 겹쳐도 글이 읽힌다.
      const bar = document.querySelector<HTMLElement>('[data-sticky-cta] a')
      const covered = bar?.offsetParent ? bar.offsetParent.clientHeight - bar.offsetTop + 8 : 0
      // 휴대폰 주소창이 접혀도 배치가 바뀌지 않게, 주소창이 있을 때의 화면 높이로 잰다.
      const screen = screenRef.current?.offsetHeight || window.innerHeight
      const room = screen - header - covered
      const spare = (room - height) / 2
      const top = header + (wide ? Math.max(24, spare) : Math.min(76, Math.max(12, spare)))
      root.style.setProperty('--flow-top', `${Math.round(top)}px`)
      const tooTall = height > room - 24
      setFlat(tooTall)
      if (reduceMotion) return
      const cards = [...root.querySelectorAll<HTMLElement>('.landing-flow-card')]
      if (tooTall) {
        cards.forEach(card => card.style.setProperty('--depth', '0'))
        const middle = window.innerHeight / 2
        const distance = (item: HTMLElement) => { const box = item.getBoundingClientRect(); return Math.abs(box.top + box.height / 2 - middle) }
        setActive(items.reduce((best, item, order) => distance(item) < distance(items[best]) ? order : best, 0))
        return
      }
      // 다음 카드가 앞 카드를 얼마나 덮었는지 0에서 1로 센다.
      const over = items.map((item, order) => order === 0 ? 1 : Math.min(1, Math.max(0, 1 - (item.getBoundingClientRect().top - top - (wide ? 0 : 10) * order) / height)))
      cards.forEach((card, order) => card.style.setProperty('--depth', over.slice(order + 1).reduce((sum, value) => sum + value, 0).toFixed(3)))
      setActive(over.reduce((last, value, order) => value > .55 ? order : last, 0))
    }
    const request = () => { if (!frame) frame = requestAnimationFrame(place) }
    place()
    const visibility = new IntersectionObserver(([entry]) => setInView(entry.isIntersecting), { rootMargin: '200px 0px' })
    const size = new ResizeObserver(request)
    visibility.observe(root)
    size.observe(root)
    window.addEventListener('scroll', request, { passive: true })
    window.addEventListener('resize', request)
    return () => {
      cancelAnimationFrame(frame)
      visibility.disconnect()
      size.disconnect()
      window.removeEventListener('scroll', request)
      window.removeEventListener('resize', request)
    }
  }, [boxes, reduceMotion])

  const show = (index: number, instant = false) => {
    const root = rootRef.current, items = boxes(), list = root?.querySelector('.landing-flow-list')
    if (!root || !list || !items.length) return
    const top = parseFloat(root.style.getPropertyValue('--flow-top'))
    const gap = parseFloat(getComputedStyle(root).getPropertyValue('--flow-gap'))
    window.scrollTo({ top: list.getBoundingClientRect().top + window.scrollY - top + index * (items[0].offsetHeight + gap), behavior: instant || reduceMotion ? 'auto' : 'smooth' })
  }

  return (
    <section ref={rootRef} id="landing-flow" className="landing-section landing-flow" data-still={still} aria-labelledby="landing-flow-title">
      <i ref={screenRef} className="landing-flow-screen" aria-hidden="true" />
      <div className="landing-heading">
        <h2 id="landing-flow-title">{copy.workflowTitle}</h2>
        <p>{copy.workflowDescription}</p>
        <div className="landing-flow-nav" role="group" aria-label={copy.workflowNavLabel}>
          {STEPS.map(({ id }, index) => <button key={id} type="button" aria-pressed={active === index} onClick={() => show(index)}>{copy.scenes[id].title}</button>)}
        </div>
      </div>
      <div className="landing-flow-list">
        {STEPS.map(({ id, route, video }, index) => {
          const scene = copy.scenes[id]
          const playing = inView && active === index && !reduceMotion && !paused
          return (
            <article key={id} data-active={active === index} style={{ '--flow-index': index } as CSSProperties}>
              <div className="landing-flow-card">
                <div aria-hidden="true">{video ? <StepVideo video={video} playing={playing} still={reduceMotion} /> : <SuggestionArt playing={playing} />}</div>
                {/* 반복 재생하는 영상은 직접 멈출 수 있어야 한다. 가려진 카드의 단추는 숨긴다. */}
                {video && !reduceMotion && <button type="button" className="landing-flow-pause" hidden={active !== index} aria-label={paused ? copy.workflowPlay : copy.workflowPause} onClick={() => setPaused(value => !value)}>{paused ? <Play aria-hidden="true" /> : <Pause aria-hidden="true" />}</button>}
              </div>
              <div className="landing-flow-text">
                <h3>{scene.title}</h3>
                <p>{scene.description}</p>
                {/* 키보드로 옮겨 오면 그 단계 카드를 앞으로 가져온다. */}
                <Link to={route} onFocus={event => { if (!still && active !== index && event.currentTarget.matches(':focus-visible')) show(index, true) }}>{scene.linkLabel}<ArrowRight aria-hidden="true" /></Link>
              </div>
            </article>
          )
        })}
      </div>
    </section>
  )
}

import { Pause, Play } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import hamster from '../assets/login/hamster.webp'
import { loginCopy } from '../i18n/login'
import { useSiteLang } from '../i18n/LanguageContext'
import { createMosaic, GREETINGS, type Mosaic } from '../lib/loginMosaic'

const LANG_ORDER = ['ko', 'en', 'ja', 'zh']
const FONT_WAIT_MS = 2500

/** 로그인 옆의 타일 햄스터. 5초 넘게 움직이므로 멈춤 버튼을 둔다. */
export default function LoginMosaic() {
  const { lang } = useSiteLang()
  const t = loginCopy(lang)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const mosaic = useRef<Mosaic | null>(null)
  const [playing, setPlaying] = useState(() => !matchMedia('(prefers-reduced-motion: reduce)').matches)
  const playingRef = useRef(playing)
  const onScreen = useRef(true)
  const firstLang = useRef(lang)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    let active = true
    let timer = 0
    const image = new Image()
    const font = getComputedStyle(canvas).fontFamily
    // 글꼴은 글자별로 나뉘어 내려온다. 인사말에 쓰는 글자를 직접 불러야 그림에 들어간다.
    const fonts = Promise.race([
      Promise.all(GREETINGS.map(text => document.fonts.load(`800 40px ${font}`, text))).catch(() => undefined),
      new Promise(resolve => { window.setTimeout(resolve, FONT_WAIT_MS) }),
    ])
    const resize = new ResizeObserver(() => {
      window.clearTimeout(timer)
      timer = window.setTimeout(() => mosaic.current?.resize(), 120)
    })
    const visible = new IntersectionObserver(([entry]) => {
      onScreen.current = entry.isIntersecting
      if (entry.isIntersecting && playingRef.current) mosaic.current?.play()
      else mosaic.current?.pause()
    })
    image.src = hamster
    void Promise.all([image.decode(), fonts]).then(() => {
      if (!active) return
      mosaic.current = createMosaic(canvas, image, { first: Math.max(0, LANG_ORDER.indexOf(firstLang.current)), still: !playingRef.current, font })
      mosaic.current?.resize()
      if (playingRef.current && onScreen.current) mosaic.current?.play()
      resize.observe(canvas)
      visible.observe(canvas)
    }).catch(() => undefined) // 그림을 못 받아도 로그인은 그대로 쓸 수 있다.
    return () => {
      active = false
      window.clearTimeout(timer)
      resize.disconnect()
      visible.disconnect()
      mosaic.current?.destroy()
      mosaic.current = null
    }
  }, [])

  const toggle = () => {
    const next = !playing
    playingRef.current = next
    setPlaying(next)
    if (next) mosaic.current?.play()
    else mosaic.current?.pause()
  }

  return (
    <div className="login-mosaic">
      <canvas ref={canvasRef} role="img" aria-label={t.loginArtLabel} />
      <button type="button" aria-label={playing ? t.loginArtPause : t.loginArtPlay} onClick={toggle}>
        {playing ? <Pause aria-hidden="true" /> : <Play aria-hidden="true" />}
      </button>
    </div>
  )
}

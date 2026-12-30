import { useCallback, useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import Button from '../components/Button'
import CreatorVoices from '../components/CreatorVoices'
import Footer from '../components/Footer'
import HeroWindow from '../components/landing/HeroWindow'
import StickyCta from '../components/landing/StickyCta'
import WorkflowStack from '../components/landing/WorkflowStack'
import LandingEnding from '../components/LandingEnding'
import OgqStickerGallery from '../components/OgqStickerGallery'
import { useSiteLang } from '../i18n/LanguageContext'
import { landingCopy, type LandingFeature } from '../i18n/landing'
import '../landing.css'

const FEATURES: LandingFeature[] = ['create', 'caption', 'localize', 'review']
const REDUCED_MOTION = '(prefers-reduced-motion: reduce)'

export default function LandingRemake() {
  const navigate = useNavigate()
  const { lang, t } = useSiteLang()
  const copy = landingCopy[lang]
  const heroCtaRef = useRef<HTMLButtonElement>(null)
  const endingCtaRef = useRef<HTMLAnchorElement>(null)
  const [feature, setFeature] = useState<LandingFeature>('create')
  const [reduceMotion, setReduceMotion] = useState(false)
  // 맨 위에서만 헤더가 첫 화면 배경 위에 비친다.
  const [atTop, setAtTop] = useState(true)

  useEffect(() => {
    const media = window.matchMedia(REDUCED_MOTION)
    const update = () => setReduceMotion(media.matches)
    update()
    media.addEventListener('change', update)
    return () => media.removeEventListener('change', update)
  }, [])

  useEffect(() => {
    const update = () => setAtTop(window.scrollY < 8)
    update()
    window.addEventListener('scroll', update, { passive: true })
    return () => window.removeEventListener('scroll', update)
  }, [])

  const showFlow = () => document.getElementById('landing-flow')?.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth' })
  const onFeature = useCallback((next: LandingFeature) => setFeature(next), [])

  return (
    <div className="landing-page" data-lang={lang}>
      <main id="main-content" tabIndex={-1}>
        <section className="landing-hero" data-at-top={atTop}>
          <div className="landing-hero-inner">
            <h1>
              <span className="sr-only">Glocalizer: {t.heroLine1} {t.heroLine2}</span>
              {/* 네 제목을 같은 칸에 겹쳐 두어, 데모에 맞춰 바뀌어도 아래 내용이 움직이지 않는다. */}
              {FEATURES.map(id => <span key={id} className="landing-hero-title" data-on={feature === id} aria-hidden="true"><span>{copy.headline[id].noun}</span><span>{copy.headline[id].verb}</span></span>)}
            </h1>
            <p>{copy.heroDescription}</p>
            <div className="landing-hero-actions">
              <Button ref={heroCtaRef} size="lg" onClick={() => navigate('/dashboard')}>{copy.heroCta}</Button>
              <button type="button" className="landing-hero-more" onClick={showFlow}>{copy.scrollLabel}</button>
            </div>
          </div>
          <div className="landing-hero-window"><HeroWindow copy={copy.demo} reduceMotion={reduceMotion} onFeature={onFeature} /></div>
        </section>

        <WorkflowStack copy={copy} reduceMotion={reduceMotion} />
        <CreatorVoices />
        <OgqStickerGallery />
        <LandingEnding ctaRef={endingCtaRef} />
      </main>
      <Footer />
      <StickyCta heroRef={heroCtaRef} endingRef={endingCtaRef} label={copy.heroCta} />
    </div>
  )
}

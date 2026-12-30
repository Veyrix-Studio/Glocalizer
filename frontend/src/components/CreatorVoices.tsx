import { Check, ChevronLeft, ChevronRight } from 'lucide-react'
import { useCallback, useEffect, useRef, useState } from 'react'
import { CREATOR_FEEDBACK } from '../data/creatorFeedback'
import { useSiteLang } from '../i18n/LanguageContext'
import { creatorVoices } from '../i18n/creatorVoices'
import '../creator-voices.css'

const prefersReducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

// 랜딩 아래쪽 "작가님 피드백" 섹션. 후기만 늘어놓지 않고, 작가님이 한 말과 그에 맞춰 실제로 고친 것을
// 짝으로 보여준다. 카드는 한 줄로 두고 옆으로 넘긴다. 데스크톱은 화살표로, 모바일은 밀어서 넘긴다.
export default function CreatorVoices() {
  const { lang } = useSiteLang()
  const t = creatorVoices[lang]
  const listRef = useRef<HTMLDivElement>(null)
  const [edges, setEdges] = useState({ start: true, end: false })

  const updateEdges = useCallback(() => {
    const list = listRef.current
    if (!list) return
    const start = list.scrollLeft <= 1
    const end = list.scrollLeft + list.clientWidth >= list.scrollWidth - 1
    setEdges(previous => (previous.start === start && previous.end === end ? previous : { start, end }))
  }, [])

  useEffect(() => {
    const list = listRef.current
    if (!list) return
    updateEdges()
    list.addEventListener('scroll', updateEdges, { passive: true })
    const observer = new ResizeObserver(updateEdges)
    observer.observe(list)
    return () => {
      list.removeEventListener('scroll', updateEdges)
      observer.disconnect()
    }
  }, [updateEdges])

  const move = (direction: 1 | -1) => {
    const list = listRef.current
    const card = list?.firstElementChild
    if (!list || !(card instanceof HTMLElement)) return
    const gap = Number.parseFloat(getComputedStyle(list).columnGap) || 0
    list.scrollBy({ left: direction * (card.offsetWidth + gap), behavior: prefersReducedMotion() ? 'auto' : 'smooth' })
  }

  return (
    <section className="landing-section creator-voices" aria-labelledby="creator-voices-title">
      <div className="creator-voices-top">
        <div className="landing-heading">
          <h2 id="creator-voices-title">{t.title}</h2>
          <p>{t.description}</p>
        </div>
        <div className="creator-voices-controls">
          <button type="button" className="creator-voices-arrow" aria-label={t.previousLabel} disabled={edges.start} onClick={() => move(-1)}><ChevronLeft size={20} aria-hidden="true" /></button>
          <button type="button" className="creator-voices-arrow" aria-label={t.nextLabel} disabled={edges.end} onClick={() => move(1)}><ChevronRight size={20} aria-hidden="true" /></button>
        </div>
      </div>
      {/* 가로로 스크롤되는 영역은 키보드로도 움직일 수 있게 포커스를 받는다. */}
      <div ref={listRef} className="creator-voices-list" role="region" aria-label={t.listLabel} tabIndex={0}>
        {CREATOR_FEEDBACK.map(card => {
          const text = t.cards[card.id]
          return (
            <article key={card.id} className="creator-voice-card">
              <header className="creator-voice-author">
                {card.avatarSrc
                  ? <img className="creator-voice-avatar" src={card.avatarSrc} alt="" width={44} height={44} loading="lazy" decoding="async" />
                  : <span className="creator-voice-avatar" aria-hidden="true">{card.initial}</span>}
                <div>
                  <p className="creator-voice-name">{card.name}</p>
                  <p className="creator-voice-meta"><span>{t.role}</span><span>{t.dateLabel(card.feedbackDate)}</span></p>
                </div>
              </header>
              <blockquote className="creator-voice-quote">{'“'}{text.quote}{'”'}</blockquote>
              <p className="creator-voice-change"><strong><Check size={16} aria-hidden="true" />{t.changeLabel}</strong>{text.change}</p>
            </article>
          )
        })}
      </div>
      <p className="creator-voices-note">{t.note}</p>
    </section>
  )
}

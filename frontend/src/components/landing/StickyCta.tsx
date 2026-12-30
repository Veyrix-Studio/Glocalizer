import { useEffect, useState, type RefObject } from 'react'
import { Link } from 'react-router-dom'
import { buttonClass } from '../buttonClass'

/** 휴대폰에서 첫 화면의 버튼이 위로 사라지면 나타나는 하단 버튼.
 *  마지막 구간에 같은 버튼이 보이기 시작하면 물러나서, 같은 버튼이 두 개 보이거나 푸터를 가리지 않는다. */
export default function StickyCta({ heroRef, endingRef, label }: {
  heroRef: RefObject<HTMLElement | null>
  endingRef: RefObject<HTMLElement | null>
  label: string
}) {
  const [heroPassed, setHeroPassed] = useState(false)
  const [endingReached, setEndingReached] = useState(false)
  const visible = heroPassed && !endingReached

  useEffect(() => {
    const hero = heroRef.current, ending = endingRef.current
    if (!hero || !ending) return
    const heroObserver = new IntersectionObserver(([entry]) => setHeroPassed(!entry.isIntersecting && entry.boundingClientRect.top < 0))
    // 위쪽 여백을 크게 잡아, 단숨에 맨 아래로 내려가 버튼을 지나쳐도 도착한 것으로 센다.
    const endingObserver = new IntersectionObserver(([entry]) => setEndingReached(entry.isIntersecting), { rootMargin: '100000px 0px 0px' })
    heroObserver.observe(hero)
    endingObserver.observe(ending)
    return () => { heroObserver.disconnect(); endingObserver.disconnect() }
  }, [heroRef, endingRef])

  return (
    <div data-sticky-cta={visible} className={`pointer-events-none fixed inset-x-0 bottom-0 z-40 transition-[opacity,translate,visibility] duration-300 motion-reduce:transition-none md:hidden ${visible ? 'visible translate-y-0 opacity-100' : 'invisible translate-y-4 opacity-0'}`}>
      {/* 흐림을 따로 깐 층에만 mask를 걸어, 위쪽은 부드럽게 사라지고 버튼은 또렷하다. */}
      <div aria-hidden="true" className="absolute inset-0 bg-linear-to-t from-card to-transparent backdrop-blur-md [mask-image:linear-gradient(to_top,#000_50%,transparent)]" />
      <div className="relative pt-10 pr-[calc(16px+env(safe-area-inset-right))] pl-[calc(16px+env(safe-area-inset-left))] pb-[calc(12px+env(safe-area-inset-bottom))]">
        <Link to="/dashboard" className={buttonClass('primary', 'lg', 'pointer-events-auto w-full')}>{label}</Link>
      </div>
    </div>
  )
}

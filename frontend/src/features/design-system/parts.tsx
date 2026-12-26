import { useEffect, useRef, useState, type ReactNode } from 'react'

export function Section({ id, title, intro, children }: { id: string; title: string; intro: ReactNode; children: ReactNode }) {
  return (
    <section id={id} className="ds-section" aria-labelledby={`${id}-title`}>
      <h2 id={`${id}-title`}>{title}</h2>
      <p className="ds-intro">{intro}</p>
      {children}
    </section>
  )
}

/** 견본 하나. source에는 실제 파일 위치, issue에는 확인할 점을 적는다. */
export function Specimen({ title, source, issue, children }: { title: string; source?: ReactNode; issue?: ReactNode; children: ReactNode }) {
  return (
    <article className="ds-specimen">
      <header>
        <h3>{title}</h3>
        {source && <p className="ds-source">{source}</p>}
      </header>
      <div className="ds-bench">{children}</div>
      {issue && <Issue>{issue}</Issue>}
    </article>
  )
}

export function Issue({ children }: { children: ReactNode }) {
  return <p className="ds-issue"><strong>확인할 점</strong> {children}</p>
}

/** 견본 아래에 실제로 그려진 높이를 치수선으로 보여준다. */
export function Measured({ label, children }: { label?: ReactNode; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null)
  const [height, setHeight] = useState<number | null>(null)
  useEffect(() => {
    const target = ref.current?.firstElementChild
    if (!(target instanceof HTMLElement)) return
    const observer = new ResizeObserver(() => setHeight(target.offsetHeight))
    observer.observe(target)
    return () => observer.disconnect()
  }, [])
  return (
    <figure className="ds-measured">
      <div className="ds-measured-body">
        <div ref={ref}>{children}</div>
        <span className="ds-dimension" style={{ height: height ?? 0 }}>{height === null ? '' : `${height}px`}</span>
      </div>
      {label && <figcaption>{label}</figcaption>}
    </figure>
  )
}

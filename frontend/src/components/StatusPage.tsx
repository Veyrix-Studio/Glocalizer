import type { ReactNode, Ref } from 'react'
import hamster from '../assets/login/hamster.webp'
import '../status.css'

interface StatusPageProps {
  title: string
  /** 말풍선 속 한마디. 넣으면 햄스터 그림이 함께 나온다. */
  bubble?: string
  icon?: ReactNode
  description?: ReactNode
  /** 상황마다 다른 내용(점검 안내 문구, 결제 내역 등) */
  children?: ReactNode
  actions?: ReactNode
  links?: ReactNode
  note?: ReactNode
  role?: 'alert' | 'status'
  titleRef?: Ref<HTMLHeadingElement>
}

/** 예외 화면의 공통 뼈대: 무슨 일인지, 작업은 어떤지, 이제 무엇을 할 수 있는지 순서로 보여준다. */
export default function StatusPage({ title, bubble, icon, description, children, actions, links, note, role, titleRef }: StatusPageProps) {
  return (
    <main id="main-content" tabIndex={-1} className="ui-recovery-page status-page">
      <section role={role}>
        {bubble && <div className="status-page-art" aria-hidden="true"><img src={hamster} alt="" width={740} height={640} /><span>{bubble}</span></div>}
        {icon}
        <h1 ref={titleRef} tabIndex={titleRef ? -1 : undefined} className="page-title">{title}</h1>
        {description && <p className="status-page-desc">{description}</p>}
        {children}
        {actions && <div className="status-page-actions">{actions}</div>}
        {links && <div className="status-page-links">{links}</div>}
        {note && <p className="status-page-note" role="note">{note}</p>}
      </section>
    </main>
  )
}

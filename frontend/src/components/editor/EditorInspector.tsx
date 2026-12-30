import { ChevronDown, ChevronLeft, ChevronRight, Download } from 'lucide-react'
import { useEffect, useRef } from 'react'
import Button from '../Button'
import FontPanel from './FontPanel'
import StylePanel from './StylePanel'
import TranslatePanel from './TranslatePanel'
import type { EditorController } from './useEditor'

export default function EditorInspector({ editor }: { editor: EditorController }) {
  const { items, currentIdx, activeLanguage, current, e, copy, mobileTab, setMobileTab, mobileToolsCollapsed, setMobileToolsCollapsed, goPrev, goNext, busy, setDownloadMenuOpen } = editor
  const paneRef = useRef<HTMLDivElement>(null)
  const last = currentIdx >= items.length - 1

  useEffect(() => { paneRef.current?.scrollTo({ top: 0, behavior: 'instant' }) }, [mobileTab, current.id, activeLanguage.code])

  // 마지막 이모티콘에서는 다음으로 갈 곳이 없으므로 오른쪽 위 다운로드 창을 열어 준다.
  // 화면이 낮으면 페이지가 내려가 있어 창이 고정 머리글에 가려지므로 맨 위로 올린다.
  const openDownload = () => {
    window.scrollTo({ top: 0, behavior: 'instant' })
    document.querySelector<HTMLElement>('[data-editor-download]')?.focus()
    setDownloadMenuOpen(true)
  }

  return (
    <aside data-collapsed={mobileToolsCollapsed} className="studio-editor-inspector" aria-label={copy.tools}>
      <div className="ed-tabs">
        {([['번역', e.tabTranslate], ['폰트', e.tabFont], ['스타일', e.tabStyle]] as const).map(([tab, label]) => (
          <button key={tab} type="button" aria-pressed={mobileTab === tab} onClick={() => { setMobileTab(tab); setMobileToolsCollapsed(false) }}>{label}</button>
        ))}
        <button type="button" className="ui-mobile-tools-toggle" aria-expanded={!mobileToolsCollapsed} aria-label={mobileToolsCollapsed ? copy.showTools : copy.hideTools} onClick={() => setMobileToolsCollapsed(value => !value)}><ChevronDown aria-hidden="true" /></button>
      </div>
      {/* 탭을 바꿔도 없애지 않고 숨긴다. 뜻풀이 결과와 펼친 묶음이 그대로 남는다. */}
      <div ref={paneRef} className="ed-pane">
        <div hidden={mobileTab !== '번역'}><TranslatePanel editor={editor} /></div>
        <div hidden={mobileTab !== '폰트'}><FontPanel editor={editor} /></div>
        <div hidden={mobileTab !== '스타일'}><StylePanel editor={editor} /></div>
      </div>
      <div className="ed-foot">
        {items.length > 1 && <Button variant="outline" className="ed-foot-prev" onClick={goPrev} disabled={currentIdx === 0} aria-label={e.previousImage}><ChevronLeft aria-hidden="true" /></Button>}
        {last
          ? <Button onClick={openDownload} disabled={busy}><Download aria-hidden="true" />{e.finishDownload}</Button>
          : <Button onClick={goNext}>{e.nextImage}<ChevronRight aria-hidden="true" /></Button>}
      </div>
    </aside>
  )
}

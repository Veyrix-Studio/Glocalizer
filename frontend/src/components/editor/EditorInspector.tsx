import { X } from 'lucide-react'
import ExportPanel from './ExportPanel'
import FontPanel from './FontPanel'
import StylePanel from './StylePanel'
import TranslatePanel from './TranslatePanel'
import type { EditorController } from './useEditor'

export default function EditorInspector({ editor }: { editor: EditorController }) {
  const {
    e,
    copy,
    mobileTab,
    setMobileTab,
    mobileToolsCollapsed,
    setMobileToolsCollapsed,
    isInspectorOpen,
    setIsInspectorOpen,
  } = editor

  return (
    <>
      {isInspectorOpen && (
        <button
          aria-label={copy.hideTools}
          onClick={() => setIsInspectorOpen(false)}
          className="fixed inset-0 z-30 hidden bg-ink/20 lg:block xl:hidden"
        />
      )}

      {/* 컨트롤 패널 — 중간 화면에서는 슬라이드 패널 */}
      <aside
        data-collapsed={mobileToolsCollapsed}
        className={`studio-editor-inspector relative z-10 -mt-6 flex flex-col gap-7 rounded-t-panel bg-card p-6 shadow-[0_-10px_30px_rgba(0,0,0,0.10)] xl:pb-0 lg:fixed lg:top-[var(--site-header-height)] lg:bottom-0 lg:right-0 lg:z-40 lg:mt-0 lg:w-[288px] lg:overflow-y-auto lg:rounded-none lg:border-l lg:border-line lg:shadow-[0_0_24px_rgba(0,0,0,0.12)] lg:transition-transform xl:static xl:z-auto xl:w-auto xl:translate-x-0 xl:shadow-none ${
          isInspectorOpen ? 'lg:translate-x-0' : 'lg:translate-x-full'
        }`}
      >
        <button type="button" className="ui-mobile-tools-toggle" aria-expanded={!mobileToolsCollapsed} onClick={() => setMobileToolsCollapsed(value => !value)}>{copy.tools}<span>{mobileToolsCollapsed ? copy.showTools : copy.hideTools}</span></button>
        <div className="-mb-2">
          <div className="mx-auto h-1.5 w-10 rounded-full bg-line lg:hidden" />
          <div className="studio-editor-tabs mt-4 grid grid-cols-3 gap-2 lg:mt-0">
            {(['번역', '폰트', '스타일'] as const).map(tab => (
              <button
                key={tab}
                aria-pressed={mobileTab === tab}
                onClick={() => setMobileTab(tab)}
                className={`h-10 rounded-control border-2 text-sm font-bold transition-colors ${
                  mobileTab === tab
                    ? 'border-brand bg-card text-ink'
                    : 'border-line bg-card text-sub'
                }`}
              >
                {tab === '번역' ? e.tabTranslate : tab === '폰트' ? e.tabFont : e.tabStyle}
              </button>
            ))}
          </div>
          <button
            onClick={() => setIsInspectorOpen(false)}
            aria-label={copy.hideTools}
            className="absolute right-4 top-4 hidden rounded-control p-2 text-sub hover:bg-surface lg:block xl:hidden"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <TranslatePanel editor={editor} />
        <FontPanel editor={editor} />
        <StylePanel editor={editor} />
        <ExportPanel editor={editor} />
      </aside>
    </>
  )
}

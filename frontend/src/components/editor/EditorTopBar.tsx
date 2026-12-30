import { ChevronLeft, Download, Eye, EyeOff, FileArchive, Redo2, RotateCcw, SlidersHorizontal, Undo2 } from 'lucide-react'
import Button from '../Button'
import type { EditorController } from './useEditor'

export default function EditorTopBar({ editor }: { editor: EditorController }) {
  const {
    navigate,
    availableLanguages,
    activeLanguage,
    items,
    currentIdx,
    current,
    e,
    past,
    future,
    undo,
    redo,
    resetStyle,
    preview,
    setPreview,
    isInspectorOpen,
    setIsInspectorOpen,
    busy,
    selectLanguage,
    downloadCurrentPng,
    downloadAllZip,
    targetLangs,
  } = editor

  const historyControls = (
    <div className="flex items-center gap-1">
      <button
        onClick={undo}
        disabled={past.length === 0}
        title={`${e.undo} (⌘/Ctrl+Z)`}
        className="flex h-9 w-9 items-center justify-center rounded-control text-ink transition-colors hover:bg-surface disabled:text-sub/50"
      >
        <Undo2 className="h-4 w-4" />
      </button>
      <button
        onClick={redo}
        disabled={future.length === 0}
        title={`${e.redo} (⌘/Ctrl+Shift+Z)`}
        className="flex h-9 w-9 items-center justify-center rounded-control text-ink transition-colors hover:bg-surface disabled:text-sub/50"
      >
        <Redo2 className="h-4 w-4" />
      </button>
      <button
        onClick={resetStyle}
        title={e.reset}
        className="flex h-9 w-9 items-center justify-center rounded-control text-ink transition-colors hover:bg-surface"
      >
        <RotateCcw className="h-4 w-4" />
      </button>
    </div>
  )

  const previewControl = (
    <button
      onClick={() => setPreview(p => !p)}
      title={e.preview}
      className={`flex min-h-11 items-center gap-1.5 rounded-control px-3 text-sm font-bold transition-colors ${
        preview ? 'bg-surface text-ink' : 'text-sub hover:bg-surface'
      }`}
    >
      {preview ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
      {e.preview}
    </button>
  )

  const pngControl = (
    <Button
      variant="secondary"
      size="sm"
      onClick={downloadCurrentPng}
      disabled={busy}
    >
      <Download className="h-4 w-4" /> {e.savePng}
    </Button>
  )

  const inspectorToggle = (
    <button
      onClick={() => setIsInspectorOpen(open => !open)}
      aria-expanded={isInspectorOpen}
      className="hidden min-h-11 items-center gap-1.5 rounded-control bg-surface px-3 text-sm font-bold text-ink lg:flex xl:hidden"
    >
      <SlidersHorizontal className="h-4 w-4" /> {e.settings}
    </button>
  )

  return (
    <div className="border-b border-line">
      {availableLanguages.length > 1 && (
        <div className="flex gap-1 overflow-x-auto border-b border-line px-3 py-2 lg:px-6">
          {availableLanguages.map(language => (
            <button
              key={language.code}
              aria-pressed={language.code === activeLanguage.code}
              onClick={() => selectLanguage(language.code)}
              className={`shrink-0 rounded-control px-3 py-1.5 text-xs font-extrabold transition-colors ${
                language.code === activeLanguage.code ? 'bg-card text-ink ring-2 ring-inset ring-brand' : 'bg-surface text-sub hover:bg-hover hover:text-ink'
              }`}
            >
              {language.label}
            </button>
          ))}
        </div>
      )}
      {/* ── 모바일 상단 바 (2줄) ── */}
      <div className="lg:hidden">
        {/* 1줄: 뒤로가기 + 파일명 + 저장 */}
        <div className="flex items-center gap-2 px-3 pt-2.5">
          <button
            onClick={() => navigate('/dashboard')}
            aria-label={e.backToDash}
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-control bg-surface"
          >
            <ChevronLeft className="h-5 w-5" />
          </button>
          <div className="min-w-0 flex-1">
            <p className="text-[13px] font-extrabold leading-tight">
              {e.aiEditor}{' '}
              <span className="font-semibold text-sub">
                {currentIdx + 1}/{items.length}
              </span>
            </p>
            <p className="truncate text-[12px] font-semibold text-sub">
              {current.name}
            </p>
          </div>
          <Button
            size="sm"
            onClick={downloadAllZip}
            disabled={busy}
            className="shrink-0"
          >
            <FileArchive className="h-4 w-4" /> {busy ? e.saving : e.save}
          </Button>
        </div>
        {/* 번역 대상 언어 배지 (모바일) */}
        {targetLangs.length > 0 && (
          <div className="px-3 pt-1.5">
            <span className="block truncate rounded-badge bg-surface px-2.5 py-1 text-[12px] font-bold text-brand-dark">
              {activeLanguage.label} {e.editingSuffix}
            </span>
          </div>
        )}
        {/* 2줄: 편집 도구 */}
        <div className="studio-canvas-toolbar flex items-center gap-1 px-3 pb-2 pt-1.5">
          {historyControls}
          <span className="mx-1 h-5 w-px bg-line" />
          {previewControl}
          <div className="min-w-0 flex-1" />
          {pngControl}
        </div>
      </div>

      {/* ── 데스크톱 상단 바 (1줄) ── */}
      <div className="hidden h-16 items-center gap-3 px-6 lg:flex">
        <span className="text-sm font-bold">{e.aiEditor}</span>
        <span className="h-5 w-px bg-line" />
        <span className="text-sm font-semibold text-sub">{current.name}</span>
        {targetLangs.length > 0 && (
          <span className="rounded-badge bg-surface px-3 py-1 text-xs font-bold text-brand-dark">
            {activeLanguage.label} {e.editingSuffix}
          </span>
        )}
        <div className="flex-1" />
        {historyControls}
        <span className="h-5 w-px bg-line" />
        {previewControl}
        {inspectorToggle}
        <span className="h-5 w-px bg-line" />
        {pngControl}
        <Button size="sm" onClick={downloadAllZip} disabled={busy}>
          <FileArchive className="h-4 w-4" />
          {busy ? e.making : e.downloadAllZip}
        </Button>
      </div>
    </div>
  )
}

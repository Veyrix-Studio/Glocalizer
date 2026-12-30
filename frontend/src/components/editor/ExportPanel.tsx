import { Download, FileArchive, ImageDown } from 'lucide-react'
import Button from '../Button'
import { PanelTitle } from './controls'
import type { EditorController } from './useEditor'

export default function ExportPanel({ editor }: { editor: EditorController }) {
  const {
    e,
    copy,
    exportName,
    setExportName,
    exportFormat,
    setExportFormat,
    busy,
    handleExport,
  } = editor

  return (
    <section className="mt-auto border-t border-line bg-card pt-6 xl:sticky xl:bottom-0 xl:pb-6">
      <PanelTitle>{e.exportTitle}</PanelTitle>
      <input
        aria-label={copy.exportName}
        value={exportName}
        onChange={e => setExportName(e.target.value)}
        className="mt-3 h-11 w-full rounded-control border-2 border-line bg-card px-3 text-[14px] font-semibold outline-none focus:border-ink"
      />
      <div className="mt-2 grid grid-cols-2 gap-1.5">
        {(['PNG', 'ZIP'] as const).map(fmt => (
          <button
            key={fmt}
            aria-pressed={exportFormat === fmt}
            onClick={() => setExportFormat(fmt)}
            className={`flex h-9 items-center justify-center gap-1.5 rounded-control border-2 text-xs font-bold transition-colors ${
              exportFormat === fmt
                ? 'border-brand bg-card text-ink'
                : 'border-line bg-card text-sub hover:border-sub'
            }`}
          >
            {fmt === 'PNG'
              ? <ImageDown className="h-4 w-4 shrink-0" />
              : <FileArchive className="h-4 w-4 shrink-0" />}
            {fmt}
          </button>
        ))}
      </div>
      <p className="mt-4 text-xs font-semibold text-sub underline decoration-gray-300 underline-offset-4">
        {e.aiLocalizationApplied}
      </p>
      <Button className="mt-3 w-full" onClick={handleExport} disabled={busy}>
        <Download className="h-4 w-4" /> {busy ? e.making : e.download}
      </Button>
    </section>
  )
}

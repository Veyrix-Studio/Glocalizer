import { Download, Eye, FileArchive, ImageDown, LoaderCircle } from 'lucide-react'
import { useId, useRef } from 'react'
import Button from '../Button'
import { OUTPUT_PRESETS } from '../../lib/exportImage'
import { usePopover } from '../../hooks/usePopover'
import type { EditorController } from './useEditor'

/** 출력 규격, 비교 미리보기, PNG, ZIP을 모은 창. 단축키 처리가 dialog를 찾으므로 role="dialog"를 주지 않는다. */
export default function DownloadMenu({ editor }: { editor: EditorController }) {
  const { e, w, busy, style, outputPreset, setOutputPreset, exportName, setExportName, downloadMenuOpen: open, setDownloadMenuOpen: setOpen, setDownloadPreviewOpen, downloadCurrentPng, downloadAllZip } = editor
  const ref = usePopover<HTMLDivElement>(open, () => setOpen(false))
  const triggerRef = useRef<HTMLButtonElement>(null)
  const id = useId()
  const presets = [
    ['default', e.outputDefault],
    ['ogq-main', e.outputOgqMain],
    ['ogq-sticker', e.outputOgqSticker],
    ['ogq-tab', e.outputOgqTab],
  ] as const
  // 누른 항목은 창과 함께 사라지므로, 초점을 먼저 연 버튼으로 돌려놓는다.
  const run = (action: () => void) => {
    triggerRef.current?.focus()
    setOpen(false)
    action()
  }

  return (
    <div ref={ref} className="site-pop-anchor">
      <Button ref={triggerRef} data-editor-download variant="outline" size="sm" className="ed-download-button" aria-label={busy ? e.making : e.download} aria-expanded={open} aria-controls={id} disabled={busy} onClick={() => setOpen(!open)}>
        {busy ? <LoaderCircle className="animate-spin motion-reduce:animate-none" aria-hidden="true" /> : <Download aria-hidden="true" />}
        <span>{busy ? e.making : e.download}</span>
      </Button>
      {open && (
        <div id={id} className="site-pop ed-download">
          <h2 id={`${id}-spec`}>{e.outputSpec}</h2>
          <div className="ed-specs" role="group" aria-labelledby={`${id}-spec`}>
            {presets.map(([value, label]) => (
              <button key={value} type="button" aria-pressed={outputPreset === value} onClick={() => setOutputPreset(value)}>
                {label}<small>{OUTPUT_PRESETS[value].width}×{OUTPUT_PRESETS[value].height}</small>
              </button>
            ))}
          </div>
          {outputPreset !== 'default' && <p className={style.transparent ? 'ed-help' : 'ed-help is-warn'}>{style.transparent ? e.outputOgqHint : e.outputOgqOpaqueWarn}</p>}
          <Button variant="outline" size="sm" onClick={() => run(() => setDownloadPreviewOpen(true))}><Eye aria-hidden="true" />{w.preview}</Button>
          <Button variant="outline" size="sm" disabled={busy} onClick={() => run(downloadCurrentPng)}><ImageDown aria-hidden="true" />{e.savePng}</Button>
          <hr />
          <label htmlFor={`${id}-name`}>{e.zipName}</label>
          <input id={`${id}-name`} className="ui-input" value={exportName} onChange={event => setExportName(event.target.value)} />
          <Button variant="outline" size="sm" disabled={busy} onClick={() => run(downloadAllZip)}><FileArchive aria-hidden="true" />{e.saveZip}</Button>
          <p className="ed-help">{e.aiLocalizationApplied}</p>
        </div>
      )}
    </div>
  )
}

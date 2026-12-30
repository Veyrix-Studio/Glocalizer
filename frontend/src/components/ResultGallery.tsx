import { AlertTriangle } from 'lucide-react'
import type { ReactNode } from 'react'
import type { DemoItem } from '../data/demo'
import { imageStyleForItem, textOverlaysForItem, type OutputPreset } from '../lib/exportImage'
import PngPreview from './PngPreview'

type Styles = Parameters<typeof imageStyleForItem>[2]
export interface ResultGroup { code: string; label: string; items: DemoItem[] }

/** 완성한 그림을 언어별로 보여준다. 결과 화면과 공유 화면이 함께 쓴다. */
export default function ResultGallery({ title, languageLabel, groups, code, onLanguage, styles, preset, onEnlarge, fix, children }: {
  title: string
  languageLabel: string
  groups: ResultGroup[]
  code: string
  onLanguage: (code: string) => void
  styles: Styles
  preset: OutputPreset
  onEnlarge: (item: DemoItem, code: string) => void
  fix?: { label: string; run: (item: DemoItem) => void }
  children?: ReactNode
}) {
  const group = groups.find(entry => entry.code === code) ?? groups[0]
  if (!group) return null
  return <section className="result-gallery">
    <div className="result-gallery-bar">
      <h2>{title}{groups.length === 1 && <span className="font-normal text-sub"> · {group.label}</span>}</h2>
      {groups.length > 1 && <div role="group" aria-label={languageLabel} className="result-languages">
        {groups.map(entry => <button key={entry.code} type="button" lang={entry.code} aria-pressed={entry.code === group.code} onClick={() => onLanguage(entry.code)}>{entry.label}</button>)}
      </div>}
    </div>
    <ul className="result-grid" data-count={Math.min(group.items.length, 3)}>
      {group.items.map(item => <li key={`${group.code}-${item.id}`}>
        <div className="result-mat">
          <PngPreview background="transparent" item={item} overlays={textOverlaysForItem(item, group.code, styles)} baseStyle={imageStyleForItem(item, group.code, styles)} preset={preset} onEnlarge={() => onEnlarge(item, group.code)} />
        </div>
        <p className="result-name" title={item.name}>{item.name}</p>
        {fix && item.analysis?.needsManualCleanup && <button type="button" className="result-fix" onClick={() => fix.run(item)}><AlertTriangle aria-hidden />{fix.label}</button>}
      </li>)}
    </ul>
    {children}
  </section>
}

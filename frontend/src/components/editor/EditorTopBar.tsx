import { ArrowLeft } from 'lucide-react'
import DownloadMenu from './DownloadMenu'
import HistoryButtons from './HistoryButtons'
import type { EditorController } from './useEditor'

export default function EditorTopBar({ editor }: { editor: EditorController }) {
  const { navigate, availableLanguages, activeLanguage, current, e, selectLanguage, cloudSaving, cloudError, savePending } = editor
  const many = availableLanguages.length > 1
  const saveState = cloudError ? e.saveStateFailed : cloudSaving || savePending ? e.saveStateSaving : e.saveStateSaved

  return (
    <div className="ed-top">
      <button type="button" className="ed-icon" onClick={() => navigate('/dashboard')} aria-label={e.backToDash} title={e.backToDash}><ArrowLeft aria-hidden="true" /></button>
      <div className="ed-name">
        <b title={current.name}>{current.name}</b>
        <small data-failed={Boolean(cloudError) || undefined}>{many ? saveState : `${activeLanguage.label}, ${saveState}`}</small>
      </div>
      <HistoryButtons editor={editor} className="ed-wide" />
      {many && (
        <>
          <div className="ed-segment ed-languages ed-wide" role="group" aria-label={e.editLanguage}>
            {availableLanguages.map(language => (
              <button key={language.code} type="button" aria-pressed={language.code === activeLanguage.code} onClick={() => selectLanguage(language.code)}>{language.label}</button>
            ))}
          </div>
          <select data-editor-lang className="ui-input ed-language-select ed-narrow" aria-label={e.editLanguage} value={activeLanguage.code} onChange={event => selectLanguage(event.target.value)}>
            {availableLanguages.map(language => <option key={language.code} value={language.code}>{language.label}</option>)}
          </select>
        </>
      )}
      <DownloadMenu editor={editor} />
    </div>
  )
}

import { LoaderCircle } from 'lucide-react'
import { Navigate } from 'react-router-dom'
import Button from '../components/Button'
import SessionNotice from '../components/SessionNotice'
import StateNotice from '../components/StateNotice'
import EditorCanvas from '../components/editor/EditorCanvas'
import EditorDialogs from '../components/editor/EditorDialogs'
import EditorFrames from '../components/editor/EditorFrames'
import EditorInspector from '../components/editor/EditorInspector'
import EditorTopBar from '../components/editor/EditorTopBar'
import { useEditor } from '../components/editor/useEditor'
import '../editor-fonts.css'

export default function Editor() {
  const editor = useEditor()
  const { navigate, toast, tCloud, e, loadingStep, isLoading, files, cloudSaving, cloudError, flushCloudWork, projectStatus, t } = editor

  // 인식·번역이 끝나기 전에는 에디터 화면(상단 바·언어 탭·파일 목록·설정 패널 등)을 전혀
  // 그리지 않고 로딩 화면만 보여준다 — 전에는 로딩 오버레이가 캔버스 영역에만 떠서 나머지
  // UI가 먼저 다 보이는 문제가 있었다.
  if (cloudSaving && files.length === 0) return <main id="main-content" tabIndex={-1} role="status" className="ui-recovery-page">{tCloud.cloudLoading}</main>

  if (files.length === 0 || !projectStatus) {
    return <Navigate to="/localize" replace />
  }

  if (isLoading) return <main id="main-content" tabIndex={-1} className="ui-recovery-page" aria-busy="true">
    <LoaderCircle className="mx-auto h-7 w-7 animate-spin text-brand-dark" aria-hidden="true" />
    <h1 className="mt-5 text-xl font-bold" role="status">{[t.loadingStep1, t.loadingStep2][loadingStep]}</h1>
    <p className="mt-2 text-sm text-sub">{t.loadingSub}</p>
    <progress className="mt-6 w-full max-w-xs accent-brand" aria-label={tCloud.cloudLoading} max={100} value={projectStatus?.progress ?? 0} />
    <Button variant="outline" className="mx-auto mt-6" onClick={() => navigate('/dashboard')}>{t.hubDashboard}</Button>
  </main>

  return (
    <main id="main-content" tabIndex={-1} aria-labelledby="editor-title" className="studio-editor flex min-h-screen flex-col bg-card xl:min-h-0 xl:h-[calc(100svh-var(--site-header-height))]">
      {cloudError && <StateNotice error action={<Button variant="outline" size="sm" onClick={() => { void flushCloudWork().catch(error => toast(error instanceof Error ? error.message : tCloud.cloudSaveFailed)) }}>{tCloud.cloudRetry}</Button>}>{cloudError}</StateNotice>}
      <h1 id="editor-title" className="sr-only">{e.aiEditor}</h1>
      <SessionNotice />
      <EditorTopBar editor={editor} />

      <div className="studio-editor-workspace flex flex-1 flex-col xl:grid xl:grid-cols-[220px_minmax(0,1fr)_320px] xl:overflow-hidden">
        <EditorFrames editor={editor} />
        <EditorCanvas editor={editor} />
        <EditorInspector editor={editor} />
      </div>

      <EditorDialogs editor={editor} />
    </main>
  )
}

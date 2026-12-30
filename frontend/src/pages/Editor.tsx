import { useRef } from 'react'
import { Navigate } from 'react-router-dom'
import Button from '../components/Button'
import SessionNotice from '../components/SessionNotice'
import StatusPage from '../components/StatusPage'
import EditorCanvas from '../components/editor/EditorCanvas'
import EditorDialogs from '../components/editor/EditorDialogs'
import EditorFrames from '../components/editor/EditorFrames'
import EditorInspector from '../components/editor/EditorInspector'
import EditorTopBar from '../components/editor/EditorTopBar'
import { useEditor } from '../components/editor/useEditor'
import { useTypingLayout } from '../components/editor/useTypingLayout'
import '../editor-fonts.css'

export default function Editor() {
  const editor = useEditor()
  const { navigate, tCloud, e, loadingStep, isLoading, files, cloudSaving, projectStatus, t } = editor
  const rootRef = useRef<HTMLElement>(null)
  useTypingLayout(rootRef, !isLoading && files.length > 0 && Boolean(projectStatus))

  // 인식·번역이 끝나기 전에는 에디터 화면(상단 바·언어 탭·파일 목록·설정 패널 등)을 전혀
  // 그리지 않고 로딩 화면만 보여준다 — 전에는 로딩 오버레이가 캔버스 영역에만 떠서 나머지
  // UI가 먼저 다 보이는 문제가 있었다.
  if (cloudSaving && files.length === 0) return <StatusPage role="status" icon={<span className="ed-wait-spinner" aria-hidden="true" />} title={tCloud.cloudLoading} />

  if (files.length === 0 || !projectStatus) {
    return <Navigate to="/localize" replace />
  }

  if (isLoading) return (
    <StatusPage
      role="status"
      bubble={e.waitBubble}
      title={[t.loadingStep1, t.loadingStep2][loadingStep]}
      description={t.loadingSub}
      actions={<Button variant="outline" onClick={() => navigate('/dashboard')}>{t.hubDashboard}</Button>}
    >
      <div className="ui-progress ed-wait-progress" role="progressbar" aria-label={tCloud.cloudLoading} aria-valuemin={0} aria-valuemax={100} aria-valuenow={projectStatus.progress}><i style={{ width: `${projectStatus.progress}%` }} /></div>
    </StatusPage>
  )

  return (
    <main ref={rootRef} id="main-content" tabIndex={-1} aria-labelledby="editor-title" className="studio-editor">
      <h1 id="editor-title" className="sr-only">{e.aiEditor}</h1>
      <SessionNotice />
      <EditorTopBar editor={editor} />
      <div className="ed-work">
        <EditorFrames editor={editor} />
        <EditorCanvas editor={editor} />
        <EditorInspector editor={editor} />
      </div>
      <EditorDialogs editor={editor} />
    </main>
  )
}

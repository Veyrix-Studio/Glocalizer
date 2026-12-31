import { useAuth } from '../store/AuthContext'
import { Check, Cloud, ImagePlus, ImageUp, Loader2, X } from 'lucide-react'
import { useRef, useState, type DragEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import AILocalizationBadge from '../components/AILocalizationBadge'
import Button from '../components/Button'
import StateNotice from '../components/StateNotice'
import SessionNotice from '../components/SessionNotice'
import OgqSamplePicker from '../components/OgqSamplePicker'
import UploadSpecBadge from '../components/UploadSpecBadge'
import WorkflowSteps from '../components/WorkflowSteps'
import { useToast } from '../components/Toast'
import { saveProjectPersona, type OgqSticker } from '../lib/api'
import { isProcessedProject, workspaceResumePath } from '../lib/workspaceResume'
import PersonaFields from '../features/persona/PersonaFields'
import { EMPTY_PERSONA, personaPayload, type PersonaDraft } from '../features/persona/persona'
import { personaCopy } from '../i18n/persona'
import { LANGUAGES, useUploads } from '../store/uploads'
import { useSiteLang } from '../i18n/LanguageContext'
import { cloudCopy } from '../i18n/cloud'
import { localizeCopy } from '../i18n/localize'
import usFlag from '../assets/GCFrontendUI/USA (us).svg'
import jpFlag from '../assets/GCFrontendUI/Japan (JP).svg'
import cnFlag from '../assets/GCFrontendUI/China (CN).svg'

// OS(특히 Windows)마다 국기 이모지 렌더가 달라서, 통일된 이미지 아이콘을 쓴다.
const FLAG_IMG: Record<string, string> = { en: usFlag, ja: jpFlag, zh: cnFlag }

export default function Localize() {
  const navigate = useNavigate()
  const { isAuthenticated } = useAuth()
  const {
    files,
    addFiles,
    removeFile,
    removeFiles,
    selectedFileIds,
    toggleFileSelection,
    setSelectedFileIds,
    targetLangs,
    toggleTargetLang,
    setTargetLangs,
    startLocalization,
    cloudSaving,
    projectStatus,
    cloudError,
    saveDraft,
    resultReady,
    flushCloudWork,
    resetWorkflow,
  } = useUploads()
  const [dragging, setDragging] = useState(false)
  const [starting, setStarting] = useState(false)
  const [startingNew, setStartingNew] = useState(false)
  const [showAllLangs, setShowAllLangs] = useState(false)
  const [showSamplePicker, setShowSamplePicker] = useState(false)
  const [selectingSampleId, setSelectingSampleId] = useState<string | null>(null)
  const [persona, setPersona] = useState<PersonaDraft>(EMPTY_PERSONA)
  // 한 번이라도 손댔을 때만 서버에 보낸다. 손대지 않았으면 지금과 똑같이 시작한다.
  const personaTouched = useRef(false)
  const inputRef = useRef<HTMLInputElement>(null)
  const toast = useToast()
  const { t, lang } = useSiteLang()
  const tCloud = cloudCopy(lang)
  const copy = localizeCopy(lang)

  const handleFiles = (incoming: File[]) => {
    if (!isAuthenticated) { navigate('/login?next=/localize'); return }
    const images = incoming.filter(f => f.type === 'image/png' || f.type === 'image/jpeg')
    if (images.length < incoming.length) {
      toast(t.dashToastFormat)
    }
    // 새로 올린 이모티콘은 자동으로 선택됨
    addFiles(images)
  }

  // thumbnailUrl은 인증 없이 바로 fetch할 수 있어(OGQ API 문서 기준), 프론트에서 바로 받아
  // File로 감싼 뒤 handleFiles에 흘려보내면 업로드와 완전히 동일한 파이프라인을 탄다.
  // (asset.imageUrl은 OGQ 검색 API에서 리사이즈 format 파라미터 없이 내려와 CDN이 400을
  // 반환하는 걸 실측으로 확인해 쓰지 않는다 — thumbnailUrl만 신뢰한다.)
  const handleSelectSample = async (sticker: OgqSticker) => {
    setSelectingSampleId(sticker.assetId)
    try {
      const response = await fetch(sticker.thumbnailUrl)
      if (!response.ok) throw new Error('OGQ 샘플 이미지를 불러오지 못했습니다.')
      const blob = await response.blob()
      // OGQ CDN이 image/png 대신 application/octet-stream으로 응답해(실측 확인), blob.type을
      // 믿지 않고 OGQ 스티커는 항상 PNG라는 사실(API 문서 기준)을 그대로 명시한다.
      const file = new File([blob], `ogq-${sticker.assetId}.png`, { type: 'image/png' })
      handleFiles([file])
      setShowSamplePicker(false)
    } catch {
      toast(t.samplePickerError)
    } finally {
      setSelectingSampleId(null)
    }
  }

  const beginLocalization = async () => {
    setStarting(true)
    try {
      if (personaTouched.current) {
        // saveDraft는 같은 내용이면 기존 초안 ID를 그대로 돌려주므로, startLocalization이 다시 불러도 프로젝트가 새로 생기지 않는다.
        const projectId = await saveDraft()
        try {
          await saveProjectPersona(projectId, 'account', personaPayload(persona))
        } catch {
          throw new Error(personaCopy(lang).personaSaveFailed)
        }
      }
      await startLocalization()
      navigate('/caption-suggest')
    } catch (error) {
      setStarting(false)
      toast(error instanceof Error ? error.message : t.dashToastStartFail)
    }
  }

  const onDrop = (e: DragEvent) => {
    e.preventDefault()
    setDragging(false)
    handleFiles(Array.from(e.dataTransfer.files))
  }

  const allSelected = files.length > 0 && files.every(file => selectedFileIds.includes(file.id))
  const toggleSelectAll = () =>
    setSelectedFileIds(allSelected ? [] : files.map(file => file.id))

  const deleteSelected = () => {
    removeFiles(selectedFileIds)
  }

  const allLangsSelected = targetLangs.length === LANGUAGES.length
  const toggleAllLangs = () => {
    if (allLangsSelected) {
      setTargetLangs([])
    } else {
      setTargetLangs(LANGUAGES)
      setShowAllLangs(true) // 전체 선택 시 목록도 펼쳐 보여줌
    }
  }

  const selectedCount = files.filter(file => selectedFileIds.includes(file.id)).length
  const hasFiles = files.length > 0
  // 백그라운드 자동저장(cloudSaving)이 끝나길 기다리지 않는다. startLocalization이 내부에서
  // saveDraft()를 직접 호출하고, 진행 중인 저장 뒤에 순서대로 이어 붙기 때문에 바로 눌러도 안전하다.
  // 대신 이미 시작을 눌러 진행 중일 때는 더블클릭을 막는다.
  const canStart = isAuthenticated && !starting && selectedCount > 0 && targetLangs.length > 0

  const startNewTask = async () => {
    setStartingNew(true)
    try {
      await flushCloudWork()
      resetWorkflow()
    } catch (error) {
      toast(error instanceof Error ? error.message : tCloud.cloudSaveFailed)
    } finally {
      setStartingNew(false)
    }
  }

  // 메뉴 등으로 곧장 들어오면 처리가 끝난 작업이 그대로 열려 있다. 이 상태에서는 초안 저장이 막혀
  // 시작을 눌러도 "클라우드 저장 실패"만 나므로 업로드 화면 대신 이어하기/새 작업을 고르게 한다.
  // 방금 시작을 눌러 상태가 바뀐 경우(starting)는 다음 화면으로 넘어가는 중이라 제외한다.
  if (isProcessedProject(projectStatus?.status) && !starting) {
    return (
      <main id="main-content" tabIndex={-1} className="make-page localize-page">
        <SessionNotice />
        <h1 className="page-title">{tCloud.cloudOpenProjectTitle}</h1>
        <p className="make-desc">{tCloud.cloudOpenProjectDescription}</p>
        <div className="mt-7 flex flex-col gap-2 sm:flex-row">
          <Button disabled={startingNew} onClick={() => { void startNewTask() }}>{startingNew && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}<span>{tCloud.cloudNewProceed}</span></Button>
          <Button variant="outline" disabled={startingNew} onClick={() => navigate(workspaceResumePath(projectStatus?.status, resultReady))}>{t.hubContinue}</Button>
        </div>
      </main>
    )
  }

  const login = () => navigate('/login?next=/localize')
  const chooseFiles = () => { if (isAuthenticated) inputRef.current?.click(); else login() }
  // 다음에 할 일 하나만 알려준다. 못 누르는 까닭이기도 하다.
  const hint = !isAuthenticated ? tCloud.cloudLogin
    : !hasFiles ? t.dashHintNoFile
      : selectedCount === 0 ? t.dashHintNoSelect
        : targetLangs.length === 0 ? t.dashHintNoLang
          : t.dashHintReady

  return (
    <main id="main-content" tabIndex={-1} className="make-page localize-page">
      <SessionNotice />
      <h1 className="page-title">{t.dashTitle}</h1>
      <p className="make-desc">{t.dashSubtitle}</p>
      <WorkflowSteps steps={[t.stepUpload, t.stepEdit, t.stepDownload]} current={0} />

      {!isAuthenticated && <StateNotice action={<Button size="sm" onClick={login}>{t.navLogin}</Button>}>{tCloud.cloudLogin}</StateNotice>}
      {isAuthenticated && cloudError && (
        <StateNotice error action={<Button variant="outline" size="sm" onClick={() => { void saveDraft().catch(error => toast(error instanceof Error ? error.message : tCloud.cloudSaveFailed)) }}>{tCloud.cloudRetry}</Button>}>{cloudError}</StateNotice>
      )}

      <div
        className="make-drop"
        data-dragging={dragging}
        data-compact={hasFiles || undefined}
        onDragOver={event => { event.preventDefault(); setDragging(true) }}
        onDragLeave={event => { if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setDragging(false) }}
        onDrop={onDrop}
        onClick={chooseFiles}
      >
        <ImageUp aria-hidden="true" />
        <p>
          <b><span className="make-mouse">{t.dashDropTitle}</span><span className="make-touch">{copy.dropTouch}</span></b>
          <small>PNG · JPG · {t.dashDropMulti}</small>
        </p>
        <div className="make-drop-actions" onClick={event => event.stopPropagation()}>
          {/* 올린 그림이 생기면 검정 버튼은 아래의 번역 시작 하나만 남긴다. */}
          <Button variant={isAuthenticated && !hasFiles ? 'primary' : 'outline'} onClick={chooseFiles}>{t.dashSelectFile}</Button>
          <Button variant="outline" onClick={() => { if (isAuthenticated) setShowSamplePicker(true); else login() }}>{t.sampleTryLabel}</Button>
        </div>
        <input
          ref={inputRef}
          type="file"
          disabled={!isAuthenticated}
          accept="image/png,image/jpeg"
          multiple
          className="hidden"
          onClick={event => event.stopPropagation()}
          onChange={event => {
            handleFiles(Array.from(event.target.files ?? []))
            event.target.value = ''
          }}
        />
      </div>
      <div className="make-notes"><AILocalizationBadge /><UploadSpecBadge /></div>

      {showSamplePicker && (
        <OgqSamplePicker
          onClose={() => setShowSamplePicker(false)}
          onSelect={sticker => { void handleSelectSample(sticker) }}
          selectingId={selectingSampleId}
        />
      )}

      {hasFiles && (
        <section className="make-section">
          <div className="make-section-head">
            <div>
              <h2>{t.dashListTitlePre}{selectedCount}{t.dashListTitlePost}</h2>
              {isAuthenticated && !cloudError && <span role="status" className="make-status"><Cloud aria-hidden="true" />{cloudSaving || !projectStatus ? tCloud.cloudSaving : tCloud.cloudSaved}</span>}
            </div>
            <div>
              <button type="button" className="make-text-button" onClick={toggleSelectAll}>{allSelected ? t.dashDeselectAll : t.dashSelectAll}</button>
              {selectedCount > 0 && <button type="button" className="make-text-button is-danger" onClick={deleteSelected}>{t.dashDeleteSelected} ({selectedCount})</button>}
            </div>
          </div>
          <ul className="localize-files">
            {files.map(file => (
              <li key={file.id}>
                <button type="button" className="localize-file" aria-pressed={selectedFileIds.includes(file.id)} onClick={() => toggleFileSelection(file.id)}>
                  <span className="make-mat">{file.url ? <img src={file.url} alt="" /> : <ImagePlus aria-hidden="true" />}</span>
                  <span className="localize-check" aria-hidden="true"><Check /></span>
                  <span className="localize-name" title={file.name}>{file.name}</span>
                </button>
                <button type="button" className="localize-remove" aria-label={copy.removeFile.replace('{name}', file.name)} onClick={() => removeFile(file.id)}><span><X aria-hidden="true" /></span></button>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="make-section">
        <div className="make-section-head">
          <div>
            <h2>{t.dashLangTitle}</h2>
            <span className="make-hint">{hasFiles ? t.dashLangHint : t.dashHintNoFile}</span>
          </div>
          <button type="button" className="make-text-button" onClick={toggleAllLangs} disabled={!hasFiles}>{allLangsSelected ? t.dashDeselectAll : t.dashSelectAll}</button>
        </div>
        <div className="make-options mt-2">
          {(showAllLangs ? LANGUAGES : LANGUAGES.slice(0, 7)).map(language => (
            <button key={language.code} type="button" className="make-option" aria-pressed={targetLangs.some(item => item.code === language.code)} disabled={!hasFiles} onClick={() => toggleTargetLang(language)}>
              {FLAG_IMG[language.code]
                ? <img src={FLAG_IMG[language.code]} alt="" className="localize-flag" />
                : <small aria-hidden="true" className="uppercase">{language.code}</small>}
              <span lang={language.code}>{language.label}</span>
              <Check aria-hidden="true" />
            </button>
          ))}
          {/* 언어가 7개를 넘을 때만 더보기/접기 노출 */}
          {LANGUAGES.length > 7 && (
            <Button variant="outline" size="lg" onClick={() => setShowAllLangs(value => !value)}>{showAllLangs ? t.dashCollapse : t.dashMore.replace('{n}', String(LANGUAGES.length - 7))}</Button>
          )}
        </div>
        <PersonaFields
          value={persona}
          onChange={next => { personaTouched.current = true; setPersona(next) }}
          disabled={!hasFiles || starting}
        />
      </section>

      <div className="make-actions">
        {starting && <span role="progressbar" aria-label={t.dashUploading} className="ui-progress localize-sweep"><i /></span>}
        <p>{hint}</p>
        <div>
          <Button size="lg" disabled={!canStart} onClick={beginLocalization} aria-busy={starting}>
            {starting ? <><Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />{t.dashUploading}</> : selectedCount > 0 ? t.dashStart.replace('{n}', String(selectedCount)) : t.dashStartEmpty}
          </Button>
        </div>
      </div>
    </main>
  )
}

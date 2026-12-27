import { useState } from 'react'
import Button from '../../components/Button'
import Modal from '../../components/Modal'
import StateNotice from '../../components/StateNotice'
import { useSiteLang } from '../../i18n/LanguageContext'
import { requestErrorMessage } from '../../lib/requestError'
import { useAuth } from '../../store/AuthContext'
import { useSiteStatus } from '../../store/SiteStatusContext'
import { fetchMaintenance, saveMaintenance, type Maintenance, type MaintenanceScope } from './adminApi'
import { formatDateTime } from './format'
import { DataState } from './parts'
import { useAdminData } from './useAdminData'

const MESSAGE_LIMIT = 200

const SCOPES: Array<{ value: MaintenanceScope; label: string; hint: string }> = [
  { value: 'features', label: '기능만 막기', hint: '업로드, 번역, 편집, 결제만 멈춰요. 소개 페이지와 로그인, 완성본 다운로드는 그대로 돼요.' },
  { value: 'all', label: '사이트 전체 닫기', hint: '어느 주소로 들어와도 점검 화면만 보여요. 로그인, 결제 결과, 약관, 개인정보 처리방침만 열려 있어요.' },
]

function MaintenanceForm({ initial }: { initial: Maintenance }) {
  const { token } = useAuth()
  const { lang } = useSiteLang()
  const { check } = useSiteStatus()
  const [current, setCurrent] = useState(initial)
  const [message, setMessage] = useState(initial.message)
  const [scope, setScope] = useState(initial.scope)
  /** 확인 창에서 저장하려는 상태. 창이 닫혀 있으면 null. */
  const [confirming, setConfirming] = useState<boolean | null>(null)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const on = current.maintenance
  const scopeChanged = scope !== current.scope

  const save = async (maintenance: boolean) => {
    if (!token || saving) return
    setSaving(true)
    setError(null)
    try {
      const next = await saveMaintenance({ maintenance, scope, message: message.trim() }, token)
      setCurrent(next)
      setMessage(next.message)
      setScope(next.scope)
      void check(true)
    } catch (cause) {
      setError(requestErrorMessage(cause, lang, '점검 설정을 저장하지 못했어요.'))
    } finally {
      setConfirming(null)
      setSaving(false)
    }
  }

  const effect = scope === 'all'
    ? '관리자가 아닌 모든 사람에게 점검 화면만 보여요. 지금 이용 중인 사용자도 바로 멈춰요.'
    : '지금 이용 중인 사용자도 새 작업과 결제를 할 수 없게 돼요.'

  return (
    <section className="adm-panel adm-form" aria-labelledby="adm-maintenance-title">
      <h2 id="adm-maintenance-title">점검 모드</h2>
      <p className="adm-figure" role="status">{on ? (current.scope === 'all' ? '켜짐 (사이트 전체)' : '켜짐 (기능만)') : '꺼짐'}</p>
      {current.updatedAt && <p className="adm-note">마지막 저장 {formatDateTime(current.updatedAt)}</p>}
      <fieldset className="adm-choices" disabled={saving}>
        <legend>막을 범위</legend>
        {SCOPES.map(option => (
          <label key={option.value}>
            <input type="radio" name="admin-maintenance-scope" checked={scope === option.value} onChange={() => setScope(option.value)} />
            <span><strong>{option.label}</strong>{option.hint}</span>
          </label>
        ))}
      </fieldset>
      <p className="adm-note">관리자는 어느 쪽이든 평소처럼 쓸 수 있어요.</p>
      <label htmlFor="adm-maintenance-message">안내 문구 (선택)</label>
      <textarea id="adm-maintenance-message" rows={3} maxLength={MESSAGE_LIMIT} value={message} disabled={saving} placeholder="예: 오후 6시에 다시 열어요." aria-describedby="adm-maintenance-hint" onChange={event => setMessage(event.target.value)} />
      <p id="adm-maintenance-hint" className="adm-note">기본 안내 아래에 함께 보여요. 번역되지 않고 적은 그대로 나와요. {message.length}/{MESSAGE_LIMIT}자</p>
      {error && <StateNotice error>{error}</StateNotice>}
      <div className="adm-actions">
        <Button variant={on ? 'primary' : 'danger'} disabled={saving} onClick={() => setConfirming(!on)}>{on ? '점검 모드 끄기' : '점검 모드 켜기'}</Button>
        <Button variant="outline" disabled={saving || (!scopeChanged && message.trim() === current.message)} onClick={() => { if (on && scopeChanged) setConfirming(true); else void save(on) }}>{on ? '바꾼 내용 적용' : '켜지 않고 저장만'}</Button>
      </div>
      {confirming !== null && (
        <Modal onClose={() => { if (!saving) setConfirming(null) }} labelledBy="adm-confirm-title" closeLabel="닫기">
          <h2 id="adm-confirm-title" className="pr-10 text-lg font-bold">{!confirming ? '점검 모드를 끌까요?' : on ? '점검 범위를 바꿀까요?' : '점검 모드를 켤까요?'}</h2>
          <p className="mt-2 text-sm text-sub">{confirming ? `${effect} 이미 시작한 번역은 끝까지 처리돼요.` : '모든 사용자가 바로 다시 쓸 수 있어요.'}</p>
          <div className="mt-6 flex justify-end gap-2">
            <Button variant="outline" disabled={saving} onClick={() => setConfirming(null)}>취소</Button>
            <Button variant={confirming ? 'danger' : 'primary'} disabled={saving} onClick={() => { void save(confirming) }}>{saving ? '저장 중' : !confirming ? '끄기' : on ? '바꾸기' : '켜기'}</Button>
          </div>
        </Modal>
      )}
    </section>
  )
}

export default function MaintenanceTab() {
  const { data, error, loading, reload } = useAdminData(fetchMaintenance, 0)
  return (
    <DataState loading={loading} error={error} hasData={Boolean(data)} onRetry={reload}>
      {data && !loading && <MaintenanceForm initial={data} />}
    </DataState>
  )
}

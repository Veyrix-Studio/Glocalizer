import { useState } from 'react'
import Button from '../../components/Button'
import Modal from '../../components/Modal'
import StateNotice from '../../components/StateNotice'
import { useSiteLang } from '../../i18n/LanguageContext'
import { requestErrorMessage } from '../../lib/requestError'
import { useAuth } from '../../store/AuthContext'
import { useSiteStatus } from '../../store/SiteStatusContext'
import { fetchMaintenance, saveMaintenance, type Maintenance } from './adminApi'
import { formatDateTime } from './format'
import { DataState } from './parts'
import { useAdminData } from './useAdminData'

const MESSAGE_LIMIT = 200

function MaintenanceForm({ initial }: { initial: Maintenance }) {
  const { token } = useAuth()
  const { lang } = useSiteLang()
  const { check } = useSiteStatus()
  const [current, setCurrent] = useState(initial)
  const [message, setMessage] = useState(initial.message)
  const [confirming, setConfirming] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const on = current.maintenance

  const save = async (maintenance: boolean) => {
    if (!token || saving) return
    setSaving(true)
    setError(null)
    try {
      const next = await saveMaintenance({ maintenance, message: message.trim() }, token)
      setCurrent(next)
      setMessage(next.message)
      void check(true)
    } catch (cause) {
      setError(requestErrorMessage(cause, lang, '점검 설정을 저장하지 못했어요.'))
    } finally {
      setConfirming(false)
      setSaving(false)
    }
  }

  return (
    <section className="adm-panel adm-maintenance" aria-labelledby="adm-maintenance-title">
      <h2 id="adm-maintenance-title">점검 모드</h2>
      <p className="adm-figure" role="status">{on ? '켜짐' : '꺼짐'}</p>
      {current.updatedAt && <p className="adm-note">마지막 저장 {formatDateTime(current.updatedAt)}</p>}
      <p>켜면 일반 사용자는 업로드, 번역, 편집, 결제를 새로 시작할 수 없어요. 소개 페이지와 로그인, 완성본 다운로드는 그대로 되고, 관리자는 평소처럼 쓸 수 있어요.</p>
      <label htmlFor="adm-maintenance-message">안내 문구 (선택)</label>
      <textarea id="adm-maintenance-message" rows={3} maxLength={MESSAGE_LIMIT} value={message} disabled={saving} placeholder="예: 오후 6시에 다시 열어요." aria-describedby="adm-maintenance-hint" onChange={event => setMessage(event.target.value)} />
      <p id="adm-maintenance-hint" className="adm-note">기본 안내 아래에 함께 보여요. 번역되지 않고 적은 그대로 나와요. {message.length}/{MESSAGE_LIMIT}자</p>
      {error && <StateNotice error>{error}</StateNotice>}
      <div className="adm-actions">
        <Button variant={on ? 'primary' : 'danger'} disabled={saving} onClick={() => setConfirming(true)}>{on ? '점검 모드 끄기' : '점검 모드 켜기'}</Button>
        <Button variant="outline" disabled={saving || message.trim() === current.message} onClick={() => { void save(on) }}>문구만 저장</Button>
      </div>
      {confirming && (
        <Modal onClose={() => { if (!saving) setConfirming(false) }} labelledBy="adm-confirm-title" closeLabel="닫기">
          <h2 id="adm-confirm-title" className="pr-10 text-lg font-bold">{on ? '점검 모드를 끌까요?' : '점검 모드를 켤까요?'}</h2>
          <p className="mt-2 text-sm text-sub">{on ? '모든 사용자가 바로 다시 쓸 수 있어요.' : '지금 이용 중인 사용자도 새 작업과 결제를 할 수 없게 돼요. 이미 시작한 번역은 끝까지 처리돼요.'}</p>
          <div className="mt-6 flex justify-end gap-2">
            <Button variant="outline" disabled={saving} onClick={() => setConfirming(false)}>취소</Button>
            <Button variant={on ? 'primary' : 'danger'} disabled={saving} onClick={() => { void save(!on) }}>{saving ? '저장 중' : on ? '끄기' : '켜기'}</Button>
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

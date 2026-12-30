import { useState } from 'react'
import Button from '../../components/Button'
import StateNotice from '../../components/StateNotice'
import { useSiteLang } from '../../i18n/LanguageContext'
import { requestErrorMessage } from '../../lib/requestError'
import { useAuth } from '../../store/AuthContext'
import { NOTICE_CATEGORY_LABELS } from '../../i18n/noticeCategory'
import { useSiteStatus, type NoticeCategory } from '../../store/SiteStatusContext'
import { fetchNotice, saveNotice, type Notice } from './adminApi'
import { formatDateTime } from './format'
import { DataState } from './parts'
import { useAdminData } from './useAdminData'

const TEXT_LIMIT = 100
const CATEGORIES: NoticeCategory[] = ['info', 'update', 'event', 'caution']

function NoticeForm({ initial }: { initial: Notice }) {
  const { token } = useAuth()
  const { lang } = useSiteLang()
  const { check } = useSiteStatus()
  const [current, setCurrent] = useState(initial)
  const [text, setText] = useState(initial.text)
  const [category, setCategory] = useState(initial.category)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const trimmed = text.trim()

  const save = async (next: { enabled: boolean; text: string; category: NoticeCategory }) => {
    if (!token || saving) return
    setSaving(true)
    setError(null)
    try {
      const saved = await saveNotice(next, token)
      setCurrent(saved)
      setText(saved.text)
      setCategory(saved.category)
      void check(true)
    } catch (cause) {
      setError(requestErrorMessage(cause, lang, '공지를 저장하지 못했어요.'))
    } finally {
      setSaving(false)
    }
  }

  return (
    <form className="adm-panel adm-form" aria-labelledby="adm-notice-title" onSubmit={event => { event.preventDefault(); void save({ enabled: true, text: trimmed, category }) }}>
      <h2 id="adm-notice-title">공지 배너</h2>
      <p className="adm-figure" role="status">{current.enabled ? '올라가 있음' : '내려가 있음'}</p>
      {current.updatedAt && <p className="adm-note">마지막 저장 {formatDateTime(current.updatedAt)}</p>}
      <p>모든 페이지 맨 위에 보여요. 사용자가 닫으면 다시 보이지 않지만, 문구를 바꾸거나 내렸다가 올리면 모두에게 다시 보여요.</p>
      <label htmlFor="adm-notice-category">종류</label>
      <select id="adm-notice-category" className="ui-input" value={category} disabled={saving} aria-describedby="adm-notice-category-hint" onChange={event => setCategory(event.target.value as NoticeCategory)}>
        {CATEGORIES.map(value => <option key={value} value={value}>{NOTICE_CATEGORY_LABELS[value]}</option>)}
      </select>
      <p id="adm-notice-category-hint" className="adm-note">종류에 따라 배너의 색과 아이콘, 문구 앞에 붙는 이름이 달라져요.</p>
      <label htmlFor="adm-notice-text">문구</label>
      <input id="adm-notice-text" type="text" maxLength={TEXT_LIMIT} value={text} disabled={saving} placeholder="예: 12월 30일 오후 6시부터 1시간 동안 점검해요." aria-describedby="adm-notice-hint" onChange={event => setText(event.target.value)} />
      <p id="adm-notice-hint" className="adm-note">번역되지 않고 적은 그대로 나와요. 휴대폰에서는 두 줄(40자 안팎)까지 보기 좋아요. {text.length}/{TEXT_LIMIT}자</p>
      {error && <StateNotice error>{error}</StateNotice>}
      <div className="adm-actions">
        <Button type="submit" disabled={saving || !trimmed || (current.enabled && trimmed === current.text && category === current.category)}>{current.enabled ? '바꾼 내용 적용' : '공지 올리기'}</Button>
        {current.enabled && <Button type="button" variant="outline" disabled={saving} onClick={() => { void save({ enabled: false, text: current.text, category: current.category }) }}>공지 내리기</Button>}
      </div>
    </form>
  )
}

export default function NoticeTab() {
  const { data, error, loading, reload } = useAdminData(fetchNotice, 0)
  return (
    <DataState loading={loading} error={error} hasData={Boolean(data)} onRetry={reload}>
      {data && !loading && <NoticeForm initial={data} />}
    </DataState>
  )
}

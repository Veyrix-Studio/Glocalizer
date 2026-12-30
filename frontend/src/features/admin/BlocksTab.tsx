import { useState } from 'react'
import Button from '../../components/Button'
import Modal from '../../components/Modal'
import StateNotice from '../../components/StateNotice'
import { useSiteLang } from '../../i18n/LanguageContext'
import { requestErrorMessage } from '../../lib/requestError'
import { useAuth } from '../../store/AuthContext'
import { blockUser, fetchBlocks, unblockUser, type Block, type BlockDays, type UserOption } from './adminApi'
import { formatDateTime, number, planName, userLabel } from './format'
import { DataState } from './parts'
import { useAdminData } from './useAdminData'
import UserPicker from './UserPicker'

const REASON_LIMIT = 200
const DAYS: Array<{ value: BlockDays; label: string }> = [
  { value: 1, label: '1일' },
  { value: 7, label: '7일' },
  { value: 30, label: '30일' },
  { value: null, label: '해제할 때까지' },
]

export default function BlocksTab() {
  const { token } = useAuth()
  const { lang } = useSiteLang()
  const { data, error: loadError, loading, reload } = useAdminData(fetchBlocks, 0)
  const [user, setUser] = useState<UserOption | null>(null)
  const [days, setDays] = useState<BlockDays>(7)
  const [reason, setReason] = useState('')
  const [confirming, setConfirming] = useState<{ block: UserOption } | { unblock: Block } | null>(null)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const period = DAYS.find(option => option.value === days)!.label

  const save = async () => {
    if (!token || saving || !confirming) return
    setSaving(true)
    setError(null)
    try {
      if ('block' in confirming) {
        await blockUser(confirming.block.id, { days, reason: reason.trim() }, token)
        setUser(null)
        setReason('')
      } else {
        await unblockUser(confirming.unblock.id, token)
      }
      reload()
    } catch (cause) {
      setError(requestErrorMessage(cause, lang, '차단 상태를 저장하지 못했어요.'))
    } finally {
      setConfirming(null)
      setSaving(false)
    }
  }

  return (
    <>
      <form className="adm-panel adm-form" aria-labelledby="adm-block-title" onSubmit={event => { event.preventDefault(); if (user) setConfirming({ block: user }) }}>
        <h2 id="adm-block-title">사용자 차단</h2>
        <p>차단하면 바로 로그아웃되고, 그 계정으로 다시 로그인할 수 없어요. 작업과 결제 기록은 지워지지 않아요.</p>
        <label htmlFor="adm-block-user">차단할 사용자</label>
        <UserPicker id="adm-block-user" value={user} disabled={saving} onChange={setUser} />
        <label htmlFor="adm-block-days">기간</label>
        <select id="adm-block-days" className="ui-input" value={days ?? ''} disabled={saving} onChange={event => setDays(DAYS[event.target.selectedIndex].value)}>
          {DAYS.map(option => <option key={option.label} value={option.value ?? ''}>{option.label}</option>)}
        </select>
        <label htmlFor="adm-block-reason">사유 (선택)</label>
        <input id="adm-block-reason" type="text" maxLength={REASON_LIMIT} value={reason} disabled={saving} placeholder="예: 스팸 이미지 반복 업로드" aria-describedby="adm-block-hint" onChange={event => setReason(event.target.value)} />
        <p id="adm-block-hint" className="adm-note">관리자만 볼 수 있어요. 사용자에게는 풀리는 날짜만 알려줘요.</p>
        {error && <StateNotice error>{error}</StateNotice>}
        <div className="adm-actions"><Button type="submit" variant="danger" disabled={!user || saving}>차단하기</Button></div>
      </form>

      <section className="adm-section" aria-labelledby="adm-blocked-title">
        <h2 id="adm-blocked-title">차단된 사용자{data && ` ${number.format(data.total)}명`}</h2>
        <DataState loading={loading} error={loadError} hasData={Boolean(data)} onRetry={reload}>
          {data && (
            <>
              <div className="adm-table" tabIndex={0} role="region" aria-label="차단된 사용자 목록">
                <table>
                  <thead><tr><th scope="col">사용자</th><th scope="col">차단한 날</th><th scope="col">풀리는 날</th><th scope="col">사유</th><th scope="col"><span className="sr-only">해제</span></th></tr></thead>
                  <tbody>
                    {data.blocks.map(block => (
                      <tr key={block.id}>
                        <td><strong>{block.name ?? '이름 없음'}</strong><span>{block.email ?? '이메일 없음'}</span></td>
                        <td>{formatDateTime(block.blockedAt)}</td>
                        <td>{block.blockedUntil ? formatDateTime(block.blockedUntil) : '해제할 때까지'}</td>
                        <td className="adm-wrap">{block.reason ?? '-'}</td>
                        <td><Button size="sm" variant="outline" disabled={saving || loading} aria-label={`${userLabel(block)} 차단 해제`} onClick={() => setConfirming({ unblock: block })}>해제</Button></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {data.blocks.length === 0 && <p className="adm-empty">차단된 사용자가 없어요.</p>}
              </div>
              {data.total > data.blocks.length && <p className="adm-note adm-basis">최근에 차단한 {number.format(data.blocks.length)}명만 보여요.</p>}
            </>
          )}
        </DataState>
      </section>

      {confirming && (
        <Modal onClose={() => { if (!saving) setConfirming(null) }} labelledBy="adm-block-confirm" closeLabel="닫기">
          {'block' in confirming ? (
            <>
              <h2 id="adm-block-confirm" className="break-words pr-10 text-lg font-bold">{userLabel(confirming.block)} 님을 차단할까요?</h2>
              <p className="mt-2 break-words text-sm text-sub">{confirming.block.email ?? '이메일 없음'}, 기간: {period}</p>
              {confirming.block.activePlan && <p className="mt-2 text-sm text-sub">{planName(confirming.block.activePlan)} 멤버십을 쓰고 있어요. 차단해도 환불되지 않고, 남은 기간은 계속 줄어들어요.</p>}
            </>
          ) : (
            <>
              <h2 id="adm-block-confirm" className="break-words pr-10 text-lg font-bold">{userLabel(confirming.unblock)} 님의 차단을 풀까요?</h2>
              <p className="mt-2 text-sm text-sub">바로 다시 이용할 수 있어요.</p>
            </>
          )}
          <div className="mt-6 flex justify-end gap-2">
            <Button variant="outline" disabled={saving} onClick={() => setConfirming(null)}>취소</Button>
            <Button variant={'block' in confirming ? 'danger' : 'primary'} disabled={saving} onClick={() => { void save() }}>{saving ? '저장 중' : 'block' in confirming ? '차단하기' : '차단 해제'}</Button>
          </div>
        </Modal>
      )}
    </>
  )
}

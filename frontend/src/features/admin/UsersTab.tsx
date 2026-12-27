import { useState } from 'react'
import { fetchUsers, type AdminUser } from './adminApi'
import { formatDate, formatDateTime, number, planName } from './format'
import { DataState, Pager } from './parts'
import { useAdminData } from './useAdminData'

const METHODS: Record<string, string> = { email: '이메일', google: '구글', naver: '네이버', kakao: '카카오' }

function planLabel({ plan, planExpiresAt }: AdminUser) {
  if (!plan) return '없음'
  if (!planExpiresAt) return planName(plan)
  return `${planName(plan)} (${formatDate(planExpiresAt)} ${new Date(planExpiresAt).getTime() < Date.now() ? '만료됨' : '까지'})`
}

export default function UsersTab() {
  const [page, setPage] = useState(1)
  const { data, error, loading, reload } = useAdminData(fetchUsers, page)

  return (
    <DataState loading={loading} error={error} hasData={Boolean(data)} onRetry={reload}>
      {data && (
        <>
          <div className="adm-table" tabIndex={0} role="region" aria-label="사용자 목록">
            <table>
              <thead><tr><th scope="col">사용자</th><th scope="col">가입일</th><th scope="col">가입 방식</th><th scope="col">멤버십</th><th scope="col" className="adm-num">프로젝트</th></tr></thead>
              <tbody>
                {data.users.map(user => (
                  <tr key={user.id}>
                    <td>
                      <strong>{user.name ?? '이름 없음'}</strong>{user.deleting && ' (탈퇴 처리 중)'}
                      <span>{user.email ?? '이메일 없음'}</span>
                      <code>{user.id}</code>
                    </td>
                    <td>{formatDateTime(user.createdAt)}</td>
                    <td>{METHODS[user.signupMethod] ?? user.signupMethod}</td>
                    <td>{planLabel(user)}</td>
                    <td className="adm-num">{number.format(user.projectCount)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {data.users.length === 0 && <p className="adm-empty">표시할 사용자가 없어요.</p>}
          </div>
          <Pager {...data} disabled={loading} onPage={setPage} />
        </>
      )}
    </DataState>
  )
}

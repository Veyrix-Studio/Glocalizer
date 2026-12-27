import { useState } from 'react'
import { fetchAiUsage } from './adminApi'
import { formatDateTime, number, usd } from './format'
import { DataState, Periods } from './parts'
import { useAdminData } from './useAdminData'

const PERIODS = [7, 30, 90, 0]

export default function AiUsageTab() {
  const [days, setDays] = useState(0)
  const { data, error, loading, reload } = useAdminData(fetchAiUsage, days)

  return (
    <>
      <Periods options={PERIODS} value={days} onChange={setDays} />
      <DataState loading={loading} error={error} hasData={Boolean(data)} onRetry={reload}>
        {data && (
          <>
            <div className="adm-metrics" data-columns="3">
              <section className="adm-panel">
                <h2>이미지 생성 비용</h2>
                <p className="adm-figure">{usd(data.totals.costUsd)}</p>
              </section>
              <section className="adm-panel">
                <h2>생성한 이미지</h2>
                <p className="adm-figure">{number.format(data.totals.images)}장</p>
                <p className="adm-note">실패 {number.format(data.totals.failedImages)}장</p>
              </section>
              <section className="adm-panel">
                <h2>현지화 작업</h2>
                <p className="adm-figure">{number.format(data.totals.localizations)}건</p>
              </section>
            </div>
            <p className="adm-note adm-basis">비용은 이미지 생성만 기록돼요. 번역, 글자 인식, 문구 추천 비용은 여기에 없어요. 삭제한 작업은 빠지고, 팀원이 쓴 것은 포함돼요.</p>
            <div className="adm-table" tabIndex={0} role="region" aria-label="사용자별 AI 사용량">
              <table>
                <thead><tr><th scope="col">사용자</th><th scope="col" className="adm-num">이미지 비용</th><th scope="col" className="adm-num">생성한 이미지</th><th scope="col" className="adm-num">현지화 작업</th><th scope="col">마지막 사용</th></tr></thead>
                <tbody>
                  {data.users.map(user => (
                    <tr key={user.id}>
                      <td><strong>{user.name ?? '이름 없음'}</strong><span>{user.email ?? '이메일 없음'}</span></td>
                      <td className="adm-num">{usd(user.costUsd)}</td>
                      <td className="adm-num">{number.format(user.images)}{user.failedImages > 0 && <span>실패 {number.format(user.failedImages)}</span>}</td>
                      <td className="adm-num">{number.format(user.localizations)}</td>
                      <td>{formatDateTime(user.lastAt)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {data.users.length === 0 && <p className="adm-empty">이 기간에는 사용 기록이 없어요.</p>}
            </div>
            {data.totals.users > data.users.length && <p className="adm-note adm-basis">전체 {number.format(data.totals.users)}명 중 많이 쓴 {number.format(data.users.length)}명만 보여요.</p>}
          </>
        )}
      </DataState>
    </>
  )
}

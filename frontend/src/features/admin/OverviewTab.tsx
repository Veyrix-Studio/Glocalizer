import { useState, type PointerEvent } from 'react'
import { fetchOverview, type DailyUsage, type Overview } from './adminApi'
import { dayLabel, number, won } from './format'
import { DataState } from './parts'
import { useAdminData } from './useAdminData'

const PERIODS = [7, 30, 90]

interface Metric {
  key: 'signups' | 'localizations' | 'downloads' | 'paidAmount'
  label: string
  total: (totals: Overview['totals']) => string
  format: (value: number) => string
}

const count = (unit: string) => (value: number) => `${number.format(value)}${unit}`
const METRICS: Metric[] = [
  { key: 'signups', label: '가입', total: totals => `현재 가입자 ${number.format(totals.users)}명`, format: count('명') },
  { key: 'localizations', label: '현지화 완료', total: totals => `전체 ${number.format(totals.localizations)}건`, format: count('건') },
  { key: 'downloads', label: '내보내기', total: totals => `전체 ${number.format(totals.downloads)}건`, format: count('건') },
  { key: 'paidAmount', label: '결제 완료 금액', total: totals => `전체 ${won(totals.paidAmount)} (${number.format(totals.paidCount)}건)`, format: won },
]

/** 지표 하나의 날짜별 막대. 막대가 좁아도 고를 수 있게 그래프 전체에서 가장 가까운 날을 찾는다. */
function DailyBars({ metric, daily, totals }: { metric: Metric; daily: DailyUsage[]; totals: Overview['totals'] }) {
  const [active, setActive] = useState<number | null>(null)
  const values = daily.map(day => day[metric.key])
  const max = Math.max(...values, 1)
  const picked = active === null ? undefined : daily[active]
  const pick = (event: PointerEvent<HTMLDivElement>) => {
    const box = event.currentTarget.getBoundingClientRect()
    setActive(Math.min(daily.length - 1, Math.max(0, Math.floor(((event.clientX - box.left) / box.width) * daily.length))))
  }

  return (
    <section className="adm-panel" aria-label={metric.label}>
      <h2>{metric.label}</h2>
      <p className="adm-figure">{metric.format(picked ? picked[metric.key] : values.reduce((sum, value) => sum + value, 0))}</p>
      <p className="adm-note">{picked ? dayLabel(picked.date) : `최근 ${daily.length}일 합계`}</p>
      <div className="adm-bars" aria-hidden="true" onPointerMove={pick} onPointerDown={pick} onPointerLeave={() => setActive(null)}>
        {daily.map((day, index) => (
          <span key={day.date} data-active={index === active || undefined}>
            <i style={{ height: `${(day[metric.key] / max) * 100}%` }} />
          </span>
        ))}
      </div>
      <p className="adm-axis" aria-hidden="true"><span>{dayLabel(daily[0].date)}</span><span>{dayLabel(daily[daily.length - 1].date)}</span></p>
      <p className="adm-note">{metric.total(totals)}</p>
    </section>
  )
}

export default function OverviewTab() {
  const [days, setDays] = useState(30)
  const { data, error, loading, reload } = useAdminData(fetchOverview, days)

  return (
    <>
      <fieldset className="adm-periods">
        <legend className="sr-only">기간</legend>
        {PERIODS.map(value => (
          <label key={value}>
            <input type="radio" name="admin-period" checked={days === value} onChange={() => setDays(value)} />
            {value}일
          </label>
        ))}
      </fieldset>
      <DataState loading={loading} error={error} hasData={Boolean(data)} onRetry={reload}>
        {data && data.daily.length > 0 && (
          <>
            <div className="adm-metrics">
              {METRICS.map(metric => <DailyBars key={metric.key} metric={metric} daily={data.daily} totals={data.totals} />)}
            </div>
            <p className="adm-note adm-basis">날짜는 한국 시간 기준이에요. 현지화와 내보내기는 팀원과 샘플 체험을 뺀 수이고, 탈퇴한 계정의 가입과 결제는 빠져 있어요.</p>
            <details className="adm-details">
              <summary>날짜별 표로 보기</summary>
              <div className="adm-table" tabIndex={0} role="region" aria-label="날짜별 이용 현황">
                <table>
                  <thead><tr><th scope="col">날짜</th>{METRICS.map(metric => <th key={metric.key} scope="col" className="adm-num">{metric.label}</th>)}</tr></thead>
                  <tbody>
                    {[...data.daily].reverse().map(day => (
                      <tr key={day.date}><td>{dayLabel(day.date)}</td>{METRICS.map(metric => <td key={metric.key} className="adm-num">{metric.format(day[metric.key])}</td>)}</tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </details>
          </>
        )}
      </DataState>
    </>
  )
}

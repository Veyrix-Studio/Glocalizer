import { useState } from 'react'
import { fetchPayments } from './adminApi'
import { formatDateTime, planName, won } from './format'
import { DataState, Pager } from './parts'
import { useAdminData } from './useAdminData'

const STATUS: Record<string, string> = { pending: '결제 전', done: '완료', failed: '실패', canceled: '취소' }

export default function PaymentsTab() {
  const [page, setPage] = useState(1)
  const { data, error, loading, reload } = useAdminData(fetchPayments, page)

  return (
    <DataState loading={loading} error={error} hasData={Boolean(data)} onRetry={reload}>
      {data && (
        <>
          <p className="adm-note adm-basis">‘결제 전’은 결제창을 열고 끝내지 않은 주문이에요.</p>
          <div className="adm-table" tabIndex={0} role="region" aria-label="결제 목록">
            <table>
              <thead><tr><th scope="col">주문</th><th scope="col">상태</th><th scope="col" className="adm-num">금액</th><th scope="col">상품</th><th scope="col">결제 수단</th><th scope="col">승인 시각</th></tr></thead>
              <tbody>
                {data.payments.map(payment => (
                  <tr key={payment.orderId}>
                    <td>
                      <strong>{payment.userEmail ?? '이메일 없음'}</strong>
                      <span>{formatDateTime(payment.createdAt)} 주문</span>
                      <code>{payment.orderId}</code>
                    </td>
                    <td data-status={payment.status}>{STATUS[payment.status] ?? payment.status}</td>
                    <td className="adm-num">{won(payment.amount)}</td>
                    <td>{planName(payment.plan)}</td>
                    <td>{payment.method ?? '-'}</td>
                    <td>{formatDateTime(payment.approvedAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {data.payments.length === 0 && <p className="adm-empty">결제 내역이 없어요.</p>}
          </div>
          <Pager {...data} disabled={loading} onPage={setPage} />
        </>
      )}
    </DataState>
  )
}

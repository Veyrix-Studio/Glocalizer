import { useState } from 'react'
import { accountCopy } from '../i18n/account'
import { useSiteLang } from '../i18n/LanguageContext'
import { getLoginHistory } from '../lib/authApi'
import { AccountCard, CardLoadFailed, CardSkeleton } from './AccountCard'
import { useAccountResource } from './useAccountResource'
import { useInViewOnce } from './useInView'

const INITIAL_COUNT = 5

/** 폐기·만료된 세션까지 포함한 최근 로그인 기록. 지금 로그인 중인 기기 관리는 위의 로그인된 기기 카드에서 한다. */
export default function LoginHistoryCard() {
  const { lang } = useSiteLang()
  const t = accountCopy(lang)
  // 보안 묶음을 열어 이 구역이 가까워지면 불러온다. 설정 페이지를 열 때 동시에 나가는 요청을 줄인다.
  const [cardRef, inView] = useInViewOnce<HTMLElement>()
  const { data, failed, reload } = useAccountResource(getLoginHistory, inView)
  const [expanded, setExpanded] = useState(false)
  const dateTime = new Intl.DateTimeFormat(lang, { dateStyle: 'medium', timeStyle: 'short' })
  const methodLabel = { email: t.accountEmailLogin, naver: t.accountNaverLogin, google: t.accountGoogleLogin, kakao: t.accountKakaoLogin }
  const shown = data && !expanded ? data.slice(0, INITIAL_COUNT) : data

  return (
    <AccountCard sectionRef={cardRef} title={t.accountLoginHistoryTitle} description={t.accountLoginHistoryDesc}>
      {failed && <CardLoadFailed onRetry={() => void reload()} />}
      {!data && !failed && <CardSkeleton label={t.accountSessionsLoading} />}
      {shown && (shown.length === 0 ? (
        <p className="account-empty">{t.accountLoginHistoryEmpty}</p>
      ) : (
        <ul className="account-list">
          {shown.map(record => (
            <li key={record.id}>
              <p>
                <b>
                  <span>{record.deviceLabel ?? t.accountSessionsUnknownDevice}</span>
                  {record.current && <span className="account-here">{t.accountSessionsCurrent}</span>}
                </b>
                <small>{dateTime.format(new Date(record.createdAt))} · {methodLabel[record.loginMethod]}{record.ipMasked ? ` · ${record.ipMasked}` : ''}</small>
              </p>
              <small className={record.active ? 'is-done' : undefined}>{record.active ? t.accountLoginHistoryActive : t.accountLoginHistoryEnded}</small>
            </li>
          ))}
        </ul>
      ))}
      {data && data.length > INITIAL_COUNT && (
        <button type="button" onClick={() => setExpanded(open => !open)} aria-expanded={expanded} className="account-text-button">
          {expanded ? t.accountLoginHistoryLess : t.accountLoginHistoryMore}
        </button>
      )}
    </AccountCard>
  )
}

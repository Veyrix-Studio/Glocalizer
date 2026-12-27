import { Link } from 'react-router-dom'
import { accountBlockedCopy, accountBlockedMessage } from '../i18n/accountBlocked'
import { useSiteLang } from '../i18n/LanguageContext'
import { useAuth } from '../store/AuthContext'
import Button from './Button'
import Modal from './Modal'

/** 쓰던 중에 차단되면 로그아웃된 이유를 알려준다. 로그인하다 막힌 경우는 로그인 화면이 직접 보여준다. */
export default function BlockedAccountDialog() {
  const { blocked, dismissBlocked } = useAuth()
  const { lang } = useSiteLang()
  if (!blocked) return null
  const copy = accountBlockedCopy[lang]
  return (
    <Modal onClose={dismissBlocked} labelledBy="account-blocked-title" closeLabel={copy.close}>
      <h2 id="account-blocked-title" className="pr-10 text-lg font-bold">{copy.title}</h2>
      <p className="mt-2 break-keep text-sm text-sub">{accountBlockedMessage(lang, blocked.until)}</p>
      <div className="mt-6 flex flex-wrap items-center justify-end gap-4">
        <Link to="/support" className="inline-flex min-h-11 items-center font-bold underline" onClick={dismissBlocked}>{copy.support}</Link>
        <Button onClick={dismissBlocked}>{copy.close}</Button>
      </div>
    </Modal>
  )
}

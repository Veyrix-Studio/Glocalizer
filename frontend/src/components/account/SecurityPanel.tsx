import type { AuthUser } from '../../lib/authApi'
import DeviceSessions from '../DeviceSessions'
import LoginHistoryCard from '../LoginHistoryCard'
import EmailAlertsSection from './EmailAlertsSection'
import PasswordSection from './PasswordSection'

/** 비밀번호, 로그인된 기기, 로그인 기록, 보안 이메일. 비밀번호가 없는 계정에는 비밀번호 구역이 없다. */
export default function SecurityPanel({ user }: { user: AuthUser }) {
  return (
    <>
      {user.hasPassword && <PasswordSection hasEmail={Boolean(user.email)} />}
      <DeviceSessions />
      <LoginHistoryCard />
      <EmailAlertsSection user={user} />
    </>
  )
}

import { Camera, Loader2, Mail } from 'lucide-react'
import { useRef, useState, type ChangeEvent, type FormEvent } from 'react'
import { accountCopy } from '../../i18n/account'
import { useSiteLang } from '../../i18n/LanguageContext'
import type { AuthUser, ProfileUpdate } from '../../lib/authApi'
import { requestErrorMessage } from '../../lib/requestError'
import { useAuth } from '../../store/AuthContext'
import { AccountCard } from '../AccountCard'
import AccountSummaryCard from '../AccountSummaryCard'
import Button from '../Button'
import GoogleIcon from '../GoogleIcon'
import KakaoIcon from '../KakaoIcon'
import NaverIcon from '../NaverIcon'
import { useToast } from '../Toast'

const NAME_MAX_LENGTH = 30
const PHOTO_MAX_BYTES = 10 * 1024 * 1024
const PHOTO_TYPES = ['image/png', 'image/jpeg', 'image/webp']
const PHOTO_EDGE = 512

/** 정사각형으로 가운데를 잘라 줄인 뒤 data URL로 만든다. 서버가 한 번 더 256px WebP로 재인코딩한다. */
async function toAvatarDataUrl(file: File): Promise<string> {
  const bitmap = await createImageBitmap(file)
  const side = Math.min(bitmap.width, bitmap.height)
  const edge = Math.min(PHOTO_EDGE, side)
  const canvas = document.createElement('canvas')
  canvas.width = edge
  canvas.height = edge
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('canvas unavailable')
  ctx.drawImage(bitmap, (bitmap.width - side) / 2, (bitmap.height - side) / 2, side, side, 0, 0, edge, edge)
  bitmap.close()
  return canvas.toDataURL('image/jpeg', 0.9)
}

/** 사진과 닉네임 수정, 가입일과 로그인 수단, 작업 요약. */
export default function ProfilePanel({ user }: { user: AuthUser }) {
  const { updateProfile } = useAuth()
  const { lang } = useSiteLang()
  const t = accountCopy(lang)
  const toast = useToast()
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [editing, setEditing] = useState(false)
  const [name, setName] = useState('')
  // undefined: 변경 없음, null: 기본 이미지로, string: 새 사진(data URL)
  const [avatar, setAvatar] = useState<string | null | undefined>(undefined)
  const [saving, setSaving] = useState(false)

  const shownName = editing ? name : user.name ?? ''
  const shownAvatar = avatar === undefined ? user.avatarUrl : avatar
  const initial = (shownName || user.email || '?').trim().charAt(0).toUpperCase() || '?'

  const startEditing = () => {
    setName(user.name ?? '')
    setAvatar(undefined)
    setEditing(true)
  }

  const cancelEditing = () => {
    setAvatar(undefined)
    setEditing(false)
  }

  const onPickPhoto = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    // GIF는 받지 않는다. 움직이는 사진은 프로필에서 첫 장면만 남아 의도와 달라 보인다.
    if (!PHOTO_TYPES.includes(file.type) || file.size > PHOTO_MAX_BYTES) {
      toast(t.accountPhotoInvalid)
      return
    }
    try {
      setAvatar(await toAvatarDataUrl(file))
    } catch {
      toast(t.accountPhotoInvalid)
    }
  }

  const onSubmit = async (event: FormEvent) => {
    event.preventDefault()
    const trimmed = name.trim()
    if (!trimmed) {
      toast(t.accountNameRequired)
      return
    }
    const update: ProfileUpdate = {}
    if (trimmed !== (user.name ?? '')) update.name = trimmed
    if (avatar !== undefined) update.avatar = avatar
    if (Object.keys(update).length === 0) {
      setEditing(false)
      return
    }
    setSaving(true)
    try {
      await updateProfile(update)
      setAvatar(undefined)
      setEditing(false)
      toast(t.accountSaved, 'success')
    } catch (error) {
      toast(requestErrorMessage(error, lang, t.accountSaveFailed))
    } finally {
      setSaving(false)
    }
  }

  const face = (
    <span className="account-avatar">
      {shownAvatar ? <img src={shownAvatar} alt="" referrerPolicy="no-referrer" /> : initial}
    </span>
  )
  const methods = [
    user.hasPassword && { key: 'email', icon: <Mail aria-hidden="true" />, label: t.accountEmailLogin },
    user.hasNaver && { key: 'naver', icon: <NaverIcon className="is-naver" />, label: t.accountNaverLogin },
    user.hasGoogle && { key: 'google', icon: <GoogleIcon />, label: t.accountGoogleLogin },
    user.hasKakao && { key: 'kakao', icon: <KakaoIcon />, label: t.accountKakaoLogin },
  ].filter(item => !!item)
  const methodsUnknown = user.hasPassword === undefined && user.hasNaver === undefined && user.hasGoogle === undefined && user.hasKakao === undefined

  return (
    <>
      {editing ? (
        <form onSubmit={onSubmit} className="account-form" aria-label={t.accountEdit}>
          <div className="account-face">
            {face}
            <div className="account-actions">
              <Button onClick={() => fileInputRef.current?.click()} variant="outline" size="sm"><Camera aria-hidden="true" className="h-[18px] w-[18px]" />{t.accountChangePhoto}</Button>
              {shownAvatar && <Button onClick={() => setAvatar(null)} variant="outline" size="sm">{t.accountRemovePhoto}</Button>}
            </div>
            <input ref={fileInputRef} type="file" accept="image/png,image/jpeg,image/webp" className="hidden" onChange={onPickPhoto} />
          </div>
          <p className="account-hint">{t.accountPhotoHint}</p>
          <label htmlFor="account-name">{t.accountName}</label>
          <div className="account-name-field">
            <input id="account-name" value={name} onChange={event => setName(event.target.value)} maxLength={NAME_MAX_LENGTH} autoFocus className="ui-input" />
            <span>{name.length}/{NAME_MAX_LENGTH}</span>
          </div>
          <div className="account-actions is-end">
            <Button onClick={cancelEditing} disabled={saving} variant="outline">{t.accountCancel}</Button>
            <Button type="submit" disabled={saving}>
              {saving && <Loader2 aria-hidden="true" className="h-4 w-4 animate-spin" />}
              <span>{t.accountSave}</span>
            </Button>
          </div>
        </form>
      ) : (
        <div className="account-face">
          {face}
          <p>
            <b>{user.name?.trim() || t.accountMissing}</b>
            <small>{user.email?.trim() || `${t.accountEmail}: ${t.accountMissing}`}</small>
          </p>
          <Button onClick={startEditing} variant="outline" size="sm">{t.accountEdit}</Button>
        </div>
      )}

      <AccountCard title={t.accountInfoTitle}>
        <dl className="account-facts">
          {user.createdAt && <div><dt>{t.accountJoinedAt}</dt><dd>{new Intl.DateTimeFormat(lang, { dateStyle: 'long' }).format(new Date(user.createdAt))}</dd></div>}
          <div>
            <dt>{t.accountSignupMethod}</dt>
            <dd className="account-methods">
              {methodsUnknown ? t.accountChecking : methods.map(item => <span key={item.key}>{item.icon}{item.label}</span>)}
            </dd>
          </div>
        </dl>
      </AccountCard>

      <AccountSummaryCard />
    </>
  )
}

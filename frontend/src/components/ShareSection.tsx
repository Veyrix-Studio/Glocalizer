import { Check, Link2, Share2 } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import Button from './Button'
import { useToast } from './Toast'
import { useSiteLang } from '../i18n/LanguageContext'
import type { SiteLang } from '../i18n/translations'

type ShareCopy = {
  title: string
  description: string
  share: string
  copy: string
  copied: string
  shareTitle: string
  shareText: string
  qrCaption: string
}

const SITE_URL = 'https://glocalizer.vercel.app/'

const COPY: Record<SiteLang, ShareCopy> = {
  ko: {
    title: '함께 만들 동료에게\nGlocalizer를 알려 주세요.',
    description: '링크 하나로 이모티콘 현지화 작업실을 공유할 수 있어요.',
    share: '공유하기',
    copy: '링크 복사',
    copied: '링크를 복사했어요',
    shareTitle: 'Glocalizer – 이모티콘 한글을 전 세계 언어로 현지화',
    shareText: '이모티콘 속 한글을 자연스러운 현지 표현으로 바꿔주는 AI 현지화 서비스',
    qrCaption: '휴대폰 카메라로 스캔',
  },
  en: {
    title: 'Know someone who\nshould try Glocalizer?',
    description: 'Share the sticker localization workspace with a single link.',
    share: 'Share',
    copy: 'Copy link',
    copied: 'Link copied',
    shareTitle: 'Glocalizer – Localize Korean sticker text worldwide',
    shareText: 'An AI service that turns Korean text in stickers into natural local expressions',
    qrCaption: 'Scan with your phone',
  },
  ja: {
    title: '一緒に作る仲間に\nGlocalizerを教えましょう。',
    description: 'リンク一つで、スタンプのローカライズ作業室を共有できます。',
    share: '共有する',
    copy: 'リンクをコピー',
    copied: 'リンクをコピーしました',
    shareTitle: 'Glocalizer – スタンプの韓国語を世界の言語へローカライズ',
    shareText: 'スタンプ内の韓国語を自然な現地表現に変えるAIローカライズサービス',
    qrCaption: 'スマホでスキャン',
  },
  zh: {
    title: '把 Glocalizer\n推荐给一起创作的伙伴。',
    description: '一个链接，即可分享表情本地化工作区。',
    share: '分享',
    copy: '复制链接',
    copied: '已复制链接',
    shareTitle: 'Glocalizer – 将表情中的韩文本地化为全球语言',
    shareText: '把表情中的韩文转换为自然本地表达的AI本地化服务',
    qrCaption: '用手机扫描',
  },
}

async function copyText(text: string) {
  try {
    await navigator.clipboard.writeText(text)
    return true
  } catch {
    const field = document.createElement('textarea')
    field.value = text
    field.setAttribute('readonly', '')
    field.style.cssText = 'position:fixed;top:0;left:0;opacity:0'
    document.body.appendChild(field)
    field.select()
    try { return document.execCommand('copy') } catch { return false } finally { field.remove() }
  }
}

type Qr = { size: number; path: string }

export default function ShareSection() {
  const { lang } = useSiteLang()
  const copy = COPY[lang]
  const toast = useToast()
  const [copied, setCopied] = useState(false)
  const [canShare, setCanShare] = useState(false)
  const [qr, setQr] = useState<Qr | null>(null)
  const [url, setUrl] = useState(SITE_URL)
  const timer = useRef<number | undefined>(undefined)

  useEffect(() => {
    const target = `${window.location.origin}/`
    setUrl(target)
    setCanShare(typeof navigator.share === 'function')

    // QR은 휴대폰으로 옮겨 열 때 쓰므로, 넓은 화면일 때만 라이브러리를 불러온다.
    const wide = window.matchMedia('(min-width: 768px)')
    let cancelled = false
    let loading = false
    const loadQr = () => {
      if (loading || !wide.matches) return
      loading = true
      import('qrcode').then(({ default: QRCode }) => {
        const { size, data } = QRCode.create(target, { errorCorrectionLevel: 'M' }).modules
        let path = ''
        for (let index = 0; index < data.length; index += 1) if (data[index]) path += `M${index % size} ${Math.floor(index / size)}h1v1h-1z`
        if (!cancelled) setQr({ size, path })
      }).catch(() => { loading = false })
    }
    loadQr()
    wide.addEventListener('change', loadQr)

    return () => {
      cancelled = true
      wide.removeEventListener('change', loadQr)
    }
  }, [])

  useEffect(() => () => window.clearTimeout(timer.current), [])

  const copyLink = async () => {
    if (!(await copyText(url))) return
    setCopied(true)
    toast(copy.copied, 'success')
    window.clearTimeout(timer.current)
    timer.current = window.setTimeout(() => setCopied(false), 2200)
  }

  const share = async () => {
    try {
      await navigator.share({ title: copy.shareTitle, text: copy.shareText, url })
    } catch (error) {
      // 사용자가 공유창을 닫은 경우(AbortError)는 정상 동작이다.
      if (!(error instanceof DOMException && error.name === 'AbortError')) void copyLink()
    }
  }

  return (
    <section className="share-section" aria-labelledby="share-title">
      <div>
        <h2 id="share-title">{copy.title.split('\n').map(line => <span key={line}>{line}</span>)}</h2>
        <p>{copy.description}</p>
        <div className="share-actions">
          {canShare && <Button variant="secondary" onClick={share}><Share2 aria-hidden size={18} />{copy.share}</Button>}
          <Button variant="secondary" onClick={copyLink}>{copied ? <Check aria-hidden size={18} /> : <Link2 aria-hidden size={18} />}<span>{copy.copy}</span></Button>
        </div>
      </div>
      {qr && (
        <figure className="share-qr">
          <svg viewBox={`0 0 ${qr.size} ${qr.size}`} shapeRendering="crispEdges" aria-hidden="true"><path d={qr.path} fill="#111" /></svg>
          <figcaption>{copy.qrCaption}</figcaption>
        </figure>
      )}
    </section>
  )
}

import { useEffect, useState } from 'react'
import { fetchOgqStickers, type OgqSticker } from '../lib/api'
import { useSiteLang } from '../i18n/LanguageContext'

export default function OgqStickerGallery() {
  const { t } = useSiteLang()
  const [stickers, setStickers] = useState<OgqSticker[] | null>(null)
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    let cancelled = false
    fetchOgqStickers(12)
      .then(result => { if (!cancelled) setStickers(result) })
      .catch(() => { if (!cancelled) setStickers([]) })
    return () => { cancelled = true }
  }, [attempt])

  return (
    <section aria-busy={stickers === null} aria-labelledby="ogq-gallery-title" className="landing-section ogq-gallery">
      <div className="landing-heading">
        <h2 id="ogq-gallery-title">{t.ogqGalleryTitle}</h2>
        <p>{t.ogqGalleryDesc}</p>
      </div>
      {stickers?.length === 0 ? (
        <div className="ogq-gallery-error">
          <p role="status">{t.ogqGalleryUnavailable}</p>
          <button type="button" onClick={() => { setStickers(null); setAttempt(value => value + 1) }}>{t.ogqGalleryRetry}</button>
        </div>
      ) : (
        <div className="ogq-gallery-grid">
          {(stickers ?? Array.from<OgqSticker | undefined>({ length: 12 })).map((sticker, index) => (
            <div key={sticker?.assetId ?? index} className="ogq-gallery-card" data-loading={!sticker}>
              {sticker && <img src={sticker.thumbnailUrl} alt={sticker.title ?? ''} loading="lazy" decoding="async" />}
            </div>
          ))}
        </div>
      )}
      <p className="ogq-gallery-credit">{t.ogqGalleryCredit}</p>
    </section>
  )
}

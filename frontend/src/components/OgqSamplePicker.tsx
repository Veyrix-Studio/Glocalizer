import { Loader2 } from 'lucide-react'
import { useEffect, useState } from 'react'
import Modal from './Modal'
import { fetchOgqStickers, type OgqSticker } from '../lib/api'
import { useSiteLang } from '../i18n/LanguageContext'

interface OgqSamplePickerProps {
  onClose: () => void
  onSelect: (sticker: OgqSticker) => void
  selectingId: string | null
}

export default function OgqSamplePicker({ onClose, onSelect, selectingId }: OgqSamplePickerProps) {
  const { t } = useSiteLang()
  const [stickers, setStickers] = useState<OgqSticker[] | null>(null)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    let cancelled = false
    fetchOgqStickers(24)
      .then(result => { if (!cancelled) setStickers(result) })
      .catch(() => { if (!cancelled) setFailed(true) })
    return () => { cancelled = true }
  }, [])

  return (
    <Modal onClose={onClose} labelledBy="ogq-sample-picker-title" closeLabel={t.commonClose}>
      <h2 id="ogq-sample-picker-title" className="pr-10 text-xl font-bold">{t.samplePickerTitle}</h2>
      <p className="mt-2 text-sm text-sub">{t.samplePickerDesc}</p>

      {failed && <p role="alert" className="mt-6 text-sm text-danger">{t.samplePickerError}</p>}
      {!failed && stickers?.length === 0 && <p role="status" className="mt-6 text-sm text-sub">{t.samplePickerEmpty}</p>}
      {!failed && stickers === null && (
        <div role="status" className="localize-samples">
          <span className="sr-only">{t.samplePickerLoading}</span>
          {Array.from({ length: 6 }, (_, index) => <span key={index} aria-hidden="true" className="make-mat" />)}
        </div>
      )}

      {stickers && stickers.length > 0 && (
        <div className="localize-samples">
          {stickers.map((sticker, index) => (
            <button
              key={sticker.assetId}
              type="button"
              aria-label={sticker.title || `${t.sampleTryLabel} ${index + 1}`}
              aria-busy={selectingId === sticker.assetId}
              data-selecting={selectingId === sticker.assetId}
              disabled={selectingId !== null}
              onClick={() => onSelect(sticker)}
              className="make-mat"
            >
              <img src={sticker.thumbnailUrl} alt="" loading="lazy" />
              {selectingId === sticker.assetId && <Loader2 className="animate-spin" aria-hidden="true" />}
            </button>
          ))}
        </div>
      )}
    </Modal>
  )
}

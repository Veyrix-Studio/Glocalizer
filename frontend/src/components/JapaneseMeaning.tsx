import { useEffect, useRef, useState } from 'react'
import { LoaderCircle } from 'lucide-react'
import type { JapaneseMeaning as Meaning } from '../lib/api'
import { useUploads } from '../store/uploads'
import JapaneseSpeech from './JapaneseSpeech'
import Button from './Button'

type Props = { fileId: string; regionId: string; text: string }
export default function JapaneseMeaning(props: Props) {
  const { explainJapanese } = useUploads()
  return <JapaneseMeaningPanel {...props} explainJapanese={explainJapanese} />
}
export function JapaneseMeaningPanel({ fileId, regionId, text, explainJapanese }: Props & {
  explainJapanese: (fileId: string, regionId: string, text: string) => Promise<{ text: string; explanation: Meaning }>
}) {
  const [result, setResult] = useState<{ text: string; explanation: Meaning }>()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(false)
  const requestId = useRef(0)
  const currentText = useRef(text.trim())
  currentText.current = text.trim()
  const stale = !!result && result.text !== text.trim()
  useEffect(() => {
    requestId.current++
    setBusy(false)
    setError(false)
    const counter = requestId
    return () => { counter.current++ }
  }, [text])
  async function check() {
    const requestedText = text.trim()
    const id = ++requestId.current
    setBusy(true); setError(false)
    try {
      const response = await explainJapanese(fileId, regionId, requestedText)
      if (id !== requestId.current || currentText.current !== requestedText) return
      if (response.text !== requestedText) throw new Error('Mismatched explanation')
      setResult(response)
    } catch { if (id === requestId.current) setError(true) }
    finally { if (id === requestId.current) setBusy(false) }
  }
  return <section lang="ko" aria-label="일본어 한국어 뜻풀이" className="ed-box is-meaning" data-japanese-meaning>
    {stale && <p className="ed-label">수정 전 설명이에요. 바꾼 문구의 뜻을 다시 확인해 주세요.</p>}
    {result ? <div className={stale ? 'text-sub' : ''}>
      {stale && <p className="break-words text-xs">이전 문구: {result.text}</p>}
      <p className="break-words"><strong>한국어 뜻 </strong>{result.explanation.meaning}</p>
      <p className="mt-1 break-words"><strong>말투 </strong>{result.explanation.register}</p>
      <details><summary className="min-h-11 cursor-pointer py-3 font-semibold">더 알아보기</summary>
        <p><strong>사용 상황 </strong>{result.explanation.usage}</p>
        <p className="mt-2"><strong>원문과의 차이 </strong>{result.explanation.nuance}</p>
        <p className="mt-2">{result.explanation.recommendation}</p>
      </details>
    </div> : <p>일본어를 몰라도 뜻과 말투를 확인할 수 있어요.</p>}
    <div className="ed-box-actions">
      {(!result || stale || error) && <Button type="button" onClick={() => void check()} disabled={busy || !text.trim()} variant="outline" size="sm">
        {busy && <LoaderCircle className="h-4 w-4 animate-spin motion-reduce:animate-none" aria-hidden="true" />}<span>{busy ? '뜻을 확인하고 있어요…' : error ? '뜻풀이 다시 시도' : stale ? '수정한 문구 뜻 확인' : '한국어 뜻과 말투 확인'}</span>
      </Button>}
      <JapaneseSpeech text={text} itemKey={`${fileId}:${regionId}`} />
    </div>
    <p role="status" aria-live="polite" className="text-xs text-sub empty:hidden">{error ? '설명을 불러오지 못했어요. 문구 편집과 다운로드는 계속할 수 있어요.' : busy ? '한국어 설명을 불러오고 있어요.' : result && !stale ? 'AI 뜻풀이예요. 문맥에 따라 해석이 달라질 수 있어요.' : ''}</p>
  </section>
}

import { Square, Volume2 } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { useSiteLang } from '../i18n/LanguageContext'
import { workflowCopy } from '../i18n/workflow'
import Button from './Button'

export default function JapaneseSpeech({ text, itemKey }: { text: string; itemKey: string }) {
  const { lang } = useSiteLang()
  const w = workflowCopy[lang]
  const [hasVoice, setHasVoice] = useState<boolean | null>(null)
  const [slow, setSlow] = useState(false)
  const [playing, setPlaying] = useState(false)
  const [failed, setFailed] = useState(false)
  const utterance = useRef<SpeechSynthesisUtterance | null>(null)
  useEffect(() => {
    if (!('speechSynthesis' in window)) return
    const synth = window.speechSynthesis
    const refresh = () => setHasVoice(synth.getVoices().some(voice => /^ja(?:-|_)/i.test(voice.lang) || voice.lang === 'ja'))
    // Some browsers populate voices only after their first getVoices() call.
    if (synth.getVoices().length) refresh()
    synth.addEventListener('voiceschanged', refresh)
    const timer = setTimeout(refresh, 1500)
    return () => { clearTimeout(timer); synth.removeEventListener('voiceschanged', refresh) }
  }, [])
  useEffect(() => {
    setPlaying(false)
    setFailed(false)
    return () => {
      if (utterance.current && 'speechSynthesis' in window) {
        utterance.current = null
        window.speechSynthesis.cancel()
      }
    }
  }, [text, itemKey])
  const supported = typeof window !== 'undefined' && 'speechSynthesis' in window && 'SpeechSynthesisUtterance' in window
  const toggle = () => {
    if (!supported) return
    const synth = window.speechSynthesis
    if (playing) { utterance.current = null; synth.cancel(); setPlaying(false); return }
    const voice = synth.getVoices().find(value => /^ja(?:-|_)/i.test(value.lang) || value.lang === 'ja')
    if (!voice) { setHasVoice(false); return }
    setHasVoice(true)
    setFailed(false)
    synth.cancel()
    const next = new SpeechSynthesisUtterance(text)
    next.voice = voice
    next.lang = 'ja-JP'
    next.rate = slow ? 0.65 : 0.9
    next.onend = () => { if (utterance.current === next) { utterance.current = null; setPlaying(false) } }
    next.onerror = () => { if (utterance.current === next) { utterance.current = null; setPlaying(false); setFailed(true) } }
    utterance.current = next
    setPlaying(true)
    try { synth.speak(next) } catch { utterance.current = null; setPlaying(false); setFailed(true) }
  }
  return <>
    <Button type="button" onClick={toggle} disabled={!supported || !text.trim() || hasVoice === false} aria-pressed={playing} variant="outline" size="sm">
      {playing ? <Square className="h-4 w-4" aria-hidden="true" /> : <Volume2 className="h-4 w-4" aria-hidden="true" />}<span>{playing ? w.stop : w.listen}</span>
    </Button>
    <label className="flex min-h-11 cursor-pointer items-center gap-2 px-1"><input type="checkbox" className="h-5 w-5 accent-ink" checked={slow} disabled={playing} onChange={event => setSlow(event.target.checked)} />{{ ko: '느리게 듣기', en: 'Listen slowly', ja: 'ゆっくり聞く', zh: '慢速播放' }[lang]}</label>
    {(!supported || hasVoice === false || failed) && <p role="status" className="w-full text-xs text-sub">{failed ? w.speechFailed : w.noVoice}</p>}
  </>
}

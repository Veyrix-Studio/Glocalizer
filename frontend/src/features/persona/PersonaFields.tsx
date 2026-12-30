import { ChevronDown } from 'lucide-react'
import { useId, useState } from 'react'
import { useSiteLang } from '../../i18n/LanguageContext'
import { personaCopy } from '../../i18n/persona'
import { personaPayload, type PersonaDraft } from './persona'

const FIELDS = [
  { key: 'personality', label: 'personaPersonality', placeholder: 'personaPersonalityPlaceholder', maxLength: 80 },
  { key: 'speechStyle', label: 'personaSpeechStyle', placeholder: 'personaSpeechStylePlaceholder', maxLength: 80 },
  { key: 'age', label: 'personaAge', placeholder: 'personaAgePlaceholder', maxLength: 20 },
  { key: 'avoidExpressions', label: 'personaAvoid', placeholder: 'personaAvoidPlaceholder', maxLength: 330 },
] as const

export default function PersonaFields({ value, onChange, disabled }: { value: PersonaDraft; onChange: (next: PersonaDraft) => void; disabled?: boolean }) {
  const { lang } = useSiteLang()
  const copy = personaCopy(lang)
  const id = useId()
  // 선택 항목이라 기본은 접어 두고, 이미 적은 값이 있으면 펼친다.
  const [open, setOpen] = useState(() => personaPayload(value) !== null)

  return (
    <div className="make-fold" data-open={open}>
      <button type="button" aria-expanded={open} aria-controls={`${id}-panel`} disabled={disabled} onClick={() => setOpen(v => !v)}>
        <span className="make-label">{copy.personaTitle}<small>{copy.personaOptional}</small></span>
        <ChevronDown aria-hidden="true" />
      </button>
      {open && (
        <div id={`${id}-panel`}>
          <p className="make-hint">{copy.personaDesc}</p>
          <div className="localize-persona">
            {FIELDS.map(field => (
              <label key={field.key}>
                <span>{copy[field.label]}</span>
                <input
                  className="ui-input"
                  value={value[field.key]}
                  onChange={event => onChange({ ...value, [field.key]: event.target.value })}
                  placeholder={copy[field.placeholder]}
                  maxLength={field.maxLength}
                  disabled={disabled}
                />
              </label>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}

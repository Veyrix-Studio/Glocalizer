import { useEffect, useRef } from 'react'

/** 떠 있는 창의 공통 동작: 바깥을 누르거나 초점이 나가면 닫고, Esc로 닫으면 연 버튼(안에서 처음 나오는 펼침 버튼)으로 초점을 돌려준다. */
export function usePopover<T extends HTMLElement>(open: boolean, onClose: () => void) {
  const ref = useRef<T>(null)
  const closeRef = useRef(onClose)
  closeRef.current = onClose

  useEffect(() => {
    const root = ref.current
    if (!open || !root) return
    const onPointerDown = (event: PointerEvent) => { if (!root.contains(event.target as Node)) closeRef.current() }
    const onFocusOut = (event: FocusEvent) => {
      if (event.relatedTarget && !root.contains(event.relatedTarget as Node)) closeRef.current()
    }
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return
      event.preventDefault()
      root.querySelector<HTMLElement>('[aria-expanded="true"]')?.focus()
      closeRef.current()
    }
    document.addEventListener('pointerdown', onPointerDown)
    document.addEventListener('keydown', onKeyDown)
    root.addEventListener('focusout', onFocusOut)
    return () => {
      document.removeEventListener('pointerdown', onPointerDown)
      document.removeEventListener('keydown', onKeyDown)
      root.removeEventListener('focusout', onFocusOut)
    }
  }, [open])

  return ref
}

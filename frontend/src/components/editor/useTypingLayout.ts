import { useEffect, type RefObject } from 'react'

/** 휴대폰 키보드가 올라오면 화면 아래 절반이 가려진다. 패널의 글자 칸을 고치는 동안에는 에디터를
 *  키보드 위 남은 자리에 맞춰, 그림과 입력칸이 함께 보이게 한다. 모양은 editor.css의 [data-typing]에 있다. */
export function useTypingLayout(rootRef: RefObject<HTMLElement | null>, ready: boolean) {
  useEffect(() => {
    const root = rootRef.current
    const viewport = window.visualViewport
    // 화면 키보드는 손가락으로 쓰는 기기에만 있다. 컴퓨터에서 창을 낮춘 것과 헷갈리지 않는다.
    if (!ready || !root || !viewport || !window.matchMedia('(pointer: coarse)').matches) return
    const field = () => {
      const node = document.activeElement as HTMLElement | null
      return node?.matches('.studio-editor-inspector :is(textarea, input:not([type="range"], [type="color"], [type="checkbox"]))') ? node : null
    }
    // 키보드가 없을 때의 높이. 글자 칸에 초점이 없을 때만 새로 잰다.
    let fullHeight = viewport.height
    const update = () => {
      const target = field()
      if (!target) fullHeight = viewport.height
      const typing = Boolean(target) && viewport.scale < 1.05 && fullHeight - viewport.height > 120
      if (typing) {
        root.style.setProperty('--typing-top', `${viewport.offsetTop}px`)
        root.style.setProperty('--typing-height', `${viewport.height}px`)
      }
      if (typing === root.hasAttribute('data-typing')) return
      root.toggleAttribute('data-typing', typing)
      const pane = target?.closest<HTMLElement>('.ed-pane')
      if (!typing || !pane || !target) return
      // scrollIntoView는 페이지까지 움직이므로 패널만 넘긴다.
      const box = pane.getBoundingClientRect(), item = target.getBoundingClientRect()
      pane.scrollBy({ top: item.top - box.top - Math.max(8, (box.height - item.height) / 2), behavior: 'instant' })
    }
    // 다른 글자 칸으로 옮기는 동안에는 초점이 잠깐 비므로 다음 순간에 확인한다.
    const later = () => window.setTimeout(update)
    viewport.addEventListener('resize', update)
    viewport.addEventListener('scroll', update)
    document.addEventListener('focusin', later)
    document.addEventListener('focusout', later)
    return () => {
      viewport.removeEventListener('resize', update)
      viewport.removeEventListener('scroll', update)
      document.removeEventListener('focusin', later)
      document.removeEventListener('focusout', later)
    }
  }, [rootRef, ready])
}

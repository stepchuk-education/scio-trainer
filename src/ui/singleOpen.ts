import { useCallback, useEffect, useRef, useState } from 'react'

/* One thing open at a time, across the whole page: when something opens (a row, a tile, a details panel),
   whatever else was open closes by itself. Things that contain the one being opened stay open (a panel and the
   row inside it), so nesting still works. Attach the returned ref to the element that wraps the toggle and its content. */

const bus = new EventTarget()

export function useSingleOpen<T>(closed: T, initial: T = closed) {
  const [value, setValue] = useState<T>(initial)
  const ref = useRef<HTMLElement | null>(null)
  useEffect(() => {
    const onOpen = (e: Event) => {
      const from = (e as CustomEvent<HTMLElement | null>).detail
      const me = ref.current
      if (!me || !from || from === me) return
      if (me.contains(from) || from.contains(me)) return // a parent or a child of the one that opened: keep
      setValue(closed)
    }
    bus.addEventListener('open', onOpen)
    return () => bus.removeEventListener('open', onOpen)
  }, [closed])
  const set = useCallback((v: T) => {
    setValue(v)
    if (v !== closed) bus.dispatchEvent(new CustomEvent('open', { detail: ref.current }))
  }, [closed])
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return [value, set, ref as React.MutableRefObject<any>] as const
}

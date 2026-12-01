import { useNavigate } from 'react-router-dom'

/** Go back to where she came from; if the page was opened directly (no in-app history), go to `fallback`. */
export function useBack(fallback: string) {
  const nav = useNavigate()
  return () => {
    const idx = (window.history.state as { idx?: number } | null)?.idx ?? 0
    if (idx > 0) nav(-1)
    else nav(fallback)
  }
}

export function BackLink({ fallback, label = 'Back' }: { fallback: string; label?: string }) {
  const back = useBack(fallback)
  return <button type="button" onClick={back} className="text-sm font-bold underline">← {label}</button>
}

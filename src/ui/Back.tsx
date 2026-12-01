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
  return (
    <button type="button" onClick={back}
      className="sticky top-3 z-20 mb-4 inline-flex items-center gap-2 rounded-full border border-line bg-bg/70 px-4 py-2 text-sm font-bold shadow-sm backdrop-blur-md transition hover:bg-fg hover:text-bg">
      <span aria-hidden>←</span>{label}
    </button>
  )
}

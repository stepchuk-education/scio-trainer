import { Component, type ReactNode } from 'react'

/* When something breaks, never a white screen: a short note and one button that gets a fresh copy of the app.
   It clears only the app's own files (service worker and its caches) — her answers and words stay on the device
   and on the server. The error text is shown small, so a screenshot tells the teacher what happened. */

export async function freshApp() {
  try {
    const regs = (await navigator.serviceWorker?.getRegistrations?.()) ?? []
    await Promise.all(regs.map((r) => r.unregister()))
    const keys = (await caches?.keys?.()) ?? []
    await Promise.all(keys.map((k) => caches.delete(k)))
  } catch { /* nothing to clear */ }
  location.replace('/?fresh=' + Date.now())
}

export function CrashScreen({ error }: { error?: string }) {
  return (
    <div style={{ minHeight: '100dvh', display: 'grid', placeItems: 'center', padding: 24, background: '#F4F3EF', color: '#191919', fontFamily: 'system-ui, sans-serif', textAlign: 'center' }} lang="uk">
      <div style={{ maxWidth: 420 }}>
        <div style={{ fontSize: 44 }}>🛠</div>
        <h1 style={{ fontSize: 26, fontWeight: 900, margin: '12px 0 8px' }}>Щось пішло не так</h1>
        <p style={{ fontWeight: 600, lineHeight: 1.45 }}>Натисни кнопку — застосунок завантажить свіжу версію. Твої відповіді й слова нікуди не зникнуть.</p>
        <button onClick={() => void freshApp()} style={{ marginTop: 18, padding: '12px 26px', borderRadius: 999, border: 0, background: '#FA841A', color: '#191919', fontWeight: 800, fontSize: 16 }}>Оновити застосунок</button>
        <p style={{ marginTop: 14, fontSize: 13, opacity: 0.7 }}>Не допомогло? Надішли скріншот цього екрана викладачу.</p>
        {error && <p style={{ marginTop: 16, fontSize: 11, opacity: 0.5, wordBreak: 'break-word', fontFamily: 'ui-monospace, monospace' }}>{error.slice(0, 300)}<br />build {__BUILD__}</p>}
      </div>
    </div>
  )
}

export class CrashGuard extends Component<{ children: ReactNode }, { error: string | null }> {
  state = { error: null as string | null }
  static getDerivedStateFromError(e: unknown) { return { error: e instanceof Error ? `${e.name}: ${e.message}` : String(e) } }
  render() { return this.state.error ? <CrashScreen error={this.state.error} /> : this.props.children }
}

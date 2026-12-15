import { useSyncExternalStore } from 'react'
import { registerSW } from 'virtual:pwa-register'

/* App updates. The service worker updates itself (autoUpdate), but an app installed on a phone can keep
   an old version open for a long time. So the app also asks the server which build is live (/version.json,
   never cached) — every 30 minutes and whenever it comes back to the screen — and if it differs from its own,
   a banner offers “Оновити” (one tap: fetch the new version and reload). */

let need = false
let checking = false
const subs = new Set<() => void>()
const emit = () => subs.forEach((f) => f())
let reg: ServiceWorkerRegistration | undefined

async function serverBuild(): Promise<string | null> {
  try {
    const r = await fetch(`/version.json?t=${Date.now()}`, { cache: 'no-store' })
    if (!r.ok) return null
    return ((await r.json()) as { build?: string }).build ?? null
  } catch { return null } // offline or dev
}

async function check(): Promise<boolean> {
  const b = await serverBuild()
  const fresh = !!b && b !== __BUILD__
  if (fresh !== need) { need = fresh; emit() }
  return need
}

export function startUpdates() {
  registerSW({ immediate: true, onRegisteredSW(_url, r) { reg = r } })
  void check()
  setInterval(() => { void check() }, 30 * 60_000)
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') void check() })
}

/** Ask the server now (Settings button). */
export async function checkForUpdate(): Promise<boolean> {
  checking = true; emit()
  const r = await check()
  checking = false; emit()
  return r
}

/** Get the new version and reload. */
export async function applyUpdate() {
  try { await reg?.update() } catch { /* offline */ }
  // the new service worker takes over by itself (autoUpdate); give it a moment, then reload
  await new Promise((r) => setTimeout(r, 1200))
  location.reload()
}

export function useUpdate() {
  const snap = useSyncExternalStore((f) => { subs.add(f); return () => { subs.delete(f) } }, () => `${need}|${checking}`)
  const [n, c] = snap.split('|')
  return { needRefresh: n === 'true', checking: c === 'true' }
}

/** The build open on this device: date and time (Bratislava) and the commit. */
export function versionLabel() {
  const [sha, when] = __BUILD__.split(' · ')
  const d = when ? new Date(when.replace(' UTC', ':00Z').replace(' ', 'T')) : null
  const t = d && !Number.isNaN(+d) ? d.toLocaleString('uk-UA', { timeZone: 'Europe/Bratislava', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : (when ?? '')
  return { text: t, sha }
}

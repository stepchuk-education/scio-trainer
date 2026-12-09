import { supabase } from './supabase'

/* Push notifications in the browser: permission, subscription (saved in push_subscriptions),
   a test push, and — for the teacher, once — generating the key pair right in the browser,
   so the private key never leaves her hands. */

export type PushSupport = 'ok' | 'ios-install' | 'unsupported' | 'no-cloud'

const isIos = () => /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
const standalone = () => window.matchMedia?.('(display-mode: standalone)').matches || (navigator as unknown as { standalone?: boolean }).standalone === true

export function pushSupport(): PushSupport {
  if (!supabase) return 'no-cloud'
  if (typeof window === 'undefined' || !('serviceWorker' in navigator)) return 'unsupported'
  // iPhone: notifications work only for the app added to the home screen (iOS 16.4+)
  if (isIos() && !standalone()) return 'ios-install'
  if (!('PushManager' in window) || !('Notification' in window)) return 'unsupported'
  return 'ok'
}

const b64urlToBytes = (s: string) => {
  const pad = '='.repeat((4 - (s.length % 4)) % 4)
  const raw = atob((s + pad).replace(/-/g, '+').replace(/_/g, '/'))
  return Uint8Array.from(raw, (c) => c.charCodeAt(0))
}
const bytesToB64url = (b: ArrayBuffer) => btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')

export async function vapidPublic(): Promise<string | null> {
  if (!supabase) return null
  const { data } = await supabase.from('app_config').select('value').eq('key', 'vapid_public').maybeSingle()
  return (data?.value as string | undefined) ?? null
}

async function registration() {
  return navigator.serviceWorker.ready
}

export async function isSubscribed(): Promise<boolean> {
  if (pushSupport() !== 'ok') return false
  const reg = await registration()
  return !!(await reg.pushManager.getSubscription()) && Notification.permission === 'granted'
}

/** Ask permission, subscribe this device and save it. Returns a short reason when it can’t. */
/** The reason the last save failed (shown in Settings, so a silent failure can't hide). */
export let lastPushError = ''

async function save(userId: string, sub: PushSubscription): Promise<boolean> {
  const j = sub.toJSON() as { endpoint: string; keys: { p256dh: string; auth: string } }
  const { error } = await supabase!.from('push_subscriptions').upsert({ endpoint: j.endpoint, user_id: userId, p256dh: j.keys.p256dh, auth: j.keys.auth }, { onConflict: 'endpoint' })
  lastPushError = error ? `${error.code ?? ''} ${error.message}`.trim() : ''
  return !error
}

/** Ask permission, subscribe this device and save it. Returns a short reason when it can’t. */
export async function subscribe(userId: string): Promise<'ok' | 'denied' | 'no-key' | 'error'> {
  if (!supabase || pushSupport() !== 'ok') return 'error'
  const key = await vapidPublic()
  if (!key) return 'no-key'
  const perm = await Notification.requestPermission()
  if (perm !== 'granted') return 'denied'
  try {
    const reg = await registration()
    let sub = await reg.pushManager.getSubscription()
    // a subscription made with another key (keys were re-created) can't receive anything: make a fresh one
    const made = sub?.options?.applicationServerKey ? bytesToB64url(sub.options.applicationServerKey) : null
    if (sub && made && made !== key) { await sub.unsubscribe(); sub = null }
    sub ??= await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64urlToBytes(key) })
    return (await save(userId, sub)) ? 'ok' : 'error'
  } catch (e) {
    lastPushError = String(e)
    return 'error'
  }
}

/** If this device is subscribed in the browser, make sure the server has it too (self-healing). */
export async function syncSubscription(userId: string): Promise<boolean> {
  if (!supabase || pushSupport() !== 'ok' || Notification.permission !== 'granted') return false
  const key = await vapidPublic()
  const reg = await registration()
  const sub = await reg.pushManager.getSubscription()
  if (!sub || !key) return false
  const made = sub.options?.applicationServerKey ? bytesToB64url(sub.options.applicationServerKey) : null
  if (made && made !== key) return (await subscribe(userId)) === 'ok'
  return save(userId, sub)
}

export async function unsubscribe(): Promise<void> {
  if (!supabase || pushSupport() !== 'ok') return
  const reg = await registration()
  const sub = await reg.pushManager.getSubscription()
  if (!sub) return
  await supabase.from('push_subscriptions').delete().eq('endpoint', sub.endpoint)
  await sub.unsubscribe()
}

/** A test push to this user's devices; on failure a short reason to show. */
export async function sendTest(userId: string): Promise<{ ok: boolean; reason?: string }> {
  if (!supabase) return { ok: false, reason: 'немає зв’язку з сервером' }
  if (!(await syncSubscription(userId))) return { ok: false, reason: lastPushError ? `сервер не зберіг підписку (${lastPushError})` : 'цей пристрій не підписаний — вимкни й знову увімкни сповіщення' }
  const { data, error } = await supabase.functions.invoke('push-reminders', { body: { test: true } })
  const d = data as { ok?: boolean; devices?: number; errors?: string[]; reason?: string } | null
  if (d?.ok) return { ok: true }
  if (error && !d) return { ok: false, reason: `функція не відповіла (${error.message})` }
  if (d?.devices === 0) return { ok: false, reason: d.errors?.[0] ? `сервер не бачить підписки (${d.errors[0]})` : 'сервер не бачить підписки цього пристрою' }
  return { ok: false, reason: d?.errors?.[0] ?? d?.reason ?? 'невідома помилка' }
}

/** A fresh VAPID key pair (P-256), made in this browser. The public key goes to the app, the private one to Supabase secrets. */
export async function generateVapid(): Promise<{ publicKey: string; privateKey: string }> {
  const pair = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify'])
  const publicKey = bytesToB64url(await crypto.subtle.exportKey('raw', pair.publicKey))
  const jwk = await crypto.subtle.exportKey('jwk', pair.privateKey)
  return { publicKey, privateKey: jwk.d! }
}

export async function saveVapidPublic(k: string): Promise<boolean> {
  if (!supabase) return false
  const { error } = await supabase.rpc('set_vapid_public', { k })
  return !error
}

/** The hour (Bratislava time) for the daily reminder, kept on this user's subscriptions. */
export async function getRemindHour(userId: string): Promise<number> {
  if (!supabase) return 19
  const { data } = await supabase.from('push_subscriptions').select('remind_hour').eq('user_id', userId).order('created_at', { ascending: false }).limit(1).maybeSingle()
  return (data?.remind_hour as number | undefined) ?? 19
}
export async function setRemindHour(userId: string, h: number): Promise<boolean> {
  if (!supabase) return false
  const { error } = await supabase.from('push_subscriptions').update({ remind_hour: h }).eq('user_id', userId)
  return !error
}

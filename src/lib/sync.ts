import { db, PK, type SyncTable } from './db'
import { supabase } from './supabase'

export type SyncState = 'local' | 'idle' | 'syncing' | 'offline' | 'error'

let state: SyncState = supabase ? 'idle' : 'local'
let pending = 0
let lastError = ''
const listeners = new Set<() => void>()
const emit = () => listeners.forEach((l) => l())

/** true once a full sync has finished in this session (the device has the server's data) */
let syncedOnce = false
export function getSync() { return { state, pending, lastError, missing: [...missing], synced: syncedOnce } }
export function onSync(l: () => void) { listeners.add(l); return () => { listeners.delete(l) } }

const TABLES: SyncTable[] = ['word_progress', 'review_log', 'game_sessions', 'custom_words', 'student_settings', 'test_results', 'week_status', 'item_attempts', 'theory_marks']

/** server tables not created yet (a new SQL migration not run): their rows wait on the device */
const missing = new Set<SyncTable>()

let studentId: string | null = null
let timer: ReturnType<typeof setTimeout> | null = null
let running = false

/** Teacher preview: trainers work, but nothing is saved. */
let readOnly = false
export function setReadOnly(v: boolean) { readOnly = v }
export const isReadOnly = () => readOnly

/** Save a row locally and queue it for the server. */
export async function write<T extends object>(table: SyncTable, row: T, opts: { force?: boolean } = {}) {
  if (readOnly && !opts.force) return
  await db.transaction('rw', db.table(table), db.outbox, async () => {
    await db.table(table).put(row)
    if (supabase) await db.outbox.add({ table, row: row as Record<string, unknown> })
  })
  scheduleSync(800)
}

export function scheduleSync(ms = 0) {
  if (!supabase) return
  if (timer) clearTimeout(timer)
  timer = setTimeout(() => { void syncNow() }, ms)
}

async function refreshPending() {
  pending = await db.outbox.count()
}


async function push() {
  const rows = await db.outbox.orderBy('seq').toArray()
  if (!rows.length) return
  const byTable = new Map<SyncTable, typeof rows>()
  for (const r of rows) byTable.set(r.table, [...(byTable.get(r.table) ?? []), r])
  for (const [table, items] of byTable) {
    // collapse to latest version per primary key
    const keyCols = PK[table].split(',')
    const latest = new Map<string, Record<string, unknown>>()
    for (const it of items) {
      const { synced_at: _drop, ...clean } = it.row as Record<string, unknown>
      latest.set(keyCols.map((k) => String(clean[k])).join('|'), clean)
    }
    const { error } = await supabase!.from(table).upsert([...latest.values()], { onConflict: PK[table] })
    if (error) {
      // table not created on the server yet (new migration not run): keep the rows queued, sync the rest
      if (error.code === 'PGRST205' || error.code === '42P01' || error.code === '42501') { missing.add(table); continue }
      throw error
    }
    await db.outbox.bulkDelete(items.map((i) => i.seq!))
  }
}

/** Wipe this student's data on this device (after the teacher reset it, or in local mode). */
export async function wipeLocal(sid: string) {
  await db.transaction('rw', [...TABLES.map((t) => db.table(t)), db.outbox, db.meta], async () => {
    for (const t of TABLES) await db.table(t).where('student_id').equals(sid).delete()
    await db.outbox.clear()
    const keys = (await db.meta.toArray()).map((m) => m.key).filter((k) => k.startsWith(`pulled:${sid}:`))
    await db.meta.bulkDelete(keys)
  })
  try { for (const k of Object.keys(localStorage)) if (k.startsWith(`scio.mock.${sid}.`)) localStorage.removeItem(k) } catch { /* ignore */ }
}

/** If the teacher reset the results on the server, clear this device too (once per reset). */
async function checkReset(sid: string) {
  const { data, error } = await supabase!.from('profiles').select('reset_at').eq('id', sid).maybeSingle()
  if (error || !data?.reset_at) return // column not added yet (SQL 004) or never reset
  const key = `reset:${sid}`
  const seen = (await db.meta.get(key))?.value as string | undefined
  if (seen && Date.parse(seen) >= Date.parse(data.reset_at)) return
  // a device that never synced this student holds nothing old: just remember the reset
  const synced = (await db.meta.toArray()).some((m) => m.key.startsWith(`pulled:${sid}:`))
  if (seen || synced) await wipeLocal(sid)
  await db.meta.put({ key, value: data.reset_at })
}

async function pull(sid: string) {
  for (const table of TABLES) {
    if (missing.has(table)) continue
    const metaKey = `pulled:${sid}:${table}`
    const since = ((await db.meta.get(metaKey))?.value as string) ?? '1970-01-01T00:00:00Z'
    const { data, error } = await supabase!
      .from(table).select('*').eq('student_id', sid).gt('synced_at', since).order('synced_at').limit(5000)
    if (error) {
      if (error.code === 'PGRST205' || error.code === '42P01' || error.code === '42501') { missing.add(table); continue }
      throw error
    }
    if (!data?.length) continue
    await db.transaction('rw', db.table(table), db.meta, async () => {
      for (const remote of data) {
        const keyCols = PK[table].split(',')
        const key = keyCols.length > 1 ? keyCols.map((k) => remote[k]) : remote[keyCols[0]]
        const local = await db.table(table).get(key)
        if (!local || Date.parse(remote.updated_at) >= Date.parse(local.updated_at)) await db.table(table).put(remote)
      }
      await db.meta.put({ key: metaKey, value: data[data.length - 1].synced_at })
    })
  }
}

export async function syncNow() {
  if (!supabase || running) return
  if (typeof navigator !== 'undefined' && !navigator.onLine) { state = 'offline'; await refreshPending(); emit(); return }
  running = true
  missing.clear()
  state = 'syncing'; emit()
  try {
    // a reset by the teacher comes first: otherwise changes still queued on this device would be
    // sent back to the server and bring the old results back
    if (studentId) await checkReset(studentId)
    await push()
    if (studentId) await pull(studentId)
    state = 'idle'; lastError = ''; syncedOnce = true
  } catch (e) {
    state = navigator.onLine ? 'error' : 'offline'
    lastError = e instanceof Error ? e.message : String((e as { message?: string })?.message ?? e)
  } finally {
    running = false
    await refreshPending()
    emit()
  }
}

let started = false
export function startSync(sid: string) {
  studentId = sid
  if (!supabase) return
  void syncNow()
  if (started) return
  started = true
  window.addEventListener('online', () => scheduleSync())
  window.addEventListener('offline', () => { state = 'offline'; emit() })
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') scheduleSync() })
  setInterval(() => scheduleSync(), 60_000)
}

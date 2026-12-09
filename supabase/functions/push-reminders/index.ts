// SCIO Trainer · push-reminders (Supabase Edge Function)
//
// Runs every hour (pg_cron, see supabase/migrations/006_push.sql) and decides by Bratislava time (SCIO is for Slovakia) what to send:
//   students — at the hour they chose in Settings (19:00 by default): at most ONE reminder a day
//              (exam tomorrow → 7 days to exam → streak → 5 words → games);
//              Monday 09:00: the new week is open (+ the mock test of that week); exam day 08:00: good luck.
//   teacher  — every hour: new student waiting for approval, a note flagged 🚩 by a student;
//              19:00: students 3 days without practice; Sunday 19:00: the week in short.
// Also: POST {"test": true} with a signed-in user's token sends a test notification to that user.
//
// Secrets (Dashboard → Edge Functions → Secrets): VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY.
// SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are provided by Supabase automatically.

import webpush from 'npm:web-push@3.6.7'
import { createClient } from 'npm:@supabase/supabase-js@2'

const SITE = 'https://scio-abroad.pages.dev'
/** The server key: projects on the new API keys get SUPABASE_SECRET_KEYS (JSON), older ones SUPABASE_SERVICE_ROLE_KEY. */
function serverKey(): string {
  const raw = Deno.env.get('SUPABASE_SECRET_KEYS')
  if (raw) {
    try { const m = JSON.parse(raw) as Record<string, string>; const k = m.default ?? Object.values(m)[0]; if (k) return k } catch { /* not JSON */ }
  }
  return Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
}
const db = createClient(Deno.env.get('SUPABASE_URL')!, serverKey(), { auth: { persistSession: false, autoRefreshToken: false } })
webpush.setVapidDetails(SITE, Deno.env.get('VAPID_PUBLIC_KEY')!, Deno.env.get('VAPID_PRIVATE_KEY')!)

// programme calendar (src/content/program.json) and the weeks with an in-app mock test (src/lib/mock.ts)
const WEEKS: Array<{ n: number; start: string }> = [
  { n: 1, start: '2026-12-01' }, { n: 2, start: '2026-12-08' }, { n: 3, start: '2026-12-15' }, { n: 4, start: '2026-12-22' },
  { n: 5, start: '2026-12-29' }, { n: 6, start: '2027-01-05' }, { n: 7, start: '2027-01-12' }, { n: 8, start: '2027-01-19' },
  { n: 9, start: '2027-01-26' }, { n: 10, start: '2027-02-02' }, { n: 11, start: '2027-02-09' },
]
const MOCK_WEEKS = { en: [2, 7], gap: [5, 8] }

interface Push { title: string; body: string; url: string; tag: string }

// the test button calls this function straight from the browser, so it must answer the CORS check
const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...CORS, 'Content-Type': 'application/json' } })
type Info = { address?: 'she' | 'he'; tests?: 'en' | 'gap' | 'both'; dateKnown?: boolean; attempts?: 1 | 2 }
type Note = { id: string; t: string; d: boolean; p?: boolean }

const DAY = 86_400_000
const addDays = (d: string, n: number) => new Date(Date.parse(d + 'T12:00:00Z') + n * DAY).toISOString().slice(0, 10)

/** Bratislava date, hour and weekday (0 = Sunday). */
function kyiv(now = new Date()) {
  const parts = Object.fromEntries(new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Bratislava', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', hourCycle: 'h23', weekday: 'short' })
    .formatToParts(now).map((p) => [p.type, p.value]))
  return { day: `${parts.year}-${parts.month}-${parts.day}`, hour: Number(parts.hour), wd: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(parts.weekday as string) }
}

function readTagged<T>(rules: unknown, prefix: string): T[] {
  return (Array.isArray(rules) ? rules : []).filter((x): x is string => typeof x === 'string' && x.startsWith(prefix))
    .flatMap((x) => { try { return [JSON.parse(x.slice(prefix.length)) as T] } catch { return [] } })
}

/** Send once: the (user, kind, day) row in push_log is the lock. */
async function sendOnce(userId: string, kind: string, day: string, p: Push): Promise<boolean> {
  const { error } = await db.from('push_log').insert({ user_id: userId, kind, day })
  if (error) return false // already sent (primary key) or no access
  return deliver(userId, p)
}

async function deliver(userId: string, p: Push): Promise<boolean> {
  return (await deliverDetailed(userId, p)).sent > 0
}

/** Send to every device of the user; report what happened (for the test button). */
async function deliverDetailed(userId: string, p: Push): Promise<{ devices: number; sent: number; errors: string[] }> {
  const { data: subs, error: qe } = await db.from('push_subscriptions').select('endpoint, p256dh, auth').eq('user_id', userId)
  let sent = 0
  const errors: string[] = []
  if (qe) errors.push(`db: ${qe.message}`)
  for (const s of subs ?? []) {
    try {
      await webpush.sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, JSON.stringify(p), { TTL: 60 * 60 * 6 })
      sent++
    } catch (e) {
      const err = e as { statusCode?: number; body?: string; message?: string }
      errors.push(`${err.statusCode ?? ''} ${(err.body || err.message || String(e)).slice(0, 160)}`.trim())
      if (err.statusCode === 404 || err.statusCode === 410) await db.from('push_subscriptions').delete().eq('endpoint', s.endpoint) // the phone unsubscribed
    }
  }
  return { devices: subs?.length ?? 0, sent, errors }
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS })
  const body = await req.json().catch(() => ({})) as { test?: boolean }

  // a test notification for the signed-in user (button in Settings)
  if (body.test) {
    const token = (req.headers.get('Authorization') ?? '').replace('Bearer ', '')
    const { data } = await db.auth.getUser(token)
    if (!data.user) return json({ ok: false, reason: 'not signed in' }, 401)
    try {
      const r = await deliverDetailed(data.user.id, { title: 'SCIO · Reminders are on ✓', body: 'Так виглядатимуть нагадування.', url: '/', tag: 'test' })
      return json({ ok: r.sent > 0, ...r })
    } catch (e) {
      return json({ ok: false, reason: String(e).slice(0, 200) }, 500)
    }
  }

  // otherwise only the hourly schedule may call
  const { data: allowed, error: ce } = await db.rpc('push_cron_ok', { token: req.headers.get('x-cron-secret') ?? '' })
  if (ce) return json({ ok: false, reason: `db: ${ce.message}` }, 500)
  if (!allowed) return new Response('forbidden', { status: 403 })

  const { day: today, hour, wd } = kyiv()
  const sent: string[] = []

  // who is subscribed at all (nobody → nothing to do)
  const { data: subRows } = await db.from('push_subscriptions').select('user_id, remind_hour, created_at').order('created_at')
  const subscribed = new Set((subRows ?? []).map((r) => r.user_id as string))
  // the reminder hour a student chose (the latest device wins; 19:00 by default)
  const remindHour = new Map<string, number>()
  for (const r of subRows ?? []) remindHour.set(r.user_id as string, (r.remind_hour as number | null) ?? 19)
  if (!subscribed.size) return Response.json({ today, hour, sent })

  const { data: profiles } = await db.from('profiles').select('id, name, role, status, created_at')
  const { data: links } = await db.from('teacher_students').select('teacher_id, student_id')
  const { data: settings } = await db.from('student_settings').select('student_id, attempt1, attempt2, rules')
  const since = addDays(today, -8)
  const [{ data: logs }, { data: attempts }, { data: games }] = await Promise.all([
    db.from('review_log').select('student_id, day, action').gte('day', since),
    db.from('item_attempts').select('student_id, day').gte('day', since),
    db.from('game_sessions').select('student_id, day').gte('day', since).eq('deleted', false),
  ])
  const byId = new Map((profiles ?? []).map((p) => [p.id as string, p]))
  const setOf = new Map((settings ?? []).map((s) => [s.student_id as string, s]))
  const teachers = (profiles ?? []).filter((p) => p.role === 'teacher')
  const studentsOf = (tid: string) => (links ?? []).filter((l) => l.teacher_id === tid).map((l) => l.student_id as string)

  const activeDays = (sid: string) => new Set([
    ...(logs ?? []).filter((l) => l.student_id === sid).map((l) => l.day as string),
    ...(attempts ?? []).filter((a) => a.student_id === sid).map((a) => a.day as string),
    ...(games ?? []).filter((g) => g.student_id === sid).map((g) => g.day as string),
  ])
  const lastGame = (sid: string) => (games ?? []).filter((g) => g.student_id === sid).map((g) => g.day as string).sort().pop()

  /* ───────── students ───────── */
  for (const p of (profiles ?? []).filter((x) => x.role === 'student' && x.status === 'active' && subscribed.has(x.id))) {
    const sid = p.id as string
    const s = setOf.get(sid)
    const info = readTagged<Info>(s?.rules, 'info:')[0] ?? {}
    const name = (p.name as string || '').split(' ')[0] || 'Hi'
    const she = info.address !== 'he'
    const exams = info.dateKnown === false || !s ? [] : [s.attempt1 as string, ...(info.attempts === 1 ? [] : [s.attempt2 as string])]

    // exam morning, 08:00
    if (hour === 8 && exams.includes(today)) {
      if (await sendOnce(sid, 'exam-day', today, { title: `Good luck today, ${name}! 🍀`, body: `Дихай рівно, читай уважно, не застрягай на одному питанні. Ти ${she ? 'готова' : 'готовий'} — у тебе все вийде.`, url: '/', tag: 'exam' })) sent.push(`exam-day ${name}`)
    }

    // Monday 09:00: the new week
    if (hour === 9 && wd === 1) {
      const w = WEEKS.find((x) => x.start === today)
      if (w) {
        const tests = info.tests ?? 'both'
        const mock = [...(tests !== 'gap' && MOCK_WEEKS.en.includes(w.n) ? ['English'] : []), ...(tests !== 'en' && MOCK_WEEKS.gap.includes(w.n) ? ['GAP'] : [])]
        const extra = mock.length ? ` Цього тижня — пробний тест ${mock.join(' і ')}: знайди 60 хвилин без перерви.` : ''
        if (await sendOnce(sid, 'week', today, { title: `SCIO · Week ${w.n} is open`, body: `Нова теорія, слова й секретики.${extra}`, url: '/', tag: 'week' })) sent.push(`week ${name}`)
      }
    }

    // at her chosen hour: one reminder a day, the most important first
    if (hour === (remindHour.get(sid) ?? 19)) {
      const days = activeDays(sid)
      const doneToday = (logs ?? []).filter((l) => l.student_id === sid && l.day === today).length >= 5
      let streak = 0
      for (let d = addDays(today, -1); days.has(d); d = addDays(d, -1)) streak++
      const lg = lastGame(sid)
      const noGames = lg ? Math.round((Date.parse(today) - Date.parse(lg)) / DAY) : 99
      const tomorrow = addDays(today, 1)
      let p: Push | null = null
      if (exams.includes(tomorrow)) {
        // the sweet one: how far she has come
        const words = (await db.from('word_progress').select('word_id', { count: 'exact', head: true }).eq('student_id', sid).in('status', ['learned', 'known'])).count ?? 0
        const tasks = (await db.from('item_attempts').select('id', { count: 'exact', head: true }).eq('student_id', sid)).count ?? 0
        p = { title: `Tomorrow is your day, ${name} ✨`, body: `За плечима ${words} слів і ${tasks} завдань — ти ${she ? 'пройшла' : 'пройшов'} великий шлях. Сьогодні вже нічого не вчи: виспись, поснідай і йди спокійно. We believe in you! 🍀 — ABROAD`, url: '/', tag: 'exam' }
      } else if (exams.includes(addDays(today, 7))) {
        p = { title: 'SCIO · 7 days to the exam', body: 'Найшвидше підняти бали зараз — повторити Growth points: завдання, де були помилки.', url: '/train/review', tag: 'exam' }
      } else if (streak >= 3 && !days.has(today)) {
        p = { title: `SCIO · 🔥 ${streak} days in a row`, body: 'Не загуби серію — достатньо 5 слів, це 8 хвилин.', url: '/study?set=today', tag: 'daily' }
      } else if (!doneToday) {
        p = { title: 'SCIO · Your 5 words', body: '8 хвилин — і день зараховано ✓', url: '/study?set=today', tag: 'daily' }
      } else if (noGames >= 2) {
        p = { title: 'SCIO · Play a game 🎮', body: 'Word Snow чекає. 3 хвилини гри — і слова запам’ятаються легше.', url: '/play', tag: 'daily' }
      }
      if (p && await sendOnce(sid, 'daily', today, p)) sent.push(`daily ${name}: ${p.title}`)
    }
  }

  /* ───────── teacher ───────── */
  for (const t of teachers.filter((x) => subscribed.has(x.id))) {
    const tid = t.id as string
    const mine = studentsOf(tid)

    // a new student waits for approval (checked every hour)
    for (const p of (profiles ?? []).filter((x) => x.role === 'student' && x.status === 'pending')) {
      if (await sendOnce(tid, `pending:${p.id}`, '1970-01-01', { title: 'SCIO · New student', body: `${p.name || 'Новий учень'} хоче доступ. Підтвердити →`, url: '/', tag: 'pending' })) sent.push(`pending ${p.name}`)
    }

    // a note the student flagged 🚩 (checked every hour)
    for (const sid of mine) {
      const notes = readTagged<Note>(setOf.get(sid)?.rules, 'note:').filter((n) => n.p && !n.d)
      for (const n of notes) {
        const who = byId.get(sid)?.name ?? 'Учень'
        if (await sendOnce(tid, `note:${n.id}`, '1970-01-01', { title: `SCIO · 🚩 ${who}`, body: n.t.slice(0, 140), url: `/s/${sid}`, tag: `note-${sid}` })) sent.push(`note ${who}`)
      }
    }

    if (hour === 19) {
      // students exactly 3 days without practice (sent once, on the third day)
      const quiet = mine.filter((sid) => byId.get(sid)?.status === 'active').filter((sid) => {
        const d = activeDays(sid)
        return ![0, 1, 2].some((k) => d.has(addDays(today, -k))) && d.has(addDays(today, -3))
      }).map((sid) => byId.get(sid)?.name ?? '—')
      if (quiet.length && await sendOnce(tid, 'quiet', today, { title: `SCIO · ${quiet.join(', ')}: 3 days without practice`, body: 'Можливо, варто написати й підтримати.', url: '/', tag: 'quiet' })) sent.push(`quiet ${quiet.join(',')}`)

      // Sunday: the week in short
      if (wd === 0) {
        const lines = mine.filter((sid) => byId.get(sid)?.status === 'active').map((sid) => {
          const d = activeDays(sid)
          const n = Array.from({ length: 7 }, (_, k) => addDays(today, -k)).filter((x) => d.has(x)).length
          const cards = (logs ?? []).filter((l) => l.student_id === sid && l.day > addDays(today, -7)).length
          const tasks = (attempts ?? []).filter((a) => a.student_id === sid && a.day > addDays(today, -7)).length
          return `${byId.get(sid)?.name ?? '—'}: ${n}/7 днів · ${cards} карток · ${tasks} завдань`
        })
        if (lines.length && await sendOnce(tid, 'weekly', today, { title: 'SCIO · Your week', body: lines.join('\n'), url: '/', tag: 'weekly' })) sent.push('weekly')
      }
    }
  }

  return Response.json({ today, hour, sent })
})

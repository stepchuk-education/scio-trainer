// SCIO Trainer · push-reminders (Supabase Edge Function)
//
// Runs every hour (pg_cron, see supabase/migrations/006_push.sql) and decides by Bratislava time (SCIO is for Slovakia) what to send:
//   students — at most 2 a day, never after 21:00:
//              · daily, at the hour they chose (19:00 by default): exam tomorrow → 7 days to exam → unfinished mock →
//                this week's mock (Thu, Sun) → this week's official PDF (Fri, Sun) → missed mock (1, 4, 8 days after its week) →
//                missed official PDF (2, 6 days after) → streak → words at her pace → games under 10 min today → tasks of the day;
//              · one event, 2 hours earlier: milestone (100/250/500/1000 words, 14/30 days, first mock) →
//                Sunday: the week in short + the workout → Wednesday: “pull up” (5+ words not yet);
//              · Monday 09:00: the new week (+ ★ the mock test of that week); exam day 08:00: good luck.
//   teacher  — 08:00–21:00: new student, a note flagged 🚩, a mock test finished / a PDF result entered, theory marked “?”;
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
// official SCIO tests (PDF) — a must to get to know (src/content/officialTests.ts); done = an attempt “pdf:<id>”
const PDF_TESTS: Array<{ id: string; exam: 'en' | 'gap'; week: number; title: string }> = [
  { id: 'AJ_NSZ_2025_2026_T5', exam: 'en', week: 4, title: 'SCIO English · March 2026' },
  { id: 'AJ_NSZ_2025_2026_T6_6', exam: 'en', week: 6, title: 'SCIO English · April 2026' },
  { id: 'GAP-T5-2024', exam: 'gap', week: 3, title: 'SCIO GAP' },
]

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
  const since = addDays(today, -31) // 31 days: enough for the 14 / 30 days streak milestones
  const [{ data: logs }, { data: attempts }, { data: games }, { data: todayAtt }] = await Promise.all([
    db.from('review_log').select('student_id, day, action').gte('day', since),
    db.from('item_attempts').select('student_id, day').gte('day', since),
    db.from('game_sessions').select('student_id, day, duration_s').gte('day', since).eq('deleted', false),
    // today's answers apart (a short query: the month-long one can hit the row limit)
    db.from('item_attempts').select('student_id, item_id').eq('day', today),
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
  const she = (sid: string) => (readTagged<Info>(setOf.get(sid)?.rules, 'info:')[0]?.address ?? 'she') !== 'he'

  /* ───────── students ───────── */
  // the rules: at most one daily reminder (at her hour, never after 21:00) + at most one “event” (2 hours earlier);
  // mock-test reminders replace the daily words reminder; the teacher's messages only between 08:00 and 21:00
  const [{ data: results }, { data: markers }] = await Promise.all([
    db.from('test_results').select('id, student_id, exam, kind, note, score, date, deleted, synced_at').eq('deleted', false),
    db.from('item_attempts').select('student_id, item_id, answer, created_at').like('item_id', 'ww:~p:mock:%').gte('day', addDays(today, -21)),
  ])
  const { data: pdfMarks } = await db.from('item_attempts').select('student_id, item_id').like('item_id', 'pdf:%')
  const weekOf = (d: string) => WEEKS.find((w) => d >= w.start && d <= addDays(w.start, 6)) ?? null
  const cur = weekOf(today)
  const appResults = (sid: string, exam: 'en' | 'gap') => (results ?? []).filter((r) => r.student_id === sid && r.kind === 'mock' && r.exam === exam && String(r.note).startsWith('In-app mock'))
  const examName = (e: string) => (e === 'en' ? 'English' : 'GAP')

  for (const p of (profiles ?? []).filter((x) => x.role === 'student' && x.status === 'active' && subscribed.has(x.id))) {
    const sid = p.id as string
    const s = setOf.get(sid)
    const info = readTagged<Info & { wordsPerDay?: number }>(s?.rules, 'info:')[0] ?? {}
    const name = (p.name as string || '').split(' ')[0] || 'Hi'
    const she = info.address !== 'he'
    const tests = info.tests ?? 'both'
    const exams = info.dateKnown === false || !s ? [] : [s.attempt1 as string, ...(info.attempts === 1 ? [] : [s.attempt2 as string])]
    const perDay = info.wordsPerDay === 10 || info.wordsPerDay === 15 ? info.wordsPerDay : 5
    const myHour = Math.min(remindHour.get(sid) ?? 19, 21)

    // exam morning, 08:00
    if (hour === 8 && exams.includes(today)) {
      if (await sendOnce(sid, 'exam-day', today, { title: `Good luck today, ${name}! 🍀`, body: `Дихай рівно, читай уважно, не застрягай на одному питанні. Ти ${she ? 'готова' : 'готовий'} — у тебе все вийде.`, url: '/', tag: 'exam' })) sent.push(`exam-day ${name}`)
    }

    // the in-app mock tests: this week's (not done / started and left), and missed ones of past weeks
    const myExams = (['en', 'gap'] as const).filter((e) => tests === 'both' || tests === e)
    const mockNow: Array<{ exam: 'en' | 'gap'; started: string | null }> = []
    const mockMissed: Array<{ exam: 'en' | 'gap'; week: number; end: string }> = []
    let unfinished: { exam: 'en' | 'gap'; at: string; created: string } | null = null
    for (const e of myExams) {
      const done = appResults(sid, e)
      const lastDone = done.map((r) => String(r.synced_at)).sort().pop() ?? ''
      const mk = (markers ?? []).filter((m) => m.student_id === sid && m.item_id === `ww:~p:mock:${e}` && String(m.created_at) > lastDone).sort((a, b) => String(a.created_at).localeCompare(String(b.created_at))).pop()
      if (mk && Date.now() - Date.parse(String(mk.created_at)) > 2 * 3600_000) unfinished = { exam: e, at: String(mk.answer), created: String(mk.created_at) }
      MOCK_WEEKS[e].forEach((wn, k) => {
        if (done.length > k) return // the k-th mock of this exam is done
        const w = WEEKS.find((x) => x.n === wn)
        if (!w) return
        if (cur && w.n === cur.n) mockNow.push({ exam: e, started: mk ? String(mk.answer) : null })
        else if (cur && w.n < cur.n) mockMissed.push({ exam: e, week: w.n, end: addDays(w.start, 6) })
      })
    }

    // the official PDF tests: this week's not done yet, and past ones not done
    const pdfOk = (id: string) => (pdfMarks ?? []).some((m) => m.student_id === sid && m.item_id === `pdf:${id}`)
    const pdfNow = PDF_TESTS.find((t) => myExams.includes(t.exam) && cur && t.week === cur.n && !pdfOk(t.id))
    const pdfMissed = PDF_TESTS.find((t) => {
      const w = WEEKS.find((x) => x.n === t.week)
      if (!w || !myExams.includes(t.exam) || pdfOk(t.id) || !cur || t.week >= cur.n) return false
      const after = Math.round((Date.parse(today) - Date.parse(addDays(w.start, 6))) / DAY)
      return after === 2 || after === 6
    })

    // Monday 09:00: the new week
    if (hour === 9 && wd === 1 && cur && cur.start === today) {
      const mock = myExams.filter((e) => MOCK_WEEKS[e].includes(cur.n)).map(examName)
      const pdf = PDF_TESTS.filter((t) => myExams.includes(t.exam) && t.week === cur.n)
      const extra = (mock.length ? ` ★ Цього тижня — обов’язковий пробний тест ${mock.join(' і ')}: знайди 60 хвилин без перерви.` : '') + (pdf.length ? ` 📄 І офіційний тест SCIO (${pdf.map((t) => t.title).join(', ')}) — ознайомся з реальним форматом.` : '')
      if (await sendOnce(sid, 'week', today, { title: `SCIO · Week ${cur.n} is open`, body: `Нова теорія, слова й секретики.${extra}`, url: '/', tag: 'week' })) sent.push(`week ${name}`)
    }

    // events (2 hours before her hour): a milestone, the week in short on Sunday, “pull up” on Wednesday
    if (hour === Math.max(9, myHour - 2)) {
      let ev: Push | null = null
      const words = (await db.from('word_progress').select('word_id', { count: 'exact', head: true }).eq('student_id', sid).or('status.in.(learned,known),reps.gt.0')).count ?? 0
      const reached = [1000, 500, 250, 100].find((x) => words >= x)
      const days = activeDays(sid)
      let streak = 0
      for (let d = today; days.has(d); d = addDays(d, -1)) streak++
      const firstMock = (results ?? []).some((r) => r.student_id === sid && r.kind === 'mock' && (String(r.note).startsWith('In-app mock') || String(r.note).includes('ans:')))
      const logOnly = async (kind: string) => { await db.from('push_log').insert({ user_id: sid, kind, day: '1970-01-01' }) }
      const fresh = async (kind: string) => !(await db.from('push_log').select('kind').eq('user_id', sid).eq('kind', kind).limit(1)).data?.length
      if (reached && await fresh(`ms-words-${reached}`)) {
        for (const x of [100, 250, 500, 1000].filter((x) => x < reached)) await logOnly(`ms-words-${x}`) // only the highest one, no flood
        ev = { title: `SCIO · ${reached} words! 🎉`, body: `${name}, у тебе вже ${words} слів. Кожне — плюс у тесті. Так тримати!`, url: '/words', tag: 'milestone' }
        await logOnly(`ms-words-${reached}`)
      } else if ((streak === 14 || streak === 30) && await fresh(`ms-streak-${streak}`)) {
        ev = { title: `SCIO · 🔥 ${streak} days in a row`, body: `${streak} днів поспіль — це вже звичка. Ти ${she ? 'молодчина' : 'молодець'}!`, url: '/', tag: 'milestone' }
        await logOnly(`ms-streak-${streak}`)
      } else if (firstMock && await fresh('ms-mock-1')) {
        ev = { title: 'SCIO · Перший пробний тест ✓', body: 'Найважче — почати. Тепер ти знаєш формат і свій старт: далі бал тільки ростиме.', url: '/', tag: 'milestone' }
        await logOnly('ms-mock-1')
      } else if (wd === 0 && cur) {
        const wk = Array.from({ length: 7 }, (_, k) => addDays(cur.start, k))
        const nDays = wk.filter((d) => days.has(d)).length
        const newW = (logs ?? []).filter((l) => l.student_id === sid && wk.includes(l.day as string) && (l.action === 'learned' || l.action === 'know')).length
        const tasks = (attempts ?? []).filter((a) => a.student_id === sid && wk.includes(a.day as string)).length
        ev = { title: `SCIO · Week ${cur.n} in short`, body: `${nDays}/7 днів · +${newW} слів · ${tasks} завдань. Сьогодні останній день тижня — воркаут по словах тижня відкритий 💪 Завтра — Week ${cur.n + 1}.`, url: '/', tag: 'weekly' }
      } else if (wd === 3) {
        const notYet = (await db.from('word_progress').select('word_id', { count: 'exact', head: true }).eq('student_id', sid).eq('status', 'not_yet')).count ?? 0
        if (notYet >= 5) ev = { title: `SCIO · ${notYet} слів чекають ↑`, body: 'Вони у «Підтягнути»: 5 хвилин карток — і вони стануть твоїми.', url: '/pullup', tag: 'pullup' }
      }
      if (ev && await sendOnce(sid, 'event', today, ev)) sent.push(`event ${name}: ${ev.title}`)
    }

    // at her chosen hour: one reminder a day, the most important first
    if (hour === myHour) {
      const days = activeDays(sid)
      const cardsToday = (logs ?? []).filter((l) => l.student_id === sid && l.day === today).length
      let streak = 0
      for (let d = addDays(today, -1); days.has(d); d = addDays(d, -1)) streak++
      // what she did today: a few cards alone is not a day of practice — games and tasks are reminded too
      const gameMin = Math.round((games ?? []).filter((g) => g.student_id === sid && g.day === today).reduce((m, g) => m + Math.min(10, ((g.duration_s as number) || 180) / 60), 0))
      const tasksToday = (todayAtt ?? []).filter((a) => a.student_id === sid && !String(a.item_id).startsWith('ww:')).length
      const tomorrow = addDays(today, 1)
      const due = mockNow.find((m) => !m.started)
      const missed = mockMissed.find((m) => { const after = Math.round((Date.parse(today) - Date.parse(m.end)) / DAY); return (after === 1 || after === 4 || after === 8) })
      let p: Push | null = null
      if (exams.includes(tomorrow)) {
        // the sweet one: how far she has come
        const words = (await db.from('word_progress').select('word_id', { count: 'exact', head: true }).eq('student_id', sid).in('status', ['learned', 'known'])).count ?? 0
        const tasks = (await db.from('item_attempts').select('id', { count: 'exact', head: true }).eq('student_id', sid)).count ?? 0
        p = { title: `Tomorrow is your day, ${name} ✨`, body: `За плечима ${words} слів і ${tasks} завдань — ти ${she ? 'пройшла' : 'пройшов'} великий шлях. Сьогодні вже нічого не вчи: виспись, поснідай і йди спокійно. We believe in you! 🍀 — ABROAD`, url: '/', tag: 'exam' }
      } else if (exams.includes(addDays(today, 7))) {
        p = { title: 'SCIO · 7 days to the exam', body: 'Найшвидше підняти бали зараз — «Підтягнути»: завдання з помилками, слова, теорія з ↻ і ?.', url: '/pullup', tag: 'exam' }
      } else if (unfinished) {
        const [a, n] = unfinished.at.split('/')
        p = { title: `SCIO · ${examName(unfinished.exam)} mock: не завершено`, body: `Ти ${she ? 'зупинилася' : 'зупинився'} на ${a} з ${n}. Заверши — результат піде в середній бал пробних.`, url: `/train/mock/${unfinished.exam}`, tag: 'mock' }
      } else if (due && (wd === 4 || wd === 0)) {
        p = wd === 4
          ? { title: `SCIO · ★ ${examName(due.exam)} mock test чекає`, body: `Знайди ${due.exam === 'en' ? 60 : 80} хвилин на вихідних 💪 Пробний тест — обов’язкова частина тижня.`, url: `/train/mock/${due.exam}`, tag: 'mock' }
          : { title: `SCIO · ★ Сьогодні останній день тижня`, body: `Пробний тест ${examName(due.exam)} ще не пройдено. Якщо сьогодні ніяк — він залишиться в «From past weeks».`, url: `/train/mock/${due.exam}`, tag: 'mock' }
      } else if (pdfNow && (wd === 5 || wd === 0)) {
        p = { title: `SCIO · 📄 ${pdfNow.title}`, body: 'Офіційний тест SCIO цього тижня ще чекає: справжній формат, чек-лист і самоаналіз. Обов’язково ознайомся.', url: `/train/pdf/${pdfNow.id}`, tag: 'pdf' }
      } else if (missed) {
        p = { title: `SCIO · Пробний тест з Week ${missed.week}`, body: `${examName(missed.exam)} mock test ще не пройдено. Він у Today → From past weeks — без стресу, але не відкладай.`, url: `/train/mock/${missed.exam}`, tag: 'mock' }
      } else if (pdfMissed) {
        p = { title: `SCIO · 📄 ${pdfMissed.title} з Week ${pdfMissed.week}`, body: 'Офіційний тест SCIO ще не відкрито. Він у Today → From past weeks — ознайомся, коли знайдеш час.', url: `/train/pdf/${pdfMissed.id}`, tag: 'pdf' }
      } else if (streak >= 3 && !days.has(today)) {
        p = { title: `SCIO · 🔥 ${streak} days in a row`, body: `Не загуби серію — достатньо ${perDay} слів, це ${perDay === 5 ? 8 : perDay === 10 ? 15 : 20} хвилин.`, url: '/study?set=today', tag: 'daily' }
      } else if (cardsToday < perDay) {
        p = { title: `SCIO · Your ${perDay} words`, body: `${perDay === 5 ? 8 : perDay === 10 ? 15 : 20} хвилин — і день зараховано ✓`, url: '/study?set=today', tag: 'daily' }
      } else if (gameMin < 10) {
        p = { title: 'SCIO · Play a game 🎮', body: `Слова є ✓ Тепер гра: сьогодні ${gameMin} з 15 хв. Ігри закріплюють слова — без них вони швидко забуваються.`, url: '/play', tag: 'daily' }
      } else if (tasksToday < 6) {
        p = { title: 'SCIO · Завдання дня', body: 'Слова й ігри є ✓ Ще ≈ 20 хвилин завдань із to-do — і день повністю зараховано.', url: '/', tag: 'daily' }
      }
      if (p && await sendOnce(sid, 'daily', today, p)) sent.push(`daily ${name}: ${p.title}`)
    }
  }

  /* ───────── teacher ───────── */
  const quiet = hour < 8 || hour > 21
  const recent = new Date(Date.now() - 14 * 3600_000).toISOString()
  const { data: lostMarks } = quiet ? { data: [] } : await db.from('theory_marks').select('student_id, topic, status, synced_at').eq('status', 'lost').gte('synced_at', recent)
  const topicName = (t: string) => { const [k, id] = t.split(':'); return `${k === 'gr' ? 'граматика' : k === 'wf' ? 'словотвір' : 'секретик'} · ${(id ?? '').replace(/[-_]/g, ' ')}` }
  for (const t of teachers.filter((x) => subscribed.has(x.id))) {
    const tid = t.id as string
    const mine = studentsOf(tid)
    if (quiet) continue

    // a new student waits for approval
    for (const p of (profiles ?? []).filter((x) => x.role === 'student' && x.status === 'pending')) {
      if (await sendOnce(tid, `pending:${p.id}`, '1970-01-01', { title: 'SCIO · New student', body: `${p.name || 'Новий учень'} хоче доступ. Підтвердити →`, url: '/', tag: 'pending' })) sent.push(`pending ${p.name}`)
    }

    for (const sid of mine) {
      const who = byId.get(sid)?.name ?? 'Учень'
      // a note the student flagged 🚩
      for (const n of readTagged<Note>(setOf.get(sid)?.rules, 'note:').filter((n) => n.p && !n.d)) {
        if (await sendOnce(tid, `note:${n.id}`, '1970-01-01', { title: `SCIO · 🚩 ${who}`, body: n.t.slice(0, 140), url: `/s/${sid}`, tag: `note-${sid}` })) sent.push(`note ${who}`)
      }
      // a test result: an in-app mock finished, or a PDF test entered (to check the answers against the key)
      for (const r of (results ?? []).filter((r) => r.student_id === sid && r.kind === 'mock' && String(r.synced_at) >= recent)) {
        const note = String(r.note), pdf = note.startsWith('PDF')
        const title = pdf ? note.split(' · ')[1] ?? 'PDF test' : `${examName(String(r.exam))} mock test`
        const max = r.exam === 'en' ? (note.includes('без аудіювання') ? 48 : 60) : 54
        const body = pdf ? `${who} ${she(sid) ? 'внесла' : 'вніс'} результат: ${title} — ${Math.round(Number(r.score) * 10) / 10}/${max}. Звір відповіді з ключем →` : `${who} ${she(sid) ? 'пройшла' : 'пройшов'} ${title}: ${Math.round(Number(r.score) * 10) / 10}/${max}.`
        if (await sendOnce(tid, `res:${r.id}`, '1970-01-01', { title: `SCIO · ${who}: ${pdf ? 'PDF test' : 'mock test'} ✓`, body, url: `/s/${sid}`, tag: `res-${sid}` })) sent.push(`result ${who}`)
      }
      // theory marked “?” (I don't get it)
      for (const m of (lostMarks ?? []).filter((m) => m.student_id === sid)) {
        if (await sendOnce(tid, `lost:${sid}:${m.topic}`, '1970-01-01', { title: `SCIO · ${who}: «не розумію» ?`, body: `${topicName(String(m.topic))} — можливо, варто пояснити на занятті.`, url: `/s/${sid}`, tag: `lost-${sid}` })) sent.push(`lost ${who}`)
      }
    }

    if (hour === 19) {
      // students exactly 3 days without practice (sent once, on the third day)
      const quietOnes = mine.filter((sid) => byId.get(sid)?.status === 'active').filter((sid) => {
        const d = activeDays(sid)
        return ![0, 1, 2].some((k) => d.has(addDays(today, -k))) && d.has(addDays(today, -3))
      }).map((sid) => byId.get(sid)?.name ?? '—')
      if (quietOnes.length && await sendOnce(tid, 'quiet', today, { title: `SCIO · ${quietOnes.join(', ')}: 3 days without practice`, body: 'Можливо, варто написати й підтримати.', url: '/', tag: 'quiet' })) sent.push(`quiet ${quietOnes.join(',')}`)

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

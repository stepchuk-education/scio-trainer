import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { editorItems, overrideOf, LETTERS, type McqItem } from '../../lib/items'
import { saveOverride, revertOverride, useContentVersion } from '../../lib/content'
import { WF_GROUPS, type WfGroup, type WfItem } from '../../content/wordFormation'
import { GRAMMAR } from '../../content/grammar'
import { TASK_TYPES } from '../../lib/taskTypes'
import { Card, PageHead, Pill } from '../../ui/kit'

type Row = { kind: 'wf'; item: WfItem } | { kind: 'mcq'; item: McqItem }

const sectionOf = (r: Row): string => (r.kind === 'wf' ? 'wf' : r.item.sealed ? 'sealed' : r.item.type === 'grammar' ? `grammar:${r.item.topic}` : r.item.type)
const sectionLabel = (key: string): string => {
  if (key === 'wf') return 'Словотвір'
  if (key === 'sealed') return 'Пробний GAP (новий, запечатаний)'
  if (key.startsWith('grammar:')) return `Граматика · ${GRAMMAR.find((g) => g.id === key.slice(8))?.title ?? key}`
  const t = TASK_TYPES.find((x) => x.id === key)
  return t ? `${t.exam === 'gap' ? 'GAP' : 'Англ.'} · ${t.ua}` : key
}
const snippet = (r: Row) => (r.kind === 'wf' ? `${r.item.sentence} (${r.item.base})` : r.item.passage?.title ? `${r.item.passage.title} · ${r.item.stem}` : r.item.stem)

export default function ContentEditor() {
  useContentVersion()
  const { wf, mcq } = editorItems()
  const rows: Row[] = useMemo(() => [...wf.map((item) => ({ kind: 'wf' as const, item })), ...mcq.map((item) => ({ kind: 'mcq' as const, item }))], [wf, mcq])
  const [week, setWeek] = useState<string>('all')
  const [section, setSection] = useState<string>('all')
  const [q, setQ] = useState('')
  const [editing, setEditing] = useState<Row | null>(null)
  const [creating, setCreating] = useState(false)

  const sections = [...new Set(rows.map(sectionOf))]
  const filtered = rows.filter((r) =>
    (week === 'all' || String(r.item.week) === week) &&
    (section === 'all' || sectionOf(r) === section) &&
    (!q || JSON.stringify(r.item).toLowerCase().includes(q.toLowerCase())))
  const weeks = [...new Set(rows.map((r) => r.item.week))].sort((a, b) => a - b)
  const counts = weeks.map((w) => [w, rows.filter((r) => r.item.week === w).length] as const)

  return (
    <div>
      <PageHead eyebrow="Кабінет викладача" title={<>Контент<span className="text-orange">.</span></>} ua="Усі завдання на всі тижні. Можна виправити текст, варіанти, ключ, пояснення, сховати завдання або додати нове. Зміни бачить учень одразу." />

      <div className="mb-4 flex flex-wrap gap-2 text-sm">
        {counts.map(([w, n]) => (
          <button key={w} onClick={() => setWeek(week === String(w) ? 'all' : String(w))} className={`rounded-full px-3 py-1.5 font-bold ${week === String(w) ? 'bg-fg text-bg' : 'border border-line'}`}>Тиждень {w} · {n}</button>
        ))}
      </div>
      <div className="mb-6 grid gap-2 md:grid-cols-[1fr_1fr_auto]">
        <select className="field" value={section} onChange={(e) => setSection(e.target.value)}>
          <option value="all">Усі розділи</option>
          {sections.map((s) => <option key={s} value={s}>{sectionLabel(s)}</option>)}
        </select>
        <input className="field" placeholder="Пошук у тексті…" value={q} onChange={(e) => setQ(e.target.value)} />
        <button className="btn btn-primary" onClick={() => setCreating(true)}>+ Нове завдання</button>
      </div>

      <div className="text-sm text-muted">Показано {filtered.length} з {rows.length}</div>
      <ul className="mt-2 divide-y divide-line rounded-3xl border border-line bg-card">
        {filtered.map((r) => {
          const o = overrideOf(r.item.id)
          return (
            <li key={r.item.id}>
              <button onClick={() => setEditing(r)} className={`flex w-full flex-col gap-1 px-4 py-3 text-left hover:bg-grey-200/40 dark:hover:bg-ink-800 md:flex-row md:items-center md:gap-4 ${o?.hidden ? 'opacity-50' : ''}`}>
                <span className="flex shrink-0 flex-wrap gap-1.5 md:w-64">
                  <Pill>Т{r.item.week}</Pill>
                  <span className="text-xs font-bold text-muted">{sectionLabel(sectionOf(r))}</span>
                </span>
                <span className="min-w-0 flex-1 truncate text-sm font-semibold">{snippet(r)}</span>
                <span className="flex shrink-0 gap-1.5">
                  {o?.is_new && <Pill tone="matcha">нове</Pill>}
                  {o && !o.is_new && Object.keys(o.data).length > 0 && <Pill tone="orange">змінено</Pill>}
                  {o?.hidden && <Pill>приховано</Pill>}
                </span>
              </button>
            </li>
          )
        })}
      </ul>

      {editing && <EditModal row={editing} onClose={() => setEditing(null)} />}
      {creating && <CreateModal onClose={() => setCreating(false)} onCreated={(r) => { setCreating(false); setEditing(r) }} />}
    </div>
  )
}

function Modal({ title, onClose, children }: { title: string; onClose: () => void; children: React.ReactNode }) {
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-ink/50 md:items-center" onClick={onClose}>
      <div className="max-h-[92dvh] w-full max-w-3xl overflow-y-auto rounded-t-3xl bg-bg p-5 md:rounded-3xl md:p-7" onClick={(e) => e.stopPropagation()}>
        <div className="mb-4 flex items-center justify-between gap-3">
          <div className="h-title text-xl">{title}</div>
          <button onClick={onClose} className="grid h-10 w-10 place-items-center rounded-full border border-line" aria-label="Закрити">✕</button>
        </div>
        {children}
      </div>
    </div>
  )
}

function EditModal({ row, onClose }: { row: Row; onClose: () => void }) {
  const o = overrideOf(row.item.id)
  const [d, setD] = useState<Record<string, unknown>>(() => JSON.parse(JSON.stringify(row.item)))
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const set = (k: string, v: unknown) => setD((x) => ({ ...x, [k]: v }))

  const save = async (patch: Partial<{ hidden: boolean }> = {}) => {
    setBusy(true); setErr('')
    try {
      const { id: _id, ...data } = d
      await saveOverride({ item_id: row.item.id, kind: row.kind, data, hidden: patch.hidden ?? o?.hidden ?? false, is_new: o?.is_new ?? false })
      onClose()
    } catch (e) { setErr((e as Error).message) } finally { setBusy(false) }
  }
  const revert = async () => {
    if (!confirm(o?.is_new ? 'Видалити це завдання?' : 'Повернути оригінальну версію?')) return
    setBusy(true)
    try { await revertOverride(row.item.id); onClose() } catch (e) { setErr((e as Error).message) } finally { setBusy(false) }
  }

  return (
    <Modal title={`${sectionLabel(sectionOf(row))} · ${row.item.id}`} onClose={onClose}>
      <div className="flex flex-col gap-3">
        <L label="Тиждень (коли відкривається учню)">
          <input className="field !w-28" type="number" min={1} max={11} value={Number(d.week)} onChange={(e) => set('week', Number(e.target.value))} />
        </L>
        {row.kind === 'wf' ? <WfFields d={d} set={set} /> : <McqFields d={d} set={set} />}
        <div className="mt-2 flex flex-wrap gap-2">
          <button className="btn btn-primary" disabled={busy} onClick={() => void save()}>Зберегти</button>
          <Link className="btn btn-ghost" to={`/train/item/${row.item.id}`} onClick={onClose}>Переглянути як учень</Link>
          <button className="btn btn-ghost" disabled={busy} onClick={() => void save({ hidden: !o?.hidden })}>{o?.hidden ? 'Показати учню' : 'Сховати від учня'}</button>
          {o && <button className="btn" disabled={busy} onClick={() => void revert()}>{o.is_new ? 'Видалити' : 'Повернути оригінал'}</button>}
        </div>
        <p className="text-xs text-muted">Порада: спершу «Зберегти», потім «Переглянути», щоб побачити завдання так, як його побачить учень.</p>
        {err && <p className="text-sm font-bold text-orange-700">{err.includes('content_overrides') ? 'Таблицю для правок ще не створено — запустіть SQL-файл етапу 2.' : err}</p>}
      </div>
    </Modal>
  )
}

function WfFields({ d, set }: { d: Record<string, unknown>; set: (k: string, v: unknown) => void }) {
  const [raw, setRaw] = useState((d.answers as string[]).join(', '))
  return (
    <>
      <L label="Речення (пропуск позначте ___)"><textarea className="field min-h-20" value={String(d.sentence)} onChange={(e) => set('sentence', e.target.value)} /></L>
      <div className="grid gap-3 md:grid-cols-2">
        <L label="Слово в дужках (ВЕЛИКИМИ)"><input className="field" value={String(d.base)} onChange={(e) => set('base', e.target.value.toUpperCase())} /></L>
        <L label="Афікс (для конструктора, напр. -ment, un-)"><input className="field" value={String(d.affix ?? '')} onChange={(e) => set('affix', e.target.value || null)} /></L>
      </div>
      <L label="Правильні відповіді (через кому; перша — основна)"><input className="field" value={raw} onChange={(e) => { setRaw(e.target.value); set('answers', e.target.value.split(',').map((x) => x.trim()).filter(Boolean)) }} /></L>
      <L label="Пояснення (українською)"><textarea className="field min-h-20" value={String(d.explain)} onChange={(e) => set('explain', e.target.value)} /></L>
    </>
  )
}

function McqFields({ d, set }: { d: Record<string, unknown>; set: (k: string, v: unknown) => void }) {
  const options = d.options as string[]
  const passage = d.passage as McqItem['passage'] | undefined
  const setPassage = (patch: Partial<NonNullable<McqItem['passage']>>) => set('passage', { ...(passage ?? {}), ...patch })
  return (
    <>
      {passage && (
        <div className="flex flex-col gap-3 rounded-2xl border border-line p-3">
          <L label="Назва тексту"><input className="field" value={passage.title ?? ''} onChange={(e) => setPassage({ title: e.target.value })} /></L>
          {passage.text !== undefined && <L label="Текст"><textarea className="field min-h-40" value={passage.text} onChange={(e) => setPassage({ text: e.target.value })} /></L>}
          {passage.parts && passage.parts.map((p, k) => (
            <L key={k} label={`Частина ${LETTERS[k]}`}><textarea className="field min-h-16" value={p} onChange={(e) => setPassage({ parts: passage.parts!.map((x, j) => (j === k ? e.target.value : x)) })} /></L>
          ))}
        </div>
      )}
      <L label="Питання / речення (пропуск позначте ___)"><textarea className="field min-h-20" value={String(d.stem)} onChange={(e) => set('stem', e.target.value)} /></L>
      <div className="flex flex-col gap-2">
        <span className="text-xs font-bold">Варіанти (позначте правильний)</span>
        {options.map((op, k) => (
          <label key={k} className={`flex items-center gap-2 rounded-2xl border-2 p-2 ${d.answer === k ? 'border-matcha bg-matcha-100' : 'border-line'}`}>
            <input type="radio" name="answer" checked={d.answer === k} onChange={() => set('answer', k)} className="h-5 w-5 accent-[#5d6b16]" />
            <b className="w-5">{LETTERS[k]}</b>
            <input className="field !border-0 !bg-transparent !p-1" value={op} onChange={(e) => set('options', options.map((x, j) => (j === k ? e.target.value : x)))} />
          </label>
        ))}
      </div>
      <L label="Пояснення (українською)"><textarea className="field min-h-20" value={String(d.explain)} onChange={(e) => set('explain', e.target.value)} /></L>
    </>
  )
}

const L = ({ label, children }: { label: string; children: React.ReactNode }) => (
  <label className="flex flex-col gap-1"><span className="text-xs font-bold">{label}</span>{children}</label>
)

function CreateModal({ onClose, onCreated }: { onClose: () => void; onCreated: (r: Row) => void }) {
  const [kind, setKind] = useState<string>('wf:noun')
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const make = async () => {
    setBusy(true); setErr('')
    const id = `x-${crypto.randomUUID().slice(0, 8)}`
    try {
      if (kind.startsWith('wf:')) {
        const group = kind.slice(3) as WfGroup
        const item: WfItem = { id, week: WF_GROUPS[group].week, group, sentence: 'New sentence with a ___ .', base: 'WORD', answers: ['word'], affix: null, explain: '' }
        const { id: _i, ...data } = item
        await saveOverride({ item_id: id, kind: 'wf', data, hidden: true, is_new: true })
        onCreated({ kind: 'wf', item })
      } else {
        const [, type, topic] = kind.split(':')
        const week = type === 'grammar' ? GRAMMAR.find((g) => g.id === topic)?.week ?? 1 : 1
        const item: McqItem = { id, type, topic: topic || undefined, week, stem: 'New question with a ___ .', options: ['A', 'B', 'C', 'D'], answer: 0, explain: '',
          ...(type === 'gap_odd_part' ? { stem: 'Which part of the text does NOT fit the meaning of the rest?', passage: { title: 'Title', parts: ['', '', '', ''] } } : {}) }
        const { id: _i, ...data } = item
        await saveOverride({ item_id: id, kind: 'mcq', data: data as Record<string, unknown>, hidden: true, is_new: true })
        onCreated({ kind: 'mcq', item })
      }
    } catch (e) { setErr((e as Error).message) } finally { setBusy(false) }
  }
  return (
    <Modal title="Нове завдання" onClose={onClose}>
      <div className="flex flex-col gap-3">
        <select className="field" value={kind} onChange={(e) => setKind(e.target.value)}>
          <optgroup label="Словотвір">{(Object.keys(WF_GROUPS) as WfGroup[]).map((g) => <option key={g} value={`wf:${g}`}>Словотвір · {WF_GROUPS[g].ua} (тиждень {WF_GROUPS[g].week})</option>)}</optgroup>
          <optgroup label="Граматика">{GRAMMAR.map((g) => <option key={g.id} value={`mcq:grammar:${g.id}`}>Граматика · {g.title} (тиждень {g.week})</option>)}</optgroup>
          <optgroup label="Типи завдань">{TASK_TYPES.filter((t) => t.id !== 'en_word_formation').map((t) => <option key={t.id} value={`mcq:${t.id}`}>{t.exam === 'gap' ? 'GAP' : 'Англ.'} · {t.ua}</option>)}</optgroup>
        </select>
        <p className="text-sm text-muted">Нове завдання створюється прихованим. Заповніть його, збережіть і натисніть «Показати учню».</p>
        <button className="btn btn-primary self-start" disabled={busy} onClick={() => void make()}>Створити</button>
        {err && <p className="text-sm font-bold text-orange-700">{err.includes('content_overrides') ? 'Таблицю для правок ще не створено — запустіть SQL-файл етапу 2.' : err}</p>}
      </div>
    </Modal>
  )
}

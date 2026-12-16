import { readPdfStudy, REASON_LABELS } from '../student/train/PdfTest'
import { OFFICIAL_KEYS, keyOf, unpackAnswers } from '../../content/officialKeys'
import { OFFICIAL_TESTS } from '../../content/officialTests'
import { useState } from 'react'
import baseline from '../../content/baseline-results.json'
import { saveResult } from '../../lib/repo'
import { totalScore, round2 } from '../../lib/scoring'
import { EXAM_META, TASK_TYPES } from '../../lib/taskTypes'
import { fmtUa, isoDay } from '../../lib/dates'
import { uid } from '../../lib/db'
import { Card, Pill } from '../../ui/kit'
import type { StudentData } from './useStudentData'
import type { TestResult } from '../../lib/types'
import MockAnswers from './MockAnswers'

const ATTEMPT_FROM = '2027-01-30'

export default function Results({ data, sid, onSaved }: { data: StudentData; sid: string; onSaved: () => void }) {
  const [adding, setAdding] = useState(false)
  const [busy, setBusy] = useState(false)
  const hasBaseline = data.results.some((r) => r.note.startsWith('baseline'))
  const sorted = [...data.results].sort((a, b) => a.date.localeCompare(b.date))

  const importBaseline = async () => {
    setBusy(true)
    for (const b of baseline as Array<Record<string, unknown>>) {
      const bySection = (b.bySection ?? b.bySectionCombined ?? null) as TestResult['by_section']
      const r: TestResult = {
        id: crypto.randomUUID(), student_id: sid, exam: b.exam as 'en' | 'gap', kind: 'real', date: b.date as string,
        correct: b.correct as number, wrong: b.wrong as number, skipped: b.skipped as number, wf_filled: (b.wfFilled as number) ?? null,
        score: 0, percentile: null, by_section: bySection, note: `baseline · ${b.note as string}`, updated_at: '', deleted: false,
      }
      r.score = round2(scoreOf(r))
      await saveResult(r)
    }
    setBusy(false); onSaved()
  }

  return (
    <div className="flex flex-col gap-6">
      {(['en', 'gap'] as const).map((exam) => {
        const rows = sorted.filter((r) => r.exam === exam)
        const attempts = rows.filter((r) => r.kind === 'real' && r.date >= ATTEMPT_FROM)
        const best = attempts.length ? attempts.reduce((a, b) => (b.score > a.score ? b : a)) : null
        return (
          <Card key={exam}>
            <div className="flex items-baseline justify-between">
              <div className="h-title text-2xl">{EXAM_META[exam].ua} <span className="text-base font-semibold text-muted">· {EXAM_META[exam].items} завдань</span></div>
              {best && <Pill tone="orange">краща спроба: {round2(best.score)}</Pill>}
            </div>
            {rows.length === 0 ? <p className="mt-3 text-sm text-muted">Поки немає результатів.</p> : (
              <div className="mt-4 overflow-x-auto">
                <table className="w-full min-w-[36rem] text-sm">
                  <thead><tr className="text-left text-xs uppercase tracking-wider text-muted">
                    <th className="py-2">Дата</th><th>Тип</th><th>Бал</th><th>Пр.</th><th>Непр.</th><th>Проп.</th><th>Точність</th>{exam === 'en' && <th>53–60</th>}<th>Перц.</th><th /></tr></thead>
                  <tbody className="divide-y divide-line">
                    {rows.map((r, k) => {
                      const prev = rows[k - 1]
                      const acc = r.correct + r.wrong ? Math.round((r.correct / (r.correct + r.wrong)) * 100) : 0
                      return (
                        <tr key={r.id} className={best?.id === r.id ? 'bg-orange-100 text-ink' : ''}>
                          <td className="py-2.5 font-bold">{fmtUa(r.date)}</td>
                          <td>{r.kind === 'real' ? (r.date >= ATTEMPT_FROM ? 'Спроба' : 'Реальний') : 'Пробний'}</td>
                          <td className="font-bold">{round2(r.score)}{prev && <Delta v={scoreOf(r) - scoreOf(prev)} />}</td>
                          <td>{r.correct}</td>
                          <td>{r.wrong}{prev && <Delta v={r.wrong - prev.wrong} invert />}</td>
                          <td>{r.skipped}</td>
                          <td>{acc}%</td>
                          {exam === 'en' && <td>{r.wf_filled ?? '—'}</td>}
                          <td>{r.percentile ?? '—'}</td>
                          <td className="text-right"><button className="text-xs font-bold underline" onClick={async () => { if (confirm('Видалити результат?')) { await saveResult({ ...r, deleted: true }); onSaved() } }}>видалити</button></td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            )}
            {rows.filter((r) => r.by_section).map((r) => <Sections key={r.id} r={r} />)}
            {rows.filter((r) => unpackAnswers(r.note)).map((r) => <KeyCheck key={`k${r.id}`} r={r} />)}
            <MockAnswers data={data} exam={exam} />
          </Card>
        )
      })}

      <OfficialPdfs data={data} />
      <div className="flex flex-wrap gap-3">
        <button className="btn btn-primary" onClick={() => setAdding(true)}>+ Внести результат</button>
        {!hasBaseline && <button className="btn btn-ghost" disabled={busy} onClick={() => void importBaseline()}>Імпортувати стартову діагностику (22.10 і 5.11)</button>}
      </div>
      {adding && <AddResult sid={sid} onDone={() => { setAdding(false); onSaved() }} />}
      <p className="text-xs text-muted">Бал рахується автоматично: +1 за правильну, −⅓ за неправильну, 0 за пропуск; в англійській 53–60 без штрафу (якщо відома розбивка за розділами).</p>
    </div>
  )
}

/** Official SCIO PDFs: a study board (checklist + self-analysis). Status: seen / worked through; her note to the teacher. */
export function OfficialPdfs({ data }: { data: StudentData }) {
  return (
    <Card>
      <div className="h-title text-xl">Офіційні тести SCIO (PDF) · розбір</div>
      <p className="mt-1 text-xs text-muted">Обов’язкові за програмою. У PDF відповіді вже позначені SCIO, тому учень не розв’язує на бал, а проходить чек-лист і самоаналіз: «де б я помилився». У середній бал пробних не йде.</p>
      <ul className="mt-3 flex flex-col gap-2 text-sm">
        {OFFICIAL_TESTS.map((t) => {
          const a = data.attempts.filter((x) => x.item_id === `pdf:${t.id}`).sort((p, q) => q.created_at.localeCompare(p.created_at))[0]
          const st = a ? readPdfStudy(a.answer) : null
          const nums = (v: 'm' | 'd') => Object.entries(st?.m ?? {}).filter(([, x]) => x === v).map(([n]) => Number(n)).sort((x, y) => x - y)
          const miss = nums('m'), doubt = nums('d'), right = Object.values(st?.m ?? {}).filter((x) => x === 'r').length
          const bySec = TASK_TYPES.filter((x) => x.exam === t.exam).map((x) => ({ l: x.ua, n: miss.filter((k) => k >= x.range[0] && k <= x.range[1]).length })).filter((x) => x.n).sort((p, q) => q.n - p.n)
          return (
            <li key={t.id} className="rounded-2xl border border-line p-3">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <span className="font-bold">{t.title} <span className="text-xs font-semibold text-muted">· Week {t.week}</span></span>
                {!a ? <span className="text-xs font-bold text-accent">ще не відкривала</span>
                  : <span className={`rounded-full px-2.5 py-0.5 text-xs font-black ${st?.s === 'worked' ? 'bg-matcha text-ink' : 'bg-orange-100 text-ink'}`}>{st?.s === 'worked' ? 'Опрацьовано' : 'Ознайомлено'} · {fmtUa(a.day)} · {Math.round((a.time_ms || 0) / 60000)} хв</span>}
              </div>
              {st && (
                <div className="mt-2 flex flex-col gap-1 text-xs">
                  <div className="text-muted">Чек-лист: {st.c.length} з {t.exam === 'en' ? 4 : 4}</div>
                  {Object.keys(st.m ?? {}).length > 0 && <div className="text-muted">Самоаналіз: позначено {Object.keys(st.m).length} з {t.exam === 'en' ? 60 : 54} · ✓ точно правильно {right}</div>}
                  {(miss.length > 0 || doubt.length > 0) && <div><b>Помилилась би: {miss.length}</b>{miss.length ? ` (${miss.join(', ')})` : ''} · сумнів: {doubt.length}{doubt.length ? ` (${doubt.join(', ')})` : ''}</div>}
                  {bySec.length > 0 && <div className="text-muted">Найбільше: {bySec.slice(0, 3).map((x) => `${x.l} ${x.n}`).join(' · ')}</div>}
                  {Object.keys(st.r ?? {}).length > 0 && <div className="text-muted">Чому: {Object.entries(st.r).map(([n, r]) => `${n} — ${REASON_LABELS[r]}`).join(' · ')}</div>}
                  {st.note && <div className="mt-1 rounded-xl bg-matcha-100 px-3 py-2 text-sm text-ink">✉ {st.note}</div>}
                </div>
              )}
              {a && !st && <div className="mt-1 text-xs text-muted">{a.answer.split(' · ans:')[0]}</div>}
            </li>
          )
        })}
      </ul>
    </Card>
  )
}

/** A PDF test checked by the app: her answers next to the key, so the teacher can confirm the key. */
function KeyCheck({ r }: { r: TestResult }) {
  const id = Object.keys(OFFICIAL_KEYS).find((k) => r.note.includes(`· ${k}`))
  const ans = unpackAnswers(r.note)
  if (!id || !ans) return null
  const t = OFFICIAL_TESTS.find((x) => x.id === id)
  const nums = Object.keys(ans).map(Number).sort((a, b) => a - b)
  return (
    <details className="mt-3 rounded-2xl border border-line p-3 text-sm">
      <summary className="cursor-pointer font-bold">{t?.title ?? id} · {fmtUa(r.date)} · відповіді і ключ {OFFICIAL_KEYS[id].status === 'review' ? '(ключ ще на перевірці)' : ''}</summary>
      <p className="mt-2 text-xs text-muted" lang="uk">Ключ узято з опублікованої версії тесту SCIO (там правильні варіанти виділені). Якщо не згодна з якоюсь відповіддю — напиши, я виправлю ключ і перерахую.</p>
      <div className="mt-2 grid grid-cols-3 gap-x-4 gap-y-1 sm:grid-cols-5 lg:grid-cols-6">
        {nums.map((n) => {
          const a = ans[n], k = keyOf(id, n)
          const ok = a !== '' && a === k
          return <div key={n} className={`flex items-baseline gap-1.5 tabular-nums ${a === '' ? 'text-muted' : ok ? '' : 'font-bold text-orange-700'}`}><span className="w-6 text-right text-xs">{n}</span><span>{a || '—'}</span>{!ok && <span className="text-xs text-muted">→ {k}</span>}</div>
        })}
      </div>
    </details>
  )
}

function scoreOf(r: Pick<TestResult, 'exam' | 'correct' | 'wrong' | 'skipped' | 'by_section'>) {
  const wf = r.exam === 'en' ? r.by_section?.en_word_formation?.[1] ?? 0 : 0
  return totalScore({ correct: r.correct, wrong: r.wrong, skipped: r.skipped, wrongNoPenalty: wf })
}

function Delta({ v, invert = false }: { v: number; invert?: boolean }) {
  if (Math.abs(v) < 0.005) return null
  const good = invert ? v < 0 : v > 0
  return <span className={`ml-1 text-xs font-bold ${good ? 'text-[#5d6b16] dark:text-matcha' : 'text-orange-700'}`}>{v > 0 ? '↑' : '↓'}{round2(Math.abs(v))}</span>
}

function Sections({ r }: { r: TestResult }) {
  const combined = r.note.includes('сума')
  return (
    <details className="mt-4 rounded-2xl border border-line p-3">
      <summary className="cursor-pointer text-sm font-bold">За типами · {fmtUa(r.date)}{combined ? ' (сума обох GAP-спроб)' : ''}</summary>
      <table className="mt-2 w-full text-sm">
        <thead><tr className="text-left text-xs uppercase text-muted"><th className="py-1">Тип</th><th>Пр.</th><th>Непр.</th><th>Проп.</th><th>Бал</th></tr></thead>
        <tbody className="divide-y divide-line">
          {Object.entries(r.by_section!).map(([id, [c, w, s]]) => {
            const t = TASK_TYPES.find((x) => x.id === id)
            return <tr key={id}><td className="py-1.5">{t?.ua ?? id}</td><td>{c}</td><td>{w}</td><td>{s}</td><td className="font-bold">{round2(c - (t?.noPenalty ? 0 : w / 3))}</td></tr>
          })}
        </tbody>
      </table>
    </details>
  )
}

function AddResult({ sid, onDone }: { sid: string; onDone: () => void }) {
  const [f, setF] = useState({ exam: 'en' as 'en' | 'gap', kind: 'mock' as 'mock' | 'real', date: isoDay(), correct: '', wrong: '', skipped: '', wf: '', wfWrong: '', percentile: '', note: '' })
  const n = (x: string) => (x === '' ? 0 : Number(x))
  const total = EXAM_META[f.exam].items
  const sum = n(f.correct) + n(f.wrong) + n(f.skipped)
  const preview = n(f.correct) - (n(f.wrong) - (f.exam === 'en' ? n(f.wfWrong) : 0)) / 3
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setF({ ...f, [k]: e.target.value })

  return (
    <Card tone="line">
      <form className="grid gap-3 md:grid-cols-4" onSubmit={async (e) => {
        e.preventDefault()
        const r: TestResult = {
          id: uid(), student_id: sid, exam: f.exam, kind: f.kind, date: f.date, correct: n(f.correct), wrong: n(f.wrong), skipped: n(f.skipped),
          wf_filled: f.exam === 'en' && f.wf !== '' ? n(f.wf) : null, score: round2(preview), percentile: f.percentile === '' ? null : n(f.percentile),
          by_section: f.exam === 'en' && f.wf !== '' ? { en_word_formation: [Math.max(0, n(f.wf) - n(f.wfWrong)), n(f.wfWrong), 8 - n(f.wf)] } : null,
          note: f.note, updated_at: '', deleted: false,
        }
        await saveResult(r); onDone()
      }}>
        <Sel label="Тест" value={f.exam} onChange={set('exam')} opts={[['en', 'Англійська'], ['gap', 'GAP']]} />
        <Sel label="Тип" value={f.kind} onChange={set('kind')} opts={[['mock', 'Пробний'], ['real', 'Реальний / спроба']]} />
        <Num label="Дата" type="date" value={f.date} onChange={set('date')} />
        <Num label="Перцентиль" value={f.percentile} onChange={set('percentile')} />
        <Num label="Правильні" value={f.correct} onChange={set('correct')} />
        <Num label="Неправильні" value={f.wrong} onChange={set('wrong')} />
        <Num label="Пропуски" value={f.skipped} onChange={set('skipped')} />
        <div className="flex flex-col justify-end text-sm"><span className={sum === total ? 'font-bold' : 'font-bold text-orange-700'}>Сума: {sum}/{total}</span><span>Бал: <b>{round2(preview)}</b></span></div>
        {f.exam === 'en' && <>
          <Num label="53–60 заповнено (з 8)" value={f.wf} onChange={set('wf')} />
          <Num label="з них неправильних" value={f.wfWrong} onChange={set('wfWrong')} />
        </>}
        <label className="flex flex-col gap-1 md:col-span-2"><span className="text-xs font-bold">Примітка</span><input className="field" value={f.note} onChange={set('note')} placeholder="напр. AJ-NSZ-2025-2026-T3" /></label>
        <div className="flex items-end gap-2 md:col-span-4">
          <button className="btn btn-primary" disabled={sum === 0}>Зберегти</button>
          <button type="button" className="btn btn-ghost" onClick={onDone}>Скасувати</button>
        </div>
      </form>
    </Card>
  )
}

const Num = ({ label, ...p }: { label: string } & React.InputHTMLAttributes<HTMLInputElement>) => (
  <label className="flex flex-col gap-1"><span className="text-xs font-bold">{label}</span><input className="field" inputMode="numeric" {...p} /></label>
)
const Sel = ({ label, opts, ...p }: { label: string; opts: [string, string][] } & React.SelectHTMLAttributes<HTMLSelectElement>) => (
  <label className="flex flex-col gap-1"><span className="text-xs font-bold">{label}</span><select className="field" {...p}>{opts.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></label>
)

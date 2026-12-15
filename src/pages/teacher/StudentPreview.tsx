import { useEffect, useRef, useState } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { MemoryRouter, Route, Routes, useNavigate, useParams } from 'react-router-dom'
import { PreviewSession } from '../../app/session'
import { supabase } from '../../lib/supabase'
import { db, type SyncTable } from '../../lib/db'
import Today from '../student/Today'

/* “View as the student”: her Today exactly as she sees it, with her data, read-only.
   The data is copied onto this device for the preview (not into the sync queue) and removed on leaving.
   The screen runs in its own small app with its own router, so taps inside it never leave the preview. */

const TABLES: SyncTable[] = ['word_progress', 'review_log', 'game_sessions', 'custom_words', 'student_settings', 'test_results', 'week_status', 'item_attempts', 'theory_marks']

async function loadToDevice(sid: string) {
  if (!supabase) return // local mode: her data is already on this device
  for (const t of TABLES) {
    const rows: Record<string, unknown>[] = []
    for (let from = 0; ; from += 1000) {
      const { data, error } = await supabase.from(t).select('*').eq('student_id', sid).range(from, from + 999)
      if (error) break // a table not created on the server yet: skip it
      rows.push(...(data ?? []))
      if (!data || data.length < 1000) break
    }
    if (rows.length) await db.table(t).bulkPut(rows)
  }
}

async function clearDevice(sid: string) {
  if (!supabase) return
  for (const t of TABLES) await db.table(t).where('student_id').equals(sid).delete()
}

export default function StudentPreview() {
  const { id = '' } = useParams()
  const nav = useNavigate()
  const box = useRef<HTMLDivElement>(null)
  const [state, setState] = useState<'loading' | 'ready' | 'error'>('loading')
  const [name, setName] = useState('')

  useEffect(() => {
    let root: Root | null = null
    let gone = false
    ;(async () => {
      try {
        let who = ''
        if (supabase) { const { data } = await supabase.from('profiles').select('name').eq('id', id).maybeSingle(); who = (data?.name as string) || '' }
        else { const s = await db.student_settings.get(id); void s; who = (JSON.parse(localStorage.getItem('scio.localProfile') ?? '{}').name as string) || '' }
        setName(who)
        await loadToDevice(id)
        if (gone || !box.current) return
        root = createRoot(box.current)
        root.render(
          <PreviewSession id={id} name={who || 'Student'}>
            <MemoryRouter><Routes><Route path="*" element={<Today />} /></Routes></MemoryRouter>
          </PreviewSession>,
        )
        setState('ready')
      } catch { setState('error') }
    })()
    return () => { gone = true; const r = root; setTimeout(() => r?.unmount(), 0); void clearDevice(id) }
  }, [id]) // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div>
      <div className="sticky top-0 z-40 -mx-5 mb-4 flex flex-wrap items-center justify-between gap-3 bg-orange px-5 py-2.5 text-ink md:mx-0 md:rounded-2xl" lang="uk">
        <div className="text-sm font-bold">👁 Перегляд як учень{name ? ` · ${name}` : ''} — так бачить Today учень. Лише перегляд: нічого не зберігається, кнопки не ведуть далі.</div>
        <button onClick={() => nav(`/s/${id}`)} className="btn btn-dark !min-h-9 text-sm">← Назад до кабінету</button>
      </div>
      {state === 'loading' && <p className="text-sm text-muted" lang="uk">Завантажую дані учня…</p>}
      {state === 'error' && <p className="text-sm text-accent" lang="uk">Не вдалося завантажити дані учня. Спробуйте ще раз.</p>}
      <div ref={box} className="pointer-events-auto" />
    </div>
  )
}

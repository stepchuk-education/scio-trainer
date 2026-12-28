import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../../lib/supabase'

/** On the teacher's Words page: this page is the base programme; each student's own packs (her plan, e.g. the
    test-language focus) are on the student's page → «Слова». */
export function StudentWordsLinks() {
  const [rows, setRows] = useState<Array<{ id: string; name?: string | null; email?: string | null }>>([])
  useEffect(() => {
    if (!supabase) { setRows([{ id: 'local', name: 'Учениця (локально)' }]); return }
    void supabase.rpc('my_students').then(({ data }) => setRows((data as typeof rows) ?? []))
  }, [])
  return (
    <div className="mb-6 rounded-2xl border-2 border-orange px-4 py-3 text-sm" lang="uk">
      <div className="font-bold">Тут — базова програма слів. У кожного учня свої набори:</div>
      <div className="mt-2 flex flex-wrap gap-2">
        {rows.map((r) => <Link key={r.id} to={`/s/${r.id}?tab=words`} className="btn btn-primary !min-h-9 text-sm">Слова · {r.name || r.email} →</Link>)}
      </div>
    </div>
  )
}

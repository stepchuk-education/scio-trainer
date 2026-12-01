import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { addCustomWord } from '../lib/repo'
import { useCustomWords } from '../lib/hooks'
import { BASE_WORDS, PACKS } from '../lib/words'
import { useAccess } from '../lib/hooks'

/* ─────────────────────────── “Add to My words” from anywhere ───────────────────────────
   Select an English word or short phrase in any text (double-click on a Mac, long-press on
   the iPhone) → a “+ My words” button appears under it → a small window with the word,
   its sentence from the text as the example, and links to a dictionary. Saved words go to
   the personal set (flashcards + spaced repetition), and the teacher sees them. */

const MAX_WORDS = 4

function cleanSelection(t: string): string | null {
  const s = t.replace(/[\s ]+/g, ' ').replace(/^[^A-Za-z]+|[^A-Za-z'’-]+$/g, '').trim()
  if (!s || s.length > 40 || /[А-Яа-яЇїІіЄєҐґ]/.test(s) || !/^[A-Za-z][A-Za-z'’ -]*$/.test(s)) return null
  if (s.split(' ').length > MAX_WORDS) return null
  return s
}

/** The sentence around the selection: scans to the nearest . ! ? or line break on both sides. */
export function sentenceAround(text: string, word: string): string {
  const flat = text.replace(/[\s ]+/g, ' ')
  const at = flat.toLowerCase().indexOf(word.toLowerCase())
  if (at < 0) return ''
  let a = at, b = at + word.length
  while (a > 0 && !/[.!?]/.test(flat[a - 1])) a--
  while (b < flat.length && !/[.!?]/.test(flat[b])) b++
  const s = flat.slice(a, Math.min(flat.length, b + 1)).replace(/_{3,}/g, '___').trim()
  if (s.length > 220) {
    const i = s.toLowerCase().indexOf(word.toLowerCase())
    return '…' + s.slice(Math.max(0, i - 90), i + word.length + 90).trim() + '…'
  }
  return s
}

function contextOf(range: Range, word: string): string {
  let el: HTMLElement | null = range.startContainer instanceof HTMLElement ? range.startContainer : range.startContainer.parentElement
  // climb to a block that holds a whole sentence
  for (let i = 0; el && i < 6; i++) {
    const d = getComputedStyle(el).display
    if ((d === 'block' || d === 'list-item' || d === 'flex') && (el.textContent ?? '').length > word.length + 10) break
    el = el.parentElement
  }
  return el ? sentenceAround(el.textContent ?? '', word) : ''
}

export default function DictCatcher({ sid }: { sid: string }) {
  const [btn, setBtn] = useState<{ x: number; y: number; word: string; ctx: string } | null>(null)
  const [form, setForm] = useState<{ word: string; ctx: string } | null>(null)
  const timer = useRef<number | undefined>(undefined)

  useEffect(() => {
    const check = () => {
      window.clearTimeout(timer.current)
      timer.current = window.setTimeout(() => {
        const sel = window.getSelection()
        if (!sel || sel.isCollapsed || sel.rangeCount === 0) { setBtn(null); return }
        const range = sel.getRangeAt(0)
        const host = range.commonAncestorContainer instanceof HTMLElement ? range.commonAncestorContainer : range.commonAncestorContainer.parentElement
        if (!host || host.closest('input, textarea, [contenteditable], [data-nodict]')) { setBtn(null); return }
        const word = cleanSelection(sel.toString())
        if (!word) { setBtn(null); return }
        const r = range.getBoundingClientRect()
        const x = Math.min(Math.max(r.left + r.width / 2, 80), window.innerWidth - 80)
        // below the selection: the iPhone shows its own copy menu above it
        const y = r.bottom + 54 > window.innerHeight ? r.top - 48 : r.bottom + 10
        setBtn({ x, y, word, ctx: contextOf(range, word) })
      }, 220)
    }
    document.addEventListener('selectionchange', check)
    return () => { document.removeEventListener('selectionchange', check); window.clearTimeout(timer.current) }
  }, [])

  return (
    <>
      {btn && !form && (
        <button
          data-nodict
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => { setForm({ word: btn.word, ctx: btn.ctx }); setBtn(null) }}
          style={{ left: btn.x, top: btn.y }}
          className="pop fixed z-50 -translate-x-1/2 rounded-full bg-orange px-4 py-2 text-sm font-black text-ink shadow-xl"
        >+ My words: “{btn.word}”</button>
      )}
      {form && <AddModal sid={sid} word={form.word} ctx={form.ctx} onClose={() => { setForm(null); window.getSelection()?.removeAllRanges() }} />}
    </>
  )
}

function AddModal({ sid, word, ctx, onClose }: { sid: string; word: string; ctx: string; onClose: () => void }) {
  const custom = useCustomWords(sid).filter((c) => !c.deleted)
  // a single word at the start of a sentence comes capitalised: store it in lower case
  const [en, setEn] = useState(word.includes(' ') || /^[A-Z]{2,}/.test(word) ? word : word[0].toLowerCase() + word.slice(1))
  const acc = useAccess(sid, false)
  // only packs already open: never show a translation from a future week
  const known = BASE_WORDS.find((w) => typeof w.pack === 'number' && acc.isOpen(PACKS.find((p) => p.pack === w.pack)?.week ?? 99) && w.en.split('→').map((s) => s.trim().toLowerCase()).includes(en.toLowerCase()))
  const [ua, setUa] = useState('')
  const [ex, setEx] = useState(ctx)
  const [done, setDone] = useState(false)
  const already = custom.find((c) => c.en.toLowerCase() === en.trim().toLowerCase())
  const q = encodeURIComponent(en.trim())

  useEffect(() => {
    const h = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', h)
    return () => window.removeEventListener('keydown', h)
  }, [onClose])

  return (
    <div data-nodict className="fixed inset-0 z-50 flex items-end justify-center bg-ink/30 p-3 backdrop-blur-md md:items-center" onClick={onClose}>
      <div className="pop w-full max-w-md overflow-hidden rounded-3xl bg-bg shadow-2xl" onClick={(e) => e.stopPropagation()} role="dialog">
        <div className="flex items-center justify-between gap-3 bg-matcha px-5 py-3 text-ink">
          <div className="h-title text-xl">{done ? 'Added ✓' : 'Add to My words'}</div>
          <button onClick={onClose} aria-label="Close" className="grid h-9 w-9 place-items-center rounded-full bg-black/10 text-lg">✕</button>
        </div>
        {done ? (
          <div className="flex flex-col gap-3 px-5 py-5">
            <p className="text-lg font-bold">“{en.trim()}” — <span lang="uk">{ua.trim()}</span></p>
            <p className="text-sm font-semibold text-muted" lang="uk">Слово з’явиться серед нових карток у «Today» і повторюватиметься за графіком. Викладач теж його бачить.</p>
            <div className="flex flex-wrap gap-2"><button className="btn btn-dark" onClick={onClose}>Back to the text</button><Link to="/study?set=mine" className="btn btn-ghost" onClick={onClose}>Study my words</Link></div>
          </div>
        ) : (
          <form className="flex flex-col gap-3 px-5 py-5" onSubmit={async (e) => {
            e.preventDefault()
            if (!en.trim() || !ua.trim()) return
            await addCustomWord(sid, en, ua, ex)
            setDone(true)
          }}>
            <label className="flex flex-col gap-1"><span className="text-xs font-bold uppercase tracking-wider text-muted">English</span>
              <input className="field text-xl font-bold" value={en} onChange={(e) => setEn(e.target.value)} autoCapitalize="off" autoCorrect="off" />
            </label>
            {already && <p className="-mt-1 text-xs font-bold text-orange-700">Already in My words: “{already.en}” — {already.ua}</p>}
            {known && <p className="-mt-1 text-xs font-bold text-orange-700">This word is in pack {known.pack}: {known.en} — {known.ua}</p>}
            <label className="flex flex-col gap-1"><span className="text-xs font-bold uppercase tracking-wider text-muted">Українською</span>
              <input className="field text-lg" lang="uk" value={ua} onChange={(e) => setUa(e.target.value)} placeholder="переклад у цьому реченні" autoFocus />
            </label>
            <div className="-mt-1 flex flex-wrap gap-2 text-xs font-bold">
              <a className="rounded-full border border-line px-3 py-1" href={`https://dictionary.cambridge.org/dictionary/english-ukrainian/${q.replace(/%20/g, '-')}`} target="_blank" rel="noreferrer">Cambridge ↗</a>
            </div>
            <label className="flex flex-col gap-1"><span className="text-xs font-bold uppercase tracking-wider text-muted">Example · from the text</span>
              <textarea className="field min-h-24 text-sm" value={ex} onChange={(e) => setEx(e.target.value)} />
            </label>
            <button className="btn btn-primary !min-h-12" disabled={!en.trim() || !ua.trim()}>Add to My words</button>
          </form>
        )}
      </div>
    </div>
  )
}

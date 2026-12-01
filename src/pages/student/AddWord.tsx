import { useState } from 'react'
import { BackLink } from '../../ui/Back'
import { Link } from 'react-router-dom'
import { useSession } from '../../app/session'
import { useCustomWords } from '../../lib/hooks'
import { addCustomWord } from '../../lib/repo'
import { BASE_WORDS, PACKS } from '../../lib/words'
import { useAccess } from '../../lib/hooks'
import { PageHead, Ua } from '../../ui/kit'

export default function AddWord() {
  const { profile } = useSession()
  const sid = profile!.id
  const custom = useCustomWords(sid).filter((c) => !c.deleted)
  const [en, setEn] = useState('')
  const [ua, setUa] = useState('')
  const [ex, setEx] = useState('')
  const [added, setAdded] = useState<string | null>(null)

  const acc = useAccess(sid, false)
  const openWords = BASE_WORDS.filter((w) => typeof w.pack === 'number' && acc.isOpen(PACKS.find((p) => p.pack === w.pack)?.week ?? 99))
  const dup = en.trim() && [...openWords.map((w) => w.en), ...custom.map((c) => c.en)].some((x) => x.toLowerCase().includes(en.trim().toLowerCase()) && en.trim().length > 2)

  return (
    <div className="mx-auto max-w-xl">
      <BackLink fallback="/words" />
      <PageHead eyebrow={`My words · ${custom.length}`} title={<>Add a word<span className="text-orange">.</span></>} ua="Почула чи прочитала нове слово — додай одразу. Воно потрапить у твій набір «My words»." />
      <form className="flex flex-col gap-4" onSubmit={async (e) => {
        e.preventDefault()
        await addCustomWord(sid, en, ua, ex)
        setAdded(en.trim()); setEn(''); setUa(''); setEx('')
      }}>
        <label className="flex flex-col gap-1.5"><span className="text-sm font-bold">English</span>
          <input className="field text-lg" required value={en} onChange={(e) => { setEn(e.target.value); setAdded(null) }} autoCapitalize="off" autoCorrect="off" placeholder="e.g. resilient" />
        </label>
        {dup && <p className="-mt-2 text-xs font-bold text-orange-700">Looks like this word is already in your packs. You can still add it.</p>}
        <label className="flex flex-col gap-1.5"><span className="text-sm font-bold">Українською</span>
          <input className="field text-lg" lang="uk" required value={ua} onChange={(e) => setUa(e.target.value)} placeholder="напр. стійкий" />
        </label>
        <label className="flex flex-col gap-1.5"><span className="text-sm font-bold">Example <span className="font-semibold text-muted">· optional</span></span>
          <textarea className="field min-h-20" value={ex} onChange={(e) => setEx(e.target.value)} placeholder="Children are often more resilient than adults." />
        </label>
        <button className="btn btn-primary !min-h-14 text-lg">Add to My words</button>
      </form>
      {added && (
        <div className="pop mt-6 rounded-3xl bg-matcha p-5 text-ink">
          <div className="h-title text-xl">“{added}” added ✓</div>
          <p className="text-sm" lang="uk">Воно з'явиться серед нових слів у «Today».</p>
          <div className="mt-3 flex gap-3"><Link to="/study?set=mine" className="btn btn-dark">Study my words</Link></div>
        </div>
      )}
      <div className="mt-6 rounded-3xl border border-line p-4 text-sm">
        <div className="font-bold">Faster: add straight from a text</div>
        <p className="mt-1"><Ua>У будь-якому тексті, аудіо-транскрипті чи поясненні виділи слово (на Mac: подвійний клік, на iPhone: довге натискання) → з’явиться кнопка <b>+ My words</b>. Речення з тексту збережеться як приклад.</Ua></p>
      </div>
      <p className="mt-4 text-xs"><Ua>Працює й без інтернету — синхронізується пізніше.</Ua></p>
    </div>
  )
}

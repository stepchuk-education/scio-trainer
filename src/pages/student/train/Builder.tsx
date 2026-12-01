import { useMemo, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { useSession } from '../../../app/session'
import { WF_ITEMS, WF_GROUPS, type WfGroup, type WfItem } from '../../../content/wordFormation'
import { saveGame } from '../../../lib/repo'
import { useBack } from '../../../ui/Back'
import { shuffle } from '../../../lib/words'
import { Ua } from '../../../ui/kit'
import { Explain, WordDiff } from '../../../ui/Explain'
import { Gate } from '../../../ui/Gate'

export const FAMILIES: Partial<Record<WfGroup, string[][]>> = {
  noun: [['-tion', '-sion', '-ation'], ['-ment'], ['-ness'], ['-ity'], ['-ance', '-ence']],
  adj: [['-ive'], ['-ous'], ['-able', '-ible'], ['-al'], ['-ful'], ['-less']],
  neg: [['un-'], ['in-'], ['im-'], ['il-'], ['ir-'], ['dis-'], ['mis-']],
  verb: [['-en'], ['-ise', '-ize'], ['-ify'], ['en-'], ['re-'], ['over-'], ['under-']],
}
const famOf = (g: WfGroup, a: string) => (FAMILIES[g] ?? []).findIndex((f) => f.includes(a))

/** Is this affix a valid choice for the item? (prefixes: any accepted answer starting with it) */
function fits(item: WfItem, affix: string): boolean {
  if (affix === item.affix) return true
  if (affix.endsWith('-')) {
    const p = affix.slice(0, -1)
    return item.answers.some((a) => a.toLowerCase().startsWith(p))
  }
  return false
}

function optionsFor(item: WfItem): string[] {
  const g = item.group
  const own = famOf(g, item.affix!)
  const pool = shuffle((FAMILIES[g] ?? []).filter((_, k) => k !== own).map((f) => shuffle(f)[0]))
  return shuffle([item.affix!, ...pool.filter((a) => !fits(item, a)).slice(0, 3)])
}

/** Display root + affix: “assess + -ment”. */
const glue = (item: WfItem, affix: string) => (affix.endsWith('-') ? `${affix.slice(0, -1)}${item.base.toLowerCase()}` : `${item.base.toLowerCase()}${affix.slice(1)}`)

const N = 12

export default function Builder() {
  const [params0] = useSearchParams()
  const g0 = (params0.get('group') ?? 'noun') as WfGroup
  return <Gate week={WF_GROUPS[g0].week}><BuilderInner /></Gate>
}

function BuilderInner() {
  const { profile } = useSession()
  const nav = useNavigate()
  const back = useBack('/play')
  const [params] = useSearchParams()
  const group = (params.get('group') ?? 'noun') as WfGroup
  const [seed, setSeed] = useState(0)
  const set = useMemo(() => shuffle(WF_ITEMS.filter((w) => w.group === group && w.affix && famOf(group, w.affix) >= 0)).slice(0, N).map((item) => ({ item, opts: optionsFor(item) })), [group, seed])
  const [i, setI] = useState(0)
  const [pick, setPick] = useState<string | null>(null)
  const [score, setScore] = useState(0)
  const [t0] = useState(Date.now())
  const cur = set[i]

  const choose = (a: string) => {
    if (pick) return
    setPick(a)
    const ok = fits(cur.item, a)
    if (ok) setScore((s) => s + 1)
    if (i + 1 >= set.length) void saveGame(profile!.id, 'builder', score + (ok ? 1 : 0), set.length, (Date.now() - t0) / 1000)
  }

  if (i >= set.length) {
    return (
      <div className="pop mx-auto max-w-xl py-10 text-center">
        <div className="eyebrow">Word builder · {WF_GROUPS[group].en}</div>
        <div className="h-display mt-4 text-8xl">{score}/{set.length}</div>
        {score === set.length && <div className="mx-auto mt-6 max-w-sm rounded-3xl bg-matcha p-4 text-lg font-bold text-ink">Perfect build ✓</div>}
        <div className="mt-8 flex justify-center gap-3">
          <button className="btn btn-primary" onClick={() => { setSeed((s) => s + 1); setI(0); setScore(0); setPick(null) }}>Again</button>
          <Link to="/play" className="btn btn-ghost">More games</Link>
        </div>
      </div>
    )
  }

  const ok = pick ? fits(cur.item, pick) : null
  return (
    <div className="mx-auto flex min-h-[calc(100dvh-3rem)] max-w-xl flex-col">
      <div className="flex items-center gap-3">
        <button onClick={back} className="grid h-10 w-10 place-items-center rounded-full border border-line text-lg" aria-label="Close">✕</button>
        <div className="h-title flex-1 text-xl">Word builder</div>
        <span className="text-sm font-bold">{i + 1}/{set.length} · {score} ✓</span>
      </div>
      <p className="mt-2 text-sm text-muted" lang="uk">Приєднай правильний {group === 'neg' ? 'префікс' : group === 'verb' ? 'префікс або суфікс' : 'суфікс'} до кореня.</p>

      <div className="my-auto py-8">
        <div className="flex flex-wrap items-center justify-center gap-2 text-center">
          {(pick ?? cur.opts[0]).endsWith('-') && <Slot affix={pick} ok={ok} />}
          <div className="h-title rounded-2xl bg-fg px-5 py-3 text-3xl text-bg md:text-4xl">{cur.item.base.toLowerCase()}</div>
          {!(pick ?? cur.opts[0]).endsWith('-') && <Slot affix={pick} ok={ok} />}
        </div>
        {pick && (
          <div className="pop mt-6 flex flex-col items-center gap-4 text-center">
            <div className={`text-lg font-black ${ok ? 'text-[#5d6b16] dark:text-matcha' : 'text-orange-700'}`}>{ok ? 'Correct ✓' : <>Not “{glue(cur.item, pick)}” — here is how it works:</>}</div>
            <div className="w-full rounded-2xl bg-card p-4 text-fg"><WordDiff base={cur.item.base} target={cur.item.answers[0]} size="md" /></div>
            <div className="w-full max-w-md text-left"><Explain text={cur.item.explain} /></div>
            <p className="max-w-md text-sm italic">{cur.item.sentence.replace('___', cur.item.answers[0])}</p>
          </div>
        )}
        {!pick && <p className="mt-6 text-center text-xs text-muted"><Ua>Склеєне слово може потребувати зміни написання — це покажемо після вибору.</Ua></p>}
      </div>

      <div className="safe-bottom grid grid-cols-2 gap-3">
        {pick ? (
          <button className="btn btn-dark col-span-2 !min-h-14" onClick={() => { setI(i + 1); setPick(null) }} autoFocus>Next →</button>
        ) : cur.opts.map((a) => (
          <button key={a} onClick={() => choose(a)} className="min-h-16 rounded-2xl border-2 border-line bg-card text-2xl font-black hover:border-orange">{a}</button>
        ))}
      </div>
    </div>
  )
}

function Slot({ affix, ok }: { affix: string | null; ok: boolean | null }) {
  return (
    <div className={`h-title min-w-24 rounded-2xl border-2 border-dashed px-5 py-3 text-3xl md:text-4xl ${affix ? (ok ? 'border-matcha bg-matcha text-ink' : 'shake border-orange-700 bg-orange-100 text-ink') : 'border-line text-muted'}`}>
      {affix ?? '?'}
    </div>
  )
}

import { useMemo, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { useSession } from '../../../app/session'
import { WF_ITEMS, WF_GROUPS, type WfGroup, type WfItem } from '../../../content/wordFormation'
import { saveGame } from '../../../lib/repo'
import { useBack } from '../../../ui/Back'
import { shuffle } from '../../../lib/words'
import { Ua } from '../../../ui/kit'
import { Explain, WordDiff } from '../../../ui/Explain'
import { HandUnderline } from '../../../ui/Ink'
import { theoryOf, POS_UI, type AffixCard, type Pos } from '../../../content/wfTheory'
import { Gate } from '../../../ui/Gate'
import { ComboBadge, Result, useCombo } from '../games/kit'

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
  const [missed, setMissed] = useState<WfItem[]>([])
  const [startedAt, setStartedAt] = useState(() => new Date().toISOString())
  const combo = useCombo()
  const [t0] = useState(Date.now())
  const cur = set[i]

  const choose = (a: string) => {
    if (pick) return
    setPick(a)
    const ok = fits(cur.item, a)
    if (ok) { setScore((s) => s + 1); combo.hit() } else { combo.miss(); setMissed((m) => [...m, cur.item]) }
    if (i + 1 >= set.length) void saveGame(profile!.id, 'builder', score + (ok ? 1 : 0), set.length, (Date.now() - t0) / 1000)
  }

  if (i >= set.length) {
    return (
      <div className="mx-auto max-w-xl">
        <Result sid={profile!.id} game="builder" startedAt={startedAt} score={score} big={`${score}/${set.length}`} label={`words built · ${WF_GROUPS[group].en}`} bestCombo={combo.best}
          escaped={missed.map((m) => ({ key: m.id, en: m.answers[0], note: `${m.base.toLowerCase()} + ${m.affix}` }))}
          onAgain={() => { setSeed((s) => s + 1); setI(0); setScore(0); setPick(null); setMissed([]); setStartedAt(new Date().toISOString()) }} />
      </div>
    )
  }

  const ok = pick ? fits(cur.item, pick) : null
  return (
    <div className="mx-auto flex min-h-[calc(100dvh-3rem)] max-w-xl flex-col">
      <div className="top-bar flex items-center gap-3">
        <button onClick={back} className="grid h-10 w-10 place-items-center rounded-full border border-line text-lg" aria-label="Close">✕</button>
        <div className="h-title flex-1 text-xl">Word builder</div>
        <span className="flex items-center gap-2 text-sm font-bold"><ComboBadge streak={combo.streak} />{i + 1}/{set.length} · {score} ✓</span>
      </div>
      <p className="mt-2 text-sm text-muted" lang="uk">Приєднай правильний {group === 'neg' ? 'префікс' : group === 'verb' ? 'префікс або суфікс' : 'суфікс'} до кореня.</p>

      <div className="my-auto py-8">
        <div className="flex flex-wrap items-center justify-center gap-2 text-center">
          {(pick ?? cur.opts[0]).endsWith('-') && <Slot affix={pick} ok={ok} />}
          <div className="h-title rounded-2xl bg-fg px-5 py-3 text-3xl text-bg md:text-4xl">{cur.item.base.toLowerCase()}</div>
          {!(pick ?? cur.opts[0]).endsWith('-') && <Slot affix={pick} ok={ok} />}
        </div>
        {pick && <Feedback item={cur.item} pick={pick} ok={!!ok} />}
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

/** The theory card of an affix (cards may cover several spellings: “-tion / -sion / -ation”). */
function cardFor(item: WfItem, affix: string): AffixCard | undefined {
  return theoryOf(item.group)?.cards.find((c) => c.affix.split(' / ').map((x) => x.trim()).includes(affix))
}

/** The dictionary form of the answer: the game builds “responsibility”, the sentence may need “responsibilities”. */
function dictForm(item: WfItem): { word: string; plural: boolean } {
  const a = item.answers[0]
  if (item.group === 'noun' && /ies$/.test(a)) return { word: a.replace(/ies$/, 'y'), plural: true }
  if (item.group === 'noun' && /[^s]s$/.test(a) && !/ness$/.test(a)) return { word: a.slice(0, -1), plural: true }
  return { word: a, plural: false }
}

const TEST_TIP: Partial<Record<Pos, string>> = {
  noun: 'Іменник часто стоїть після a / an / the / my / this, перед of або після прикметника. Але обережно: якщо одразу після пропуску вже є іменник (a ___ decision), то потрібен прикметник, а не іменник.',
  adj: 'Прикметник стоїть перед іменником (a ___ decision) або після be / seem / become / very / so.',
  verb: 'Дієслово — після to, після will / can / must або одразу після підмета. Не забудь про час: -s, -ed, -ing.',
  any: 'Префікс не змінює частину мови — він змінює значення. Перевір, чи речення справді вимагає протилежного змісту.',
}

/** The item's own note without its first “base → word.” part (the word is already shown above). */
const testNote = (item: WfItem) => item.explain.replace(new RegExp('^\\s*' + item.base.toLowerCase() + '\\s*→\\s*[^.]*\\.\\s*', 'i'), '').trim()

const kindOfWords = (o?: string) => (o === 'Germanic' ? 'коротких «рідних» англійських слів (tired, dark, kind)' : o ? 'довших латинських / французьких слів (possible, active, require)' : '')
/** Why the chosen affix is not right here: a different part of speech, or the same one but a different kind of word. */
function whyNot(pick: string, chosen: AffixCard, right: string, card: AffixCard) {
  if (chosen.to !== card.to) return <><b>{pick}</b> робить {POS_UI[chosen.to].ua}, а в реченні потрібен {POS_UI[card.to].ua}. ({pick}: {chosen.meaning})</>
  if (chosen.origin && card.origin && chosen.origin !== card.origin) return <><b>{pick}</b> теж робить {POS_UI[chosen.to].ua}, але зазвичай з {kindOfWords(chosen.origin)}. <b>{right}</b> — з {kindOfWords(card.origin)}.</>
  return <><b>{pick}</b> теж робить {POS_UI[chosen.to].ua}, але це слово «звикло» до {right}: такі пари краще запам’ятовувати сім’ями.</>
}

const PosChip = ({ p }: { p: Pos }) => <span className={`rounded-full px-2 py-0.5 text-xs font-black ${POS_UI[p].cls}`}>{POS_UI[p].ua}</span>

function Feedback({ item, pick, ok }: { item: WfItem; pick: string; ok: boolean }) {
  const card = cardFor(item, item.affix!)
  const chosen = ok ? null : cardFor(item, pick)
  const { word, plural } = dictForm(item)
  const like = (card?.examples ?? []).filter(([b]) => b.toLowerCase() !== item.base.toLowerCase()).slice(0, 2)
  const to = card?.to ?? 'any'
  return (
    <div className="pop mt-6 flex flex-col gap-3 text-left">
      <div className={`text-center text-lg font-black ${ok ? 'text-[#5d6b16] dark:text-matcha' : 'text-orange-700'}`}>{ok ? 'Correct ✓' : <>Not “{glue(item, pick)}”</>}</div>

      {/* 1. the word */}
      <div className="rounded-2xl bg-card p-4 text-center text-fg"><WordDiff base={item.base} target={word} size="md" /></div>

      {/* 2. the rule: what the affix means */}
      {card && (
        <div className="rounded-2xl border border-line p-4 text-sm" lang="uk">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1.5 text-base">
            <span className="font-black">{item.base.toLowerCase()}</span>{card.from.length === 1 ? <PosChip p={card.from[0]} /> : <span className="text-xs text-muted">({card.from.map((f) => POS_UI[f].ua).join(' / ')})</span>}
            <span className="font-black text-muted">+</span>
            <span className="rounded-md border-2 border-dashed border-orange px-2 font-black text-accent">{item.affix}</span>
            <span className="font-black text-orange">→</span>
            <span className="font-black">{word}</span><PosChip p={to} />
          </div>
          <p className="mt-2"><b>Значення:</b> <HandUnderline>{card.meaning}</HandUnderline>.</p>
          {card.analogy && <p className="mt-1 text-muted">{card.analogy}</p>}
          {like.length > 0 && <p className="mt-2"><b>Так само:</b> {like.map(([b, d]) => `${b} → ${d}`).join(' · ')}</p>}
          {card.note && <p className="mt-1 text-xs text-muted">✎ {card.note}</p>}
          {chosen && <p className="mt-2 border-t border-line pt-2 text-xs">{whyNot(pick, chosen, item.affix!, card)}</p>}
        </div>
      )}

      {/* 3. the example */}
      <p className="px-1 text-center text-sm italic">{item.sentence.replace('___', item.answers[0])}</p>

      {/* 4. on the test */}
      <div className="rounded-2xl border-2 border-dashed border-orange/60 bg-orange-100/40 p-4 text-sm text-fg dark:bg-orange/10" lang="uk">
        <div className="mb-1 text-[11px] font-black uppercase tracking-wider text-accent">💡 Зверни увагу на тесті</div>
        {plural && <p className="mb-1">У реченні слово стоїть у множині: <b>{item.answers[0]}</b>. На тесті завжди перевір, чи потрібна множина.</p>}
        {testNote(item) && <Explain text={testNote(item)} />}
        {TEST_TIP[to] && <p className="mt-2 text-xs text-muted">{TEST_TIP[to]}</p>}
      </div>
    </div>
  )
}

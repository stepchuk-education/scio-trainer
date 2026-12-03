import { useEffect, useState } from 'react'
import { useSession } from '../../app/session'
import { useSettings } from '../../lib/hooks'
import { saveSettings } from '../../lib/repo'
import { isNote } from '../../lib/notes'
import { Card, PageHead, Ua } from '../../ui/kit'
import { Marker } from '../../ui/Ink'

export default function Rules() {
  const { profile } = useSession()
  const settings = useSettings(profile!.id)
  const [rules, setRules] = useState<string[]>(['', '', ''])
  const [saved, setSaved] = useState(false)
  useEffect(() => { setRules([0, 1, 2].map((k) => settings.rules?.[k] ?? '')) }, [settings.updated_at]) // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className="grid gap-8 md:grid-cols-[1.2fr_1fr]">
      <div>
        <PageHead eyebrow="Before every mock test" title={<>My 3 rules<span className="text-orange">.</span></>} ua="Три правила твоїми словами. Вони показуватимуться перед кожним пробним тестом." />
        <form className="flex flex-col gap-4" onSubmit={async (e) => { e.preventDefault(); await saveSettings({ ...settings, rules: [...rules, ...(settings.rules ?? []).filter(isNote)] }); setSaved(true); setTimeout(() => setSaved(false), 2000) }}>
          {rules.map((r, k) => (
            <label key={k} className="flex items-start gap-4">
              <span className="h-display w-8 pt-2 text-4xl text-orange">{k + 1}</span>
              <textarea className="field hand min-h-20 !text-2xl !leading-tight" value={r} onChange={(e) => setRules(rules.map((x, j) => (j === k ? e.target.value : x)))} placeholder={PLACEHOLDERS[k]} />
            </label>
          ))}
          <button className="btn btn-primary self-start">{saved ? 'Saved ✓' : 'Save my rules'}</button>
        </form>
      </div>
      <div className="flex flex-col gap-4">
        <Card tone="ink">
          <div className="text-xs font-bold uppercase tracking-wider opacity-70">The penalty rule · +1 / −⅓ / 0</div>
          <div className="h-title mt-2 text-2xl">Cross out first.<br />Then decide.</div>
          <p className="mt-2 text-sm opacity-80" lang="uk">Кожна помилка забирає ⅓ бала, пропуск — нуль. Тому рішення залежить від того, скільки ти викреслила.</p>
          <table className="mt-4 w-full text-sm">
            <tbody className="divide-y divide-bg/20">
              <tr><td className="py-1.5 font-bold">0 crossed out</td><td className="text-right" lang="uk">стоп: спершу ✕ або пропусти</td></tr>
              <tr><td className="py-1.5 font-bold">1 crossed out</td><td className="text-right" lang="uk">подумай: є фаворит? ні — пропусти</td></tr>
              <tr><td className="py-1.5 font-bold">2 crossed out</td><td className="text-right" lang="uk">50/50 — сміливо обирай</td></tr>
              <tr><td className="py-1.5 font-bold">3 crossed out</td><td className="text-right" lang="uk"><Marker>відповідай впевнено!</Marker></td></tr>
              <tr><td className="py-1.5 font-bold">English 53–60</td><td className="text-right font-bold text-orange" lang="uk">ніколи не лишай порожнім</td></tr>
            </tbody>
          </table>
        </Card>
        <Card tone="matcha">
          <div className="text-xs font-bold uppercase tracking-wider">Time rules</div>
          <ul className="mt-2 space-y-1.5 text-sm font-semibold">
            <li>Stuck for 90 seconds → mark it and move on.</li>
            <li>Half-way check: GAP at 40 min, English at 30 min.</li>
            <li>Last 2 minutes: no empty 53–60, no blind guesses.</li>
          </ul>
        </Card>
        <Card className="flex flex-col gap-3">
          <div className="text-xs font-bold uppercase tracking-wider text-muted">Official rules · simply</div>
          <div className="h-title text-xl">How the SCIO test works</div>
          <ul className="flex flex-col gap-2.5 text-sm" lang="uk">
            <li><b>English (NSZ):</b> 60 завдань за 60 хвилин. Аудіювання, читання, тексти з пропусками, граматика, словотвір.</li>
            <li><b>GAP:</b> 54 завдання за 80 хвилин: мовні, текстові, математичні й логічні. Калькулятора немає.</li>
            <li><b>Бали:</b> правильна відповідь +1, неправильна −⅓, без відповіді 0. Тому вгадувати навмання невигідно.</li>
            <li><b>Словотвір 53–60:</b> слово треба вписати самій; за помилку бал не знімають — пиши завжди.</li>
            <li><b>Дві спроби:</b> зараховується кращий результат. Перша спроба — тренування для другої.</li>
            <li><b>Результат:</b> SCIO порівнює тебе з іншими учасниками (перцентиль): важливо не «ідеально», а краще, ніж більшість.</li>
          </ul>
          <a href="https://www.scio.cz/nsz/" target="_blank" rel="noreferrer" className="self-start text-xs font-bold underline">Повні офіційні правила — на сайті SCIO ↗</a>
        </Card>
        <p className="text-xs"><Ua>Синонім + антонім: бал лише тоді, коли правильні обидві частини. Відповідай, якщо в кожній частині лишилось не більше двох варіантів; інакше пропускай.</Ua></p>
      </div>
    </div>
  )
}

const PLACEHOLDERS = ['e.g. 53–60: never leave one empty', 'e.g. No cross-out, no answer', 'e.g. 90 seconds, then move on']

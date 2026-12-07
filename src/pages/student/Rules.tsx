import { useEffect, useState } from 'react'
import { useSession } from '../../app/session'
import { useSettings } from '../../lib/hooks'
import { saveSettings } from '../../lib/repo'
import { isTagged } from '../../lib/info'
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
        <PageHead eyebrow="Перед кожним пробним тестом" title={<>Мої 3 правила<span className="text-orange">.</span></>} ua="Три правила твоїми словами. Вони показуватимуться перед кожним пробним тестом." />
        <form className="flex flex-col gap-4" onSubmit={async (e) => { e.preventDefault(); await saveSettings({ ...settings, rules: [...rules, ...(settings.rules ?? []).filter(isTagged)] }); setSaved(true); setTimeout(() => setSaved(false), 2000) }}>
          {rules.map((r, k) => (
            <label key={k} className="flex items-start gap-4">
              <span className="h-display w-8 pt-2 text-4xl text-orange">{k + 1}</span>
              <textarea className="field hand min-h-20 !text-2xl !leading-tight" value={r} onChange={(e) => setRules(rules.map((x, j) => (j === k ? e.target.value : x)))} placeholder={PLACEHOLDERS[k]} />
            </label>
          ))}
          <button className="btn btn-primary self-start">{saved ? 'Збережено ✓' : 'Зберегти правила'}</button>
        </form>
        <Card tone="ink" className="mt-8">
          <div className="flex items-baseline justify-between gap-3">
            <div className="text-xs font-bold uppercase tracking-wider opacity-60">Офіційні правила · коротко</div>
            <a href="https://www.scio.cz/nsz/" target="_blank" rel="noreferrer" className="shrink-0 text-xs font-bold underline">Повні правила на scio.cz ↗</a>
          </div>
          <div className="h-title mt-1 text-xl">Як влаштований тест SCIO</div>
          <div className="mt-4 grid grid-cols-2 gap-3 text-sm" lang="uk">
            <Fact big="60 / 60′" label="English" text="завдань / хвилин: аудіювання, читання, тексти, граматика, словотвір" />
            <Fact big="54 / 80′" label="GAP" text="завдань / хвилин: мовні, текстові, математика, логіка. Без калькулятора" />
            <Fact big="1+" label="Спроби" text="складати можна не раз — зараховується кращий результат" />
            <Fact big="Топ %" label="Результат" text="перцентиль: важливо не «ідеально», а краще, ніж більшість" />
          </div>
        </Card>
      </div>
      <div className="flex flex-col gap-4">
        <Card tone="ink">
          <div className="text-xs font-bold uppercase tracking-wider opacity-70">Правило штрафу · +1 / −⅓ / 0</div>
          <div className="h-title mt-2 text-2xl">Спершу викресли.<br />Потім вирішуй.</div>
          <p className="mt-2 text-sm opacity-80" lang="uk">Кожна помилка забирає ⅓ бала, пропуск — нуль. Тому рішення залежить від того, скільки ти викреслила.</p>
          <table className="mt-4 w-full text-sm">
            <tbody className="divide-y divide-bg/20">
              <tr><td className="py-1.5 font-bold">0 викреслено</td><td className="text-right" lang="uk">стоп: спершу ✕ або пропусти</td></tr>
              <tr><td className="py-1.5 font-bold">1 викреслено</td><td className="text-right" lang="uk">подумай: є фаворит? ні — пропусти</td></tr>
              <tr><td className="py-1.5 font-bold">2 викреслено</td><td className="text-right" lang="uk">50/50 — сміливо обирай</td></tr>
              <tr><td className="py-1.5 font-bold">3 викреслено</td><td className="text-right" lang="uk"><Marker>відповідай впевнено!</Marker></td></tr>
              <tr><td className="py-1.5 font-bold">English 53–60</td><td className="text-right font-bold text-orange" lang="uk">ніколи не лишай порожнім</td></tr>
            </tbody>
          </table>
        </Card>
        <Card tone="matcha">
          <div className="text-xs font-bold uppercase tracking-wider">Правила часу</div>
          <ul className="mt-2 space-y-1.5 text-sm font-semibold">
            <li>Завдання забирає понад 90 секунд → познач і йди далі.</li>
            <li>Перевірка на половині: GAP — 40 хв, English — 30 хв.</li>
            <li>Останні 2 хвилини: жодних порожніх 53–60 і жодного вгадування навмання.</li>
          </ul>
        </Card>
        <p className="text-xs"><Ua>Синонім + антонім: бал лише тоді, коли правильні обидві частини. Відповідай, якщо в кожній частині лишилось не більше двох варіантів; інакше пропускай.</Ua></p>
      </div>
    </div>
  )
}

const Fact = ({ big, label, text }: { big: string; label: string; text: string }) => (
  <div className="rounded-2xl border border-bg/15 p-3">
    <div className="text-[10px] font-black uppercase tracking-wider opacity-60">{label}</div>
    <div className="h-display text-2xl leading-none mt-1">{big}</div>
    <div className="mt-1.5 text-xs leading-snug opacity-80">{text}</div>
  </div>
)

const PLACEHOLDERS = ['напр.: 53–60 — ніколи не лишати порожнім', 'напр.: не викреслила — не відповідаю', 'напр.: 90 секунд — і далі']

import { Link } from 'react-router-dom'
import { BackLink } from '../../ui/Back'
import { PageHead } from '../../ui/kit'
import { Marker, HandUnderline } from '../../ui/Ink'

/** Memo: what each card button does and how the app brings words back by itself. */
export default function HowWords() {
  const ladder = [1, 3, 7, 14, 30, 60]
  return (
    <div className="mx-auto max-w-2xl">
      <BackLink fallback="/words" />
      <PageHead eyebrow="Memo" title={<>How words work<span className="text-orange">.</span></>} ua="Тобі не треба пам’ятати, які слова повторити: застосунок сам їх поверне." />

      <div className="rounded-3xl bg-fg p-5 text-bg">
        <div className="text-[11px] font-bold uppercase tracking-wider opacity-60">Remember</div>
        <p className="mt-1 text-xl font-bold leading-snug" lang="uk">Натиснула «Got it now» — слово <HandUnderline>не зникає</HandUnderline>. Воно саме повернеться на повторення, поки не закріпиться надовго.</p>
      </div>

      <h2 className="h-title mt-8 text-xl">The buttons</h2>
      <div className="mt-3 flex flex-col gap-3">
        <Btn cls="bg-orange text-ink" label="Not yet" text="Ще не знаю це слово. Воно повернеться завтра і повторюватиметься, поки не натиснеш «Got it now»." />
        <Btn cls="bg-matcha text-ink" label="Got it now ✓" text="Щойно запам’ятала. Слово повернеться на повторення через 1 день, потім через 3, 7, 14… днів." />
        <Btn cls="bg-fg text-bg border border-line" label="Know it" text="Знала це слово ще до карток, точно і давно. Воно зникне зі списку назавжди — тому тисни лише коли справді впевнена." />
      </div>

      <h2 className="h-title mt-8 text-xl">How repetition works</h2>
      <p className="mt-2 text-sm font-semibold" lang="uk">Кожне слово з «Got it now» з’являється в <b>Today</b> у той день, коли настав час його повторити:</p>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        {ladder.map((d, k) => (
          <span key={d} className="flex items-center gap-2">
            <span className="rounded-full bg-matcha px-3 py-1 text-sm font-black text-ink">{d} {d === 1 ? 'day' : 'days'}</span>
            {k < ladder.length - 1 && <span className="font-black text-orange">→</span>}
          </span>
        ))}
      </div>
      <ul className="mt-4 flex flex-col gap-2 text-sm" lang="uk">
        <li className="rounded-2xl border border-line p-3"><b>Still know ✓</b> на повторенні — наступна перерва стає довшою.</li>
        <li className="rounded-2xl border border-line p-3"><b>Forgot</b> — нічого страшного: слово повертається в навчання і знову приходить завтра.</li>
        <li className="rounded-2xl border border-line p-3">Нові слова — <Marker>по 5 на день</Marker> (можна взяти ще 5, якщо наступні дні будуть зайняті). Повторення — без обмежень.</li>
      </ul>

      <div className="mt-8 flex flex-wrap gap-2">
        <Link to="/study?set=today" className="btn btn-dark">Start today’s cards →</Link>
        <Link to="/words" className="btn btn-ghost">Words</Link>
      </div>
    </div>
  )
}

const Btn = ({ cls, label, text }: { cls: string; label: string; text: string }) => (
  <div className="flex items-start gap-3 rounded-2xl border border-line p-3">
    <span className={`shrink-0 rounded-full px-3 py-1.5 text-sm font-black ${cls}`}>{label}</span>
    <span className="pt-1 text-sm font-semibold" lang="uk">{text}</span>
  </div>
)

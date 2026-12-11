import { Link, useParams } from 'react-router-dom'
import { BackLink } from '../../../ui/Back'
import { grammarById } from '../../../content/grammar'
import { Card, PageHead } from '../../../ui/kit'
import { Gate } from '../../../ui/Gate'
import { SelfMark } from '../../../ui/Secret'

export default function GrammarTopic() {
  const { id = '' } = useParams()
  const topic = grammarById(id)
  if (!topic) return <p>Topic not found. <Link to="/train" className="underline">Back</Link></p>
  return (
    <Gate week={topic.week}>
    <div className="mx-auto max-w-3xl">
      <BackLink fallback="/train/c/uoe?f=grammar" />
      <PageHead eyebrow={`Grammar · week ${topic.week}`} title={<>{topic.title}<span className="text-orange">.</span></>} ua={topic.ua} />
      <div className="flex flex-col gap-3">
        {topic.rule.map((r) => (
          <Card key={r.head} tone={r.head.startsWith('SCIO') ? 'matcha' : 'card'}>
            <div className="h-title text-lg">{r.head}</div>
            <p className="mt-1 text-sm" lang="uk">{r.ua}</p>
            <ul className="mt-2 space-y-0.5">{r.examples.map((e) => <li key={e} className="font-semibold">{e}</li>)}</ul>
          </Card>
        ))}
      </div>
      <div className="mt-6"><SelfMark topic={`gr:${id}`} /></div>
      <div className="safe-bottom sticky bottom-20 mt-6 md:bottom-4">
        <Link to={`/train/grammar/${id}/practice`} className="btn btn-primary w-full !min-h-14 text-lg md:w-auto md:!px-10">Practise · 10 questions →</Link>
      </div>
    </div>
    </Gate>
  )
}

import { useSearchParams } from 'react-router-dom'
import { PageHead } from '../../ui/kit'
import { GuideTabs } from '../../ui/Guide'

export default function GuidePage() {
  const [q] = useSearchParams()
  return (
    <div className="mx-auto max-w-3xl">
      <PageHead title={<>How it works<span className="text-orange">.</span></>} ua="Як влаштована підготовка і що означають кольори й позначки — за хвилину." />
      <GuideTabs initial={q.get('tab') === 'legend' ? 'legend' : q.get('tab') === 'rules' ? 'rules' : 'about'} />
    </div>
  )
}

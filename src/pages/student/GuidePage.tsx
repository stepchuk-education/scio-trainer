import { PageHead } from '../../ui/kit'
import { GuideList, GuideFooter } from '../../ui/Guide'

export default function GuidePage() {
  return (
    <div className="mx-auto max-w-xl">
      <PageHead title={<>How it works<span className="text-orange">.</span></>} ua="Кольори й позначки платформи за хвилину." />
      <div className="rounded-3xl border border-line bg-card px-5 py-2"><GuideList /></div>
      <GuideFooter />
    </div>
  )
}

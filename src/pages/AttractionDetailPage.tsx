import { useParams } from 'react-router-dom'
import { PageShell } from '@/components/layout/PageShell'
import { Header } from '@/components/layout/Header'
import { featuredAttractions, basicCityAttractions } from '@/data'

export default function AttractionDetailPage() {
  const { attractionId } = useParams()
  const attraction =
    Object.values(featuredAttractions)
      .flat()
      .find((a) => a.id === attractionId) ?? basicCityAttractions.find((a) => a.id === attractionId)
  const cityId = attraction?.cityId

  return (
    <PageShell>
      <Header backTo={cityId ? `/city/${cityId}` : '/explore'} backLabel="返回城市" />
      <main className="p-6">
        <p className="text-muted">
          景点详情页（占位）— attractionId: {attractionId}。后续阶段实现全屏详情与状态恢复。
        </p>
      </main>
    </PageShell>
  )
}

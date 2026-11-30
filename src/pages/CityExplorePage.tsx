import { useLocation, useParams } from 'react-router-dom'
import { PageShell } from '@/components/layout/PageShell'
import { Header } from '@/components/layout/Header'
import { DEFAULT_VIEW, type MapViewState } from '@/components/map/ChinaMap'
import { cities, provinces } from '@/data'

interface ExploreNavState {
  selectedAdcode?: string
  mapTransform?: MapViewState
}

export default function CityExplorePage() {
  const location = useLocation()
  const state = location.state as ExploreNavState | null
  const { cityId } = useParams()
  const city = cities.find((c) => c.id === cityId)
  const province = city ? provinces.find((p) => p.id === city.provinceId) : undefined
  const selectedAdcode = state?.selectedAdcode ?? province?.geoFeatureId
  const mapTransform = state?.mapTransform ?? DEFAULT_VIEW

  return (
    <PageShell>
      <Header
        backTo="/explore"
        backLabel="返回全国地图"
        backState={{ selectedAdcode, mapTransform }}
      />
      <main className="p-6">
        <p className="text-muted">
          城市探索页（占位）— cityId: {cityId}。后续阶段实现 2.5D 城市地图与景点画廊。
        </p>
      </main>
    </PageShell>
  )
}

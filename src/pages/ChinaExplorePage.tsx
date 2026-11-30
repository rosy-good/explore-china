import { useMemo, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { PageShell } from '@/components/layout/PageShell'
import { Header } from '@/components/layout/Header'
import { ChinaMap, DEFAULT_VIEW, type MapViewState } from '@/components/map/ChinaMap'
import { ProvincePanel } from '@/components/panels/ProvincePanel'
import { provinces, cities } from '@/data'

interface ExploreNavState {
  selectedAdcode?: string
  mapTransform?: MapViewState
}

export default function ChinaExplorePage() {
  const location = useLocation()
  const [selectedAdcode, setSelectedAdcode] = useState<string | null>(() => {
    const state = location.state as ExploreNavState | null
    return state?.selectedAdcode ?? null
  })
  const [mapTransform, setMapTransform] = useState<MapViewState>(() => {
    const state = location.state as ExploreNavState | null
    return state?.mapTransform ?? DEFAULT_VIEW
  })

  const province = useMemo(
    () => provinces.find((p) => p.geoFeatureId === selectedAdcode) ?? null,
    [selectedAdcode],
  )
  const city = useMemo(
    () => (province ? cities.find((c) => c.id === province.representativeCityId) ?? null : null),
    [province],
  )

  const handleSelect = (adcode: string) => {
    setSelectedAdcode((prev) => (prev === adcode ? null : adcode))
  }

  return (
    <PageShell>
      <Header backTo="/" backLabel="返回首页" />
      <main className="px-4 py-6 md:px-8">
        <div className="mx-auto w-full max-w-5xl">
          <ChinaMap
            selectedAdcode={selectedAdcode}
            onSelect={handleSelect}
            view={mapTransform}
            onViewChange={setMapTransform}
          />
        </div>
      </main>
      <ProvincePanel
        province={province}
        city={city}
        open={selectedAdcode !== null && province !== null}
        onClose={() => setSelectedAdcode(null)}
        mapTransform={mapTransform}
      />
    </PageShell>
  )
}

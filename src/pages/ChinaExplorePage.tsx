import { useEffect, useRef, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { PageShell } from '@/components/layout/PageShell'
import { Header } from '@/components/layout/Header'
import { ChinaMap } from '@/components/map/ChinaMap'
import { ProvincePanel } from '@/components/panels/ProvincePanel'
import { SearchPanel } from '@/components/panels/SearchPanel'
import { provinces, cities, featuredAttractions, basicCityAttractions } from '@/data'
import { normalizeExploreState, type ExploreNavState } from '@/lib/explore-state'
import { expandedCityGuides, cityCover, assetCredit, photoPositionFor, attractionsFor, guideForCity } from '@/lib/catalog'
import { FallbackImage } from '@/components/ui/FallbackImage'
import { ImageCredit } from '@/components/ui/ImageCredit'

const adcodes = provinces.map(p => p.geoFeatureId)
const attractions = [...Object.values(featuredAttractions).flat(), ...basicCityAttractions]

function restore(value: unknown) {
  const state = normalizeExploreState(value, adcodes)
  const attraction = attractions.find(a => a.id === state.selectedAttractionId)
  const city = cities.find(c => c.id === attraction?.cityId)
  const province = provinces.find(p => p.id === city?.provinceId)
  if (!attraction || province?.geoFeatureId !== state.selectedAdcode) delete state.selectedAttractionId
  return state
}

export default function ChinaExplorePage() {
  const [showAllCities, setShowAllCities] = useState(false)
  const directoryCities = showAllCities ? cities : expandedCityGuides.map(g => cities.find(c => c.id === g.cityId)!)
  const location = useLocation()
  const navigate = useNavigate()
  const [state, setState] = useState(() => restore(location.state))
  const stateRef = useRef(state)
  stateRef.current = state
  const source = useRef<Element | null>(null)
  const province = provinces.find(p => p.geoFeatureId === state.selectedAdcode) ?? null
  const city = cities.find(c => c.id === province?.representativeCityId) ?? null
  const attraction = attractions.find(a => a.id === state.selectedAttractionId && a.cityId === city?.id)

  // 替换当前历史记录，避免一次缩放产生一个后退步骤。
  const update = (next: ExploreNavState) => {
    stateRef.current = next
    setState(next)
    navigate('.', { replace: true, state: next, preventScrollReset: true })
  }
  useEffect(() => { setState(restore(location.state)) }, [location.key, location.state])
  const close = () => {
    update({ ...stateRef.current, selectedAdcode: null, selectedAttractionId: undefined })
    ;(source.current as HTMLElement | null)?.focus?.({ preventScroll: true })
  }
  useEffect(() => {
    const dismiss = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !e.defaultPrevented && stateRef.current.selectedAdcode) close()
    }
    const outside = (e: MouseEvent) => {
      const target = e.target as Element
      if (target.closest('[data-province-panel], [data-search], [data-map], button, a, input')) return
      if (stateRef.current.selectedAdcode) close()
    }
    document.addEventListener('keydown', dismiss)
    document.addEventListener('click', outside)
    return () => { document.removeEventListener('keydown', dismiss); document.removeEventListener('click', outside) }
  })

  return <PageShell>
    <Header backTo="/" backLabel="返回首页" />
    <main className="px-4 py-4 md:px-8">
      <div className="mx-auto mb-6 max-w-7xl"><p className="eyebrow">FOLLOW YOUR CURIOSITY</p><h1 className="map-page-title">下一站，想去哪里？</h1><p className="muted">在地图上选择一处目的地，开始收藏你的山海与城郭。</p></div>
      <div className={`mx-auto grid w-full max-w-7xl gap-6 ${province ? 'md:grid-cols-[minmax(0,1fr)_minmax(17rem,20rem)]' : ''}`}>
        <div className={`min-w-0 ${province ? 'pb-80 md:pb-0' : ''}`}>
          <SearchPanel onSelect={result => {
            source.current = document.getElementById('destination-query')
            update({ ...stateRef.current, selectedAdcode: result.provinceCode, selectedAttractionId: result.attractionId })
          }} />
          <div className="mx-auto w-full max-w-5xl">
            <ChinaMap selectedAdcode={state.selectedAdcode} onSelect={adcode => {
              source.current = document.querySelector(`.province-group[data-adcode="${adcode}"]`)
              if (stateRef.current.selectedAdcode === adcode) close()
              else update({ ...stateRef.current, selectedAdcode: adcode, selectedAttractionId: undefined })
            }} onBackgroundClick={close} view={state.mapTransform}
              onViewChange={mapTransform => update({ ...stateRef.current, mapTransform })} />
          </div>
          <p className="mt-6 text-center text-xs text-muted md:hidden">地图内拖动或双指缩放 · 地图外滑动页面</p>
        </div>
        <ProvincePanel province={province} city={city} attraction={attraction} onClose={close} navState={state} />
      </div>
      <section className="city-directory mx-auto max-w-7xl" aria-labelledby="more-cities-heading">
        <div className="section-heading"><div><p className="eyebrow">MORE PLACES, MORE POSSIBILITIES</p><h2 id="more-cities-heading">下一段旅程，从这些城市开始</h2></div><div className="flex flex-wrap items-center gap-3"><p className="muted">34 座城市，寻找下一站。</p><button type="button" className="action secondary" aria-expanded={showAllCities} aria-controls="city-directory-grid" onClick={() => setShowAllCities(v => !v)}>{showAllCities ? '收起，查看精选城市' : '查看全部 34 座城市'}</button></div></div>
        <div id="city-directory-grid" className="city-directory-grid">{directoryCities.map(destination => {
          const guide = guideForCity(destination.id)
          const region = provinces.find(p => p.id === destination.provinceId)!
          return <article key={destination.id} className="city-directory-item"><Link className="city-directory-card" to={`/city/${destination.id}`} state={{ ...state, selectedAdcode: region.geoFeatureId, selectedAttractionId: undefined, cityView: undefined }}>
            <FallbackImage src={cityCover(destination.id)} alt={assetCredit(destination.id)?.alt ?? `${destination.name}城市代表图`} style={{ objectPosition: photoPositionFor(destination.id) }} className="city-directory-image" />
            <span className="eyebrow">{region.name}</span><h3>{destination.name}</h3><p>{guide?.tagline ?? destination.intro}</p><span className="city-directory-count">{attractionsFor(destination.id).length} 处景点 · 探索{destination.name}</span>
          </Link><div className="px-4"><ImageCredit id={destination.id} /></div></article>
        })}</div>
      </section>
    </main>
  </PageShell>
}

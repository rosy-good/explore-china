import { useEffect, useRef, useState } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
import { PageShell } from '@/components/layout/PageShell'
import { Header } from '@/components/layout/Header'
import { normalizeExploreState } from '@/lib/explore-state'
import { cities, provinces } from '@/data'
import { attractionsFor, attractionSummary, cityCover, guideForCity, assetCredit, photoPositionFor } from '@/lib/catalog'
import { restoreCityView, type CityView } from '@/lib/city-state'
import { FallbackImage } from '@/components/ui/FallbackImage'
import { ImageCredit } from '@/components/ui/ImageCredit'
import { DestinationMap } from '@/components/map/DestinationMap'
import { filterNames, tagsFor, planningGuideFor } from '@/lib/planning'
import { formatMinutes } from '@/lib/itinerary.mjs'

export default function CityExplorePage() {
  const location = useLocation()
  const state = normalizeExploreState(location.state, provinces.map(p => p.geoFeatureId))
  const { cityId } = useParams()
  const city = cities.find((c) => c.id === cityId)
  const province = city ? provinces.find((p) => p.id === city.provinceId) : undefined
  const selectedAdcode = province?.geoFeatureId ?? state.selectedAdcode
  const mapTransform = state.mapTransform
  const list = attractionsFor(cityId ?? '')
  const [filter,setFilter]=useState('all')
  const visible=list.filter(a=>filter==='all'||tagsFor(a).includes(filter))
  const navigate = useNavigate()
  const [view, setView] = useState(() => restoreCityView(location.state, cityId ?? '', list.map(a => a.id)))
  const viewRef = useRef(view)
  viewRef.current = view
  const gallery = useRef<HTMLDivElement>(null)
  const sync = (next: CityView) => {
    viewRef.current = next; setView(next)
    navigate('.', { replace: true, state: { ...state, selectedAdcode, cityView: next }, preventScrollReset: true })
  }
  useEffect(() => {
    setFilter('all')
    const next = restoreCityView(location.state, cityId ?? '', list.map(a => a.id))
    setView(next); viewRef.current = next
    if (gallery.current) gallery.current.scrollLeft = next.galleryScrollLeft
  }, [location.key, cityId])
  const select = (id: string) => {
    sync({ ...viewRef.current, selectedAttractionId: id })
    const card = document.getElementById(`card-${id}`)
    if (card && gallery.current) gallery.current.scrollTo({ left: card.offsetLeft - gallery.current.offsetLeft, behavior: 'instant' })
  }
  if (!city) return <PageShell><Header backTo="/explore" backLabel="返回全国地图" /><main className="content-wrap"><h1>没有找到这座城市</h1><Link className="action" to="/explore">选择其他目的地</Link></main></PageShell>

  return (
    <PageShell>
      <Header
        backTo="/explore"
        backLabel="返回全国地图"
        backState={{ ...state, selectedAdcode, mapTransform }}
      />
      <main className="content-wrap" style={{ '--city-accent': `var(--color-${city.theme === 'default' ? 'hangzhou' : city.theme})` } as React.CSSProperties}>
        <section className="destination-hero">
          <FallbackImage src={cityCover(city.id)} alt={assetCredit(city.id)?.alt ?? `${city.name}城市风景`} className="destination-hero-image" style={{ objectPosition: photoPositionFor(city.id) }} loading="eager" />
          <div className="destination-hero-shade" />
          <div className="destination-hero-content"><p className="eyebrow">CITY EXPLORER · {province?.name}</p><h1>{city.name}<span>，慢慢发现。</span></h1><p>{city.intro}</p>
            <Link className="action" to={`/plans?city=${city.id}`}>规划这段旅程</Link></div>
        </section>
        <ImageCredit id={city.id} />
        <div className="section-heading"><div><p className="eyebrow">PLACES TO GO</p><h2>从一处心动开始</h2></div><span className="muted">{list.length} 个旅行候选地</span></div>
        <div className="discovery-filters" aria-label="按旅行兴趣筛选">{Object.entries(filterNames).map(([value,label])=><button type="button" key={value} aria-pressed={filter===value} onClick={()=>setFilter(value)}>{label}<span>{value==='all'?list.length:list.filter(a=>tagsFor(a).includes(value)).length}</span></button>)}</div>
        <p className="muted filter-result" role="status">当前显示 {visible.length} 处景点 · 地图和卡片同步筛选</p>
        {province && <><DestinationMap key={city.id} province={province} cityName={city.name} attractions={visible} selected={visible.some(a=>a.id===view.selectedAttractionId)?view.selectedAttractionId:null} onSelect={select} /><Link className="action secondary" to={`/province/${province.id}`} state={{ ...state, selectedAdcode }}>探索{province.name}地图</Link></>}
        <p className="muted section-hint">{city.isFeatured ? '选择地图标记或卡片，查看景点位置与详情。' : guideForCity(city.id) ? '挑选想去的地方，查看游玩建议，或加入自己的旅程。' : '基础推荐已开放，详细游玩攻略仍在完善。'}</p>
        {!visible.length&&<div className="info-panel"><p>暂未收录这个主题的景点。</p><button type="button" className="action secondary" onClick={()=>setFilter('all')}>查看全部景点</button></div>}
        <div ref={gallery} className="attraction-gallery city-attraction-grid" onScroll={() => {
          const left = gallery.current?.scrollLeft ?? 0
          if (Math.abs(left - viewRef.current.galleryScrollLeft) > 1) sync({ ...viewRef.current, galleryScrollLeft: left })
        }}>
          {visible.map(a => <article key={a.id} id={`card-${a.id}`} className={`attraction-card ${view.selectedAttractionId === a.id ? 'selected' : ''}`}>
            <button type="button" className="card-select" aria-label={`选择${a.name}`} aria-pressed={view.selectedAttractionId === a.id} onClick={() => select(a.id)}><FallbackImage src={a.heroImage.src} alt={a.heroImage.alt} placeholderText={!a.heroImage.isAttractionPhoto ? `${a.name} · 实拍待补` : undefined} style={{ objectPosition: a.heroImage.objectPosition, objectFit: a.heroImage.objectFit }} className="card-image" />
              <div className="card-body"><div className="tag-row"><span className="pill">{a.category === 'classic' ? '经典' : '特色'}</span>{tagsFor(a).map(tag=><span className="pill" key={tag}>{filterNames[tag]}</span>)}</div><h3>{a.name}</h3>{planningGuideFor(a.id)&&<p className="visit-duration">建议 {formatMinutes(planningGuideFor(a.id)!.visitMinutes)} · 编辑建议</p>}<p>{attractionSummary(a)}</p></div></button>
            <div className="card-actions"><Link to={`/attraction/${a.id}`} state={{ ...state, selectedAdcode, cityView: { ...view, selectedAttractionId: a.id } }}>查看详情</Link><Link to={`/plans?city=${city.id}&add=${a.id}`}>加入计划</Link></div>
            <div className="px-4"><ImageCredit id={a.id} /></div>
          </article>)}
        </div>
      </main>
    </PageShell>
  )
}

import { useState } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
import { Header } from '@/components/layout/Header'
import { PageShell } from '@/components/layout/PageShell'
import { DestinationMap } from '@/components/map/DestinationMap'
import { FallbackImage } from '@/components/ui/FallbackImage'
import { ImageCredit } from '@/components/ui/ImageCredit'
import { cities, provinces } from '@/data'
import { allAttractions, attractionSummary } from '@/lib/catalog'
import { normalizeExploreState } from '@/lib/explore-state'
import destinationData from '../../data/province-destinations.json'

export default function ProvinceExplorePage() {
  const { provinceId } = useParams()
  const province = provinces.find(p => p.id === provinceId)
  const location = useLocation()
  const navigate = useNavigate()
  const nav = normalizeExploreState(location.state, provinces.map(p => p.geoFeatureId))
  const localCities = cities.filter(c => c.provinceId === provinceId)
  const list = allAttractions.filter(a => localCities.some(c => c.id === a.cityId))
  const groups=destinationData.find(p=>p.provinceId===provinceId)?.groups
  const [filter,setFilter]=useState<{provinceId:string;id:string}>({provinceId:provinceId??'',id:'all'})
  const activeFilter=filter.provinceId===provinceId?filter.id:'all'
  const group=groups?.find(g=>g.id===activeFilter)
  const visible=group?list.filter(a=>group.attractionIds.includes(a.id)):list
  const [selection, setSelection] = useState<{ provinceId: string; id: string | null }>({ provinceId: provinceId ?? '', id: nav.selectedAttractionId ?? null })
  const selected = selection.provinceId === provinceId ? selection.id : null
  if (!province) return <PageShell><Header backTo="/explore" backLabel="返回全国地图" /><main className="content-wrap"><h1>没有找到这个地区</h1><Link to="/explore">选择其他目的地</Link></main></PageShell>
  const state = { ...nav, selectedAdcode: province.geoFeatureId }
  return <PageShell><Header backTo="/explore" backLabel="返回全国地图" backState={state} /><main className="content-wrap province-explorer">
    <div className="province-explorer-heading"><div><p className="eyebrow">A LITTLE CLOSER</p><h1>{province.name}，从这里出发。</h1><p className="muted">已收录 {localCities.length} 座城市、{list.length} 处景点。其他城市将陆续加入。</p></div><label className="region-switch">切换省份或地区<select value={province.id} onChange={e => navigate(`/province/${e.target.value}`, { state: nav })}>{provinces.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}</select></label></div>
    {groups&&<section className="province-destinations" aria-label="按旅行片区探索"><h2>先选一个旅行方向</h2><p className="muted">已收录城市按旅行片区展开；片区用于安排旅行，不代表全省已完整收录。</p><div className="discovery-filters"><button type="button" aria-pressed={activeFilter==='all'} onClick={()=>setFilter({provinceId:province.id,id:'all'})}>全部片区</button>{groups.map(g=><button type="button" key={g.id} aria-pressed={activeFilter===g.id} onClick={()=>setFilter({provinceId:province.id,id:g.id})}>{g.name}</button>)}</div>{group&&<p className="planning-note">{group.description}</p>}</section>}
    <DestinationMap key={province.id} province={province} attractions={visible} groups={groups} selected={visible.some(a=>a.id===selected)?selected:null} onSelect={id => setSelection({ provinceId: province.id, id })} />
    <div className="section-heading"><div><p className="eyebrow">PLACES TO GO</p><h2>把想去的地方放进旅程</h2></div><div className="button-row">{localCities.map(city => <Link className="action secondary" key={city.id} to={`/city/${city.id}`} state={state}>探索{city.name}</Link>)}</div></div>
    <div className="province-attractions">{visible.map(a => <article key={a.id} id={`province-card-${a.id}`} className={`attraction-card ${selected === a.id ? 'selected' : ''}`}>
      <button type="button" className="card-select" aria-label={`在地图上选择${a.name}`} aria-pressed={selected === a.id} onClick={() => setSelection({ provinceId: province.id, id: a.id })}><FallbackImage src={a.heroImage.src} alt={a.heroImage.alt} placeholderText={!a.heroImage.isAttractionPhoto ? `${a.name} · 实拍待补` : undefined} style={{ objectFit: a.heroImage.objectFit, objectPosition: a.heroImage.objectPosition }} className="card-image" /><div className="card-body"><span className="pill">{cities.find(c => c.id === a.cityId)?.name}</span><h3>{a.name}</h3><p>{attractionSummary(a)}</p></div></button>
      <div className="card-actions"><Link to={`/attraction/${a.id}`} state={state}>查看详情</Link><Link to={`/plans?city=${a.cityId}&add=${a.id}`}>加入计划</Link></div><div className="px-4"><ImageCredit id={a.id} /></div>
    </article>)}</div>
  </main></PageShell>
}

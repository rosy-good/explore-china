import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { FallbackImage } from '@/components/ui/FallbackImage'
import { ImageCredit } from '@/components/ui/ImageCredit'
import type { Attraction } from '@/types/attraction'
import type { Province } from '@/types/province'
import { loadAMap, districtBoundary, attractionPoi, type AMapSDK } from '@/lib/amap'
import type { MapPoi } from '@/lib/map-poi.mjs'
import regions from '../../../data/map-regions.json'
import { cities } from '@/data'

type MapInstance = InstanceType<AMapSDK['Map']>
type Marker = InstanceType<AMapSDK['Marker']>
export interface DestinationGroup {id:string;name:string;description?:string;attractionIds:string[]}
interface Props { province: Province; cityName?: string; attractions: Attraction[]; selected: string | null; onSelect(id: string): void; groups?:DestinationGroup[] }

export function DestinationMap({ province, cityName, attractions, selected, onSelect, groups }: Props) {
  const container = useRef<HTMLDivElement>(null)
  const map = useRef<MapInstance | null>(null)
  const markers = useRef(new Map<string, { marker: Marker; button: HTMLButtonElement; poi: MapPoi }>())
  const outlines = useRef<unknown[]>([])
  const clusters = useRef(new Map<string, { marker: Marker; button: HTMLButtonElement; count: number }>())
  const showRegion = useRef(!cityName)
  const selectRef = useRef(onSelect); selectRef.current = onSelect
  const selectedRef = useRef(selected); selectedRef.current = selected
  const [status, setStatus] = useState('正在加载地图…')
  const [error, setError] = useState(false)
  const [retry, setRetry] = useState(0)
  const [located, setLocated] = useState<string[]>([])
  const [pending, setPending] = useState<string[]>([])
  const [chosenPoi, setChosenPoi] = useState<MapPoi | null>(null)
  const ids = attractions.map(a => a.id).join(',')
  const chosen = attractions.find(a => a.id === selected)

  useEffect(() => {
    let cancelled = false
    let instance: MapInstance | null = null
    markers.current.clear(); clusters.current.clear(); outlines.current = []; showRegion.current = !cityName
    setError(false); setLocated([]); setPending([]); setChosenPoi(null); setStatus('正在加载地图…')
    const run = async () => {
      try {
        const sdk = await loadAMap()
        if (cancelled || !container.current) return
        const district = await districtBoundary(sdk, cityName ?? province.name, cityName ? 'city' : 'province')
        if (cancelled) return
        const info = district.districtList?.[0]
        const center = info?.center ? [info.center.lng, info.center.lat] : regions[province.id as keyof typeof regions]?.center
        instance = new sdk.Map(container.current, { zoom: cityName ? 10 : 6, center, viewMode: '2D', mapStyle: 'amap://styles/dark', resizeEnable: true, scrollWheel: false })
        map.current = instance
        instance.addControl(new sdk.Scale())
        instance.addControl(new sdk.ToolBar({ position: { top: '16px', right: '16px' } }))
        outlines.current = (info?.boundaries ?? []).map(path => new sdk.Polygon({ path, strokeColor: '#9adac4', strokeWeight: 2, fillColor: '#69bda5', fillOpacity: .06, bubble: true }))
        if (outlines.current.length) { instance.add(outlines.current); instance.setFitView(outlines.current, true, [50, 50, 50, 50], cityName ? 12 : 8) }
        else if (info?.center) instance.setZoomAndCenter(cityName ? 10 : 6, [info.center.lng, info.center.lat])
        setStatus('正在查找景点位置…')
        let count = 0
        // Sequential requests keep plugin queries modest; render each match as it arrives.
        for (const [index, a] of attractions.entries()) {
          if (cancelled) return
          const poi = await attractionPoi(sdk, a, province)
          if (cancelled) return
          if (!poi) { setPending(value => [...value, a.id]); continue }
          const button = document.createElement('button')
          button.type = 'button'; button.className = 'amap-place-marker'
          button.textContent = String(index + 1); button.title = a.name; button.dataset.name = a.name; button.setAttribute('aria-label', `地图景点：${a.name}`)
          button.setAttribute('aria-pressed', String(selectedRef.current === a.id))
          button.addEventListener('click', () => selectRef.current(a.id))
          const marker = new sdk.Marker({ position: [poi.location.lng, poi.location.lat], content: button, anchor: 'bottom-center', bubble: false })
          instance.add(marker); markers.current.set(a.id, { marker, button, poi })
          if (!cityName) {
            if (showRegion.current) marker.hide()
            const group=groups?.find(g=>g.attractionIds.includes(a.id)),groupId=group?.id??a.cityId
            let cluster=clusters.current.get(groupId)
            if (!cluster) {
              const groupButton=document.createElement('button');groupButton.type='button';groupButton.className='amap-city-cluster'
              const groupMarker=new sdk.Marker({ position:[poi.location.lng,poi.location.lat],content:groupButton,anchor:'center',zIndex:150 })
              instance.add(groupMarker);cluster={marker:groupMarker,button:groupButton,count:0};clusters.current.set(groupId,cluster)
              groupButton.addEventListener('click',()=>{fit(false);const subset=[...markers.current.entries()].filter(([id])=>group?group.attractionIds.includes(id):attractions.some(a=>a.id===id&&a.cityId===groupId)).map(([,v])=>v.marker);if(subset.length)map.current?.setFitView(subset,true,[60,60,60,60],14)})
              if(!showRegion.current)groupMarker.hide()
            }
            cluster.count++;cluster.button.textContent=`${group?.name??cities.find(c=>c.id===a.cityId)?.name??''} · ${cluster.count}处景点`
          }
          setLocated(value => [...value, a.id]); count++
          if (cityName && count === 1) instance.setZoomAndCenter(12, [poi.location.lng, poi.location.lat])
          if (selectedRef.current === a.id) { setChosenPoi(poi); marker.setzIndex(200); instance.panTo([poi.location.lng, poi.location.lat]) }
          setStatus(`已定位 ${count} / ${attractions.length} 处景点`)
        }
        if ((cityName || !outlines.current.length) && markers.current.size) instance.setFitView([...markers.current.values()].map(m => m.marker), true, [75, 75, 75, 75], 14)
        setStatus(`已定位 ${count} / ${attractions.length} 处景点`)
      } catch (error) { if (!cancelled) { if(container.current) container.current.dataset.error = error instanceof Error ? error.message.replace(/(key|jscode)=[^&\s]+/g, '$1=[redacted]') : 'unknown'; console.warn('地图初始化未完成', error instanceof Error ? error.message.replace(/(key|jscode)=[^&\s]+/g, '$1=[redacted]') : 'unknown'); setError(true); setStatus('地图暂时无法加载，请检查网络或稍后重试。景点列表仍可使用。') } }
    }
    void run()
    return () => { cancelled = true; instance?.destroy(); if (map.current === instance) map.current = null; markers.current.clear(); clusters.current.clear() }
  }, [province.id, cityName, ids, retry])

  useEffect(() => {
    for (const [id, entry] of markers.current) { entry.button.setAttribute('aria-pressed', String(id === selected)); entry.marker.setzIndex(id === selected ? 200 : 100) }
    const entry = selected ? markers.current.get(selected) : null
    setChosenPoi(entry?.poi ?? null)
    if (entry) {
      if (!cityName) { showRegion.current=false;for(const value of clusters.current.values())value.marker.hide();for(const value of markers.current.values())value.marker.show() }
      map.current?.panTo([entry.poi.location.lng, entry.poi.location.lat])
    }
  }, [selected])

  const fit = (wholeRegion: boolean) => {
    if (!cityName) {
      showRegion.current=wholeRegion
      for(const value of clusters.current.values())wholeRegion?value.marker.show():value.marker.hide()
      for(const value of markers.current.values())wholeRegion?value.marker.hide():value.marker.show()
    }
    const overlays = wholeRegion ? outlines.current : [...markers.current.values()].map(m => m.marker)
    if (overlays.length) map.current?.setFitView(overlays, true, [65, 65, 65, 65], wholeRegion ? cityName ? 12 : 8 : 14)
  }
  return <section className="destination-map" aria-label={`${cityName ?? province.name}真实地图`}>
    <div className="destination-map-heading"><div><p className="eyebrow">EXPLORE ON THE MAP</p><h2>{cityName ?? province.name}，在地图上看一看</h2></div><div className="button-row"><button type="button" className="action secondary" onClick={() => fit(true)} disabled={error}>查看{cityName ? '全城' : '全省'}</button><button type="button" className="action secondary" onClick={() => fit(false)} disabled={!located.length}>景点分布</button></div></div>
    <div className="destination-map-layout"><div className="amap-surface"><div ref={container} className="amap-canvas" />{error && <div className="amap-error"><p>{status}</p><button type="button" className="action secondary" onClick={() => setRetry(v => v + 1)}>重试加载地图</button></div>}</div>
    <aside className="map-place-panel" aria-label="地图景点列表">
      {chosen ? <><p className="eyebrow">SELECTED PLACE</p><FallbackImage src={chosen.heroImage.src} alt={chosen.heroImage.alt} placeholderText={!chosen.heroImage.isAttractionPhoto ? `${chosen.name} · 实拍待补` : undefined} className="map-place-photo" style={{ objectFit: chosen.heroImage.objectFit, objectPosition: chosen.heroImage.objectPosition }} /><h3>{chosen.name}</h3><p className="muted">{chosen.summary}</p><div className="button-row"><Link to={`/attraction/${chosen.id}`} className="action secondary">查看详情</Link><Link to={`/plans?city=${chosen.cityId}&add=${chosen.id}`} className="action">加入计划</Link></div><ImageCredit id={chosen.id} /></> : <><p className="eyebrow">PLACES TO GO</p><h3>选择一处心动</h3><p className="muted">点击地图编号或下方景点，看看它在旅程中的位置。</p></>}
      <div className="map-place-list">{attractions.map((a,i)=><button key={a.id} type="button" aria-pressed={selected===a.id} onClick={()=>onSelect(a.id)}><span>{i+1}</span>{a.name}</button>)}</div>
    </aside></div>
    <div className="destination-map-footer"><p role="status" aria-live="polite">{status}</p><p className="muted">地图内拖动或双指缩放 · 景点位置来自高德检索</p></div>
    {!!pending.length && <p className="map-pending">位置待核实：{attractions.filter(a => pending.includes(a.id)).map(a => a.name).join('、')}。这些地点仍可查看详情和加入计划。</p>}
    {chosen && <p className="map-match-note muted">{chosenPoi ? `高德匹配：${chosenPoi.name}${chosenPoi.address ? ` · ${chosenPoi.address}` : ''}` : '正在定位或位置待核实'}</p>}
  </section>
}

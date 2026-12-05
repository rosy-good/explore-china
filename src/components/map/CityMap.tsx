import { useEffect, useState } from 'react'
import { fitProjection, polygonToPath, type GeoData, type Polygon } from '@/lib/geo'
import type { Attraction } from '@/types/attraction'
const geoUrls = import.meta.glob('../../assets/maps/cities/*.geojson', { query: '?url', import: 'default', eager: true }) as Record<string, string>
export function CityMap({ cityId, attractions, selected, onSelect }: { cityId: string; attractions: Attraction[]; selected: string | null; onSelect: (id: string) => void }) {
  const [paths, setPaths] = useState<string[]>([])
  useEffect(() => {
    let cancelled = false
    setPaths([])
    const url = geoUrls[`../../assets/maps/cities/${cityId}.geojson`]
    if (url) fetch(url).then(r => { if (!r.ok) throw Error(); return r.json() }).then((geo: GeoData) => {
      const polys = geo.features.flatMap(f => f.geometry.type === 'Polygon' ? [f.geometry.coordinates as Polygon] : f.geometry.coordinates as Polygon[])
      const points = polys.flat(2)
      const box = { minLon: Infinity, maxLon: -Infinity, minLat: Infinity, maxLat: -Infinity }
      for (const p of points) { box.minLon = Math.min(box.minLon, p[0]); box.maxLon = Math.max(box.maxLon, p[0]); box.minLat = Math.min(box.minLat, p[1]); box.maxLat = Math.max(box.maxLat, p[1]) }
      const project = fitProjection(box, 0, 0, 900, 500, 35)
      if (!cancelled) setPaths(polys.map(p => polygonToPath(p, project)))
    }).catch(() => { if (!cancelled) setPaths([]) })
    return () => { cancelled = true }
  }, [cityId])
  return <div className="city-map" aria-label="城市景点示意布局">
    <svg viewBox="0 0 900 500" aria-hidden="true" className="city-outline"><g>{paths.map((p, i) => <path d={p} key={i} />)}</g></svg>
    <span className="map-caption">{paths.length ? '行政区轮廓 · 景点为示意位置' : '景点示意布局'} · 不用于导航</span>
    {attractions.map(a => <button type="button" key={a.id} className={`city-marker ${selected === a.id ? 'selected' : ''}`} style={{ left: `${a.mapPosition.x * 100}%`, top: `${a.mapPosition.y * 100}%` }} aria-pressed={selected === a.id} onClick={() => onSelect(a.id)}>{a.name}</button>)}
  </div>
}

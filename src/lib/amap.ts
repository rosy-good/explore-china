import { choosePoi, poiQueries, reviewedPoiIds, reviewedPoi, type MapPoi } from './map-poi.mjs'
import type { Attraction } from '@/types/attraction'
import { cities } from '@/data'

interface MapInstance {
  add(overlays: unknown | unknown[]): void
  remove(overlays: unknown | unknown[]): void
  addControl(control: unknown): void
  setFitView(overlays?: unknown[], immediately?: boolean, padding?: number[], maxZoom?: number): void
  setZoomAndCenter(zoom: number, center: number[]): void
  panTo(position: number[]): void
  destroy(): void
}
interface MapMarker { setzIndex(n: number): void; show(): void; hide(): void }
interface DistrictResult { districtList?: { boundaries?: number[][][]; center?: { lng: number; lat: number } }[] }
export interface AMapSDK {
  Map: new (el: HTMLElement, options: Record<string, unknown>) => MapInstance
  Marker: new (options: Record<string, unknown>) => MapMarker
  Polygon: new (options: Record<string, unknown>) => unknown
  Polyline: new (options: Record<string, unknown>) => unknown
  Driving: new (options: Record<string, unknown>) => RouteService
  Walking: new (options: Record<string, unknown>) => RouteService
  Pixel: new (x: number, y: number) => unknown
  Scale: new () => unknown
  ToolBar: new (options?: Record<string, unknown>) => unknown
  DistrictSearch: new (options: Record<string, unknown>) => { search(name: string, callback: (status: string, result: DistrictResult) => void): void }
  PlaceSearch: new (options: Record<string, unknown>) => { search(name: string, callback: (status: string, result: { info?: string; poiList?: { pois?: MapPoi[] } }) => void): void; getDetails(id: string, callback: (status: string, result: { poiList?: { pois?: MapPoi[] } }) => void): void }
}
interface RouteResult { routes?: { time:number; distance:number; steps?:{ path?:{lng:number;lat:number}[] }[] }[] }
interface RouteService { search(origin:number[], destination:number[], callback:(status:string,result:RouteResult)=>void):void; clear():void }
export interface RouteLeg { minutes:number; km:number; path:number[][] }
declare global { interface Window { AMap?: AMapSDK; _AMapSecurityConfig?: { serviceHost: string } } }

let sdkPromise: Promise<AMapSDK> | undefined
export function loadAMap(): Promise<AMapSDK> {
  if (window.AMap) return Promise.resolve(window.AMap)
  if (sdkPromise) return sdkPromise
  sdkPromise = (async () => {
    const response = await fetch('/api/map-config', { signal: AbortSignal.timeout(10_000) })
    if (!response.ok) throw new Error('地图配置暂不可用')
    const config = await response.json() as { key: string; serviceHost: string }
    window._AMapSecurityConfig = { serviceHost: config.serviceHost }
    return new Promise<AMapSDK>((resolve, reject) => {
      const script = document.createElement('script')
      const timer = window.setTimeout(() => { script.remove(); reject(new Error('地图加载超时，请检查网络后重试')) }, 20_000)
      const done = () => window.clearTimeout(timer)
      script.src = `https://webapi.amap.com/maps?v=2.0&key=${encodeURIComponent(config.key)}&plugin=AMap.DistrictSearch,AMap.PlaceSearch,AMap.Scale,AMap.ToolBar,AMap.Driving,AMap.Walking`
      script.async = true
      script.onload = () => { done(); window.AMap ? resolve(window.AMap) : reject(new Error('地图初始化失败')) }
      script.onerror = () => { done(); script.remove(); reject(new Error('地图暂时无法加载，请检查网络后重试')) }
      document.head.append(script)
    })
  })().catch(error => { sdkPromise = undefined; throw error })
  return sdkPromise
}

export function districtBoundary(sdk: AMapSDK, name: string, level: 'province' | 'city') {
  return new Promise<DistrictResult>((resolve) => {
    const timer = window.setTimeout(() => resolve({}), 12_000)
    new sdk.DistrictSearch({ level, subdistrict: 0, extensions: 'all' }).search(name, (status, result) => {
      window.clearTimeout(timer); resolve(status === 'complete' ? result : {})
    })
  })
}

// Short-lived, in-memory deduplication only; no localStorage or offline POI database.
const lookups = new Map<string, Promise<MapPoi | null>>()
export function attractionPoi(sdk: AMapSDK, a: Attraction, province: { name: string; geoFeatureId: string }) {
  const key = `${province.geoFeatureId}:${a.id}`
  if (lookups.has(key)) return lookups.get(key)!
  const task = (async () => {
    const reviewedId = reviewedPoiIds[a.id]
    if (reviewedId) {
      const pois = await new Promise<MapPoi[]>(resolve => {
        const timer=window.setTimeout(()=>resolve([]),15_000)
        new sdk.PlaceSearch({ extensions:'base' }).getDetails(reviewedId,(status,result)=>{window.clearTimeout(timer);resolve(status==='complete'?result.poiList?.pois??[]:[])})
      })
      const known=reviewedPoi(pois,reviewedId,province.geoFeatureId)
      if(known)return known
    }
    for (const query of poiQueries(a)) {
      const result = await new Promise<MapPoi[]>((resolve) => {
        const timer = window.setTimeout(() => resolve([]), 10_000)
        new sdk.PlaceSearch({ city: a.id === 'xian-hanyangling' ? '咸阳' : cities.find(c => c.id === a.cityId)?.name ?? province.name, citylimit: true, pageSize: 10, extensions: 'base' }).search(query, (status, result) => {
          window.clearTimeout(timer); resolve(status === 'complete' ? result.poiList?.pois ?? [] : [])
        })
      })
      const poi = choosePoi(result, a, province.geoFeatureId)
      if (poi) return poi
    }
    return null
  })()
  lookups.set(key, task)
  void task.then(poi => { if (!poi) lookups.delete(key) })
  // Bound memory use to this tab session and current catalog size.
  if (lookups.size > 200) lookups.delete(lookups.keys().next().value!)
  return task
}

const routes = new Map<string,Promise<RouteLeg|null>>()
export function routeLeg(sdk:AMapSDK,from:MapPoi,to:MapPoi,mode:'driving'|'walking'):Promise<RouteLeg|null> {
  const key=`${mode}:${from.id}:${to.id}`
  if(routes.has(key))return routes.get(key)!
  const promise=new Promise<RouteLeg|null>(resolve=>{
    const service=mode==='walking'?new sdk.Walking({}):new sdk.Driving({extensions:'base',policy:0})
    const timer=window.setTimeout(()=>{service.clear();resolve(null)},15_000)
    service.search([from.location.lng,from.location.lat],[to.location.lng,to.location.lat],(status,result)=>{
      window.clearTimeout(timer)
      const route=status==='complete'?result.routes?.[0]:null
      const path=route?.steps?.flatMap(step=>(step.path??[]).map(p=>[p.lng,p.lat]))??[]
      const valid=route && Number.isFinite(route.time) && Number.isFinite(route.distance) && route.time>=0 && route.distance>=0
      resolve(valid?{minutes:Math.max(1,Math.ceil(route.time/60)),km:route.distance/1000,path}:null)
      service.clear()
    })
  })
  routes.set(key,promise)
  void promise.then(value=>{if(!value)routes.delete(key)})
  if(routes.size>100)routes.delete(routes.keys().next().value!)
  return promise
}

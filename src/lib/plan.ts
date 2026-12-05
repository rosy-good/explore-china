export type PlanStatus = 'draft' | 'planned' | 'completed'
export interface PlanStop { id: string; attractionId: string; note: string; done: boolean }
export interface PlanDay { id: string; note: string; stops: PlanStop[]; theme?:string; reason?:string }
export interface TripPlan { id: string; cityId: string; title: string; status: PlanStatus; startDate: string; days: PlanDay[]; updatedAt: string; pace?: 'relaxed'|'balanced'|'full'; transport?: 'driving'|'walking'; generationMode?:'ai'|'rules'; aiSummary?:string; aiGeneratedAt?:string }
export interface PlanStore { version: 1; plans: TripPlan[] }
export const PLAN_KEY = 'explore-china-plans-v1'
export const uid = () => crypto.randomUUID()
export const emptyDay = (): PlanDay => ({ id: uid(), note: '', stops: [] })
export function createPlan(cityId: string, cityName: string, attractionIds: string[], dayCount: number): TripPlan {
  const count = Math.max(1, Math.min(14, Math.floor(dayCount) || 1))
  const days = Array.from({ length: count }, emptyDay)
  const ids = [...new Set(attractionIds)]
  ids.forEach((id, index) => days[Math.min(count - 1, Math.floor(index / Math.ceil(ids.length / count)))].stops.push({ id: uid(), attractionId: id, note: '', done: false }))
  return { id: uid(), cityId, title: `${cityName}旅行计划`, status: 'draft', startDate: '', days, updatedAt: new Date().toISOString() }
}
export function moveStop(plan: TripPlan, stopId: string, targetDayId: string, targetIndex: number): TripPlan {
  const copy: TripPlan = JSON.parse(JSON.stringify(plan))
  const source = copy.days.find(d => d.stops.some(s => s.id === stopId))
  const target = copy.days.find(d => d.id === targetDayId)
  if (!source || !target) return plan
  const [stop] = source.stops.splice(source.stops.findIndex(s => s.id === stopId), 1)
  target.stops.splice(Math.max(0, Math.min(target.stops.length, targetIndex)), 0, stop)
  return copy
}
export function parsePlans(raw: string | null, validCityIds: readonly string[], validAttractions: ReadonlyMap<string, string>): PlanStore {
  if (!raw) return { version: 1, plans: [] }
  const data = JSON.parse(raw)
  if (data?.version !== 1 || !Array.isArray(data.plans)) throw new Error('不支持的计划数据格式')
  const ids = new Set<string>()
  const text = (v: unknown): v is string => typeof v === 'string'
  for (const p of data.plans) {
    if (!p || !text(p.id) || ids.has(p.id) || !validCityIds.includes(p.cityId) || !text(p.title) || !text(p.startDate) || !text(p.updatedAt) || !['draft','planned','completed'].includes(p.status) || !Array.isArray(p.days) || p.days.length < 1 || p.days.length > 14) throw new Error('计划数据损坏')
    ids.add(p.id)
    if(p.pace !== undefined && !['relaxed','balanced','full'].includes(p.pace)) throw new Error('旅行节奏无效')
    if(p.transport !== undefined && !['driving','walking'].includes(p.transport)) throw new Error('交通方式无效')
    if(p.generationMode !== undefined && !['ai','rules'].includes(p.generationMode))throw new Error('生成方式无效')
    if(p.aiSummary !== undefined && (!text(p.aiSummary)||p.aiSummary.length>600))throw new Error('AI概要无效')
    if(p.aiGeneratedAt !== undefined && !text(p.aiGeneratedAt))throw new Error('AI生成日期无效')
    const childIds = new Set<string>()
    for (const d of p.days) {
      if (!d || !text(d.id) || childIds.has(d.id) || !text(d.note) || !Array.isArray(d.stops)) throw new Error('日程数据损坏')
      childIds.add(d.id)
      if(d.theme !== undefined && (!text(d.theme)||d.theme.length>60))throw new Error('日程主题无效')
      if(d.reason !== undefined && (!text(d.reason)||d.reason.length>240))throw new Error('日程说明无效')
      for (const s of d.stops) {
        if (!s || !text(s.id) || childIds.has(s.id) || validAttractions.get(s.attractionId) !== p.cityId || !text(s.note) || typeof s.done !== 'boolean') throw new Error('景点数据损坏')
        childIds.add(s.id)
      }
    }
  }
  return data as PlanStore
}

import { useState } from 'react'
import { cities } from '@/data'
import { allAttractions } from './catalog'
import { PLAN_KEY, parsePlans, type TripPlan } from './plan'
const cityIds = cities.map(c => c.id)
const attractionCities = new Map(allAttractions.map(a => [a.id, a.cityId]))
export function usePlans() {
  const [initial] = useState(() => {
    try { return { plans: parsePlans(localStorage.getItem(PLAN_KEY), cityIds, attractionCities).plans, error: '' } }
    catch { return { plans: [] as TripPlan[], error: '无法读取已保存计划，原始数据已保留。请检查浏览器存储设置；修复前无法保存修改。' } }
  })
  const [plans, setPlans] = useState(initial.plans)
  const [message, setMessage] = useState(initial.error || '计划保存在当前浏览器')
  const [saved, setSaved] = useState(!initial.error)
  const persist = (next: TripPlan[]) => {
    if (initial.error) return false
    setPlans(next)
    try {
      localStorage.setItem(PLAN_KEY, JSON.stringify({ version: 1, plans: next }))
      setMessage('已保存到当前浏览器'); setSaved(true); return true
    } catch { setMessage('保存失败：浏览器存储不可用或已满。当前修改仅在本页内存中，请导出备份。'); setSaved(false); return false }
  }
  const save = (plan: TripPlan) => persist([{ ...plan, updatedAt: new Date().toISOString() }, ...plans.filter(p => p.id !== plan.id)])
  return { plans, save, persist, message, saved, blocked: !!initial.error }
}

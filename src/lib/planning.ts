import guideData from '../../data/planning-guides.json'
import type { Attraction, PracticalInfo } from '@/types/attraction'

export interface PlanningGuide {
  attractionId:string; practicalInfo:PracticalInfo; visitMinutes:number; area:string
  effort:'half-day'|'full-day'|'short'; timeOfDay:'day'|'evening'|'any'
  tags:string[]; sources:{label:string;url:string}[]; bookingUrl?:string
}
export const planningGuides = guideData.entries as PlanningGuide[]
export const planningGuideFor=(id:string)=>planningGuides.find(g=>g.attractionId===id)
export const filterNames:Record<string,string>={all:'全部景点',nature:'自然风景',culture:'历史文化',walk:'城市漫步'}
export function tagsFor(a:Attraction):string[] {
  const known=planningGuideFor(a.id)
  if(known)return known.tags
  const tags:string[]=[]
  if(/山|湖|湿地|公园|海|江|泉|瀑|峡|林|岛|滩|竹|沟|园/.test(a.name))tags.push('nature')
  if(/博物|城墙|寺|塔|宫|陵|故居|遗址|纪念|祠|古|庙|书院/.test(a.name))tags.push('culture')
  if(/街|巷|步行|广场|不夜城|桥|村|路|镇/.test(a.name))tags.push('walk')
  return tags
}
export const navigationUrl=(a:Attraction,cityName:string)=>`https://uri.amap.com/search?keyword=${encodeURIComponent(a.name)}&city=${encodeURIComponent(cityName)}&view=map&src=xunjingchina`

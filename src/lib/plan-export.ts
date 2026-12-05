import type { TripPlan } from './plan'
import { allAttractions } from './catalog'
import { planningGuideFor, navigationUrl } from './planning'
import { cities } from '@/data'
import { formatMinutes } from './itinerary.mjs'

const escapeHtml=(s:string)=>s.replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]!))
export function planText(plan:TripPlan) {
  const city=cities.find(c=>c.id===plan.cityId)?.name??''
  return `${plan.title}\n${city} · ${plan.days.length} 天${plan.startDate?` · ${plan.startDate}出发`:''}\n${plan.generationMode==='ai'?'AI规划 · 可编辑草稿':'按位置规划'}${plan.aiSummary?'\n'+plan.aiSummary:''}\n\n`+plan.days.map((day,i)=>`第 ${i+1} 天${day.theme?` · ${day.theme}`:''}${day.note?`：${day.note}`:''}\n${day.reason?'安排思路：'+day.reason+'\n':''}`+day.stops.map((stop,j)=>{
    const a=allAttractions.find(a=>a.id===stop.attractionId)!
    return `${j+1}. ${a.name}${stop.done?'（已游览）':''}\n   建议游览：${a.practicalInfo.duration??'待确认'}\n   门票：${a.practicalInfo.ticket??'待确认'}\n   开放：${a.practicalInfo.openingHours??'待确认'}${stop.note?`\n   备注：${stop.note}`:''}${planningGuideFor(a.id)?.bookingUrl?`\n   官方入口：${planningGuideFor(a.id)!.bookingUrl}`:''}\n   高德：${navigationUrl(a,city)}`
  }).join('\n')).join('\n\n')+'\n\n寻境中国 · 行程为可编辑草稿，出行前确认开放、预约与交通；建议时长为编辑估算。'
}
export function planHtml(plan:TripPlan) {
  const city=cities.find(c=>c.id===plan.cityId)?.name??'',e=escapeHtml
  return `<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${e(plan.title)} · 寻境中国</title><style>body{font:16px/1.8 system-ui,sans-serif;color:#153731;background:#f5faf8;margin:0}main{max-width:840px;margin:auto;padding:32px 24px}h1{font-size:32px}h2{margin-top:32px}article{padding:20px 0;border-bottom:1px solid #b9cfc6;break-inside:avoid}p{margin:6px 0;white-space:pre-wrap}a{color:#1d6556;overflow-wrap:anywhere}.meta{color:#526c64;font-size:14px}.note{background:#e1eee7;padding:12px;border-radius:8px}button{font:inherit;padding:10px 20px;cursor:pointer}footer{margin-top:32px}@media print{body{background:white}main{padding:0}.tools{display:none}a{color:inherit}h2{break-after:avoid}@page{margin:16mm}}</style><main><div class="tools"><button onclick="window.print()">打印或另存为 PDF</button></div><p class="meta">寻境中国 · YOUR NEXT JOURNEY</p><h1>${e(plan.title)}</h1><p>${e(city)} · ${plan.days.length} 天${plan.startDate?` · ${e(plan.startDate)} 出发`:''}</p>${plan.generationMode==='ai'?'<p class="meta">AI规划 · 可编辑草稿</p>':''}${plan.aiSummary?`<p class="note">${e(plan.aiSummary)}</p>`:''}<p class="meta">导出日期 ${new Date().toLocaleDateString('zh-CN')} · 可离线查看文字，链接需联网</p>${plan.days.map((day,i)=>`<section><h2>第 ${i+1} 天${day.theme?' · '+e(day.theme):''}</h2>${day.reason?`<p class="note">安排思路：${e(day.reason)}</p>`:''}${day.note?`<p class="note">${e(day.note)}</p>`:''}${day.stops.length?'':'<p>留白日，尚未安排景点。</p>'}${day.stops.map((stop,j)=>{
    const a=allAttractions.find(a=>a.id===stop.attractionId)!,g=planningGuideFor(a.id)
    return `<article><h3>${j+1}. ${e(a.name)}${stop.done?' · 已游览':''}</h3><p>${e(a.summary)}</p><p>建议游览：${e(g?formatMinutes(g.visitMinutes)+'（编辑建议）':a.practicalInfo.duration??'待确认')}</p><p>门票：${e(a.practicalInfo.ticket??'待确认')}</p><p>开放：${e(a.practicalInfo.openingHours??'待确认')}</p><p>交通：${e(a.practicalInfo.transport??'待确认')}</p>${stop.note?`<p class="note">备注：${e(stop.note)}</p>`:''}<p><a href="${e(navigationUrl(a,city))}">高德查看与导航</a>${g?.bookingUrl?` · <a href="${e(g.bookingUrl)}">官方信息与预约</a>`:''}</p>${g?`<p class="meta">资料查阅：${e(g.practicalInfo.verifiedAt??'')} · ${g.sources.map(s=>`<a href="${e(s.url)}">${e(s.label)}</a>`).join(' / ')}</p>`:''}</article>`
  }).join('')}</section>`).join('')}<footer class="meta">行程为可编辑草稿，尚未自动校验开放日和预约余量。出行前请确认官方公告；本导出不包含实时路况或导航底图。用餐、排队和停车请另留时间。</footer></main></html>`
}
export function downloadFile(text:string,name:string,type:string) {
  const url=URL.createObjectURL(new Blob([text],{type})),a=document.createElement('a')
  a.href=url;a.download=name;a.click();window.setTimeout(()=>URL.revokeObjectURL(url),1000)
}

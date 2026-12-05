export const paceBudgets = { relaxed: 360, balanced: 480, full: 600 }
export function distanceKm(a, b) {
  if (!a || !b || ![a.lng,a.lat,b.lng,b.lat].every(Number.isFinite)) return null
  const rad = Math.PI / 180
  const dLat=(b.lat-a.lat)*rad,dLng=(b.lng-a.lng)*rad
  const h=Math.sin(dLat/2)**2+Math.cos(a.lat*rad)*Math.cos(b.lat*rad)*Math.sin(dLng/2)**2
  return 6371*2*Math.atan2(Math.sqrt(h),Math.sqrt(Math.max(0,1-h)))
}
const minutes = p => Number.isFinite(p.visitMinutes) && p.visitMinutes > 0 ? p.visitMinutes : 120
// Geographic proximity is a grouping heuristic, never presented as a road route or ETA.
export function arrangeDays(places, dayCount, pace='balanced') {
  const count=Math.max(1,Math.min(14,Math.floor(dayCount)||1)), budget=paceBudgets[pace]??480
  const unique=[...new Map(places.map(p=>[p.id,p])).values()]
  const groups=Array.from({length:count},()=>[])
  const load=g=>g.reduce((n,p)=>n+minutes(p),0)+Math.max(0,g.length-1)*30+60
  // Start with long visits, then spread anchors geographically. Unknown positions remain usable.
  const pending=[...unique].sort((a,b)=>minutes(b)-minutes(a))
  for(let day=0;day<count&&pending.length;day++) {
    let index=0
    if(day>0) {
      const anchors=groups.flat()
      let best=-Infinity
      pending.forEach((p,i)=>{
        const distances=anchors.map(a=>distanceKm(a.point,p.point)).filter(v=>v!==null)
        const score=(distances.length?Math.min(...distances):0)+minutes(p)/100
        if(score>best){best=score;index=i}
      })
    }
    groups[day].push(pending.splice(index,1)[0])
  }
  while(pending.length) {
    let best=Infinity,chosenDay=0,chosenPlace=0
    pending.forEach((p,j)=>groups.forEach((g,i)=>{
      const distances=g.map(a=>distanceKm(a.point,p.point)).filter(v=>v!==null)
      const proximity=distances.length?Math.min(...distances)*10:g.some(a=>a.area&&a.area===p.area)?0:80
      const over=Math.max(0,load([...g,p])-budget)
      const score=proximity+over*4+load(g)*.06
      if(score<best){best=score;chosenDay=i;chosenPlace=j}
    }))
    groups[chosenDay].push(pending.splice(chosenPlace,1)[0])
  }
  return groups.map(group=>{
    const day=group.filter(p=>p.timeOfDay!=='evening'),evening=group.filter(p=>p.timeOfDay==='evening')
    const ordered=[]
    while(day.length) {
      const last=ordered.at(-1)
      let index=0,best=Infinity
      if(last) day.forEach((p,i)=>{const d=distanceKm(last.point,p.point)??(p.area===last.area?0:100);if(d<best){index=i;best=d}})
      ordered.push(day.splice(index,1)[0])
    }
    return [...ordered,...evening].map(p=>p.id)
  })
}
export function dayWarnings(places, pace='balanced', legs=[]) {
  const warnings=[]
  const budget=paceBudgets[pace]??480
  const visit=places.reduce((sum,p)=>sum+minutes(p),0)
  const travel=legs.reduce((sum,l)=>sum+(l?.minutes??0),0)
  if(visit+travel+60>budget)warnings.push('当天安排偏满，建议减少景点或增加一天，预留用餐和排队时间。')
  if(places.some(p=>!p.point))warnings.push('部分景点位置尚未核实，安排顺序需要人工确认。')
  if(places.some(p=>!p.visitMinutes))warnings.push('部分景点暂按 2 小时估算，请按实际体验调整。')
  for(let i=1;i<places.length;i++)if((distanceKm(places[i-1].point,places[i].point)??0)>20){warnings.push('包含相距较远的景点，建议核对交通，考虑单独安排远郊行程。');break}
  if(legs.some(l=>l===null))warnings.push('部分路段未获得交通结果，未计入总用时，请在高德确认。')
  return warnings
}
export function formatMinutes(value) {
  const n=Math.round(value)
  return n>=60?`${Math.floor(n/60)} 小时${n%60?` ${n%60} 分钟`:''}`:`${n} 分钟`
}

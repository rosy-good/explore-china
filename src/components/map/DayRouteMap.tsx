import { useEffect, useRef, useState } from 'react'
import { loadAMap, attractionPoi, routeLeg, type RouteLeg, type AMapSDK } from '@/lib/amap'
import type { MapPoi } from '@/lib/map-poi.mjs'
import type { Attraction } from '@/types/attraction'
import type { Province } from '@/types/province'
import { formatMinutes } from '@/lib/itinerary.mjs'

export interface DayRouteData { key:string; points:Record<string,MapPoi|null>; legs:(RouteLeg|null)[]; checkedAt:string }
export function DayRouteMap({attractions,province,mode,onResult}:{attractions:Attraction[];province:Province;mode:'driving'|'walking';onResult:(data:DayRouteData)=>void}) {
  const container=useRef<HTMLDivElement>(null)
  const callback=useRef(onResult);callback.current=onResult
  const [message,setMessage]=useState('正在加载当天路线…'),[failed,setFailed]=useState(false),[attempt,setAttempt]=useState(0)
  const [legs,setLegs]=useState<(RouteLeg|null)[]>([])
  const ids=attractions.map(a=>a.id).join(',')
  useEffect(()=>{
    let cancelled=false,instance:InstanceType<AMapSDK['Map']>|undefined
    setFailed(false);setLegs([]);setMessage('正在定位当天景点…')
    void (async()=>{
      try {
        const sdk=await loadAMap()
        const points:Record<string,MapPoi|null>={}
        for(const a of attractions){if(cancelled)return;points[a.id]=await attractionPoi(sdk,a,province)}
        if(cancelled||!container.current)return
        const located=Object.values(points).filter((p):p is MapPoi=>!!p)
        if(!located.length)throw new Error('当天景点暂未定位，请使用下方高德入口查询。')
        instance=new sdk.Map(container.current,{center:[located[0].location.lng,located[0].location.lat],zoom:12,mapStyle:'amap://styles/dark',scrollWheel:false,resizeEnable:true})
        instance.addControl(new sdk.Scale());instance.addControl(new sdk.ToolBar({position:{top:'12px',right:'12px'}}))
        const overlays:unknown[]=[]
        attractions.forEach((a,i)=>{
          const p=points[a.id];if(!p)return
          const label=document.createElement('span');label.className='amap-place-marker';label.textContent=String(i+1);label.title=a.name
          const marker=new sdk.Marker({position:[p.location.lng,p.location.lat],content:label,anchor:'bottom-center'})
          instance!.add(marker);overlays.push(marker)
        })
        instance.setFitView(overlays,true,[50,50,50,50],14)
        setMessage('正在查询高德交通时间…')
        const results:(RouteLeg|null)[]=[]
        for(let i=1;i<attractions.length;i++) {
          if(cancelled)return
          const from=points[attractions[i-1].id],to=points[attractions[i].id]
          const route=from&&to?await routeLeg(sdk,from,to,mode):null
          if(cancelled)return
          results.push(route);setLegs([...results])
          if(route?.path.length){const line=new sdk.Polyline({path:route.path,strokeColor:'#b9e3d5',strokeWeight:6,strokeOpacity:.9,showDir:true});instance.add(line);overlays.push(line)}
        }
        instance.setFitView(overlays,true,[50,50,50,50],14)
        const missing=attractions.filter(a=>!points[a.id]).map(a=>a.name)
        const incomplete=results.some(r=>!r)||missing.length>0
        setMessage(incomplete?`部分路线待确认${missing.length?`：${missing.join('、')}`:''}。未返回的路段不会绘制连线。`:`${attractions.length===1?'当天仅一处景点，无需计算景点间交通。':'已显示高德返回的实际道路路线。'}查询时间 ${new Date().toLocaleTimeString('zh-CN',{hour:'2-digit',minute:'2-digit'})}`)
        callback.current({key:`${mode}:${ids}`,points,legs:results,checkedAt:new Date().toISOString()})
      }catch(error){if(!cancelled){setFailed(true);setMessage(error instanceof Error?error.message:'路线暂时不可用，请稍后重试。')}}
    })()
    return()=>{cancelled=true;instance?.destroy()}
  },[ids,province.id,mode,attempt])
  return <div className="day-route"><div ref={container} className="day-route-canvas" aria-label="当天景点和道路路线地图"/><p className="muted" role="status">{message}</p>{failed&&<button type="button" className="action secondary" onClick={()=>setAttempt(n=>n+1)}>重试路线查询</button>}
    <ol className="route-legs">{attractions.slice(1).map((a,i)=><li key={`${attractions[i].id}-${a.id}`}><span>{attractions[i].name} 至 {a.name}</span><strong>{legs[i]?`${mode==='walking'?'步行':'驾车'} ${formatMinutes(legs[i]!.minutes)} · ${legs[i]!.km.toFixed(1)} 公里`:'交通时间待确认'}</strong></li>)}</ol>
    <p className="image-credit">路线与时间由高德查询，仅为查询当时的交通参考；不含景区内部步行、停车、排队和用餐。</p>
  </div>
}

import { useEffect, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { PageShell } from '@/components/layout/PageShell'
import { Header } from '@/components/layout/Header'
import { cities, provinces } from '@/data'
import { allAttractions, attractionsFor } from '@/lib/catalog'
import { createPlan, emptyDay, moveStop, uid, parsePlans, type TripPlan, type PlanStatus } from '@/lib/plan'
import { usePlans } from '@/lib/use-plans'
import { planningGuideFor, tagsFor, filterNames, navigationUrl } from '@/lib/planning'
import { arrangeDays, dayWarnings, formatMinutes, type Pace, type PlanningPlace } from '@/lib/itinerary.mjs'
import { loadAMap, attractionPoi } from '@/lib/amap'
import type { MapPoi } from '@/lib/map-poi.mjs'
import { DayRouteMap, type DayRouteData } from '@/components/map/DayRouteMap'
import { downloadFile, planHtml, planText } from '@/lib/plan-export'
import { requestAIPlan } from '@/lib/ai-plan'

const statusNames = { draft: '草稿', planned: '已安排', completed: '已完成' }
const paceNames={relaxed:'慢慢逛 · 约 6 小时',balanced:'刚刚好 · 约 8 小时',full:'充实玩 · 约 10 小时'}
export default function TravelPlanPage() {
  const [params,setParams]=useSearchParams(),requestedCity=params.get('city')
  const cityId=cities.some(c=>c.id===requestedCity)?requestedCity!:'chengdu',city=cities.find(c=>c.id===cityId)!,candidates=attractionsFor(city.id)
  const addId=candidates.some(a=>a.id===params.get('add'))?params.get('add')!:null
  const [selected,setSelected]=useState<string[]>(()=>addId?[addId]:candidates.slice(0,4).map(a=>a.id))
  const [dayCount,setDayCount]=useState(2),[pace,setPace]=useState<Pace>('balanced'),[mode,setMode]=useState<'driving'|'walking'>('driving')
  const {plans,save,persist,saved,message,blocked}=usePlans(),plan=plans.find(p=>p.id===params.get('plan'))
  const [notice,setNotice]=useState(''),[adding,setAdding]=useState(''),[filter,setFilter]=useState('all')
  const [planningMode,setPlanningMode]=useState<'ai'|'rules'>('ai'),[preferences,setPreferences]=useState(''),[startDate,setStartDate]=useState('')
  const [aiAvailable,setAIAvailable]=useState<boolean|null>(null),aiAbort=useRef<AbortController|null>(null)
  useEffect(()=>{let active=true;void fetch('/api/ai-plan/config').then(r=>r.ok?r.json():null).then(r=>{if(active){setAIAvailable(!!r?.available);if(!r?.available)setPlanningMode('rules')}}).catch(()=>{if(active){setAIAvailable(false);setPlanningMode('rules')}});return()=>{active=false}},[])
  const [libraryOpen,setLibraryOpen]=useState(()=>window.matchMedia('(min-width:768px)').matches)
  useEffect(()=>{const media=window.matchMedia('(min-width:768px)'),update=()=>setLibraryOpen(media.matches);media.addEventListener('change',update);return()=>media.removeEventListener('change',update)},[])
  const [generating,setGenerating]=useState(false),[progress,setProgress]=useState(''),generation=useRef(0)
  const [points,setPoints]=useState<Record<string,MapPoi|null>>({}),[activeDay,setActiveDay]=useState(0),[showMap,setShowMap]=useState(false)
  const [routeData,setRouteData]=useState<DayRouteData|null>(null),[targetDays,setTargetDays]=useState<Record<string,string>>({}),importInput=useRef<HTMLInputElement>(null)
  useEffect(()=>{if(params.get('plan'))return;setSelected(addId?[addId]:attractionsFor(cityId).slice(0,4).map(a=>a.id));setNotice('');setFilter('all');generation.current++;aiAbort.current?.abort();setGenerating(false)},[cityId,addId])
  useEffect(()=>{generation.current++;aiAbort.current?.abort();setGenerating(false);setActiveDay(0);setShowMap(false);setRouteData(null);setAdding('')},[plan?.id])
  useEffect(()=>()=>{generation.current++;aiAbort.current?.abort()},[])
  const change=(next:TripPlan)=>save(next),open=(id:string)=>setParams({plan:id})
  const planningPlaces=(ids:string[],positions=points):PlanningPlace[]=>ids.map(id=>{const g=planningGuideFor(id);return {id,point:positions[id]?.location,visitMinutes:g?.visitMinutes,area:g?.area,timeOfDay:g?.timeOfDay}})
  const generate=async()=>{
    const token=++generation.current;setGenerating(true);setNotice('');setProgress('正在核对景点位置…')
    const found:Record<string,MapPoi|null>={};let timedOut=false,timer:ReturnType<typeof setTimeout>|undefined
    try {
      const work=(async()=>{
        const sdk=await loadAMap(),region=provinces.find(p=>p.id===city.provinceId)!
        for(let i=0;i<selected.length;i+=2){
          if(generation.current!==token||timedOut)return
          await Promise.all(selected.slice(i,i+2).map(async id=>{found[id]=await attractionPoi(sdk,allAttractions.find(a=>a.id===id)!,region)}))
          if(generation.current===token&&!timedOut)setProgress(`已核对 ${Math.min(i+2,selected.length)} / ${selected.length} 处景点…`)
        }
      })()
      await Promise.race([work,new Promise<void>(resolve=>{timer=setTimeout(()=>{timedOut=true;resolve()},45_000)})])
    }catch{/* 地图不可用时仍生成有明确提示的草稿。 */}finally{if(timer)clearTimeout(timer)}
    if(generation.current!==token)return
    const positions={...found};setPoints(prev=>({...prev,...positions}))
    let aiResult:Awaited<ReturnType<typeof requestAIPlan>>|null=null
    if(planningMode==='ai') {
      setProgress('AI正在按你的偏好安排旅程…')
      const controller=new AbortController();aiAbort.current=controller
      const timeout=window.setTimeout(()=>controller.abort(),55_000)
      try {
        aiResult=await requestAIPlan({cityId:city.id,dayCount,pace,transport:mode,preferences,startDate,attractionIds:selected,locations:Object.fromEntries(Object.entries(positions).filter((entry):entry is [string,MapPoi]=>!!entry[1]).map(([id,p])=>[id,p.location]))},controller.signal)
      }catch(error){
        if(generation.current===token){setGenerating(false);setNotice(controller.signal.aborted?'AI规划已取消或等待超时，你可以重试，或切换为按位置规划。':error instanceof Error?error.message:'AI规划暂时不可用。')}
        return
      }finally{window.clearTimeout(timeout);if(aiAbort.current===controller)aiAbort.current=null}
      if(generation.current!==token)return
    }
    const groups=aiResult?aiResult.days.map(d=>d.attractionIds):arrangeDays(planningPlaces(selected,positions),dayCount,pace),next=createPlan(city.id,city.name,selected,dayCount)
    const stops=new Map(next.days.flatMap(d=>d.stops).map(s=>[s.attractionId,s]))
    next.days=next.days.map((d,i)=>({...d,stops:groups[i].map(id=>stops.get(id)!),...(aiResult?{theme:aiResult.days[i].theme,reason:aiResult.days[i].reason}:{})}));next.pace=pace;next.transport=mode;next.startDate=startDate;next.generationMode=aiResult?'ai':'rules'
    if(aiResult){next.title=aiResult.title;next.aiSummary=aiResult.summary;next.aiGeneratedAt=aiResult.generatedAt}
    save(next);open(next.id);setGenerating(false)
    const missing=selected.filter(id=>!positions[id]).length
    setNotice(aiResult?'AI规划已生成，候选景点匹配检查通过；请查看当天路线核对交通，并确认官方预约与开放信息。':missing?`已生成草稿；${missing} 处景点位置待核实，暂参考游览时长与已有分区安排。可在每天的地图中重试查询。`:'已结合景点位置和游览时长生成草稿。查看当天路线可进一步核对交通。')
  }
  const exportPlan=(p:TripPlan)=>downloadFile(JSON.stringify({version:1,plans:[p]},null,2),`explore-china-${p.cityId}-plan.json`,'application/json')
  const importPlans=async(file:File)=>{
    if(file.size>1024*1024){setNotice('请选择 1 MB 以内的 JSON 备份。');return}
    try{
      const imported=parsePlans(await file.text(),cities.map(c=>c.id),new Map(allAttractions.map(a=>[a.id,a.cityId]))).plans
      const fresh=imported.filter(p=>!plans.some(old=>old.id===p.id))
      if(!fresh.length){setNotice('备份中的计划已经存在，没有覆盖现有计划。');return}
      persist([...fresh,...plans]);open(fresh[0].id);setNotice(`已恢复 ${fresh.length} 份计划；相同编号的现有计划保持原样。`)
    }catch{setNotice('无法导入：文件格式或景点信息不正确。现有计划保持原样。')}
  }
  const updateStop=(p:TripPlan,id:string,fields:{note?:string;done?:boolean})=>change({...p,days:p.days.map(d=>({...d,stops:d.stops.map(s=>s.id===id?{...s,...fields}:s)}))})
  const dayIndex=plan?Math.min(activeDay,plan.days.length-1):0,day=plan?.days[dayIndex],dayAttractions=day?.stops.map(s=>allAttractions.find(a=>a.id===s.attractionId)!)??[]
  const transport=plan?.transport??'driving',routeKey=`${transport}:${dayAttractions.map(a=>a.id).join(',')}`,activeRoute=routeData?.key===routeKey?routeData:null
  const positions=activeRoute?{...points,...activeRoute.points}:points,warnings=dayWarnings(planningPlaces(dayAttractions.map(a=>a.id),positions),plan?.pace,activeRoute?.legs)
  const visitMinutes=dayAttractions.reduce((sum,a)=>sum+(planningGuideFor(a.id)?.visitMinutes??120),0),travelMinutes=activeRoute?.legs.reduce((sum,l)=>sum+(l?.minutes??0),0)??0
  const currentCity=cities.find(c=>c.id===plan?.cityId)??city,region=provinces.find(p=>p.id===currentCity.provinceId)!
  const dateLabel=(index:number)=>{if(!plan?.startDate)return '';const d=new Date(`${plan.startDate}T12:00:00`);if(Number.isNaN(d.getTime()))return '';d.setDate(d.getDate()+index);return d.toLocaleDateString('zh-CN',{month:'long',day:'numeric',weekday:'short'})}
  return <PageShell><Header backTo={`/city/${currentCity.id}`} backLabel="继续探索目的地"/><main className="content-wrap plan-page">
    <div className="section-heading"><div><p className="eyebrow">MAKE ROOM FOR DISCOVERY</p><h1>把向往，排成日常。</h1><p className="muted">按距离安排风景，也给慢下来的时刻留一点空白。</p></div><Link className="action secondary" to="/explore">回到全国地图</Link></div>
    <p className={`save-message ${saved?'':'save-error'}`} role="status">{message} · 暂不支持跨设备同步，可导出与导入备份</p>{notice&&<p className="plan-notice" role="status">{notice}</p>}
    <div className="planner-layout"><aside className="plan-library info-panel"><h2>我的旅程 <span className="muted">{plans.length}</span></h2><button className="action secondary" type="button" onClick={()=>setParams({city:currentCity.id})}>创建新计划</button>
      <button className="import-trigger" type="button" disabled={blocked} onClick={()=>importInput.current?.click()}>导入 JSON 备份</button><input ref={importInput} hidden type="file" accept=".json,application/json" onChange={e=>{const f=e.target.files?.[0];if(f)void importPlans(f);e.target.value=''}}/>
      {!plans.length&&<p className="muted">还没有计划。先选几个想去的地方。</p>}{!!plans.length&&<details className="plan-library-fold" open={libraryOpen} onToggle={e=>setLibraryOpen(e.currentTarget.open)}><summary>查看已保存的旅程（{plans.length}）</summary>{plans.map(p=><button className={`plan-library-item ${p.id===plan?.id?'selected':''}`} type="button" key={p.id} onClick={()=>open(p.id)}><strong>{p.title||'未命名计划'}</strong><span>{p.days.length} 天 · {statusNames[p.status]}</span></button>)}</details>}
    </aside><div className="min-w-0">{!plan?<section className="info-panel generator"><p className="eyebrow">A NEW CHAPTER</p><h2>这一次，按你的节奏出发</h2><div className="planning-mode" aria-label="选择规划方式"><button type="button" aria-pressed={planningMode==='ai'} disabled={generating} onClick={()=>setPlanningMode('ai')}>AI 个性规划</button><button type="button" aria-pressed={planningMode==='rules'} disabled={generating} onClick={()=>setPlanningMode('rules')}>按位置规划</button></div>
      {planningMode==='ai'&&<div className="ai-preferences"><p className="muted">说说你想怎样旅行，AI会为已选景点安排每天的主题和顺序，并解释原因。</p><label>这次想怎么玩？<textarea rows={3} maxLength={600} value={preferences} disabled={generating} onChange={e=>setPreferences(e.target.value)} placeholder="例如：和父母一起，走路少一点，喜欢历史文化，晚上想看夜景。"/></label><p className="image-credit">生成时会将旅行偏好、所选景点和位置参考发送给已配置的模型服务；不要填写证件、联系方式等信息。</p>{aiAvailable===false&&<p className="ai-availability" role="status">AI规划暂未启用。你仍可使用按位置规划，创建和编辑行程。</p>}{aiAvailable===null&&<p className="muted" role="status">正在检查AI规划服务…</p>}</div>}
      <label>出发日期（可选）<input type="date" value={startDate} disabled={generating} onInput={e=>setStartDate(e.currentTarget.value)} onChange={e=>setStartDate(e.target.value)}/></label>
      <div className="form-row"><label>目的地<select value={city.id} disabled={generating} onChange={e=>setParams({city:e.target.value})}>{cities.map(c=><option value={c.id} key={c.id}>{c.name}</option>)}</select></label><label>旅行天数<select value={dayCount} disabled={generating} onChange={e=>setDayCount(Number(e.target.value))}>{Array.from({length:14},(_,i)=><option value={i+1} key={i}>{i+1} 天</option>)}</select></label></div>
      <div className="form-row"><label>旅行节奏<select value={pace} disabled={generating} onChange={e=>setPace(e.target.value as Pace)}>{Object.entries(paceNames).map(([v,label])=><option key={v} value={v}>{label}</option>)}</select></label><label>景点间交通<select value={mode} disabled={generating} onChange={e=>setMode(e.target.value as 'driving'|'walking')}><option value="driving">驾车 / 打车参考</option><option value="walking">步行</option></select></label></div>
      <h3>挑选想去的地方 <span className="muted">已选 {selected.length} 处</span></h3><div className="discovery-filters" aria-label="筛选候选景点">{Object.entries(filterNames).map(([v,label])=><button type="button" key={v} aria-pressed={filter===v} onClick={()=>setFilter(v)}>{label}</button>)}</div>
      <div className="candidate-list">{candidates.filter(a=>filter==='all'||tagsFor(a).includes(filter)).map(a=><label className="candidate" key={a.id}><input type="checkbox" disabled={generating} checked={selected.includes(a.id)} onChange={e=>setSelected(prev=>e.target.checked?[...prev,a.id]:prev.filter(id=>id!==a.id))}/><span>{a.name}<small>{planningGuideFor(a.id)?`建议 ${formatMinutes(planningGuideFor(a.id)!.visitMinutes)}`:'游览时长待完善'}</small></span></label>)}</div>
      <p className="muted">优先将相邻景点安排在同一天，再参考游览时长平衡安排。地图不可用时仍可生成草稿；预约余量和开放日需出行前确认。</p><button type="button" className="action" disabled={blocked||!selected.length||generating||(planningMode==='ai'&&aiAvailable!==true)} onClick={()=>void generate()}>{generating?progress:planningMode==='ai'?`AI生成 ${dayCount} 天行程`:`生成 ${dayCount} 天行程`}</button>{generating&&<button type="button" className="action secondary" onClick={()=>{generation.current++;aiAbort.current?.abort();setGenerating(false)}}>取消生成</button>}
      {addId&&plans.some(p=>p.cityId===city.id)&&<div className="existing-plan-add"><h3>加入已有旅程</h3>{plans.filter(p=>p.cityId===city.id).map(p=><div className="add-existing-row" key={p.id}><label>「{p.title||'未命名计划'}」<select value={targetDays[p.id]??p.days[0].id} onChange={e=>setTargetDays(prev=>({...prev,[p.id]:e.target.value}))}>{p.days.map((d,i)=><option key={d.id} value={d.id}>第 {i+1} 天 · {d.stops.length} 处景点</option>)}</select></label><button className="action secondary" type="button" disabled={blocked||generating} onClick={()=>{
        if(p.days.some(d=>d.stops.some(s=>s.attractionId===addId))){setNotice('这个景点已经在该计划中');return}
        change({...p,days:p.days.map(d=>d.id===(targetDays[p.id]??p.days[0].id)?{...d,stops:[...d.stops,{id:uid(),attractionId:addId,note:'',done:false}]}:d)});open(p.id)
      }}>加入这一天</button></div>)}</div>}
    </section>:<fieldset disabled={blocked} className="plan-editor"><section className="info-panel journey-overview"><p className="eyebrow">{currentCity.name} · {plan.days.length} DAYS</p><h2>{plan.title||'未命名计划'}</h2><span className="pill">{plan.generationMode==='ai'?'AI规划 · 可编辑草稿':plan.generationMode==='rules'?'按位置安排 · 可编辑草稿':'行程草稿'}</span>{plan.aiSummary&&<p className="ai-plan-summary">{plan.aiSummary}</p>}<p className="muted">{plan.startDate?`${plan.startDate} 出发 · `:''}{plan.days.flatMap(d=>d.stops).length} 处风景 · 已游览 {plan.days.flatMap(d=>d.stops).filter(s=>s.done).length} 处</p>
      <div className="button-row"><button type="button" className="action" onClick={()=>downloadFile(planHtml(plan),`寻境中国-${currentCity.name}-行程.html`,'text/html;charset=utf-8')}>导出可打印行程</button><button type="button" className="action secondary" onClick={()=>void navigator.clipboard.writeText(planText(plan)).then(()=>setNotice('行程文字已复制，可粘贴给同行人。')).catch(()=>{downloadFile(planText(plan),`${currentCity.name}-行程.txt`,'text/plain;charset=utf-8');setNotice('已导出文字行程。')})}>复制行程文字</button><button type="button" className="action secondary" onClick={()=>exportPlan(plan)}>JSON 备份</button></div><p className="image-credit">打开导出的行程文件，即可阅读、打印或另存为 PDF。修改后的计划请重新导出。</p>
      <details className="plan-details"><summary>编辑旅程信息</summary><label>计划名称<input maxLength={80} value={plan.title} onChange={e=>change({...plan,title:e.target.value})}/></label><div className="form-row"><label>出发日期<input type="date" value={plan.startDate} onInput={e=>change({...plan,startDate:e.currentTarget.value})} onChange={e=>change({...plan,startDate:e.target.value})}/></label><label>计划状态<select value={plan.status} onChange={e=>change({...plan,status:e.target.value as PlanStatus})}>{Object.entries(statusNames).map(([v,name])=><option value={v} key={v}>{name}</option>)}</select></label></div><label>旅行节奏<select value={plan.pace??'balanced'} onChange={e=>change({...plan,pace:e.target.value as Pace})}>{Object.entries(paceNames).map(([v,label])=><option key={v} value={v}>{label}</option>)}</select></label><p className="image-credit">更改节奏会更新当天负荷提示，已有景点顺序保持不变。</p><button type="button" className="text-danger" onClick={()=>{if(window.confirm(`删除「${plan.title||'未命名计划'}」？此操作无法撤销。`)){persist(plans.filter(p=>p.id!==plan.id));setParams({city:plan.cityId})}}}>删除计划</button></details>
    </section><div className="day-tabs" aria-label="选择行程日期">{plan.days.map((d,i)=><button type="button" key={d.id} aria-pressed={dayIndex===i} onClick={()=>{setActiveDay(i);setShowMap(false)}}><strong>第 {i+1} 天</strong><span>{dateLabel(i)||`${d.stops.length} 处景点`}</span></button>)}</div>
    {day&&<section className="info-panel plan-day"><div className="section-heading"><div><p className="eyebrow">DAY {dayIndex+1} · {dateLabel(dayIndex)||'留一点时间给发现'}</p><h2>{day.theme??`第 ${dayIndex+1} 天的风景`}</h2></div><button type="button" className="action secondary" disabled={!day.stops.length} onClick={()=>setShowMap(v=>!v)}>{showMap?'收起当天地图':'查看当天路线'}</button></div>
      {day.reason&&<p className="ai-day-reason"><strong>为什么这样安排</strong>{day.reason}<span>AI建议，调整景点后请重新核对安排。</span></p>}<div className="day-metrics"><div><span>建议游览</span><strong>{formatMinutes(visitMinutes)}</strong></div><div><span>景点间交通</span><strong>{activeRoute?`${activeRoute.legs.some(l=>!l)?'已查部分 ':''}${formatMinutes(travelMinutes)}`:'查看路线后计算'}</strong></div><div><span>旅行节奏</span><strong>{paceNames[plan.pace??'balanced'].split(' · ')[0]}</strong></div></div>{warnings.length>0&&<ul className="planning-alerts">{warnings.map(w=><li key={w}>{w}</li>)}</ul>}
      {showMap&&<><label>当天交通方式<select value={transport} onChange={e=>change({...plan,transport:e.target.value as 'driving'|'walking'})}><option value="driving">驾车 / 打车参考</option><option value="walking">步行</option></select></label><DayRouteMap attractions={dayAttractions} province={region} mode={transport} onResult={setRouteData}/></>}{day.note&&<p className="day-note">{day.note}</p>}{!day.stops.length&&<p className="day-empty">今天还没安排景点，可以留作自由活动。</p>}
      <ol className="stop-list timeline">{day.stops.map((stop,index)=>{
        const a=allAttractions.find(a=>a.id===stop.attractionId)!,guide=planningGuideFor(a.id)
        return <li className={`plan-stop ${stop.done?'done':''}`} key={stop.id}><div className="timeline-number">{index+1}</div><div className="timeline-content"><div className="stop-heading"><label className="stop-check"><input type="checkbox" checked={stop.done} onChange={e=>updateStop(plan,stop.id,{done:e.target.checked})}/><span>{a.name}</span></label><Link to={`/attraction/${a.id}`} state={{returnPlanId:plan.id}}>详情</Link></div><p className="muted">{guide?`建议 ${formatMinutes(guide.visitMinutes)} · ${guide.area}`:'建议时长暂按 2 小时估算'}{guide?.timeOfDay==='evening'?' · 适合傍晚':''}</p>{guide?.practicalInfo.notice&&<p className="stop-reminder">{guide.practicalInfo.notice}</p>}{stop.note&&<p className="stop-reminder">备注：{stop.note}</p>}<div className="stop-links"><a href={navigationUrl(a,currentCity.name)} target="_blank" rel="noreferrer">高德查看与导航</a>{guide?.bookingUrl&&<a href={guide.bookingUrl} target="_blank" rel="noreferrer">官方信息与预约</a>}</div>
          <details className="plan-details"><summary>编辑这处安排</summary><label>景点备注<textarea rows={2} maxLength={2000} value={stop.note} onChange={e=>updateStop(plan,stop.id,{note:e.target.value})}/></label><div className="stop-tools"><div className="button-row"><button type="button" disabled={index===0} aria-label={`${a.name}上移`} onClick={()=>change(moveStop(plan,stop.id,day.id,index-1))}>上移</button><button type="button" disabled={index===day.stops.length-1} aria-label={`${a.name}下移`} onClick={()=>change(moveStop(plan,stop.id,day.id,index+1))}>下移</button></div><label className="move-day">移动到<select aria-label={`${a.name}移动到哪一天`} value={day.id} onChange={e=>change(moveStop(plan,stop.id,e.target.value,999))}>{plan.days.map((d,i)=><option value={d.id} key={d.id}>第 {i+1} 天</option>)}</select></label><button type="button" className="text-danger" onClick={()=>change({...plan,days:plan.days.map(d=>({...d,stops:d.stops.filter(s=>s.id!==stop.id)}))})}>移除</button></div></details>
        </div></li>
      })}</ol><details className="plan-details day-editor"><summary>调整当天安排与备注</summary><label>当天备注<textarea rows={2} maxLength={2000} placeholder="例如：预留一小时午餐" value={day.note} onChange={e=>change({...plan,days:plan.days.map(d=>d.id===day.id?{...d,note:e.target.value}:d)})}/></label><div className="add-stop"><label>再选一处景点<select value={adding} onChange={e=>setAdding(e.target.value)}><option value="">请选择</option>{attractionsFor(plan.cityId).filter(a=>!plan.days.some(d=>d.stops.some(s=>s.attractionId===a.id))).map(a=><option value={a.id} key={a.id}>{a.name}</option>)}</select></label><button type="button" className="action secondary" disabled={!adding} onClick={()=>{
        if(!attractionsFor(plan.cityId).some(a=>a.id===adding)||plan.days.some(d=>d.stops.some(s=>s.attractionId===adding)))return
        change({...plan,days:plan.days.map(d=>d.id===day.id?{...d,stops:[...d.stops,{id:uid(),attractionId:adding,note:'',done:false}]}:d)});setAdding('')
      }}>加入这一天</button></div><div className="button-row"><button type="button" disabled={dayIndex===0} onClick={()=>{const days=[...plan.days];[days[dayIndex-1],days[dayIndex]]=[days[dayIndex],days[dayIndex-1]];change({...plan,days});setActiveDay(dayIndex-1)}}>把这一天提前</button><button type="button" disabled={plan.days.length===1||day.stops.length>0||!!day.note} title="只能删除没有景点和备注的空白日" onClick={()=>{change({...plan,days:plan.days.filter(d=>d.id!==day.id)});setActiveDay(Math.max(0,dayIndex-1))}}>删除空白日</button></div></details>
    </section>}<button type="button" className="action secondary" disabled={plan.days.length>=14} onClick={()=>{change({...plan,days:[...plan.days,emptyDay()]});setActiveDay(plan.days.length);setShowMap(false)}}>增加一天</button><p className="muted section-hint">安排为草稿；游览时长为编辑建议。请预留用餐、景区内部步行和排队时间，并在出行前确认开放日及预约。</p>
    </fieldset>}</div></div>
  </main></PageShell>
}

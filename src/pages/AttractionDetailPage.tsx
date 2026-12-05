import { useState } from 'react'
import { Link, useLocation, useParams } from 'react-router-dom'
import { PageShell } from '@/components/layout/PageShell'
import { Header } from '@/components/layout/Header'
import { cities, provinces } from '@/data'
import { allAttractions, attractionSummary, hasContent, sourcesForAttraction } from '@/lib/catalog'
import { normalizeExploreState } from '@/lib/explore-state'
import { restoreCityView } from '@/lib/city-state'
import { FallbackImage } from '@/components/ui/FallbackImage'
import { ImageCredit } from '@/components/ui/ImageCredit'
import { planningGuideFor, navigationUrl } from '@/lib/planning'

export default function AttractionDetailPage() {
  const { attractionId } = useParams()
  const location = useLocation()
  const a = allAttractions.find(a => a.id === attractionId)
  const city = cities.find(c => c.id === a?.cityId)
  const [imageIndex, setImageIndex] = useState(0)
  const state = normalizeExploreState(location.state, provinces.map(p => p.geoFeatureId))
  const cityView = restoreCityView(location.state, city?.id ?? '', allAttractions.filter(a => a.cityId === city?.id).map(a => a.id))
  const backState = { ...state, cityView: { ...cityView, selectedAttractionId: a?.id ?? null } }
  const returnPlanId = typeof location.state?.returnPlanId === 'string' ? location.state.returnPlanId : null
  if (!a || !city) return <PageShell><Header backTo="/explore" backLabel="返回全国地图" /><main className="content-wrap"><h1>没有找到这个景点</h1><p className="muted">请从目的地推荐中重新选择。</p></main></PageShell>
  const images = [a.heroImage, ...a.gallery]
  const image = images[imageIndex] ?? a.heroImage
  const practical = [['地址', a.practicalInfo.address], ['门票', a.practicalInfo.ticket], ['开放时间', a.practicalInfo.openingHours], ['交通', a.practicalInfo.transport], ['游玩时长', a.practicalInfo.duration]]
  const sections = [['必玩体验', a.experiences], ['拍照建议', a.photoTips], ['周边饮食', a.nearbyFood]] as const
  const planning=planningGuideFor(a.id)
  return <PageShell><Header backTo={returnPlanId ? `/plans?plan=${encodeURIComponent(returnPlanId)}` : `/city/${city.id}`} backLabel={returnPlanId ? '返回旅行计划' : `返回${city.name}`} backState={backState} />
    <main className="content-wrap detail-page">
      <div className="detail-photo"><FallbackImage key={image.src} src={image.src} alt={image.alt} placeholderText={!image.isAttractionPhoto ? `${a.name} · 实拍待补` : undefined} style={{ objectPosition: image.objectPosition, objectFit: image.objectFit }} className="detail-photo-image" loading="eager" />{!a.isFeatured && !image.isAttractionPhoto && <span className="photo-label">实拍待补</span>}</div>
      <ImageCredit id={a.id} />
      {images.length > 1 && <div className="gallery-controls" aria-label="切换景点图片">{images.map((im, i) => <button type="button" key={`${im.src}-${i}`} aria-pressed={imageIndex === i} onClick={() => setImageIndex(i)}>图片 {i + 1}</button>)}</div>}
      <div className="detail-layout"><div><p className="eyebrow">{city.name} · {a.category === 'classic' ? '经典景观' : '特色体验'}</p><h1>{a.name}</h1><p className="intro-copy">{attractionSummary(a)}</p>
        <section className="info-panel"><h2>为什么想去这里</h2><p>{hasContent(a.recommendation) ? a.recommendation : '把它作为旅行候选地，结合自己的兴趣和实际开放情况决定是否前往。推荐理由仍待完善。'}</p></section>
        {sections.map(([title, items]) => <section className="info-panel" key={title}><h2>{title}</h2>{items.filter(hasContent).length ? <ul>{items.filter(hasContent).map(s => <li key={s}>{s}</li>)}</ul> : <p className="muted">这部分内容尚未核实，可以先在计划备注中记录你的想法。</p>}</section>)}
        {a.guide && <section className="info-panel guide-sources"><h2>介绍参考</h2>
          <p className="muted">景点名称与特色参考以下资料；游玩、摄影与行程安排为编辑建议，出行信息请以官方最新公告为准。</p>
          <ul>{sourcesForAttraction(a).map(source => <li key={source.id}><a href={source.url} target="_blank" rel="noreferrer">{source.label}</a></li>)}</ul>
          <p className="image-credit">资料整理日期：{a.guide.reviewedAt}</p>
        </section>}
      </div><aside className="detail-aside"><section className="info-panel"><p className="eyebrow">YOUR NEXT JOURNEY</p><h2>把心动放进行程</h2><p className="muted">选择出行天数，再按自己的节奏调整。</p><Link className="action" to={`/plans?city=${city.id}&add=${a.id}`}>将这个景点加入计划</Link></section>
        <section className="info-panel"><h2>出行前确认</h2>{a.guide && <p className="planning-note">{a.guide.planningNote}</p>}<dl className="practical-info">{practical.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{hasContent(value) ? value : '待核实 · 请查看官方公告'}</dd></div>)}</dl><p className="muted">{a.practicalInfo.notice || '门票、开放时间与预约要求以景区官方公告为准。'}</p><div className="button-row"><a className="action secondary" href={navigationUrl(a,city.name)} target="_blank" rel="noreferrer">在高德查看与导航</a>{planning?.bookingUrl&&<a className="action" href={planning.bookingUrl} target="_blank" rel="noreferrer">官方信息与预约</a>}</div>{planning&&<div className="guide-sources"><h3>出行信息来源</h3><ul>{planning.sources.map(source=><li key={source.url}><a href={source.url} target="_blank" rel="noreferrer">{source.label}</a></li>)}</ul></div>}{a.practicalInfo.verifiedAt && <p className="image-credit">资料查阅：{a.practicalInfo.verifiedAt} · 建议时长为编辑估算，动态安排以官方最新公告为准</p>}</section></aside></div>
    </main></PageShell>
}

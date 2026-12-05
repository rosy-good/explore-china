import { useEffect, useState } from 'react'
import { motion, useReducedMotion } from 'framer-motion'
import { Link } from 'react-router-dom'
import type { Province, ProvinceType } from '@/types/province'
import type { City } from '@/types/city'
import type { Attraction } from '@/types/attraction'
import type { ExploreNavState } from '@/lib/explore-state'
import { attractionsFor, cityCover, assetCredit, photoPositionFor } from '@/lib/catalog'
import { FallbackImage } from '@/components/ui/FallbackImage'
import { ImageCredit } from '@/components/ui/ImageCredit'

const labels: Record<ProvinceType, string> = {
  province: '省', 'autonomous-region': '自治区', municipality: '直辖市', 'special-administrative-region': '特别行政区',
}
interface Props {
  province: Province | null
  city: City | null
  attraction?: Attraction
  onClose: () => void
  navState: ExploreNavState
}
export function ProvincePanel({ province, city, attraction, onClose, navState }: Props) {
  const [expanded, setExpanded] = useState(false)
  const reduced = useReducedMotion()
  useEffect(() => setExpanded(false), [province?.id])
  if (!province) return null
  return <motion.aside key={province.id} data-province-panel aria-labelledby="province-heading"
    initial={reduced ? false : { opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: reduced ? 0 : .25 }}
    className="fixed inset-x-0 bottom-0 z-40 max-h-[70dvh] overflow-y-auto overscroll-contain rounded-t-2xl border border-border bg-surface p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] shadow-2xl md:sticky md:inset-auto md:top-4 md:z-20 md:max-h-[85dvh] md:self-start md:rounded-2xl md:p-6">
    <div className="flex items-start justify-between gap-2">
      <div><h2 id="province-heading" className="text-3xl font-bold">{province.name}</h2>
        <span className="mt-2 inline-block rounded-full bg-surface-2 px-3 py-1 text-xs text-muted">{labels[province.type]}</span>
      </div>
      <div className="flex shrink-0">
        <button type="button" aria-expanded={expanded} aria-controls="province-description" onClick={() => setExpanded(v => !v)} className="min-h-11 min-w-11 px-2 text-sm text-muted md:hidden">{expanded ? '收起' : '展开'}</button>
        <button type="button" aria-label="关闭面板" onClick={onClose} className="flex h-11 w-11 items-center justify-center rounded-full text-xl text-muted hover:bg-surface-2">×</button>
      </div>
    </div>
    {city && <p className="mt-4 text-sm text-muted">代表城市 <span className="ml-2 text-xl font-semibold text-foreground">{city.name}</span></p>}
    {attraction && <p className="mt-3 text-sm">已选景点：{attraction.name}</p>}
    <div id="province-description" className={`${expanded ? 'block' : 'hidden'} mt-5 md:block`}>
      <p className="text-xs text-muted">目的地简介</p>
      {city?.intro?.trim() && city.intro !== '待补充'
        ? <p className="mt-2 text-sm leading-relaxed text-foreground/80">{city.intro}</p>
        : <p className="mt-2 text-sm italic text-muted">内容待补充</p>}
      {city && <><FallbackImage src={cityCover(city.id)} alt={assetCredit(city.id)?.alt ?? `${city.name}城市代表图`} style={{ objectPosition: photoPositionFor(city.id) }} className="mt-4 aspect-video rounded-xl" /><ImageCredit id={city.id} />
        <h3 className="mt-5 font-semibold">从这些地方开始</h3><div className="panel-attractions">{attractionsFor(city.id).slice(0, 3).map(a => <Link key={a.id} to={`/attraction/${a.id}`} state={navState}>{a.name}<span>查看景点</span></Link>)}</div></>}
    </div>
    <Link className="action mt-5 w-full" to={`/province/${province.id}`} state={navState}>探索{province.name}地图</Link>
    {city && <><Link to={`/city/${city.id}`} state={navState}
      className="action secondary mt-3 w-full">{city.isFeatured ? '进入深度探索' : '查看城市推荐'}</Link><Link className="action secondary mt-3 w-full" to={`/plans?city=${city.id}${attraction ? `&add=${attraction.id}` : ''}`}>规划{city.name}旅程</Link></>}
  </motion.aside>
}

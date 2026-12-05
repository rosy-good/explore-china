import { useEffect, useRef, useState } from 'react'
import { cities, provinces, featuredAttractions, basicCityAttractions } from '@/data'
import { searchDestinations, type DestinationResult } from '@/lib/search'

const cityById = new Map(cities.map(c => [c.id, c]))
const provinceById = new Map(provinces.map(p => [p.id, p]))
const index: DestinationResult[] = [
  ...provinces.map(p => ({ id: `province:${p.id}`, name: p.name, kind: 'province' as const, provinceCode: p.geoFeatureId, context: cityById.get(p.representativeCityId)?.name ?? '' })),
  ...cities.map(c => ({ id: `city:${c.id}`, name: c.name, kind: 'city' as const, provinceCode: provinceById.get(c.provinceId)!.geoFeatureId, context: provinceById.get(c.provinceId)!.name })),
  ...[...Object.values(featuredAttractions).flat(), ...basicCityAttractions].map(a => {
    const city = cityById.get(a.cityId)!
    const province = provinceById.get(city.provinceId)!
    return { id: `attraction:${a.id}`, name: a.name, kind: 'attraction' as const, provinceCode: province.geoFeatureId, context: `${province.name} · ${city.name}`, attractionId: a.id }
  }),
]
const labels = { province: '省级行政区', city: '城市', attraction: '景点' }

export function SearchPanel({ onSelect }: { onSelect: (result: DestinationResult) => void }) {
  const [query, setQuery] = useState('')
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(-1)
  const root = useRef<HTMLDivElement>(null)
  const input = useRef<HTMLInputElement>(null)
  const results = searchDestinations(index, query)
  const visible = open && query.trim().length > 0
  useEffect(() => {
    const dismiss = (e: PointerEvent) => { if (!root.current?.contains(e.target as Node)) setOpen(false) }
    document.addEventListener('pointerdown', dismiss)
    return () => document.removeEventListener('pointerdown', dismiss)
  }, [])
  useEffect(() => {
    if (active >= 0) document.getElementById(`destination-${active}`)?.scrollIntoView({ block: 'nearest' })
  }, [active])
  const choose = (result: DestinationResult) => {
    onSelect(result); setOpen(false); setActive(-1); input.current?.focus()
  }
  return <div ref={root} data-search className="relative z-30 mx-auto mb-4 w-full max-w-xl">
    <label htmlFor="destination-query" className="mb-2 block text-sm text-muted">搜索目的地</label>
    <div className="flex rounded-xl border border-border bg-surface focus-within:ring-2 focus-within:ring-foreground/50">
      <input ref={input} id="destination-query" type="search" role="combobox" aria-autocomplete="list"
        aria-expanded={visible} aria-controls="destination-results" aria-activedescendant={visible && active >= 0 ? `destination-${active}` : undefined}
        autoComplete="off" placeholder="搜索省份、城市或景点" value={query}
        className="min-h-11 min-w-0 flex-1 bg-transparent px-4 py-3 text-sm outline-none"
        onFocus={() => setOpen(true)} onChange={e => { setQuery(e.target.value); setOpen(true); setActive(-1) }}
        onKeyDown={e => {
          if (e.key === 'Escape' && visible) { e.stopPropagation(); setOpen(false); setActive(-1) }
          if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
            e.preventDefault(); setOpen(true)
            setActive(n => results.length ? (e.key === 'ArrowDown' ? (n + 1) % results.length : (n <= 0 ? results.length - 1 : n - 1)) : -1)
          }
          if (e.key === 'Enter' && visible && results.length) { e.preventDefault(); choose(results[active < 0 ? 0 : active]) }
        }} />
      {query && <button type="button" aria-label="清空搜索" className="min-h-11 min-w-11 px-3 text-sm text-muted" onClick={() => { setQuery(''); setActive(-1); input.current?.focus() }}>清空</button>}
    </div>
    {visible && <div className="absolute inset-x-0 top-full mt-2 max-h-[min(45vh,22rem)] overflow-y-auto rounded-xl border border-border bg-surface shadow-2xl">
      <ul id="destination-results" role="listbox" aria-label="目的地搜索结果">
        {results.map((r, i) => <li key={r.id} id={`destination-${i}`} role="option" aria-selected={i === active}
          className={`min-h-11 cursor-pointer px-4 py-3 text-sm hover:bg-surface-2 ${i === active ? 'bg-surface-2' : ''}`}
          onPointerDown={e => e.preventDefault()} onClick={e => { e.stopPropagation(); choose(r) }}>
          <span className="font-medium">{r.name}</span><span className="ml-2 text-xs text-muted">{labels[r.kind]}</span>
          <span className="mt-1 block text-xs text-muted">{r.context}</span>
        </li>)}
      </ul>
      {!results.length && <p role="status" className="p-4 text-sm text-muted">暂未找到相关目的地，可清空后重试。</p>}
    </div>}
  </div>
}

import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import chinaGeoUrl from '@/assets/maps/china-provinces.geojson?url'
import { buildChinaMap, type MapData, type GeoData } from '@/lib/geo'

import { DEFAULT_VIEW, type MapViewState } from '@/lib/explore-state'
export { DEFAULT_VIEW, type MapViewState } from '@/lib/explore-state'

const MIN_SCALE = 1
const MAX_SCALE = 3
const VIEW_W = 960
const VIEW_H = 680
const DRAG_THRESHOLD = 5

interface ChinaMapProps {
  selectedAdcode: string | null
  onSelect: (adcode: string) => void
  onBackgroundClick: () => void
  view: MapViewState
  onViewChange: (view: MapViewState) => void
}

type Gesture =
  | { type: 'idle' }
  | { type: 'drag'; startView: MapViewState; startX: number; startY: number }
  | { type: 'pinch'; startView: MapViewState; startDistance: number; startMidX: number; startMidY: number }

function clampScale(s: number): number {
  return Math.min(MAX_SCALE, Math.max(MIN_SCALE, s))
}

function clampTranslate(scale: number, tx: number, ty: number): { translateX: number; translateY: number } {
  const minX = VIEW_W - VIEW_W * scale
  const minY = VIEW_H - VIEW_H * scale
  return {
    translateX: Math.min(0, Math.max(minX, tx)),
    translateY: Math.min(0, Math.max(minY, ty)),
  }
}

export function ChinaMap({ selectedAdcode, onSelect, onBackgroundClick, view, onViewChange }: ChinaMapProps) {
  const [data, setData] = useState<MapData | null>(null)
  const [error, setError] = useState(false)
  const [hovered, setHovered] = useState<{ adcode: string; name: string; x: number; y: number } | null>(null)
  const containerRef = useRef<HTMLDivElement>(null)
  const svgRef = useRef<SVGSVGElement>(null)

  const viewRef = useRef(view)
  viewRef.current = view
  const onViewChangeRef = useRef(onViewChange)
  onViewChangeRef.current = onViewChange

  const pointersRef = useRef(new Map<number, { x: number; y: number }>())
  const gestureRef = useRef<Gesture>({ type: 'idle' })
  const movedRef = useRef(false)

  useEffect(() => {
    let cancelled = false
    fetch(chinaGeoUrl)
      .then((r) => { if (!r.ok) throw new Error('地图加载失败'); return r.json() })
      .then((geo: GeoData) => {
        if (!cancelled) setData(buildChinaMap(geo))
      })
      .catch(() => {
        if (!cancelled) setError(true)
      })
    return () => {
      cancelled = true
    }
  }, [])

  // 屏幕坐标 -> SVG viewBox 用户坐标（用 getScreenCTM 逆矩阵，兼容宽高比/缩放）
  const screenToViewBox = (clientX: number, clientY: number) => {
    const svg = svgRef.current
    if (!svg) return { x: clientX, y: clientY }
    const ctm = svg.getScreenCTM()
    if (!ctm) return { x: clientX, y: clientY }
    const pt = new DOMPoint(clientX, clientY).matrixTransform(ctm.inverse())
    return { x: pt.x, y: pt.y }
  }

  // 滚轮缩放（绑定在稳定容器上，非被动监听避免页面滚动）
  useEffect(() => {
    const container = containerRef.current
    if (!container) return
    const handleWheel = (e: WheelEvent) => {
      e.preventDefault()
      const current = viewRef.current
      const factor = e.deltaY < 0 ? 1.15 : 1 / 1.15
      const newScale = clampScale(current.scale * factor)
      if (newScale === current.scale) return
      const v = screenToViewBox(e.clientX, e.clientY)
      const px = (v.x - current.translateX) / current.scale
      const py = (v.y - current.translateY) / current.scale
      const c = clampTranslate(newScale, v.x - px * newScale, v.y - py * newScale)
      onViewChangeRef.current({ scale: newScale, translateX: c.translateX, translateY: c.translateY })
    }
    container.addEventListener('wheel', handleWheel, { passive: false })
    return () => container.removeEventListener('wheel', handleWheel)
  }, [data])

  const onPointerDown = (e: React.PointerEvent<SVGSVGElement>) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return
    setHovered(null)
    pointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY })

    if (pointersRef.current.size === 1) {
      gestureRef.current = { type: 'drag', startView: viewRef.current, startX: e.clientX, startY: e.clientY }
      movedRef.current = false
    } else if (pointersRef.current.size === 2) {
      movedRef.current = true
      const [p1, p2] = [...pointersRef.current.values()]
      gestureRef.current = {
        type: 'pinch',
        startView: viewRef.current,
        startDistance: Math.max(1, Math.hypot(p1.x - p2.x, p1.y - p2.y)),
        startMidX: (p1.x + p2.x) / 2,
        startMidY: (p1.y + p2.y) / 2,
      }
    }
  }

  // 拖拽/捏合移动与结束使用 window 监听，避免 setPointerCapture 破坏省份 click
  useEffect(() => {
    const handleMove = (e: PointerEvent) => {
      if (!pointersRef.current.has(e.pointerId)) return
      pointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY })

      setHovered(null)
      const g = gestureRef.current
      const svg = svgRef.current
      if (!svg) return

      if (pointersRef.current.size === 1 && g.type === 'drag') {
        const p = [...pointersRef.current.values()][0]
        const deltaX = p.x - g.startX
        const deltaY = p.y - g.startY
        if (Math.hypot(deltaX, deltaY) > DRAG_THRESHOLD) movedRef.current = true
        const ctm = svg.getScreenCTM()
        const dx = deltaX / (ctm?.a || 1)
        const dy = deltaY / (ctm?.d || 1)
        const c = clampTranslate(g.startView.scale, g.startView.translateX + dx, g.startView.translateY + dy)
        onViewChangeRef.current({ scale: g.startView.scale, translateX: c.translateX, translateY: c.translateY })
      } else if (pointersRef.current.size === 2 && g.type === 'pinch') {
        const [p1, p2] = [...pointersRef.current.values()]
        const newDistance = Math.hypot(p1.x - p2.x, p1.y - p2.y)
        const newScale = clampScale(g.startView.scale * (newDistance / g.startDistance))
        const midX = (p1.x + p2.x) / 2
        const midY = (p1.y + p2.y) / 2
        const midV = screenToViewBox(midX, midY)
        const startMidV = screenToViewBox(g.startMidX, g.startMidY)
        const px = (startMidV.x - g.startView.translateX) / g.startView.scale
        const py = (startMidV.y - g.startView.translateY) / g.startView.scale
        const c = clampTranslate(newScale, midV.x - px * newScale, midV.y - py * newScale)
        onViewChangeRef.current({ scale: newScale, translateX: c.translateX, translateY: c.translateY })
        movedRef.current = true
      }
    }

    const handleUp = (e: PointerEvent) => {
      if (!pointersRef.current.has(e.pointerId)) return
      if (e.type === 'pointercancel') movedRef.current = true
      pointersRef.current.delete(e.pointerId)
      if (pointersRef.current.size === 1) {
        const p = [...pointersRef.current.values()][0]
        gestureRef.current = { type: 'drag', startView: viewRef.current, startX: p.x, startY: p.y }
      } else if (pointersRef.current.size === 0) {
        gestureRef.current = { type: 'idle' }
      }
    }

    window.addEventListener('pointermove', handleMove)
    window.addEventListener('pointerup', handleUp)
    window.addEventListener('pointercancel', handleUp)
    return () => {
      window.removeEventListener('pointermove', handleMove)
      window.removeEventListener('pointerup', handleUp)
      window.removeEventListener('pointercancel', handleUp)
    }
  }, [])

  const zoomBy = (factor: number) => {
    const current = viewRef.current
    const newScale = clampScale(current.scale * factor)
    if (newScale === current.scale) return
    const cx = VIEW_W / 2
    const cy = VIEW_H / 2
    const px = (cx - current.translateX) / current.scale
    const py = (cy - current.translateY) / current.scale
    const c = clampTranslate(newScale, cx - px * newScale, cy - py * newScale)
    onViewChangeRef.current({ scale: newScale, translateX: c.translateX, translateY: c.translateY })
  }

  const resetView = () => onViewChangeRef.current(DEFAULT_VIEW)

  const handleProvinceClick = (adcode: string) => {
    if (movedRef.current) return
    onSelect(adcode)
  }

  const hoverHandlers = (adcode: string, name: string) => ({
    onPointerEnter: (e: React.PointerEvent) => {
      if (e.pointerType === 'mouse') setHovered({ adcode, name, x: e.clientX, y: e.clientY })
    },
    onPointerMove: (e: React.PointerEvent) => {
      if (e.pointerType === 'mouse') setHovered((h) => (h?.adcode === adcode ? { adcode, name, x: e.clientX, y: e.clientY } : h))
    },
    onPointerLeave: () => setHovered((h) => (h?.adcode === adcode ? null : h)),
  })

  if (error) {
    return <p className="text-muted">地图数据加载失败，请稍后重试。</p>
  }

  if (!data) {
    return <div className="h-[420px] w-full animate-pulse rounded-2xl bg-surface-2" />
  }

  const scsProvinces = data.provinces.filter((p) => p.scsPaths.length > 0)
  const scaleLabel = `${view.scale.toFixed(1)}×`
  const tipLeft = hovered ? Math.min(Math.max(hovered.x, 72), window.innerWidth - 72) : 0
  const iconBtn =
    'flex h-11 w-11 items-center justify-center rounded-lg text-foreground/85 transition-colors hover:bg-surface-2 hover:text-foreground active:scale-95'

  return (
    <div ref={containerRef} data-map className="relative w-full select-none" onPointerLeave={() => setHovered(null)}>
      <style>{`
        .china-map .province-path {
          fill: url(#land-grad);
          stroke: #3d4d74;
          stroke-width: 0.7;
          vector-effect: non-scaling-stroke;
          filter: drop-shadow(0 1.5px 1px rgba(0,0,0,0.45));
          transition: fill .16s ease, stroke .16s ease, filter .16s ease, opacity .16s ease;
          cursor: grab;
        }
        .china-map .province-group { outline: none; }
        .china-map .province-group.hovered:not(.selected) .province-path {
          fill: #33466e;
          stroke: #7489b8;
          stroke-width: 0.9;
          filter: drop-shadow(0 2.5px 2.5px rgba(0,0,0,0.55));
        }
        .china-map .province-group.selected .province-path {
          fill: #e0a458;
          stroke: #f2cd8f;
          stroke-width: 1.1;
          filter: drop-shadow(0 2.5px 3px rgba(0,0,0,0.6));
        }
        .china-map.has-selection .province-group:not(.selected) .province-path {
          opacity: .4;
        }
        .china-map.has-selection .province-group.hovered:not(.selected) .province-path {
          opacity: .85;
        }
        .china-map .province-group:focus-visible .province-path {
          stroke: var(--color-foreground);
          stroke-width: 1.6;
        }
        .china-map .nine-dash {
          fill: none;
          stroke: var(--color-muted);
          stroke-width: 1;
          stroke-dasharray: 3 3;
          opacity: .75;
          pointer-events: none;
          vector-effect: non-scaling-stroke;
        }
        .china-map .scs-label {
          fill: var(--color-muted);
          font-size: 10px;
          letter-spacing: .12em;
          pointer-events: none;
        }
      `}</style>

      <svg
        ref={svgRef}
        viewBox="0 0 960 680"
        className={`china-map block h-auto w-full${selectedAdcode ? ' has-selection' : ''}`}
        style={{ touchAction: 'none' }}
        role="group"
        aria-label="中国省级行政区地图"
        onPointerDown={onPointerDown}
        onClick={e => {
          if (!(e.target as Element).closest('.province-group') && !movedRef.current) onBackgroundClick()
        }}
      >
        <defs>
          <linearGradient id="land-grad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#2d3a5b" />
            <stop offset="55%" stopColor="#1c2742" />
            <stop offset="100%" stopColor="#121a30" />
          </linearGradient>
        </defs>

        <g transform={`translate(${view.translateX} ${view.translateY}) scale(${view.scale})`}>
          {data.provinces.map((p) => {
            const isSelected = selectedAdcode === p.adcode
            return (
              <g
                key={p.adcode}
                data-adcode={p.adcode}
                data-name={p.name}
                data-selected={isSelected ? 'true' : 'false'}
                className={`province-group${isSelected ? ' selected' : ''}${hovered?.adcode === p.adcode ? ' hovered' : ''}`}
                role="button"
                tabIndex={0}
                aria-pressed={isSelected}
                aria-label={p.name}
                onClick={() => handleProvinceClick(p.adcode)}
                {...hoverHandlers(p.adcode, p.name)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault()
                    onSelect(p.adcode)
                  }
                }}
              >
                {p.mainPaths.map((d, i) => (
                  <path key={i} d={d} className="province-path" fillRule="evenodd" />
                ))}
              </g>
            )
          })}

          <g aria-label="南海诸岛">
            {scsProvinces.map((p) => {
              const isSelected = selectedAdcode === p.adcode
              return (
                <g
                  key={p.adcode}
                  data-adcode={p.adcode}
                  data-name={p.name}
                  data-selected={isSelected ? 'true' : 'false'}
                  className={`province-group${isSelected ? ' selected' : ''}${hovered?.adcode === p.adcode ? ' hovered' : ''}`}
                  role="button"
                  tabIndex={0}
                  aria-pressed={isSelected}
                  aria-label={`${p.name}（南海诸岛）`}
                  onClick={() => handleProvinceClick(p.adcode)}
                  {...hoverHandlers(p.adcode, p.name)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault()
                      onSelect(p.adcode)
                    }
                  }}
                >
                  {p.scsPaths.map((d, i) => (
                    <path key={i} d={d} className="province-path" fillRule="evenodd" />
                  ))}
                </g>
              )
            })}
            {data.nineDashPaths.map((d, i) => (
              <path key={i} d={d} className="nine-dash" fillRule="evenodd" />
            ))}
            <text className="scs-label" x="853" y="652" textAnchor="middle">
              南海诸岛
            </text>
          </g>
        </g>
      </svg>

      {/* 地图控制工具栏 */}
      <div className="relative z-10 ml-auto mt-3 flex w-fit flex-row items-center gap-1 rounded-xl border border-border/70 bg-surface/85 p-1.5 shadow-lg shadow-black/30 backdrop-blur">
        <button type="button" onClick={() => zoomBy(1.5)} aria-label="放大" className={iconBtn}>
          <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
            <path d="M12 5v14M5 12h14" />
          </svg>
        </button>
        <span className="px-1 text-[11px] font-medium tabular-nums text-muted">{scaleLabel}</span>
        <button type="button" onClick={() => zoomBy(1 / 1.5)} aria-label="缩小" className={iconBtn}>
          <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
            <path d="M5 12h14" />
          </svg>
        </button>
        <span className="h-px w-6 bg-border/70" aria-hidden="true" />
        <button type="button" onClick={resetView} aria-label="重置视图" className={iconBtn}>
          <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M21 12a9 9 0 1 1-2.64-6.36" />
            <path d="M21 3v6h-6" />
          </svg>
        </button>
      </div>

      {/* 操作提示 */}
      <div className="pointer-events-none mt-3 flex justify-center">
        <p className="hidden whitespace-nowrap rounded-full border border-border/60 bg-surface/70 px-3.5 py-1.5 text-xs text-muted backdrop-blur md:block">
          滚轮缩放 · 拖动地图 · 点击省份探索
        </p>
        <p className="whitespace-nowrap rounded-full border border-border/60 bg-surface/70 px-3.5 py-1.5 text-xs text-muted backdrop-blur md:hidden">
          双指缩放 · 点击省份探索
        </p>
      </div>

      {/* 省份名称 Tooltip */}
      <AnimatePresence>
        {hovered && (
          <motion.div
            key="map-tooltip"
            className="pointer-events-none fixed z-50"
            style={{ left: tipLeft, top: Math.max(hovered.y, 64) }}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.12 }}
          >
            <div className="-translate-x-1/2 -translate-y-[calc(100%+12px)]">
              <span className="block whitespace-nowrap rounded-md bg-surface-2 px-2.5 py-1 text-xs font-medium text-foreground shadow-lg shadow-black/40 ring-1 ring-border">
                {hovered.name}
              </span>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

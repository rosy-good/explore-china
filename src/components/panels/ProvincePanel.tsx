import { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Link } from 'react-router-dom'
import type { Province, ProvinceType } from '@/types/province'
import type { City } from '@/types/city'
import type { MapViewState } from '@/components/map/ChinaMap'

const PROVINCE_TYPE_LABEL: Record<ProvinceType, string> = {
  province: '省',
  'autonomous-region': '自治区',
  municipality: '直辖市',
  'special-administrative-region': '特别行政区',
}

function useIsMobile() {
  const [isMobile, setIsMobile] = useState(false)
  useEffect(() => {
    const mq = window.matchMedia('(max-width: 767px)')
    const update = () => setIsMobile(mq.matches)
    update()
    mq.addEventListener('change', update)
    return () => mq.removeEventListener('change', update)
  }, [])
  return isMobile
}

interface ProvincePanelProps {
  province: Province | null
  city: City | null
  open: boolean
  onClose: () => void
  mapTransform: MapViewState
}

export function ProvincePanel({ province, city, open, onClose, mapTransform }: ProvincePanelProps) {
  const isMobile = useIsMobile()
  const from = isMobile ? { y: '100%' } : { x: '100%' }
  const to = isMobile ? { y: 0 } : { x: 0 }

  return (
    <AnimatePresence>
      {open && province && (
        <>
          <motion.div
            className="fixed inset-0 z-40 bg-black/50"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={onClose}
          />
          <motion.div
            className={
              isMobile
                ? 'fixed inset-x-0 bottom-0 z-50 flex max-h-[80vh] flex-col overflow-y-auto rounded-t-2xl bg-surface pb-[max(1.5rem,env(safe-area-inset-bottom))]'
                : 'fixed inset-y-0 right-0 z-50 flex w-full max-w-md flex-col overflow-y-auto bg-surface shadow-2xl shadow-black/50 md:w-[420px]'
            }
            initial={from}
            animate={to}
            exit={from}
            transition={{ type: 'tween', duration: 0.25, ease: 'easeOut' }}
          >
            {isMobile && <div className="mx-auto mt-3 h-1 w-10 shrink-0 rounded-full bg-border" aria-hidden="true" />}

            <div className="px-6 pt-5">
              <div className="flex items-start justify-between gap-4">
                <h2 className="text-3xl font-bold tracking-tight">{province.name}</h2>
                <button
                  onClick={onClose}
                  aria-label="关闭面板"
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-muted transition-colors hover:bg-surface-2 hover:text-foreground"
                >
                  <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                    <path d="M18 6 6 18M6 6l12 12" />
                  </svg>
                </button>
              </div>

              <span className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-surface-2 px-2.5 py-1 text-xs text-muted">
                <span className="h-1.5 w-1.5 rounded-full bg-muted" aria-hidden="true" />
                {PROVINCE_TYPE_LABEL[province.type]}
              </span>
            </div>

            <div className="mt-6 space-y-6 px-6 pb-6">
              {city && (
                <div>
                  <p className="text-xs uppercase tracking-wider text-muted">代表城市</p>
                  <p className="mt-1 text-xl font-semibold">{city.name}</p>
                </div>
              )}

              <div>
                <p className="text-xs uppercase tracking-wider text-muted">目的地简介</p>
                {city && city.intro !== '待补充' ? (
                  <p className="mt-2 text-sm leading-relaxed text-foreground/80 line-clamp-4">{city.intro}</p>
                ) : (
                  <p className="mt-2 text-sm italic text-muted">内容待补充</p>
                )}
              </div>

              {city?.isFeatured && (
                <Link
                  to={`/city/${city.id}`}
                  state={{ selectedAdcode: province.geoFeatureId, mapTransform }}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-foreground px-6 py-3.5 text-sm font-semibold text-background transition-all duration-200 hover:bg-white active:scale-[0.99]"
                >
                  进入深度探索
                  <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M5 12h14M13 6l6 6-6 6" />
                  </svg>
                </Link>
              )}
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  )
}

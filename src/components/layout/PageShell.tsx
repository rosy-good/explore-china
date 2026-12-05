import { useLayoutEffect, type ReactNode } from 'react'
import { useLocation } from 'react-router-dom'
import { cn } from '@/lib/cn'

export function PageShell({ children, className }: { children: ReactNode; className?: string }) {
  const { pathname } = useLocation()
  // 路径切换时从页首阅读；同一路径的地图/画廊快照更新不改变滚动。
  useLayoutEffect(() => { window.scrollTo({ top: 0, left: 0, behavior: 'instant' }) }, [pathname])
  return (
    <div className={cn('min-h-screen w-full bg-background text-foreground', className)}>
      {children}
    </div>
  )
}

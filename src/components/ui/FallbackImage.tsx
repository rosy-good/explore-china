import { useEffect, useRef, useState, type ImgHTMLAttributes } from 'react'
import { cn } from '@/lib/cn'
import { Skeleton } from './Skeleton'

interface FallbackImageProps extends ImgHTMLAttributes<HTMLImageElement> {
  fallbackSrc?: string
  placeholderText?: string
}

export function FallbackImage({ src, alt = '', fallbackSrc, placeholderText, className, ...props }: FallbackImageProps) {
  const [status, setStatus] = useState<'loading' | 'loaded' | 'error'>('loading')

  const [usingFallback, setUsingFallback] = useState(false)
  const imageRef = useRef<HTMLImageElement>(null)
  useEffect(() => {
    setStatus('loading')
    setUsingFallback(false)
  }, [src, fallbackSrc])

  const failed = status === 'error' || !src
  const displaySrc = usingFallback ? fallbackSrc : src

  // 缓存图片可能在 effect 前触发 load；检查实际状态，避免被初始化重置成永久骨架。
  useEffect(() => {
    const img = imageRef.current
    if (!img?.complete) { setStatus('loading'); return }
    if (img.naturalWidth > 0) setStatus('loaded')
    else if (fallbackSrc && !usingFallback && fallbackSrc !== src) {
      setUsingFallback(true); setStatus('loading')
    } else setStatus('error')
  }, [displaySrc, src, fallbackSrc, usingFallback])

  return (
    <div className={cn('relative overflow-hidden', className)}>
      {status === 'loading' && displaySrc && <Skeleton className="absolute inset-0 h-full w-full" />}
      {failed && (
        <div className="absolute inset-0 flex items-center justify-center bg-gradient-to-br from-surface to-surface-2 px-4 text-center text-sm text-muted">
          {placeholderText ?? (alt ? `${alt} · 图片待补充` : '图片待补充')}
        </div>
      )}
      {displaySrc && <img
        ref={imageRef}
        src={displaySrc}
        alt={alt}
        loading="lazy"
        onLoad={() => setStatus('loaded')}
        onError={() => {
          if (fallbackSrc && !usingFallback && fallbackSrc !== src) {
            setUsingFallback(true)
            setStatus('loading')
          } else setStatus('error')
        }}
        className={cn('h-full w-full object-cover', failed && 'opacity-0')}
        {...props}
      />}
    </div>
  )
}

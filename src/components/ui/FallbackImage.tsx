import { useEffect, useState, type ImgHTMLAttributes } from 'react'
import { cn } from '@/lib/cn'
import { Skeleton } from './Skeleton'

interface FallbackImageProps extends ImgHTMLAttributes<HTMLImageElement> {
  fallbackSrc?: string
}

export function FallbackImage({ src, alt = '', fallbackSrc, className, ...props }: FallbackImageProps) {
  const [status, setStatus] = useState<'loading' | 'loaded' | 'error'>('loading')

  useEffect(() => {
    setStatus('loading')
  }, [src])

  const failed = status === 'error'
  const displaySrc = failed && fallbackSrc ? fallbackSrc : src

  return (
    <div className={cn('relative overflow-hidden', className)}>
      {status === 'loading' && <Skeleton className="absolute inset-0 h-full w-full" />}
      {failed && !fallbackSrc && (
        <div className="absolute inset-0 flex items-center justify-center bg-gradient-to-br from-surface to-surface-2 px-4 text-center text-sm text-muted">
          {alt ? `${alt} · 图片待补充` : '图片待补充'}
        </div>
      )}
      <img
        src={displaySrc}
        alt={alt}
        loading="lazy"
        onLoad={() => setStatus('loaded')}
        onError={() => setStatus('error')}
        className={cn('h-full w-full object-cover', failed && !fallbackSrc && 'opacity-0')}
        {...props}
      />
    </div>
  )
}

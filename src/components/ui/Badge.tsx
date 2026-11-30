import type { ReactNode } from 'react'
import { cn } from '@/lib/cn'

type Tone = 'classic' | 'special' | 'neutral'

const tones: Record<Tone, string> = {
  classic: 'border-beijing/30 bg-beijing/20 text-beijing',
  special: 'border-chongqing/30 bg-chongqing/20 text-chongqing',
  neutral: 'border-border bg-surface-2 text-muted',
}

interface BadgeProps {
  children: ReactNode
  tone?: Tone
  className?: string
}

export function Badge({ children, tone = 'neutral', className }: BadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium',
        tones[tone],
        className,
      )}
    >
      {children}
    </span>
  )
}

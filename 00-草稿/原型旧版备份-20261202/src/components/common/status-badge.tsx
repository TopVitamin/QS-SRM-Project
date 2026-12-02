import type { ReactNode } from 'react'
import { cn } from '@/lib/utils'
import type { StatusTone } from '@/types'

const toneClass: Record<StatusTone, string> = {
  primary: 'bg-sky-50/90 text-sky-700 ring-sky-600/15',
  green: 'bg-emerald-50/90 text-emerald-700 ring-emerald-600/15',
  orange: 'bg-amber-50/90 text-amber-700 ring-amber-600/20',
  red: 'bg-red-50/90 text-red-700 ring-red-600/15',
  gray: 'bg-slate-100/90 text-slate-600 ring-slate-500/15',
  purple: 'bg-sky-50/90 text-sky-700 ring-sky-600/15',
}

const dotClass: Record<StatusTone, string> = {
  primary: 'bg-sky-600',
  green: 'bg-emerald-600',
  orange: 'bg-amber-500',
  red: 'bg-red-600',
  gray: 'bg-slate-400',
  purple: 'bg-sky-600',
}

interface StatusBadgeProps {
  tone: StatusTone
  children: ReactNode
  className?: string
}

/** 状态标签：统一 22px 高度、4px 圆角、柔和底色 + 细腻内描边与小圆点，保持克制严谨 */
export function StatusBadge({ tone, children, className }: StatusBadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex h-[22px] shrink-0 items-center gap-1.5 rounded px-2 text-xs font-normal whitespace-nowrap ring-1 ring-inset',
        toneClass[tone],
        className,
      )}
    >
      <span className={cn('size-1.5 shrink-0 rounded-full', dotClass[tone])} />
      {children}
    </span>
  )
}

import type { ReactNode } from 'react'
import type { LucideIcon } from 'lucide-react'
import { cn } from '@/lib/utils'

export type MetricTone = 'default' | 'primary' | 'success' | 'warning' | 'danger'

export interface MetricItem {
  key?: string
  label: string
  value: ReactNode
  unit?: string
  hint?: ReactNode
  icon?: LucideIcon
  tone?: MetricTone
  onClick?: () => void
  active?: boolean
}

const iconToneClass: Record<MetricTone, string> = {
  default: 'bg-muted/80 text-muted-foreground',
  primary: 'bg-accent text-primary',
  success: 'bg-emerald-50 text-emerald-600',
  warning: 'bg-amber-50 text-amber-600',
  danger: 'bg-red-50 text-red-600',
}

const valueToneClass: Record<MetricTone, string> = {
  default: 'text-foreground',
  primary: 'text-primary',
  success: 'text-emerald-700',
  warning: 'text-amber-700',
  danger: 'text-red-700',
}

interface MetricCardProps {
  item: MetricItem
  className?: string
}

/** 单张轻量业务指标小卡：白底细边框 + 克制语义色 + 等宽数字 */
export function MetricCard({ item, className }: MetricCardProps) {
  const Icon = item.icon
  const tone = item.tone ?? 'default'
  const interactive = Boolean(item.onClick)

  const content = (
    <div className="flex items-start justify-between gap-3">
      <div className="min-w-0 flex-1">
        <div className="truncate text-xs font-medium text-muted-foreground">{item.label}</div>
        <div className="mt-1.5 flex items-baseline gap-1">
          <span className={cn('text-[22px] leading-tight font-semibold tracking-tight tabular-nums', valueToneClass[tone])}>
            {item.value}
          </span>
          {item.unit && <span className="text-xs text-muted-foreground">{item.unit}</span>}
        </div>
        {item.hint && <div className="mt-1.5 truncate text-xs text-muted-foreground">{item.hint}</div>}
      </div>
      {Icon && (
        <div className={cn('flex size-8 shrink-0 items-center justify-center rounded-md', iconToneClass[tone])}>
          <Icon className="size-4" />
        </div>
      )}
    </div>
  )

  const baseClass = cn(
    'panel px-4 py-3 text-left transition-all',
    interactive && 'cursor-pointer hover:ring-1 hover:ring-primary/40',
    item.active && 'bg-accent/25 ring-1 ring-primary',
    className,
  )

  if (item.onClick) {
    return (
      <button type="button" onClick={item.onClick} className={baseClass}>
        {content}
      </button>
    )
  }

  return <div className={baseClass}>{content}</div>
}

interface MetricStripProps {
  items: MetricItem[]
  columns?: 2 | 3 | 4 | 5
  className?: string
}

const colsClass: Record<NonNullable<MetricStripProps['columns']>, string> = {
  2: 'grid-cols-1 sm:grid-cols-2',
  3: 'grid-cols-1 sm:grid-cols-3',
  4: 'grid-cols-2 lg:grid-cols-4',
  5: 'grid-cols-2 md:grid-cols-3 lg:grid-cols-5',
}

/** 列表页顶部 KPI 汇总条：默认 4 栏等宽清爽排版，风格与工作台一致 */
export function MetricStrip({ items, columns = 4, className }: MetricStripProps) {
  return (
    <div className={cn('grid gap-3', colsClass[columns], className)}>
      {items.map((item, idx) => (
        <MetricCard key={item.key ?? `${item.label}-${idx}`} item={item} />
      ))}
    </div>
  )
}

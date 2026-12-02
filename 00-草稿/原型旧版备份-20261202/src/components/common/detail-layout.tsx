import type { ReactNode } from 'react'
import { Check } from 'lucide-react'
import { cn } from '@/lib/utils'

/** 详情 / 表单页的内容分区卡片 */
export function SectionCard({
  title,
  description,
  extra,
  children,
  className,
  bodyClassName,
}: {
  title: ReactNode
  description?: ReactNode
  extra?: ReactNode
  children: ReactNode
  className?: string
  bodyClassName?: string
}) {
  return (
    <section className={cn('overflow-hidden panel', className)}>
      <div className="flex min-h-11 items-center justify-between gap-3 border-b border-border/80 bg-muted/20 px-4 py-2">
        <div className="min-w-0">
          <h2 className="flex items-center gap-2 text-sm font-semibold text-foreground before:h-3.5 before:w-0.75 before:shrink-0 before:rounded-full before:bg-primary">
            <span className="truncate">{title}</span>
          </h2>
          {description && <p className="mt-0.5 pl-2.5 text-xs text-muted-foreground">{description}</p>}
        </div>
        {extra && <div className="flex shrink-0 items-center gap-2">{extra}</div>}
      </div>
      <div className={cn('p-4', bodyClassName)}>{children}</div>
    </section>
  )
}

export interface DescriptionItem {
  label: string
  value: ReactNode
  /** 占据的列数 */
  span?: number
}

/** 描述列表：默认采用浅灰底标签网格描述表（variant="bordered"），也支持 plain 无框分栏 */
export function Descriptions({
  items,
  columns = 3,
  variant = 'bordered',
  labelWidth = '7.5em',
  className,
}: {
  items: DescriptionItem[]
  columns?: number
  variant?: 'bordered' | 'plain'
  labelWidth?: string
  className?: string
}) {
  if (variant === 'plain') {
    return (
      <dl
        className={cn('grid gap-x-8 gap-y-3 text-sm', className)}
        style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }}
      >
        {items.map((item) => (
          <div
            key={item.label}
            className="flex min-w-0 gap-2"
            style={item.span ? { gridColumn: `span ${Math.min(item.span, columns)}` } : undefined}
          >
            <dt className="shrink-0 text-xs leading-5 text-muted-foreground" style={{ width: labelWidth }}>
              {item.label}
            </dt>
            <dd className="min-w-0 flex-1 text-sm leading-5 break-words text-foreground">{item.value ?? '-'}</dd>
          </div>
        ))}
      </dl>
    )
  }

  return (
    <div className={cn('overflow-hidden rounded-md border border-border/80 bg-muted/15', className)}>
      <dl
        className="-mr-px -mb-px grid text-sm"
        style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }}
      >
        {items.map((item) => (
          <div
            key={item.label}
            className="flex min-w-0 border-r border-b border-border/70 bg-card"
            style={item.span ? { gridColumn: `span ${Math.min(item.span, columns)}` } : undefined}
          >
            <dt
              className="flex shrink-0 items-center border-r border-border/60 bg-muted/45 px-3 py-2 text-xs font-medium text-muted-foreground"
              style={{ width: labelWidth }}
            >
              {item.label}
            </dt>
            <dd className="flex min-w-0 flex-1 items-center px-3 py-2 text-[13.5px] leading-5 break-words text-foreground">
              <div className="min-w-0 w-full break-words">{item.value ?? '-'}</div>
            </dd>
          </div>
        ))}
      </dl>
    </div>
  )
}

export interface ProcessStep {
  title: string
  description?: string
  status: 'done' | 'current' | 'upcoming' | 'error'
}

/** 业务全链路状态步进条（可用于订单详情、对账详情等单据流转可视化） */
export function ProcessStepper({ steps, className }: { steps: ProcessStep[]; className?: string }) {
  return (
    <ol className={cn('grid gap-2 sm:grid-flow-col sm:auto-cols-fr', className)}>
      {steps.map((step, idx) => {
        const isDone = step.status === 'done'
        const isCurrent = step.status === 'current'
        const isError = step.status === 'error'
        return (
          <li key={step.title} className="relative flex items-start gap-2.5 rounded-md border border-border/70 bg-card px-3 py-2.5">
            <span
              className={cn(
                'mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full text-[11px] font-semibold tabular-nums',
                isDone && 'bg-emerald-600 text-white',
                isCurrent && 'bg-primary text-primary-foreground ring-3 ring-primary/15',
                isError && 'bg-destructive text-white',
                step.status === 'upcoming' && 'bg-muted text-muted-foreground',
              )}
            >
              {isDone ? <Check className="size-3" /> : idx + 1}
            </span>
            <div className="min-w-0">
              <div
                className={cn(
                  'truncate text-xs font-medium',
                  isCurrent ? 'text-primary' : isError ? 'text-destructive' : isDone ? 'text-foreground' : 'text-muted-foreground',
                )}
              >
                {step.title}
              </div>
              {step.description && <div className="mt-0.5 truncate text-[11px] text-muted-foreground">{step.description}</div>}
            </div>
          </li>
        )
      })}
    </ol>
  )
}

/** 页面底部固定操作栏（在内容区滚动容器内吸底；页面容器需为 flex 纵向布局且 min-h-full） */
export function FooterBar({ children, extra }: { children: ReactNode; extra?: ReactNode }) {
  return (
    <div className="sticky bottom-0 z-10 -mx-5 -mb-5 mt-auto flex items-center justify-between gap-3 border-t border-border/80 bg-card/95 px-5 py-3 backdrop-blur">
      <div className="text-sm text-muted-foreground">{extra}</div>
      <div className="flex items-center gap-2">{children}</div>
    </div>
  )
}

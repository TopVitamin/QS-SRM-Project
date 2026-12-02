import type { ReactNode } from 'react'
import { Skeleton } from '@/components/ui/skeleton'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { cn } from '@/lib/utils'
import { EmptyState } from './empty-state'

export interface Column<T> {
  key: string
  title: ReactNode
  /** 自定义渲染；不传时按 key 读取字段值 */
  render?: (row: T, index: number) => ReactNode
  width?: number | string
  align?: 'left' | 'center' | 'right'
  /** 固定在右侧（常用于操作列） */
  fixedRight?: boolean
  className?: string
}

interface DataTableProps<T> {
  columns: Column<T>[]
  data: T[]
  rowKey: (row: T) => string
  loading?: boolean
  /** 序号起始值（分页时传入当前页偏移量） */
  indexOffset?: number
  showIndex?: boolean
  emptyText?: string
  /** 是否开启柔和斑马纹 */
  striped?: boolean
  /** 行高密度：default(舒适) | compact(紧凑) */
  density?: 'default' | 'compact'
  className?: string
}

const alignClass = { left: 'text-left', center: 'text-center', right: 'text-right' } as const

/**
 * 通用数据表格：基于 shadcn/ui Table 的轻量封装
 * 表头细腻化、右对齐自动等宽数字、固定操作列柔和过渡阴影。
 */
export function DataTable<T>({
  columns,
  data,
  rowKey,
  loading,
  indexOffset = 0,
  showIndex = true,
  emptyText,
  striped = false,
  density = 'default',
  className,
}: DataTableProps<T>) {
  const colCount = columns.length + (showIndex ? 1 : 0)
  const cellPad = density === 'compact' ? 'px-3 py-2' : 'px-3 py-2.5'
  const stickyShadow = 'shadow-[-8px_0_14px_-8px_rgb(15_23_42/0.12),-1px_0_0_var(--border)]'

  return (
    <Table className={cn('text-sm', className)}>
      {/* 表头与悬停行使用不透明的混合色，保证固定列与普通列颜色一致 */}
      <TableHeader className="bg-(--table-head-bg)">
        <TableRow className="border-b border-border/90 hover:bg-transparent">
          {showIndex && (
            <TableHead className="h-9.5 w-13 px-3 text-center text-xs font-medium tracking-wide text-muted-foreground">
              序号
            </TableHead>
          )}
          {columns.map((col) => (
            <TableHead
              key={col.key}
              style={{ width: col.width }}
              className={cn(
                'h-9.5 px-3 text-xs font-medium tracking-wide text-muted-foreground',
                alignClass[col.align ?? 'left'],
                col.fixedRight && cn('sticky right-0 z-10 bg-(--table-head-bg)', stickyShadow),
              )}
            >
              {col.title}
            </TableHead>
          ))}
        </TableRow>
      </TableHeader>
      <TableBody>
        {loading ? (
          Array.from({ length: 6 }, (_, i) => (
            <TableRow key={i} className="border-border/60 hover:bg-transparent">
              {Array.from({ length: colCount }, (_, j) => (
                <TableCell key={j} className={cellPad}>
                  <Skeleton className="h-4 w-full" />
                </TableCell>
              ))}
            </TableRow>
          ))
        ) : data.length === 0 ? (
          <TableRow className="hover:bg-transparent">
            <TableCell colSpan={colCount}>
              <EmptyState description={emptyText ?? '没有找到符合条件的数据，请调整查询条件后重试'} />
            </TableCell>
          </TableRow>
        ) : (
          data.map((row, i) => (
            <TableRow
              key={rowKey(row)}
              className={cn(
                'group border-border/60 transition-colors hover:bg-(--table-row-hover)',
                striped && 'odd:bg-card even:bg-(--table-stripe)',
              )}
            >
              {showIndex && (
                <TableCell className={cn(cellPad, 'text-center text-xs text-muted-foreground tabular-nums')}>
                  {indexOffset + i + 1}
                </TableCell>
              )}
              {columns.map((col) => (
                <TableCell
                  key={col.key}
                  className={cn(
                    cellPad,
                    'text-[13.5px] leading-5 text-foreground',
                    alignClass[col.align ?? 'left'],
                    col.align === 'right' && 'tabular-nums',
                    col.fixedRight &&
                      cn(
                        'sticky right-0 z-10 bg-card transition-colors group-hover:bg-(--table-row-hover)',
                        striped && 'group-even:bg-(--table-stripe)',
                        stickyShadow,
                      ),
                    col.className,
                  )}
                >
                  {col.render ? col.render(row, i) : String((row as Record<string, unknown>)[col.key] ?? '-')}
                </TableCell>
              ))}
            </TableRow>
          ))
        )}
      </TableBody>
    </Table>
  )
}

interface TableCardProps {
  /** 表格左上方标题或统计信息 */
  title?: ReactNode
  /** 表格右上方操作按钮 */
  actions?: ReactNode
  /** 表格上方快捷状态标签或工具栏 */
  toolbar?: ReactNode
  children: ReactNode
  footer?: ReactNode
  className?: string
}

/** 表格容器：统一的工具栏 + 表格 + 底部（分页）结构 */
export function TableCard({ title, actions, toolbar, children, footer, className }: TableCardProps) {
  return (
    <div className={cn('overflow-hidden panel', className)}>
      {(title || actions) && (
        <div className="flex min-h-12 flex-wrap items-center justify-between gap-3 px-4 py-2.5">
          <div className="text-sm font-medium text-foreground">{title}</div>
          <div className="flex items-center gap-2">{actions}</div>
        </div>
      )}
      {toolbar && (
        <div className={cn('bg-muted/20 px-4 py-2.5', (title || actions) && 'border-t border-border/80')}>
          {toolbar}
        </div>
      )}
      <div className={cn((title || actions || toolbar) && 'border-t border-border/80')}>{children}</div>
      {footer && <div className="border-t border-border/80 bg-muted/15 px-4 py-2.5">{footer}</div>}
    </div>
  )
}

import { Children, type FormEvent, type ReactNode, useState } from 'react'
import { ChevronDown, ChevronUp, RotateCcw, Search } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { cn } from '@/lib/utils'

interface SearchPanelProps {
  children: ReactNode
  onSearch: () => void
  onReset: () => void
  /** 超过 3 个筛选项时支持折叠/展开 */
  collapsible?: boolean
  defaultExpanded?: boolean
  /** 折叠状态下默认展示的筛选项数量 */
  visibleCount?: number
  extra?: ReactNode
  className?: string
}

/** 搜索筛选区域：4列响应式栅格（标签在上），按钮组单行右对齐；回车即查询 */
export function SearchPanel({
  children,
  onSearch,
  onReset,
  collapsible = false,
  defaultExpanded = false,
  visibleCount = 3,
  extra,
  className,
}: SearchPanelProps) {
  const [expanded, setExpanded] = useState(defaultExpanded)
  const items = Children.toArray(children)
  const canCollapse = collapsible && items.length > visibleCount
  const renderedItems = canCollapse && !expanded ? items.slice(0, visibleCount) : items

  const rem = renderedItems.length % 4
  const actionSpanClass = canCollapse || extra
    ? rem === 1 || rem === 2
      ? 'col-span-full lg:col-[-3/-1]'
      : 'col-span-full'
    : 'col-span-full sm:col-[-2/-1]'

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault()
    onSearch()
  }

  return (
    <form onSubmit={handleSubmit} className={cn('panel px-4 py-3.5', className)}>
      <div className="grid grid-cols-1 gap-x-4 gap-y-3 sm:grid-cols-2 lg:grid-cols-4">
        {renderedItems}
        <div className={cn('flex flex-nowrap items-end justify-end gap-2 pt-0.5 whitespace-nowrap', actionSpanClass)}>
          {extra}
          {canCollapse && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="h-8 shrink-0 px-2 text-xs text-muted-foreground hover:text-foreground"
              onClick={() => setExpanded((v) => !v)}
            >
              {expanded ? (
                <>
                  收起筛选
                  <ChevronUp className="size-3.5" />
                </>
              ) : (
                <>
                  展开更多（{items.length - visibleCount}）
                  <ChevronDown className="size-3.5" />
                </>
              )}
            </Button>
          )}
          <Button type="submit" className="h-8 shrink-0 px-3">
            <Search />
            查询
          </Button>
          <Button type="button" variant="outline" className="h-8 shrink-0 px-3" onClick={onReset}>
            <RotateCcw />
            重置
          </Button>
        </div>
      </div>
    </form>
  )
}

interface SearchFieldProps {
  label: string
  children: ReactNode
  className?: string
}

/** 单个筛选项：12px 标签在上、控件在下 */
export function SearchField({ label, children, className }: SearchFieldProps) {
  return (
    <div className={cn('flex min-w-0 flex-col gap-1.5', className)}>
      <Label className="truncate text-xs font-medium text-muted-foreground">{label}</Label>
      <div className="min-w-0 *:w-full">{children}</div>
    </div>
  )
}

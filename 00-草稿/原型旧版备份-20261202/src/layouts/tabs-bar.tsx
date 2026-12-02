import { useEffect, useRef, useState } from 'react'
import {
  ArrowLeftToLine,
  ArrowRightToLine,
  ChevronDown,
  FoldHorizontal,
  type LucideIcon,
  RotateCw,
  X,
  XCircle,
} from 'lucide-react'
import { useLocation, useMatches, useNavigate } from 'react-router'
import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuSeparator,
  ContextMenuTrigger,
} from '@/components/ui/context-menu'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { findMenuTrail, getDefaultPath, inferPortalEndFromPath } from '@/config/menu'
import { CLOSE_TAB_EVENT, type CloseTabDetail } from '@/lib/tabs'
import { cn } from '@/lib/utils'
import type { RouteHandle } from '@/router'

interface PageTab {
  path: string
  title: string
}

type CloseAction = 'current' | 'others' | 'left' | 'right' | 'all'

interface TabsBarProps {
  onRefresh: () => void
  inline?: boolean
}

function getStorageKey(portalEnd: 'buyer' | 'supplier') {
  return `qs-srm.tabs.${portalEnd}`
}

function getHomeTab(portalEnd: 'buyer' | 'supplier'): PageTab {
  return { path: getDefaultPath(portalEnd), title: '首页概览' }
}

function readTabs(portalEnd: 'buyer' | 'supplier'): PageTab[] {
  const home = getHomeTab(portalEnd)
  try {
    const list = JSON.parse(sessionStorage.getItem(getStorageKey(portalEnd)) ?? '[]') as PageTab[]
    return [home, ...list.filter((t) => t.path !== home.path)]
  } catch {
    return [home]
  }
}

export function TabsBar({ onRefresh, inline }: TabsBarProps) {
  const { pathname } = useLocation()
  const matches = useMatches()
  const navigate = useNavigate()
  const portalEnd = inferPortalEndFromPath(pathname)
  const homeTab = getHomeTab(portalEnd)

  const [tabsByEnd, setTabsByEnd] = useState<{ buyer: PageTab[]; supplier: PageTab[] }>(() => ({
    buyer: readTabs('buyer'),
    supplier: readTabs('supplier'),
  }))
  const tabs = tabsByEnd[portalEnd]
  const setTabs = (next: PageTab[] | ((curr: PageTab[]) => PageTab[])) => {
    setTabsByEnd((prev) => ({
      ...prev,
      [portalEnd]: typeof next === 'function' ? next(prev[portalEnd]) : next,
    }))
  }

  const activeRef = useRef<HTMLDivElement>(null)
  const lastMatch = matches.at(-1)
  const handle = lastMatch?.handle as RouteHandle | undefined
  const title = (lastMatch && handle?.tabTitle?.(lastMatch.params)) ?? handle?.title ?? findMenuTrail(pathname)?.item.title

  const [lastPath, setLastPath] = useState<string>()
  if (pathname !== lastPath) {
    setLastPath(pathname)
    const existing = tabs.find((t) => t.path === pathname)
    if (title && !existing) setTabs([...tabs, { path: pathname, title }])
    else if (title && existing && existing.title !== title && pathname !== homeTab.path)
      setTabs(tabs.map((t) => (t.path === pathname ? { ...t, title } : t)))
  }

  useEffect(() => {
    try {
      sessionStorage.setItem(getStorageKey(portalEnd), JSON.stringify(tabs))
    } catch {
      // 忽略存储异常
    }
  }, [portalEnd, tabs])

  useEffect(() => {
    const onClose = (e: Event) => {
      const { path, to } = (e as CustomEvent<CloseTabDetail>).detail
      e.preventDefault()
      setTabsByEnd((prev) => ({
        ...prev,
        [portalEnd]: prev[portalEnd].filter((t) => t.path !== path || t.path === homeTab.path),
      }))
      navigate(to)
    }
    window.addEventListener(CLOSE_TAB_EVENT, onClose)
    return () => window.removeEventListener(CLOSE_TAB_EVENT, onClose)
  }, [homeTab.path, navigate, portalEnd])

  useEffect(() => {
    activeRef.current?.scrollIntoView({ block: 'nearest', inline: 'nearest' })
  }, [pathname])

  const close = (action: CloseAction, target: string) => {
    const index = tabs.findIndex((t) => t.path === target)
    const keep = (t: PageTab, i: number) => {
      if (t.path === homeTab.path) return true
      switch (action) {
        case 'current':
          return t.path !== target
        case 'others':
          return t.path === target
        case 'left':
          return i >= index
        case 'right':
          return i <= index
        case 'all':
          return false
      }
    }
    const next = tabs.filter(keep)
    setTabs(next)
    if (!next.some((t) => t.path === pathname)) {
      const fallback = action === 'current' ? next[Math.min(index, next.length) - 1] : next.find((t) => t.path === target)
      navigate((fallback ?? homeTab).path)
    }
  }

  const activeIndex = tabs.findIndex((t) => t.path === pathname)

  return (
    <div className={inline ? 'app-tabs-inline flex min-w-0 flex-1 items-stretch' : 'app-tabs flex h-10 shrink-0 items-stretch'}>
      <div className={cn('app-tabs-list flex min-w-0 flex-1 overflow-x-auto [scrollbar-width:none]', !inline && 'px-3')}>
        {tabs.map((tab, i) => {
          const active = tab.path === pathname
          const closable = tab.path !== homeTab.path
          return (
            <ContextMenu key={tab.path}>
              <ContextMenuTrigger asChild>
                <div
                  ref={active ? activeRef : undefined}
                  onClick={() => navigate(tab.path)}
                  onAuxClick={(e) => e.button === 1 && closable && close('current', tab.path)}
                  data-active={active}
                  title={tab.title}
                  className="page-tab text-sm"
                >
                  {tab.title}
                  {closable && (
                    <button
                      aria-label={`关闭${tab.title}`}
                      onClick={(e) => {
                        e.stopPropagation()
                        close('current', tab.path)
                      }}
                      className="page-tab-close"
                    >
                      <X className="size-3" />
                    </button>
                  )}
                </div>
              </ContextMenuTrigger>
              <ContextMenuContent className="w-36">
                <TabMenuItems
                  as="context"
                  canRefresh={active}
                  closable={closable}
                  hasLeft={tabs.slice(1, i).length > 0}
                  hasRight={i < tabs.length - 1}
                  hasOthers={tabs.some((t) => t.path !== tab.path && t.path !== homeTab.path)}
                  onRefresh={onRefresh}
                  onClose={(action) => close(action, tab.path)}
                />
              </ContextMenuContent>
            </ContextMenu>
          )
        })}
      </div>

      <DropdownMenu>
        <DropdownMenuTrigger
          aria-label="页签操作"
          title="页签操作"
          className="app-tabs-more mx-1.5 flex size-8 shrink-0 items-center justify-center self-center rounded-md outline-none"
        >
          <ChevronDown className="size-4" />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-36">
          <TabMenuItems
            as="dropdown"
            canRefresh
            closable={pathname !== homeTab.path && activeIndex >= 0}
            hasLeft={activeIndex > 1}
            hasRight={activeIndex >= 0 && activeIndex < tabs.length - 1}
            hasOthers={tabs.some((t) => t.path !== pathname && t.path !== homeTab.path)}
            onRefresh={onRefresh}
            onClose={(action) => close(action, pathname)}
          />
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  )
}

interface TabMenuItemsProps {
  as: 'context' | 'dropdown'
  canRefresh: boolean
  closable: boolean
  hasLeft: boolean
  hasRight: boolean
  hasOthers: boolean
  onRefresh: () => void
  onClose: (action: CloseAction) => void
}

function TabMenuItems({ as, canRefresh, closable, hasLeft, hasRight, hasOthers, onRefresh, onClose }: TabMenuItemsProps) {
  const Item = as === 'context' ? ContextMenuItem : DropdownMenuItem
  const Separator = as === 'context' ? ContextMenuSeparator : DropdownMenuSeparator
  const entry = (icon: LucideIcon, label: string, disabled: boolean, onSelect: () => void) => {
    const Icon = icon
    return (
      <Item disabled={disabled} onSelect={onSelect}>
        <Icon />
        {label}
      </Item>
    )
  }

  return (
    <>
      {entry(RotateCw, '刷新页面', !canRefresh, onRefresh)}
      {entry(X, '关闭当前', !closable, () => onClose('current'))}
      <Separator />
      {entry(FoldHorizontal, '关闭其他', !hasOthers, () => onClose('others'))}
      {entry(ArrowLeftToLine, '关闭左侧', !hasLeft, () => onClose('left'))}
      {entry(ArrowRightToLine, '关闭右侧', !hasRight, () => onClose('right'))}
      <Separator />
      {entry(XCircle, '关闭全部', false, () => onClose('all'))}
    </>
  )
}

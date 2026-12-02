import { Fragment, type ReactNode, useMemo, useState } from 'react'
import {
  Bell,
  Check,
  CircleHelp,
  Maximize,
  Minimize,
  PanelLeftClose,
  PanelLeftOpen,
  RotateCcw,
  ShieldCheck,
  Smartphone,
} from 'lucide-react'
import { Link, useLocation, useMatches, useNavigate } from 'react-router'
import { toast } from 'sonner'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from '@/components/ui/breadcrumb'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Separator } from '@/components/ui/separator'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { findMenuTrail, inferPortalEndFromPath } from '@/config/menu'
import { resetSrmDemoData, useSrmState } from '@/data/srmWorkspace'
import { notImplemented } from '@/lib/demo'
import {
  BUYER_ROLES,
  setBuyerRole,
  setCurrentSupCode,
  setH5Open,
  useSrmPortalContext,
} from '@/lib/srm-context'
import { cn } from '@/lib/utils'
import type { RouteHandle } from '@/router'
import { AppearancePanel } from './appearance-panel'

interface HeaderProps {
  collapsed: boolean
  onToggleSidebar?: () => void
  showBreadcrumb: boolean
  tabs?: ReactNode
}

export function Header({ collapsed, onToggleSidebar, showBreadcrumb, tabs }: HeaderProps) {
  const { pathname } = useLocation()
  const portalEnd = inferPortalEndFromPath(pathname)
  const ctx = useSrmPortalContext()
  const srm = useSrmState()
  const [helpOpen, setHelpOpen] = useState(false)

  return (
    <header className={cn('app-header flex h-(--header-h) shrink-0 items-center gap-3', tabs ? 'pr-3 pl-1' : 'px-4')}>
      {onToggleSidebar && (
        <>
          <Tooltip>
            <TooltipTrigger asChild>
              <Button variant="ghost" size="icon" onClick={onToggleSidebar} aria-label="折叠侧边栏">
                {collapsed ? <PanelLeftOpen /> : <PanelLeftClose />}
              </Button>
            </TooltipTrigger>
            <TooltipContent>{collapsed ? '展开菜单' : '收起菜单'}</TooltipContent>
          </Tooltip>
          <Separator orientation="vertical" className="h-5! self-center!" />
        </>
      )}

      {showBreadcrumb && <PageBreadcrumb />}
      {tabs && <div className="flex min-w-0 flex-1 self-stretch">{tabs}</div>}

      <div className="ml-auto flex shrink-0 items-center gap-1">
        {/* 供应商门户下展示当前 SUP 租户切换器与独立H5入口 */}
        {portalEnd === 'supplier' && (
          <>
            <Select
              value={ctx.currentSupCode}
              onValueChange={(val) => {
                setCurrentSupCode(val)
                const target = srm.suppliers.find((s) => s.supCode === val)
                toast.info(`已重新认证切换SUP租户：${val} ${target?.shortName ?? ''}`)
              }}
            >
              <SelectTrigger size="sm" className="mr-1 h-7 w-[180px] text-xs">
                <SelectValue placeholder="选择供应商租户" />
              </SelectTrigger>
              <SelectContent align="end">
                {srm.suppliers.map((s) => (
                  <SelectItem key={s.supCode} value={s.supCode} className="text-xs">
                    {s.supCode} {s.shortName}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Button
              variant="outline"
              size="sm"
              className="mr-1 h-7 gap-1 px-2.5 text-xs"
              onClick={() => setH5Open(true)}
            >
              <Smartphone className="size-3.5 text-primary" />
              独立H5预览
            </Button>
          </>
        )}

        <IconAction label="帮助文档" onClick={() => setHelpOpen(true)}>
          <CircleHelp />
        </IconAction>
        <AppearancePanel />
        <FullscreenAction />
        <NoticeAction portalEnd={portalEnd} supCode={ctx.currentSupCode} />
        <Separator orientation="vertical" className="mx-2 h-5! self-center!" />
        <UserMenu compact={Boolean(tabs)} portalEnd={portalEnd} supCode={ctx.currentSupCode} />
      </div>

      <Dialog open={helpOpen} onOpenChange={setHelpOpen}>
        <DialogContent className="sm:max-w-[580px]">
          <DialogHeader>
            <DialogTitle>强盛SRM 双端协同与十条业务规则说明</DialogTitle>
            <DialogDescription>点击左上角「强盛SRM系统 / 强盛供应商门户」可触发身份认证切换。</DialogDescription>
          </DialogHeader>
          <ul className="space-y-2 text-sm text-muted-foreground">
            <li><span className="font-medium text-foreground">1. 多端认证隔离：</span>内部采购端使用企业SSO员工身份，外部供应商PC/H5使用SUP租户账号，切端需重登录。</li>
            <li><span className="font-medium text-foreground">2. 下单三前置硬校验：</span>新建PO时强校验供应商非拉黑/证照有效、框架合同有效、供货协议价生效，违者阻断。</li>
            <li><span className="font-medium text-foreground">3. 确认接单幂等推ERP：</span>供应商确认PO后生成CGDD并固化单价快照；交期建议须采购审核通过方生效。</li>
            <li><span className="font-medium text-foreground">4. 超可发额度与零超收拦截：</span>ASN发货数不得超出ERP剩余可下推额度减去在途ASN，按外箱生成唯一通用箱码。</li>
            <li><span className="font-medium text-foreground">5. 先对账确认后开票与刚性公式：</span>应付金额 = ΣCGRK - ΣCTCK - Σ扣款 - Σ预付冲抵；全司发票号防重校验后直推金蝶应付核销。</li>
          </ul>
        </DialogContent>
      </Dialog>
    </header>
  )
}

function PageBreadcrumb() {
  const { pathname } = useLocation()
  const matches = useMatches()
  const trail = findMenuTrail(pathname)
  const extraTitle = (matches.at(-1)?.handle as RouteHandle | undefined)?.title

  const crumbs: { title: string; to?: string }[] = []
  if (trail) {
    crumbs.push({ title: trail.group.title })
    crumbs.push({ title: trail.item.title, to: extraTitle ? trail.item.path : undefined })
  }
  if (extraTitle) crumbs.push({ title: extraTitle })
  if (crumbs.length === 0) crumbs.push({ title: '页面不存在' })

  return (
    <Breadcrumb>
      <BreadcrumbList>
        {crumbs.map((c, i) => (
          <Fragment key={c.title}>
            {i > 0 && <BreadcrumbSeparator />}
            <BreadcrumbItem>
              {i === crumbs.length - 1 ? (
                <BreadcrumbPage className="font-medium">{c.title}</BreadcrumbPage>
              ) : c.to ? (
                <BreadcrumbLink asChild>
                  <Link to={c.to}>{c.title}</Link>
                </BreadcrumbLink>
              ) : (
                <span>{c.title}</span>
              )}
            </BreadcrumbItem>
          </Fragment>
        ))}
      </BreadcrumbList>
    </Breadcrumb>
  )
}

function IconAction({ label, onClick, children }: { label: string; onClick?: () => void; children: ReactNode }) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button variant="ghost" size="icon" onClick={onClick} aria-label={label} className="text-muted-foreground">
          {children}
        </Button>
      </TooltipTrigger>
      <TooltipContent>{label}</TooltipContent>
    </Tooltip>
  )
}

function FullscreenAction() {
  const [full, setFull] = useState(() => Boolean(document.fullscreenElement))
  const toggle = async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen()
      else await document.documentElement.requestFullscreen()
      setFull(Boolean(document.fullscreenElement))
    } catch {
      notImplemented('全屏')
    }
  }
  return (
    <IconAction label={full ? '退出全屏' : '全屏'} onClick={toggle}>
      {full ? <Minimize /> : <Maximize />}
    </IconAction>
  )
}

function NoticeAction({ portalEnd, supCode }: { portalEnd: 'buyer' | 'supplier'; supCode: string }) {
  const srm = useSrmState()
  const navigate = useNavigate()
  const [readIds, setReadIds] = useState<string[]>([])

  const notices = useMemo(() => {
    if (portalEnd === 'supplier') {
      const pendingPos = srm.purchaseOrders.filter((p) => p.supCode === supCode && p.businessStatus === '待供应商确认')
      const pendingRecons = srm.reconStatements.filter((r) => r.supCode === supCode && r.status === '待供应商确认')
      const items = [
        ...pendingPos.map((p) => ({
          id: `n-po-${p.poNo}`,
          title: `待确认订单 ${p.poNo}（金额 ¥${p.totalAmountTaxIncl.toLocaleString()}）`,
          time: p.publishedAt,
          path: '/portal/orders',
        })),
        ...pendingRecons.map((r) => ({
          id: `n-rec-${r.reconNo}`,
          title: `待对账确认单 ${r.reconNo}（${r.period}）`,
          time: r.createdAt,
          path: '/portal/reconciliation',
        })),
      ]
      return items.length > 0
        ? items
        : [{ id: 'n-ok', title: '当前租户暂无紧急预警事项', time: '刚刚', path: '/portal/dashboard' }]
    }

    const overtimePos = srm.purchaseOrders.filter((p) => p.isOvertime24h)
    const failedTasks = srm.integrationTasks.filter((t) => t.status === '失败待重试')
    const expiringContracts = srm.contracts.filter((c) => c.expiryStatus !== '有效')
    return [
      ...overtimePos.map((p) => ({
        id: `n-ot-${p.poNo}`,
        title: `${p.poNo} 超过24h未接单（${p.supName}）`,
        time: p.publishedAt,
        path: '/purchase/orders',
      })),
      ...failedTasks.map((t) => ({
        id: `n-int-${t.id}`,
        title: `集成任务异常：${t.bizType} ${t.bizNo}`,
        time: t.updatedAt,
        path: '/system/integration',
      })),
      ...expiringContracts.slice(0, 2).map((c) => ({
        id: `n-ct-${c.contractNo}`,
        title: `合同临期/过期预警：${c.contractNo}（${c.supName}）`,
        time: c.updatedAt,
        path: '/supplier/contracts',
      })),
    ]
  }, [portalEnd, srm, supCode])

  const unread = notices.filter((n) => !readIds.includes(n.id)).length

  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button variant="ghost" size="icon" aria-label="通知消息" className="relative text-muted-foreground">
          <Bell />
          {unread > 0 && (
            <span className="header-badge absolute top-1 right-1 flex h-4 min-w-4 items-center justify-center rounded-full px-1 text-[11px] leading-none font-medium">
              {unread}
            </span>
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-80 gap-0 p-0">
        <div className="flex items-center justify-between border-b px-4 py-2.5">
          <span className="text-sm font-medium">协同预警通知</span>
          <Button
            variant="link"
            size="sm"
            className="h-auto p-0 text-xs"
            disabled={unread === 0}
            onClick={() => setReadIds(notices.map((n) => n.id))}
          >
            全部已读
          </Button>
        </div>
        <ul className="max-h-72 overflow-y-auto">
          {notices.map((n) => {
            const read = readIds.includes(n.id)
            return (
              <li
                key={n.id}
                onClick={() => {
                  setReadIds((ids) => (ids.includes(n.id) ? ids : [...ids, n.id]))
                  navigate(n.path)
                }}
                className="flex cursor-pointer gap-2.5 border-b px-4 py-2.5 last:border-0 hover:bg-muted/60"
              >
                <span className={cn('mt-1.5 size-1.5 shrink-0 rounded-full', read ? 'bg-transparent' : 'bg-primary')} />
                <div className="min-w-0">
                  <p className={cn('text-sm leading-5', read && 'text-muted-foreground')}>{n.title}</p>
                  <p className="mt-0.5 text-xs text-muted-foreground">{n.time}</p>
                </div>
              </li>
            )
          })}
        </ul>
      </PopoverContent>
    </Popover>
  )
}

function UserMenu({
  compact,
  portalEnd,
  supCode,
}: {
  compact: boolean
  portalEnd: 'buyer' | 'supplier'
  supCode: string
}) {
  const ctx = useSrmPortalContext()
  const srm = useSrmState()
  const activeRoleInfo = BUYER_ROLES.find((r) => r.role === ctx.buyerRole) ?? BUYER_ROLES[0]
  const activeSup = srm.suppliers.find((s) => s.supCode === supCode) ?? srm.suppliers[0]

  const displayName = portalEnd === 'supplier' ? activeSup?.contactName ?? '供应商用户' : activeRoleInfo.user
  const displaySub =
    portalEnd === 'supplier'
      ? `${activeSup?.supCode ?? ''} · ${activeSup?.shortName ?? ''}`
      : `${activeRoleInfo.dept} · ${activeRoleInfo.role}`

  return (
    <DropdownMenu>
      <DropdownMenuTrigger className="flex items-center gap-2 rounded-md px-1.5 py-1 outline-none hover:bg-muted">
        <Avatar className={compact ? 'size-6' : 'size-7'}>
          <AvatarFallback className="bg-primary text-xs text-primary-foreground">
            {displayName.slice(0, 1)}
          </AvatarFallback>
        </Avatar>
        <div className="text-left leading-tight">
          <div className="text-sm font-medium">{displayName}</div>
          {!compact && <div className="max-w-[140px] truncate text-xs text-muted-foreground">{displaySub}</div>}
        </div>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-56">
        <DropdownMenuLabel className="text-xs">
          {portalEnd === 'supplier' ? `${activeSup?.supCode} 门户主账号` : activeRoleInfo.email}
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        {portalEnd === 'buyer' && (
          <>
            <DropdownMenuLabel className="text-[11px] font-normal text-muted-foreground">切换内部演示岗位</DropdownMenuLabel>
            {BUYER_ROLES.map((item) => (
              <DropdownMenuItem
                key={item.role}
                onSelect={() => {
                  setBuyerRole(item.role)
                  toast.success(`已切换内部岗位：${item.user}（${item.role}）`)
                }}
              >
                <ShieldCheck className="size-4" />
                <span className="flex-1">{item.user} · {item.role}</span>
                {ctx.buyerRole === item.role && <Check className="size-3.5 text-primary" />}
              </DropdownMenuItem>
            ))}
            <DropdownMenuSeparator />
          </>
        )}
        <DropdownMenuItem
          onSelect={() => {
            resetSrmDemoData()
            toast.success('已重置全部SRM演示业务数据至初始状态')
          }}
        >
          <RotateCcw className="size-4" />
          恢复初始演示数据
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

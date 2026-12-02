import { useState } from 'react'
import {
  AlertTriangle,
  ArrowDownRight,
  ArrowUpRight,
  Building2,
  ChevronRight,
  ClipboardCheck,
  FilePlus2,
  FileSpreadsheet,
  type LucideIcon,
  PackageSearch,
  ScrollText,
  ShoppingCart,
  Truck,
  Wallet,
} from 'lucide-react'
import { Link, useNavigate } from 'react-router'
import { PageContainer } from '@/components/common/page-header'
import { StatusBadge } from '@/components/common/status-badge'
import { Card, CardAction, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { useSrmState } from '@/data/srmWorkspace'
import { getSrmStatusTone } from '@/lib/dict'
import { formatMoney, formatNumber } from '@/lib/format'
import { BUYER_ROLES, useSrmPortalContext } from '@/lib/srm-context'
import { cn } from '@/lib/utils'

const weeklyTrend = [
  { label: '11-22', order: 18.4, inbound: 14.2 },
  { label: '11-23', order: 12.6, inbound: 10.8 },
  { label: '11-24', order: 24.5, inbound: 19.6 },
  { label: '11-25', order: 15.8, inbound: 21.0 },
  { label: '11-26', order: 27.2, inbound: 23.4 },
  { label: '11-27', order: 19.5, inbound: 17.8 },
  { label: '11-28', order: 22.8, inbound: 16.5 },
]

const shortcuts: { title: string; icon: LucideIcon; path: string }[] = [
  { title: '新建采购订单', icon: FilePlus2, path: '/purchase/orders/new' },
  { title: '采购订单管理', icon: ShoppingCart, path: '/purchase/orders' },
  { title: '供应商档案', icon: Building2, path: '/supplier/directory' },
  { title: '供货关系与价目', icon: PackageSearch, path: '/product/supply-relations' },
  { title: 'ASN与月台预约', icon: Truck, path: '/fulfillment/asn' },
  { title: '收货实绩核验', icon: ClipboardCheck, path: '/fulfillment/receipts' },
  { title: '采购对账单', icon: FileSpreadsheet, path: '/finance/reconciliation' },
  { title: '发票核验付款', icon: Wallet, path: '/finance/invoices' },
]

function greeting() {
  const h = new Date().getHours()
  if (h < 6) return '凌晨好'
  if (h < 12) return '上午好'
  if (h < 14) return '中午好'
  if (h < 18) return '下午好'
  return '晚上好'
}

export default function BuyerDashboardPage() {
  const srm = useSrmState()
  const ctx = useSrmPortalContext()
  const navigate = useNavigate()
  const roleInfo = BUYER_ROLES.find((r) => r.role === ctx.buyerRole) ?? BUYER_ROLES[0]
  const [{ hello, date }] = useState(() => ({
    hello: greeting(),
    date: new Date().toLocaleDateString('zh-CN', { year: 'numeric', month: 'long', day: 'numeric', weekday: 'long' }),
  }))

  const activeSuppliers = srm.suppliers.filter((s) => s.status === '合格' || s.status === '观察')
  const avgIqcRate = activeSuppliers.length
    ? (activeSuppliers.reduce((s, x) => s + (x.iqcPassRate ?? 98.5), 0) / activeSuppliers.length).toFixed(1)
    : '99.0'
  const totalPoWan = (srm.purchaseOrders.reduce((s, p) => s + p.totalAmountTaxIncl, 0) / 10000).toFixed(1)
  const inTransitAsnCount = srm.asns.filter((a) => a.asnStatus === '已推ERP转通知' || a.asnStatus === '部分实收').length
  const pendingPayableWan = Number(
    (srm.reconStatements.filter((r) => r.status !== '已结清').reduce((s, r) => s + r.netPayableAmount, 0) / 10000).toFixed(1),
  )

  const overtimePos = srm.purchaseOrders.filter((p) => p.isOvertime24h && p.businessStatus === '待供应商确认').length
  const failedTasks = srm.integrationTasks.filter((t) => t.status === '失败待重试').length
  const expiringLicenses = srm.suppliers.filter((s) => s.licenseStatus !== '有效').length

  const statMetrics = [
    {
      key: 'orders',
      title: '本月采购订单总额',
      value: totalPoWan,
      unit: '万元',
      subText: `共 ${formatNumber(srm.purchaseOrders.length)} 单 · 超24h未确认 ${overtimePos} 单`,
      change: 12.5,
      icon: ShoppingCart,
      iconClass: 'bg-accent text-primary',
      path: '/purchase/orders',
    },
    {
      key: 'asn',
      title: '在途ASN发运批次',
      value: formatNumber(inTransitAsnCount),
      unit: '批',
      subText: `累计 ${srm.asns.length} 批 · ${srm.cartonCodes.filter((c) => c.status === '有效').length} 个有效箱码`,
      change: 8.2,
      icon: Truck,
      iconClass: 'bg-emerald-50 text-emerald-600',
      path: '/fulfillment/asn',
    },
    {
      key: 'suppliers',
      title: '活跃合作供方',
      value: formatNumber(activeSuppliers.length),
      unit: '家',
      subText: `平均 IQC 合格率 ${avgIqcRate}%`,
      change: 4.1,
      icon: Building2,
      iconClass: 'bg-amber-50 text-amber-600',
      path: '/supplier/directory',
    },
    {
      key: 'recon',
      title: '待结对账应付净额',
      value: pendingPayableWan.toFixed(1),
      unit: '万元',
      subText: `待复核发票 ${srm.invoices.filter((i) => i.auditStatus === '待财务复核').length} 张`,
      change: -2.4,
      icon: ScrollText,
      iconClass: 'bg-sky-50 text-sky-600',
      path: '/finance/reconciliation',
    },
  ]

  const todoItems = [
    {
      title: '待供应商确认PO（含超24h预警）',
      count: srm.purchaseOrders.filter((p) => p.businessStatus === '待供应商确认').length,
      path: '/purchase/orders',
    },
    {
      title: '待裁决交期变更建议',
      count: srm.deliverySuggestions.filter((d) => d.status === '待采购裁决').length,
      path: '/purchase/followup',
    },
    {
      title: '待审核供方准入与打样',
      count:
        srm.onboardings.filter((o) => o.auditStatus === '待审核').length +
        srm.productOnboardings.filter((p) => p.auditStatus === '待品质审核').length,
      path: '/supplier/directory',
    },
    {
      title: '待审核月台预约/直发签收',
      count: srm.dockAppointments.filter((d) => d.status === '待仓管审核' || d.status === '待采购核验签收').length,
      path: '/fulfillment/asn',
    },
    {
      title: '待复核发票与线下付款',
      count:
        srm.invoices.filter((i) => i.auditStatus === '待财务复核').length +
        srm.payments.filter((p) => p.auditStatus !== '已线下打款标记').length,
      path: '/finance/invoices',
    },
    {
      title: '待重试ERP/金蝶集成任务',
      count: failedTasks,
      path: '/system/integration',
    },
  ]

  const topSuppliers = [...activeSuppliers]
    .sort((a, b) => (b.overallScore ?? 90) - (a.overallScore ?? 90))
    .slice(0, 4)

  return (
    <PageContainer>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-lg font-semibold">
            {hello}，{roleInfo.user}（{roleInfo.role} · {roleInfo.dept}）
          </h1>
          <p className="mt-0.5 text-sm text-muted-foreground">今天是 {date}，以下为强盛SRM采购、履约与业财协同实时工作台</p>
        </div>
        <div className="flex items-center gap-2">
          <ButtonOutlineLink label="查看接口监控" to="/system/integration" />
        </div>
      </div>

      {(overtimePos > 0 || failedTasks > 0 || expiringLicenses > 0) && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-amber-200 bg-amber-50/80 px-4 py-2.5 text-xs text-amber-900">
          <div className="flex items-center gap-2">
            <AlertTriangle className="size-4 shrink-0 text-amber-600" />
            <span>
              协同异常提示：当前有 <strong>{overtimePos}</strong> 笔超24h未接单PO、
              <strong>{failedTasks}</strong> 个ERP/金蝶接口待补偿任务、
              <strong>{expiringLicenses}</strong> 家供方资质临期/过期预警。
            </span>
          </div>
          <Link to="/system/integration" className="font-medium text-primary hover:underline">
            立即处置 →
          </Link>
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {statMetrics.map((m) => {
          const Icon = m.icon
          const up = m.change >= 0
          return (
            <Card
              key={m.key}
              size="sm"
              className="cursor-pointer gap-0 px-4 py-4 transition-all hover:ring-1 hover:ring-primary/40"
              onClick={() => navigate(m.path)}
            >
              <div className="flex items-start justify-between">
                <div>
                  <div className="text-sm text-muted-foreground">{m.title}</div>
                  <div className="mt-2 flex items-baseline gap-1">
                    <span className="text-2xl font-semibold tabular-nums">{m.value}</span>
                    <span className="text-xs text-muted-foreground">{m.unit}</span>
                  </div>
                </div>
                <div className={cn('flex size-10 items-center justify-center rounded-lg', m.iconClass)}>
                  <Icon className="size-5" />
                </div>
              </div>
              <div className="mt-3 flex items-center justify-between gap-2 border-t pt-3 text-xs text-muted-foreground">
                <span className="truncate">{m.subText}</span>
                <span className={cn('flex shrink-0 items-center font-medium', up ? 'text-emerald-600' : 'text-red-600')}>
                  {up ? <ArrowUpRight className="size-3.5" /> : <ArrowDownRight className="size-3.5" />}
                  {Math.abs(m.change)}%
                </span>
              </div>
            </Card>
          )
        })}
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>近 7 日采购与入库金额趋势</CardTitle>
            <CardAction>
              <Legend />
            </CardAction>
          </CardHeader>
          <CardContent>
            <TrendChart />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>待处理事项</CardTitle>
          </CardHeader>
          <CardContent className="space-y-1">
            {todoItems.map((t) => (
              <Link
                key={t.title}
                to={t.path}
                className="flex items-center justify-between rounded-md px-2 py-2 text-sm transition-colors hover:bg-muted"
              >
                <span className="truncate pr-2">{t.title}</span>
                <span className="flex shrink-0 items-center gap-1">
                  <span
                    className={cn(
                      'min-w-6 rounded px-1.5 text-center font-medium tabular-nums',
                      t.count > 0 ? 'bg-primary/10 text-primary' : 'bg-muted text-muted-foreground',
                    )}
                  >
                    {t.count}
                  </span>
                  <ChevronRight className="size-3.5 text-muted-foreground" />
                </span>
              </Link>
            ))}
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <div className="space-y-4 lg:col-span-2">
          <Card>
            <CardHeader>
              <CardTitle>常用功能</CardTitle>
            </CardHeader>
            <CardContent>
              <Shortcuts />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>核心供方绩效与准时交付看板</CardTitle>
              <CardAction>
                <Link to="/supplier/performance" className="text-xs text-primary hover:underline">
                  查看绩效考评 →
                </Link>
              </CardAction>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {topSuppliers.map((sup) => (
                  <div key={sup.supCode} className="flex items-center justify-between rounded-md border px-3 py-2.5 text-xs">
                    <div className="min-w-0 pr-2">
                      <div className="truncate font-medium text-foreground">{sup.shortName}</div>
                      <div className="mt-0.5 text-muted-foreground">
                        IQC {sup.iqcPassRate ?? 99}% · 准交 {sup.onTimeDeliveryRate ?? 96}%
                      </div>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      <span className="font-semibold text-primary tabular-nums">{sup.overallScore ?? 92}分</span>
                      <StatusBadge tone={getSrmStatusTone(sup.status)}>{sup.supplierLevel ?? sup.status}</StatusBadge>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>最近协同动态</CardTitle>
            <CardAction>
              <span className="text-xs text-muted-foreground">近 {Math.min(6, srm.auditLogs.length)} 条</span>
            </CardAction>
          </CardHeader>
          <CardContent>
            <ol className="relative space-y-3.5 border-l border-dashed pl-4">
              {srm.auditLogs.slice(0, 6).map((a) => (
                <li key={a.id} className="relative text-sm">
                  <span className="absolute top-1.5 -left-[20.5px] size-2 rounded-full border-2 border-card bg-primary ring-2 ring-primary/20" />
                  <p className="leading-5">
                    <span className="font-medium">{a.actor}</span> {a.action}{' '}
                    <span className="font-mono text-xs text-primary">{a.target}</span>
                  </p>
                  <p className="text-xs text-muted-foreground">{a.time} · {a.channel}</p>
                </li>
              ))}
            </ol>
            <div className="mt-4 border-t pt-3 text-xs text-muted-foreground">
              待结算对账净额合计：<span className="font-medium text-foreground">{formatMoney(pendingPayableWan * 10000)}</span>
            </div>
          </CardContent>
        </Card>
      </div>
    </PageContainer>
  )
}

function ButtonOutlineLink({ label, to }: { label: string; to: string }) {
  return (
    <Link
      to={to}
      className="inline-flex h-8 items-center rounded-md border bg-card px-3 text-xs font-medium text-foreground transition-colors hover:bg-muted"
    >
      {label}
    </Link>
  )
}

function Legend() {
  return (
    <div className="flex items-center gap-4 text-xs text-muted-foreground">
      <span className="flex items-center gap-1.5">
        <span className="size-2.5 rounded-sm bg-chart-1" />
        采购订单金额
      </span>
      <span className="flex items-center gap-1.5">
        <span className="size-2.5 rounded-sm bg-chart-2" />
        合格入库金额
      </span>
      <span>单位：万元</span>
    </div>
  )
}

function TrendChart() {
  const max = 30
  const ticks = [30, 20, 10, 0]
  return (
    <div className="flex h-60 gap-2">
      <div className="flex flex-col justify-between pb-6 text-right text-xs text-muted-foreground tabular-nums">
        {ticks.map((t) => (
          <span key={t} className="-translate-y-1/2 first:translate-y-0 last:translate-y-0">
            {t}
          </span>
        ))}
      </div>
      <div className="relative flex flex-1 flex-col">
        <div className="absolute inset-x-0 top-0 bottom-6 flex flex-col justify-between">
          {ticks.map((t) => (
            <div key={t} className="border-t border-dashed border-border" />
          ))}
        </div>
        <div className="relative flex flex-1 items-end justify-around">
          {weeklyTrend.map((p) => (
            <Tooltip key={p.label}>
              <TooltipTrigger asChild>
                <div className="flex h-full w-14 items-end justify-center gap-1 rounded-t-md hover:bg-muted/60">
                  <div className="w-4 rounded-t-sm bg-chart-1" style={{ height: `${(p.order / max) * 100}%` }} />
                  <div className="w-4 rounded-t-sm bg-chart-2" style={{ height: `${(p.inbound / max) * 100}%` }} />
                </div>
              </TooltipTrigger>
              <TooltipContent>
                <div className="font-medium">{p.label}</div>
                <div>采购订单：{p.order} 万元</div>
                <div>合格入库：{p.inbound} 万元</div>
              </TooltipContent>
            </Tooltip>
          ))}
        </div>
        <div className="flex h-6 items-end justify-around text-xs text-muted-foreground">
          {weeklyTrend.map((p) => (
            <span key={p.label} className="w-14 text-center">
              {p.label}
            </span>
          ))}
        </div>
      </div>
    </div>
  )
}

function Shortcuts() {
  const navigate = useNavigate()
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
      {shortcuts.map((s) => (
        <button
          key={s.title}
          type="button"
          onClick={() => navigate(s.path)}
          className="group flex items-center gap-3 rounded-lg border px-3 py-3 text-left text-sm transition-colors hover:border-primary/40 hover:bg-primary/5"
        >
          <span className="flex size-8 items-center justify-center rounded-md bg-muted text-muted-foreground transition-colors group-hover:bg-primary group-hover:text-primary-foreground">
            <s.icon className="size-4" />
          </span>
          <span className="truncate">{s.title}</span>
        </button>
      ))}
    </div>
  )
}

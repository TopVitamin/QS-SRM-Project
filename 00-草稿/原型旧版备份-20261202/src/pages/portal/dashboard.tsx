import { useState } from 'react'
import {
  AlertTriangle,
  ArrowUpRight,
  Award,
  CalendarClock,
  ChevronRight,
  ClipboardCheck,
  FileSpreadsheet,
  type LucideIcon,
  PackageSearch,
  QrCode,
  ShieldCheck,
  ShoppingCart,
  Smartphone,
  Truck,
} from 'lucide-react'
import { Link, useNavigate } from 'react-router'
import { PageContainer } from '@/components/common/page-header'
import { StatusBadge } from '@/components/common/status-badge'
import { Button } from '@/components/ui/button'
import { Card, CardAction, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { useSrmState } from '@/data/srmWorkspace'
import { getSrmStatusTone } from '@/lib/dict'
import { formatMoney, formatNumber } from '@/lib/format'
import { setH5Open, useSrmPortalContext } from '@/lib/srm-context'
import { cn } from '@/lib/utils'

const weeklyShipTrend = [
  { label: '11-22', ship: 12, settle: 9.5 },
  { label: '11-23', ship: 8, settle: 7.2 },
  { label: '11-24', ship: 16, settle: 14.0 },
  { label: '11-25', ship: 11, settle: 12.6 },
  { label: '11-26', ship: 19, settle: 16.4 },
  { label: '11-27', ship: 14, settle: 13.8 },
  { label: '11-28', ship: 15, settle: 11.2 },
]

const shortcuts: { title: string; icon: LucideIcon; path: string }[] = [
  { title: '订单确认履约', icon: ShoppingCart, path: '/portal/orders' },
  { title: 'ASN发运打码', icon: Truck, path: '/portal/asn' },
  { title: '月台预约ETA', icon: CalendarClock, path: '/portal/appointments' },
  { title: '退供确认整改', icon: ClipboardCheck, path: '/portal/returns' },
  { title: '打样任务报价', icon: PackageSearch, path: '/portal/sampling' },
  { title: '供货与协议价', icon: QrCode, path: '/portal/supply' },
  { title: '对账开票收款', icon: FileSpreadsheet, path: '/portal/reconciliation' },
  { title: '企业资料证照', icon: ShieldCheck, path: '/portal/profile' },
]

function greeting() {
  const h = new Date().getHours()
  if (h < 6) return '凌晨好'
  if (h < 12) return '上午好'
  if (h < 14) return '中午好'
  if (h < 18) return '下午好'
  return '晚上好'
}

export default function PortalDashboardPage() {
  const srm = useSrmState()
  const ctx = useSrmPortalContext()
  const navigate = useNavigate()
  const [{ hello, date }] = useState(() => ({
    hello: greeting(),
    date: new Date().toLocaleDateString('zh-CN', { year: 'numeric', month: 'long', day: 'numeric', weekday: 'long' }),
  }))

  const sup = srm.suppliers.find((s) => s.supCode === ctx.currentSupCode) ?? srm.suppliers[0]
  const myPos = srm.purchaseOrders.filter((p) => p.supCode === sup.supCode)
  const myAsns = srm.asns.filter((a) => a.supCode === sup.supCode)
  const myCartons = srm.cartonCodes.filter((c) => c.supCode === sup.supCode && c.status === '有效')
  const myRecons = srm.reconStatements.filter((r) => r.supCode === sup.supCode)
  const myReturns = srm.erpInouts.filter((d) => d.supCode === sup.supCode && d.docType === 'CTCK')
  const myLogs = srm.auditLogs.filter(
    (l) => l.detail.includes(sup.supCode) || l.actor.includes(sup.contactName) || l.channel !== '采购PC工作台',
  )

  const pendingPoCount = myPos.filter((p) => p.businessStatus === '待供应商确认').length
  const totalPushable = myPos.reduce((s, p) => s + p.lines.reduce((ls, l) => ls + l.erpPushableQty, 0), 0)
  const pendingReconSum = myRecons.filter((r) => r.status !== '已结清').reduce((s, r) => s + r.netPayableAmount, 0)

  const statMetrics = [
    {
      key: 'po',
      title: '待确认采购订单',
      value: formatNumber(pendingPoCount),
      unit: '单',
      sub: `共 ${myPos.length} 笔订单 · 剩余可发 ${formatNumber(totalPushable)} 件`,
      icon: ShoppingCart,
      iconClass: 'bg-accent text-primary',
      path: '/portal/orders',
    },
    {
      key: 'asn',
      title: '累计ASN发运批次',
      value: formatNumber(myAsns.length),
      unit: '批',
      sub: `在途 ${myAsns.filter((a) => a.asnStatus === '已推ERP转通知').length} 批 · ${myCartons.length} 枚箱码`,
      icon: Truck,
      iconClass: 'bg-emerald-50 text-emerald-600',
      path: '/portal/asn',
    },
    {
      key: 'score',
      title: '本司供方绩效评分',
      value: (sup.overallScore ?? 92).toFixed(1),
      unit: '分',
      sub: `IQC良率 ${sup.iqcPassRate ?? 98.5}% · 准交率 ${sup.onTimeDeliveryRate ?? 96}%`,
      icon: Award,
      iconClass: 'bg-amber-50 text-amber-600',
      path: '/portal/profile',
    },
    {
      key: 'recon',
      title: '待结算对账净额',
      value: formatMoney(pendingReconSum),
      unit: '',
      sub: `含 ${myRecons.filter((r) => r.status === '待供应商确认').length} 张待确认 · ${myRecons.filter((r) => r.status === '已确认待开票').length} 张待开票`,
      icon: FileSpreadsheet,
      iconClass: 'bg-sky-50 text-sky-600',
      path: '/portal/reconciliation',
    },
  ]

  const todoItems = [
    { title: '待接单确认采购订单', count: pendingPoCount, path: '/portal/orders' },
    {
      title: '待预约月台/上传直发签收单',
      count: srm.dockAppointments.filter((d) => d.supCode === sup.supCode && d.status !== '已批准月台' && d.status !== '已核验入代工仓').length,
      path: '/portal/appointments',
    },
    {
      title: '待确认退供与补录快递单',
      count: myReturns.filter((r) => r.returnConfirmStatus === '待供应商确认').length,
      path: '/portal/returns',
    },
    {
      title: '待确认采购对账单',
      count: myRecons.filter((r) => r.status === '待供应商确认').length,
      path: '/portal/reconciliation',
    },
    {
      title: '已确认待登记发票账单',
      count: myRecons.filter((r) => r.status === '已确认待开票').length,
      path: '/portal/reconciliation',
    },
  ]

  return (
    <PageContainer>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-lg font-semibold">
              {hello}，{sup.name}
            </h1>
            <StatusBadge tone={getSrmStatusTone(sup.status)}>{sup.supplierLevel ?? sup.status}</StatusBadge>
            <StatusBadge tone={getSrmStatusTone(sup.licenseStatus)}>证照：{sup.licenseStatus}</StatusBadge>
          </div>
          <p className="mt-0.5 text-sm text-muted-foreground">
            今天是 {date} · 行级隔离租户：<span className="font-mono font-medium text-foreground">{sup.supCode}</span> · 默认账期：{sup.paymentTerm ?? '月结30天'} · 采购对接：{sup.buyerOwner ?? '张伟'}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" onClick={() => setH5Open(true)}>
            <Smartphone />
            打开独立H5预览
          </Button>
          <Button onClick={() => navigate('/portal/orders')}>前往接单履约</Button>
        </div>
      </div>

      {(sup.status === '暂停合作' || sup.licenseStatus !== '有效') && (
        <div className="flex items-center gap-2 rounded-lg border border-amber-200 bg-amber-50 px-4 py-2.5 text-sm text-amber-800">
          <AlertTriangle className="size-4 shrink-0" />
          <span>
            合作品质提示：当前供方状态「{sup.status}」，证照「{sup.licenseStatus}」。系统已启用异常断新单保护，但不影响现有在途PO发运与正常对账回款。
          </span>
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {statMetrics.map((m) => {
          const Icon = m.icon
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
                    {m.unit && <span className="text-xs text-muted-foreground">{m.unit}</span>}
                  </div>
                </div>
                <div className={cn('flex size-10 items-center justify-center rounded-lg', m.iconClass)}>
                  <Icon className="size-5" />
                </div>
              </div>
              <div className="mt-3 flex items-center gap-1 border-t pt-3 text-xs text-muted-foreground">
                <ArrowUpRight className="size-3.5 shrink-0 text-emerald-600" />
                <span className="truncate">{m.sub}</span>
              </div>
            </Card>
          )
        })}
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>近 7 日履约发运与对账趋势</CardTitle>
            <CardAction>
              <div className="flex items-center gap-4 text-xs text-muted-foreground">
                <span className="flex items-center gap-1.5">
                  <span className="size-2.5 rounded-sm bg-chart-1" />
                  发运批次
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="size-2.5 rounded-sm bg-chart-2" />
                  结算金额(万元)
                </span>
              </div>
            </CardAction>
          </CardHeader>
          <CardContent>
            <PortalTrendChart />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>待办协同事项</CardTitle>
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
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>常用功能</CardTitle>
          </CardHeader>
          <CardContent>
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
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>本司协同日志</CardTitle>
          </CardHeader>
          <CardContent>
            <ol className="relative space-y-3.5 border-l border-dashed pl-4">
              {myLogs.slice(0, 5).map((a) => (
                <li key={a.id} className="relative text-sm">
                  <span className="absolute top-1.5 -left-[20.5px] size-2 rounded-full border-2 border-card bg-primary ring-2 ring-primary/20" />
                  <p className="leading-5">
                    <span className="font-medium">{a.actor}</span> {a.action}{' '}
                    <span className="font-mono text-xs text-primary">{a.target}</span>
                  </p>
                  <p className="text-xs text-muted-foreground">{a.time}</p>
                </li>
              ))}
            </ol>
          </CardContent>
        </Card>
      </div>
    </PageContainer>
  )
}

function PortalTrendChart() {
  const max = 20
  const ticks = [20, 15, 10, 5, 0]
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
          {weeklyShipTrend.map((p) => (
            <Tooltip key={p.label}>
              <TooltipTrigger asChild>
                <div className="flex h-full w-14 items-end justify-center gap-1 rounded-t-md hover:bg-muted/60">
                  <div className="w-4 rounded-t-sm bg-chart-1" style={{ height: `${(p.ship / max) * 100}%` }} />
                  <div className="w-4 rounded-t-sm bg-chart-2" style={{ height: `${(p.settle / max) * 100}%` }} />
                </div>
              </TooltipTrigger>
              <TooltipContent>
                <div className="font-medium">{p.label}</div>
                <div>发运：{p.ship} 批</div>
                <div>结算：{p.settle} 万元</div>
              </TooltipContent>
            </Tooltip>
          ))}
        </div>
        <div className="flex h-6 items-end justify-around text-xs text-muted-foreground">
          {weeklyShipTrend.map((p) => (
            <span key={p.label} className="w-14 text-center">
              {p.label}
            </span>
          ))}
        </div>
      </div>
    </div>
  )
}

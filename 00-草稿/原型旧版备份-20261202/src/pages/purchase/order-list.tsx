import { useMemo, useState } from 'react'
import { AlertTriangle, Clock, Download, FileCheck2, Plus, Wallet } from 'lucide-react'
import { Link, useNavigate } from 'react-router'
import { toast } from 'sonner'
import { ConfirmDialog } from '@/components/common/confirm-dialog'
import { type Column, DataTable, TableCard } from '@/components/common/data-table'
import { FormDialog, FormField } from '@/components/common/form-dialog'
import { type MetricItem, MetricStrip } from '@/components/common/metric-strip'
import { OptionSelect } from '@/components/common/option-select'
import { PageContainer, PageHeader } from '@/components/common/page-header'
import { SearchField, SearchPanel } from '@/components/common/search-panel'
import { StatusBadge } from '@/components/common/status-badge'
import { TablePagination } from '@/components/common/table-pagination'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Textarea } from '@/components/ui/textarea'
import {
  closePoRemainingBalanceAction,
  confirmPurchaseOrderAction,
  type PurchaseOrderRecord,
  useSrmState,
} from '@/data/srmWorkspace'
import { useLocalTable } from '@/hooks/use-local-table'
import { ALL, getSrmStatusTone, stringsToOptions } from '@/lib/dict'
import { formatMoney, formatNumber } from '@/lib/format'
import { getActiveBuyerActor } from '@/lib/srm-context'
import { cn } from '@/lib/utils'

interface OrderQuery {
  keyword: string
  supCode: string
  status: string
  destType: string
  buyerDept: string
  erpSyncStatus: string
}

type StatusTab = 'ALL' | '待供应商确认' | '交期协商中' | '已确认履约中' | '部分收货' | '已关闭'

const initialQuery: OrderQuery = {
  keyword: '',
  supCode: ALL,
  status: ALL,
  destType: ALL,
  buyerDept: ALL,
  erpSyncStatus: ALL,
}

const statusOptions = stringsToOptions([
  '待供应商确认',
  '交期协商中',
  '已确认履约中',
  '部分收货',
  '全部收货',
  '已关闭',
  '已拒绝',
])
const destTypeOptions = stringsToOptions(['自营仓', '三方仓', '直送代工厂'])
const erpSyncOptions = stringsToOptions(['未推送', '已同步CGDD', '待同步', '同步异常'])

function sumOrderQty(o: PurchaseOrderRecord) {
  let ordered = 0
  let inTransit = 0
  let received = 0
  let pushable = 0
  for (const l of o.lines) {
    ordered += l.qty
    inTransit += l.srmInTransitAsnQty
    received += l.erpReceivedQty
    pushable += l.erpPushableQty
  }
  return { ordered, inTransit, received, pushable }
}

function filterOrder(o: PurchaseOrderRecord, q: OrderQuery) {
  const kw = q.keyword.trim().toLowerCase()
  const lineMatch = o.lines.some(
    (l) => l.spName.toLowerCase().includes(kw) || l.spCode.toLowerCase().includes(kw),
  )
  return (
    (!kw ||
      o.poNo.toLowerCase().includes(kw) ||
      (o.erpCgddNo ?? '').toLowerCase().includes(kw) ||
      o.supName.toLowerCase().includes(kw) ||
      lineMatch) &&
    (q.supCode === ALL || o.supCode === q.supCode) &&
    (q.status === ALL || o.businessStatus === q.status) &&
    (q.destType === ALL || o.destType === q.destType) &&
    (q.buyerDept === ALL || (o.buyerDept ?? '供应链采购部') === q.buyerDept) &&
    (q.erpSyncStatus === ALL || o.erpSyncStatus === q.erpSyncStatus)
  )
}

export default function PurchaseOrderListPage() {
  const srm = useSrmState()
  const navigate = useNavigate()
  const actor = getActiveBuyerActor()

  const [activeTab, setActiveTab] = useState<StatusTab>('ALL')
  const [overtimeOnly, setOvertimeOnly] = useState(false)
  const [proxyPo, setProxyPo] = useState<PurchaseOrderRecord>()
  const [proxyBasis, setProxyBasis] = useState('')
  const [closePo, setClosePo] = useState<PurchaseOrderRecord>()

  const tabScopedOrders = useMemo(() => {
    return srm.purchaseOrders.filter((o) => {
      if (overtimeOnly && !o.isOvertime24h) return false
      if (activeTab !== 'ALL' && o.businessStatus !== activeTab) return false
      return true
    })
  }, [srm.purchaseOrders, activeTab, overtimeOnly])

  const table = useLocalTable(tabScopedOrders, initialQuery, filterOrder)
  const { draft, updateDraft } = table

  const supOptions = useMemo(
    () => srm.suppliers.map((s) => ({ label: `${s.supCode} ${s.shortName}`, value: s.supCode })),
    [srm.suppliers],
  )

  const deptOptions = useMemo(() => {
    const depts = Array.from(new Set(srm.purchaseOrders.map((o) => o.buyerDept || '供应链采购部')))
    return stringsToOptions(depts)
  }, [srm.purchaseOrders])

  const counts = useMemo(() => {
    const orders = srm.purchaseOrders
    const pendingConfirm = orders.filter((o) => o.businessStatus === '待供应商确认').length
    const overtime24h = orders.filter((o) => o.isOvertime24h).length
    const negotiating = orders.filter((o) => o.businessStatus === '交期协商中').length
    const inFulfillment = orders.filter((o) => o.businessStatus === '已确认履约中').length
    const partialReceived = orders.filter((o) => o.businessStatus === '部分收货').length
    const closed = orders.filter((o) => o.businessStatus === '已关闭').length
    const totalTaxIncl = orders.reduce((s, o) => s + o.totalAmountTaxIncl, 0)
    const totalExclTax = orders.reduce(
      (s, o) => s + (o.totalAmountExclTax ?? Number((o.totalAmountTaxIncl / (1 + (o.taxRate ?? 13) / 100)).toFixed(2))),
      0,
    )
    return {
      all: orders.length,
      pendingConfirm,
      overtime24h,
      negotiating,
      inFulfillment,
      partialReceived,
      activeFulfillment: inFulfillment + partialReceived,
      closed,
      totalTaxIncl,
      totalExclTax,
    }
  }, [srm.purchaseOrders])

  const metrics: MetricItem[] = [
    {
      key: 'pending',
      label: '待确认PO',
      value: formatNumber(counts.pendingConfirm),
      unit: '单',
      hint: '点击筛选待供应商确认订单',
      icon: Clock,
      tone: 'warning',
      active: activeTab === '待供应商确认' && !overtimeOnly,
      onClick: () => {
        setOvertimeOnly(false)
        setActiveTab((prev) => (prev === '待供应商确认' ? 'ALL' : '待供应商确认'))
      },
    },
    {
      key: 'overtime',
      label: '超24h未确认预警',
      value: formatNumber(counts.overtime24h),
      unit: '单',
      hint: '超时严禁默认同意，须跟催或代录',
      icon: AlertTriangle,
      tone: counts.overtime24h > 0 ? 'danger' : 'default',
      active: overtimeOnly,
      onClick: () => {
        setActiveTab('ALL')
        setOvertimeOnly((v) => !v)
      },
    },
    {
      key: 'fulfilling',
      label: '履约中订单',
      value: formatNumber(counts.activeFulfillment),
      unit: '单',
      hint: `已确认 ${counts.inFulfillment} 单 · 部分收货 ${counts.partialReceived} 单`,
      icon: FileCheck2,
      tone: 'primary',
      active: activeTab === '已确认履约中' && !overtimeOnly,
      onClick: () => {
        setOvertimeOnly(false)
        setActiveTab((prev) => (prev === '已确认履约中' ? 'ALL' : '已确认履约中'))
      },
    },
    {
      key: 'amount',
      label: '本月采购总额（含税）',
      value: formatMoney(counts.totalTaxIncl),
      hint: `共 ${counts.all} 单 · 不含税 ${formatMoney(counts.totalExclTax)}`,
      icon: Wallet,
      tone: 'success',
    },
  ]

  const exportCsv = () => {
    const headers = [
      'PO单号',
      'ERP CGDD号',
      '下单时间',
      '供应商编码',
      '供应商名称',
      '主商品',
      '明细行数',
      '订购总量',
      '在途ASN',
      '已实收',
      '税率(%)',
      '价税合计(元)',
      '履约流向',
      '收货仓',
      '状态',
    ]
    const rows = tabScopedOrders
      .filter((o) => filterOrder(o, table.draft))
      .map((o) => {
        const q = sumOrderQty(o)
        return [
          o.poNo,
          o.erpCgddNo ?? '待确认',
          o.publishedAt,
          o.supCode,
          o.supName,
          o.lines[0]?.spName ?? '',
          o.lines.length,
          q.ordered,
          q.inTransit,
          q.received,
          o.taxRate ?? o.lines[0]?.taxRate ?? 13,
          o.totalAmountTaxIncl.toFixed(2),
          o.destType,
          o.destName,
          o.businessStatus,
        ]
      })
    const csv = '\uFEFF' + [headers, ...rows].map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(',')).join('\n')
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `采购订单台账_${new Date().toISOString().slice(0, 10)}.csv`
    a.click()
    URL.revokeObjectURL(url)
    toast.success(`已导出 ${rows.length} 条采购订单台账`)
  }

  const columns: Column<PurchaseOrderRecord>[] = [
    {
      key: 'poNo',
      title: 'PO / CGDD / 下单',
      width: 136,
      render: (o) => (
        <div className="max-w-[112px]">
          <div className="flex items-center gap-1 whitespace-nowrap">
            <Link to={`/purchase/orders/${o.poNo}`} className="font-mono text-[13px] font-medium text-primary hover:underline">
              {o.poNo}
            </Link>
            {o.isOvertime24h && (
              <span className="rounded bg-red-50 px-1 py-px text-[10px] font-medium text-red-700 ring-1 ring-red-600/20">
                超24h
              </span>
            )}
            {o.isProxyAction && (
              <span className="rounded bg-slate-100 px-1 py-px text-[10px] text-slate-600 ring-1 ring-slate-500/15">
                代录
              </span>
            )}
          </div>
          <div className="truncate font-mono text-[11px] text-muted-foreground tabular-nums">
            {o.erpCgddNo ? o.erpCgddNo.replace('CGDD-', 'CG-') : '待推CGDD'} · {o.publishedAt.slice(5, 16)}
          </div>
        </div>
      ),
    },
    {
      key: 'supName',
      title: '供应商 / 采购员',
      width: 129,
      render: (o) => (
        <div className="max-w-[105px]">
          <div className="truncate text-[13px] font-medium text-foreground" title={`${o.supCode} ${o.supName}`}>
            {o.supName}
          </div>
          <div className="truncate text-[11px] text-muted-foreground">
            {o.supCode} · {o.buyerName ?? '采购员'}
          </div>
        </div>
      ),
    },
    {
      key: 'spName',
      title: '主商品及行数',
      width: 144,
      render: (o) => {
        const first = o.lines[0]
        const rate = o.taxRate ?? first?.taxRate ?? 13
        return (
          <div className="max-w-[120px]">
            <div className="flex items-center gap-1">
              <span className="min-w-0 flex-1 truncate text-[13px]" title={first?.spName}>
                {first?.spName ?? '-'}
              </span>
              {o.lines.length > 1 && (
                <span className="shrink-0 rounded bg-muted px-1 py-px text-[10px] font-medium text-muted-foreground tabular-nums">
                  {o.lines.length}行
                </span>
              )}
            </div>
            <div className="truncate font-mono text-[11px] text-muted-foreground">
              {first?.spCode ?? '-'} · 税{rate}%
            </div>
          </div>
        )
      },
    },
    {
      key: 'progress',
      title: '订 / 途 / 收进度',
      width: 126,
      render: (o) => {
        const q = sumOrderQty(o)
        const pct = q.ordered > 0 ? Math.min(100, Math.round((q.received / q.ordered) * 100)) : 0
        return (
          <div className="max-w-[102px] space-y-1">
            <div className="truncate text-[11px] tabular-nums">
              订<strong className="font-medium">{formatNumber(q.ordered)}</strong>
              <span className="mx-0.5 text-muted-foreground">/</span>
              途<span className={cn(q.inTransit > 0 ? 'font-medium text-primary' : 'text-muted-foreground')}>{formatNumber(q.inTransit)}</span>
              <span className="mx-0.5 text-muted-foreground">/</span>
              收<span className={cn(q.received > 0 ? 'font-medium text-emerald-700' : 'text-muted-foreground')}>{formatNumber(q.received)}</span>
            </div>
            <div className="h-1 w-full overflow-hidden rounded-full bg-muted">
              <div className="h-full rounded-full bg-emerald-600 transition-all" style={{ width: `${pct}%` }} />
            </div>
          </div>
        )
      },
    },
    {
      key: 'totalAmountTaxIncl',
      title: '价税合计',
      align: 'right',
      width: 98,
      render: (o) => <span className="text-[13px] font-medium tabular-nums whitespace-nowrap">{formatMoney(o.totalAmountTaxIncl)}</span>,
    },
    {
      key: 'destType',
      title: '履约流向',
      width: 98,
      render: (o) => (
        <div className="max-w-[74px]">
          <div className="truncate text-xs font-medium text-foreground">{o.destType}</div>
          <div className="truncate text-[11px] text-muted-foreground" title={o.destName}>
            {o.destName}
          </div>
        </div>
      ),
    },
    {
      key: 'businessStatus',
      title: '状态',
      width: 102,
      render: (o) => <StatusBadge tone={getSrmStatusTone(o.businessStatus)}>{o.businessStatus}</StatusBadge>,
    },
    {
      key: 'actions',
      title: '操作',
      width: 96,
      fixedRight: true,
      render: (o) => {
        const q = sumOrderQty(o)
        return (
          <div className="flex items-center gap-2 whitespace-nowrap">
            <Button variant="link" size="xs" className="px-0" onClick={() => navigate(`/purchase/orders/${o.poNo}`)}>
              查看
            </Button>
            {o.businessStatus === '待供应商确认' && (
              <Button
                variant="link"
                size="xs"
                className="px-0"
                onClick={() => {
                  setProxyPo(o)
                  setProxyBasis('')
                }}
              >
                代录
              </Button>
            )}
            {!o.closedLocked && q.pushable > 0 && o.businessStatus !== '已拒绝' && (
              <Button variant="link" size="xs" className="px-0 text-destructive" onClick={() => setClosePo(o)}>
                关单
              </Button>
            )}
          </div>
        )
      },
    },
  ]

  return (
    <PageContainer>
      <PageHeader
        title="采购订单管理"
        description="SRM建单经三前置硬拦截发布，供应商确认接单后幂等推送ERP生成CGDD并固化含税协议价快照"
        actions={
          <>
            <Button variant="outline" onClick={exportCsv}>
              <Download /> 导出台账
            </Button>
            <Button onClick={() => navigate('/purchase/orders/new')}>
              <Plus /> 新建采购订单
            </Button>
          </>
        }
      />

      <MetricStrip items={metrics} />

      <SearchPanel
        collapsible
        visibleCount={4}
        onSearch={table.search}
        onReset={() => {
          setOvertimeOnly(false)
          setActiveTab('ALL')
          table.reset()
        }}
      >
        <SearchField label="单据编号 / CGDD / 商品">
          <Input
            value={draft.keyword}
            onChange={(e) => updateDraft({ keyword: e.target.value })}
            placeholder="输入PO号、CGDD号或商品名称"
          />
        </SearchField>
        <SearchField label="供应商">
          <OptionSelect value={draft.supCode} onChange={(v) => updateDraft({ supCode: v })} options={supOptions} withAll />
        </SearchField>
        <SearchField label="履约流向">
          <OptionSelect value={draft.destType} onChange={(v) => updateDraft({ destType: v })} options={destTypeOptions} withAll />
        </SearchField>
        <SearchField label="单据状态">
          <OptionSelect value={draft.status} onChange={(v) => updateDraft({ status: v })} options={statusOptions} withAll />
        </SearchField>
        <SearchField label="采购部门">
          <OptionSelect value={draft.buyerDept} onChange={(v) => updateDraft({ buyerDept: v })} options={deptOptions} withAll />
        </SearchField>
        <SearchField label="ERP同步状态">
          <OptionSelect value={draft.erpSyncStatus} onChange={(v) => updateDraft({ erpSyncStatus: v })} options={erpSyncOptions} withAll />
        </SearchField>
      </SearchPanel>

      <TableCard
        toolbar={
          <div className="flex flex-wrap items-center justify-between gap-2">
            <Tabs
              value={activeTab}
              onValueChange={(v) => {
                setOvertimeOnly(false)
                setActiveTab(v as StatusTab)
              }}
            >
              <TabsList variant="line">
                <TabsTrigger value="ALL">全部（{counts.all}）</TabsTrigger>
                <TabsTrigger value="待供应商确认">待确认（{counts.pendingConfirm}）</TabsTrigger>
                <TabsTrigger value="交期协商中">交期协商中（{counts.negotiating}）</TabsTrigger>
                <TabsTrigger value="已确认履约中">履约中（{counts.inFulfillment}）</TabsTrigger>
                <TabsTrigger value="部分收货">部分收货（{counts.partialReceived}）</TabsTrigger>
                <TabsTrigger value="已关闭">已关闭（{counts.closed}）</TabsTrigger>
              </TabsList>
            </Tabs>
            {overtimeOnly && (
              <div className="flex items-center gap-2 text-xs text-red-700">
                <span>当前仅显示超24h未确认预警单据</span>
                <Button variant="ghost" size="xs" className="h-6 px-1.5 text-xs" onClick={() => setOvertimeOnly(false)}>
                  清除筛选
                </Button>
              </div>
            )}
          </div>
        }
        footer={<TablePagination {...table.pagination} />}
      >
        <DataTable columns={columns} data={table.pageData} rowKey={(o) => o.poNo} indexOffset={table.indexOffset} />
      </TableCard>

      <FormDialog
        open={Boolean(proxyPo)}
        onOpenChange={(o) => !o && setProxyPo(undefined)}
        title={`采购代录确认接单 · ${proxyPo?.poNo ?? ''}`}
        description="紧急场景代供应商确认接单并同步ERP生成CGDD，须留存明确沟通凭据与代录依据"
        onSubmit={() => {
          if (!proxyPo) return
          const res = confirmPurchaseOrderAction({
            poNo: proxyPo.poNo,
            actor,
            channel: '采购代录',
            proxyBasis,
          })
          if (res.ok) {
            toast.success(res.message)
            setProxyPo(undefined)
          } else toast.error(res.message)
        }}
      >
        <FormField label="代录凭据与沟通依据" required>
          <Textarea
            value={proxyBasis}
            onChange={(e) => setProxyBasis(e.target.value)}
            rows={3}
            placeholder="如：已与供应商厂长微信语音及邮件确认交期与单价，附会议纪要号"
          />
        </FormField>
      </FormDialog>

      <ConfirmDialog
        open={Boolean(closePo)}
        onOpenChange={(o) => !o && setClosePo(undefined)}
        title={`确认关闭 ${closePo?.poNo ?? ''} 未发余额？`}
        description="未发余额关单将由SRM单源主控同步关闭ERP行余数，并永久锁定禁止再建ASN（不可反关闭）。"
        confirmText="确认永久关单"
        destructive
        onConfirm={() => {
          if (!closePo) return
          const res = closePoRemainingBalanceAction(closePo.poNo, actor)
          if (res.ok) toast.success(res.message)
          else toast.error(res.message)
          setClosePo(undefined)
        }}
      />
    </PageContainer>
  )
}

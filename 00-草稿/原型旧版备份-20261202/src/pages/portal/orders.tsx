import { useMemo, useState } from 'react'
import { CheckCircle2, Clock3, PackageCheck, ShoppingCart, Truck } from 'lucide-react'
import { useNavigate } from 'react-router'
import { toast } from 'sonner'
import { type Column, DataTable, TableCard } from '@/components/common/data-table'
import { Descriptions, ProcessStepper, type ProcessStep } from '@/components/common/detail-layout'
import { FormDialog, FormField } from '@/components/common/form-dialog'
import { MetricStrip, type MetricItem } from '@/components/common/metric-strip'
import { OptionSelect } from '@/components/common/option-select'
import { PageContainer, PageHeader } from '@/components/common/page-header'
import { SearchField, SearchPanel } from '@/components/common/search-panel'
import { StatusBadge } from '@/components/common/status-badge'
import { TablePagination } from '@/components/common/table-pagination'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import {
  confirmPurchaseOrderAction,
  type PurchaseOrderLine,
  type PurchaseOrderRecord,
  rejectPurchaseOrderAction,
  submitDeliverySuggestionAction,
  useSrmState,
} from '@/data/srmWorkspace'
import { useLocalTable } from '@/hooks/use-local-table'
import { ALL, getSrmStatusTone, stringsToOptions } from '@/lib/dict'
import { formatMoney, formatNumber } from '@/lib/format'
import { useSrmPortalContext } from '@/lib/srm-context'

interface PortalOrderQuery {
  keyword: string
  status: string
  destType: string
}

const initialQuery: PortalOrderQuery = { keyword: '', status: ALL, destType: ALL }
const statusOptions = stringsToOptions(['待供应商确认', '交期协商中', '已确认履约中', '部分收货', '全部收货', '已关闭', '已拒绝'])
const destTypeOptions = stringsToOptions(['自营仓', '三方仓', '直送代工厂'])

export default function PortalOrdersPage() {
  const srm = useSrmState()
  const ctx = useSrmPortalContext()
  const navigate = useNavigate()
  const sup = srm.suppliers.find((s) => s.supCode === ctx.currentSupCode) ?? srm.suppliers[0]
  const actor = `${sup.contactName}（供应商PC端）`
  const myOrders = useMemo(
    () => srm.purchaseOrders.filter((p) => p.supCode === sup.supCode),
    [srm.purchaseOrders, sup.supCode],
  )

  const table = useLocalTable(myOrders, initialQuery, (o, q) => {
    const kw = q.keyword.trim().toLowerCase()
    const matchLine = o.lines.some((l) => l.spName.toLowerCase().includes(kw) || l.spCode.toLowerCase().includes(kw))
    return (
      (!kw || o.poNo.toLowerCase().includes(kw) || (o.erpCgddNo ?? '').toLowerCase().includes(kw) || matchLine) &&
      (q.status === ALL || o.businessStatus === q.status) &&
      (q.destType === ALL || o.destType === q.destType)
    )
  })
  const { draft, updateDraft } = table

  const [detailPo, setDetailPo] = useState<PurchaseOrderRecord>()
  const [suggestPo, setSuggestPo] = useState<PurchaseOrderRecord>()
  const [suggestedDate, setSuggestedDate] = useState('2026-12-22')
  const [reason, setReason] = useState('')

  const [rejectPo, setRejectPo] = useState<PurchaseOrderRecord>()
  const [rejectReason, setRejectReason] = useState('')

  const stats = useMemo(() => {
    const pendingConfirm = myOrders.filter((o) => o.businessStatus === '待供应商确认')
    const shippable = myOrders.filter(
      (o) => !o.closedLocked && (o.businessStatus === '已确认履约中' || o.businessStatus === '部分收货'),
    )
    const pushableTotal = shippable.reduce((s, o) => s + o.lines.reduce((ls, l) => ls + l.erpPushableQty, 0), 0)
    const receivedDone = myOrders.filter((o) => o.businessStatus === '全部收货' || o.businessStatus === '已关闭')
    return {
      totalAmount: myOrders.reduce((s, o) => s + o.totalAmountTaxIncl, 0),
      pendingConfirm,
      overtime: pendingConfirm.filter((o) => o.isOvertime24h).length,
      shippableCount: shippable.length,
      pushableTotal,
      receivedCount: receivedDone.length,
    }
  }, [myOrders])

  const metrics: MetricItem[] = [
    {
      key: 'all',
      label: '本司协同订单总额',
      value: formatMoney(stats.totalAmount),
      hint: `共 ${myOrders.length} 笔协同采购单`,
      icon: ShoppingCart,
      tone: 'primary',
    },
    {
      key: 'pending',
      label: '待接单确认',
      value: stats.pendingConfirm.length,
      unit: '单',
      hint: stats.overtime > 0 ? `含 ${stats.overtime} 单超24h紧急响应` : '请在24h内确认接单',
      icon: Clock3,
      tone: stats.overtime > 0 ? 'danger' : 'warning',
    },
    {
      key: 'shippable',
      label: '可发运履约中',
      value: formatNumber(stats.pushableTotal),
      unit: '件',
      hint: `分布于 ${stats.shippableCount} 笔可发运PO`,
      icon: Truck,
      tone: 'success',
    },
    {
      key: 'done',
      label: '已完成 / 已关单',
      value: stats.receivedCount,
      unit: '单',
      hint: '支持随时查看明细与对账溯源',
      icon: CheckCircle2,
      tone: 'default',
    },
  ]

  const columns: Column<PurchaseOrderRecord>[] = [
    {
      key: 'poNo',
      title: '订单号 / CGDD',
      width: 122,
      render: (o) => (
        <div>
          <button
            type="button"
            className="font-mono font-medium text-primary hover:underline"
            onClick={() => setDetailPo(o)}
          >
            {o.poNo}
          </button>
          <div className="truncate font-mono text-[11px] text-muted-foreground">{o.erpCgddNo ?? '确认生CGDD'}</div>
        </div>
      ),
    },
    {
      key: 'spName',
      title: '采购商品明细',
      render: (o) => (
        <div className="max-w-[162px]">
          <div className="truncate font-medium" title={o.lines[0]?.spName}>
            {o.lines[0]?.spName ?? '-'}
          </div>
          <div className="truncate text-[11px] text-muted-foreground">
            {o.lines[0]?.spCode} {o.lines.length > 1 ? `等${o.lines.length}项` : ''} · {o.lines[0]?.promisedDate ?? '-'}
          </div>
        </div>
      ),
    },
    {
      key: 'qty',
      title: '订购 / 可发',
      align: 'right',
      width: 114,
      render: (o) => {
        const ord = o.lines.reduce((s, l) => s + l.qty, 0)
        const rec = o.lines.reduce((s, l) => s + l.erpReceivedQty, 0)
        const push = o.lines.reduce((s, l) => s + l.erpPushableQty, 0)
        return (
          <div>
            <div className="font-medium">{formatNumber(ord)} / <span className="text-primary">{formatNumber(push)}</span></div>
            <div className="text-[11px] text-muted-foreground">已收 {formatNumber(rec)}</div>
          </div>
        )
      },
    },
    {
      key: 'destType',
      title: '送货流向',
      width: 112,
      render: (o) => (
        <div className="max-w-[104px]">
          <div className="text-xs font-medium">{o.destType}</div>
          <div className="truncate text-[11px] text-muted-foreground" title={o.destName}>{o.destName}</div>
        </div>
      ),
    },
    {
      key: 'totalAmountTaxIncl',
      title: '含税金额',
      align: 'right',
      width: 98,
      render: (o) => (
        <div>
          <div className="font-semibold">{formatMoney(o.totalAmountTaxIncl)}</div>
          <div className="text-[11px] text-muted-foreground">税{o.taxRate ?? 13}%</div>
        </div>
      ),
    },
    {
      key: 'businessStatus',
      title: '协同状态',
      width: 112,
      render: (o) => <StatusBadge tone={getSrmStatusTone(o.businessStatus)}>{o.businessStatus}</StatusBadge>,
    },
    {
      key: 'actions',
      title: '操作',
      width: 165,
      fixedRight: true,
      render: (o) => {
        const totalPushableLine = o.lines.reduce((s, l) => s + l.erpPushableQty, 0)
        const canShip = !o.closedLocked && totalPushableLine > 0 && (o.businessStatus === '已确认履约中' || o.businessStatus === '部分收货')
        return (
          <div className="flex items-center gap-2">
            <Button variant="link" size="xs" className="px-0" onClick={() => setDetailPo(o)}>
              详情
            </Button>
            {o.businessStatus === '待供应商确认' && (
              <>
                <Button
                  variant="link"
                  size="xs"
                  className="px-0"
                  onClick={() => {
                    const res = confirmPurchaseOrderAction({ poNo: o.poNo, actor, channel: 'PC门户' })
                    if (res.ok) toast.success(res.message)
                    else toast.error(res.message)
                  }}
                >
                  确认接单
                </Button>
                <Button
                  variant="link"
                  size="xs"
                  className="px-0"
                  onClick={() => {
                    setSuggestPo(o)
                    setReason('')
                  }}
                >
                  改期
                </Button>
                <Button
                  variant="link"
                  size="xs"
                  className="px-0 text-destructive"
                  onClick={() => {
                    setRejectPo(o)
                    setRejectReason('')
                  }}
                >
                  拒绝
                </Button>
              </>
            )}
            {canShip && (
              <Button variant="link" size="xs" className="px-0" onClick={() => navigate('/portal/asn')}>
                建ASN发货
              </Button>
            )}
          </div>
        )
      },
    },
  ]

  const detailLineColumns: Column<PurchaseOrderLine>[] = [
    { key: 'lineNo', title: '行', width: 46, align: 'center' },
    {
      key: 'spName',
      title: '商品信息',
      render: (l) => (
        <div>
          <div className="font-medium">{l.spName}</div>
          <div className="font-mono text-[11px] text-muted-foreground">
            {l.spCode} {l.supplierSkuCode ? `· 贵司料号 ${l.supplierSkuCode}` : ''}
          </div>
        </div>
      ),
    },
    { key: 'qty', title: '订购量', align: 'right', width: 85, render: (l) => formatNumber(l.qty) },
    {
      key: 'progress',
      title: '实收 / 可发额度进度',
      width: 175,
      render: (l) => {
        const pct = l.qty > 0 ? Math.min(100, Math.round((l.erpReceivedQty / l.qty) * 100)) : 0
        const transitPct = l.qty > 0 ? Math.min(100 - pct, Math.round((l.srmInTransitAsnQty / l.qty) * 100)) : 0
        return (
          <div className="space-y-1">
            <div className="flex justify-between text-[11px] tabular-nums">
              <span>已收 {formatNumber(l.erpReceivedQty)}</span>
              <span className="font-medium text-primary">可发 {formatNumber(l.erpPushableQty)}</span>
            </div>
            <div className="flex h-1.5 w-full overflow-hidden rounded-full bg-muted">
              <div className="bg-emerald-600" style={{ width: `${pct}%` }} />
              <div className="bg-amber-400" style={{ width: `${transitPct}%` }} />
            </div>
          </div>
        )
      },
    },
    { key: 'priceTaxIncl', title: '含税单价', align: 'right', width: 95, render: (l) => formatMoney(l.priceTaxIncl) },
    { key: 'promisedDate', title: '交期', width: 100 },
    {
      key: 'iqcPassRate',
      title: 'IQC良率',
      align: 'right',
      width: 82,
      render: (l) => (l.iqcPassRate !== undefined ? `${l.iqcPassRate.toFixed(1)}%` : '-'),
    },
  ]

  const detailAsns = detailPo ? srm.asns.filter((a) => a.poNo === detailPo.poNo) : []
  const detailSteps: ProcessStep[] = detailPo
    ? [
        { title: '采购下单发布', description: detailPo.publishedAt, status: 'done' },
        {
          title: '供方接单锁价',
          description: detailPo.confirmedAt ?? (detailPo.businessStatus === '已拒绝' ? '已拒绝' : '待确认'),
          status:
            detailPo.businessStatus === '已拒绝'
              ? 'error'
              : detailPo.businessStatus === '待供应商确认' || detailPo.businessStatus === '交期协商中'
                ? 'current'
                : 'done',
        },
        {
          title: 'ASN发运预约',
          description: `关联 ${detailAsns.length} 批发运`,
          status: detailAsns.length > 0 ? 'done' : detailPo.erpCgddNo ? 'current' : 'upcoming',
        },
        {
          title: '仓库实收结案',
          description: detailPo.closedLocked ? '已关单锁定' : detailPo.businessStatus,
          status: detailPo.businessStatus === '全部收货' || detailPo.closedLocked ? 'done' : 'upcoming',
        },
      ]
    : []

  return (
    <PageContainer>
      <PageHeader
        title="待确认与履约订单"
        description={`当前租户：${sup.supCode} ${sup.name}（确认接单即推ERP固化单价快照；发起ASN前不可超剩余可发额度）`}
      />

      <MetricStrip items={metrics} columns={4} />

      <SearchPanel onSearch={table.search} onReset={table.reset}>
        <SearchField label="订单号 / CGDD / 商品">
          <Input value={draft.keyword} onChange={(e) => updateDraft({ keyword: e.target.value })} placeholder="输入PO号、CGDD或商品" />
        </SearchField>
        <SearchField label="送货流向">
          <OptionSelect value={draft.destType} onChange={(v) => updateDraft({ destType: v })} options={destTypeOptions} withAll />
        </SearchField>
        <SearchField label="协同状态">
          <OptionSelect value={draft.status} onChange={(v) => updateDraft({ status: v })} options={statusOptions} withAll />
        </SearchField>
      </SearchPanel>

      <TableCard footer={<TablePagination {...table.pagination} />}>
        <DataTable columns={columns} data={table.pageData} rowKey={(o) => o.poNo} indexOffset={table.indexOffset} />
      </TableCard>

      {/* 订单详情查看弹窗（含PO明细与可发额度进度） */}
      <Dialog open={Boolean(detailPo)} onOpenChange={(o) => !o && setDetailPo(undefined)}>
        <DialogContent className="sm:max-w-[860px]">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <PackageCheck className="size-4 text-primary" />
              采购订单协同详情 · {detailPo?.poNo}
            </DialogTitle>
            <DialogDescription>
              查看行级商品明细、可发额度实时进度（绿=已实收 / 黄=在途ASN / 灰=剩余可发）及关联发运记录
            </DialogDescription>
          </DialogHeader>
          {detailPo && (
            <div className="max-h-[70vh] space-y-4 overflow-y-auto pr-1">
              <ProcessStepper steps={detailSteps} />
              <Descriptions
                columns={3}
                items={[
                  { label: 'PO订单号', value: <span className="font-mono font-medium">{detailPo.poNo}</span> },
                  { label: 'ERP CGDD', value: <span className="font-mono">{detailPo.erpCgddNo ?? '待接单同步'}</span> },
                  { label: '协同状态', value: <StatusBadge tone={getSrmStatusTone(detailPo.businessStatus)}>{detailPo.businessStatus}</StatusBadge> },
                  { label: '关联合同', value: <span className="font-mono">{detailPo.contractNo}</span> },
                  { label: '采购部门/员', value: `${detailPo.buyerDept ?? '供应链中心'} · ${detailPo.buyerName ?? '张伟'}` },
                  { label: '结算与税率', value: `${detailPo.paymentTerm ?? '月结30天'} · ${detailPo.taxRate ?? 13}%` },
                  { label: '送货流向', value: `${detailPo.destType}（${detailPo.destName}）` },
                  { label: '送货地址', value: detailPo.deliveryAddress ?? detailPo.destName, span: 2 },
                ]}
              />
              <div className="overflow-hidden rounded-md border">
                <DataTable columns={detailLineColumns} data={detailPo.lines} rowKey={(l) => String(l.lineNo)} showIndex={false} density="compact" />
              </div>
              {detailAsns.length > 0 && (
                <div className="rounded-md border bg-muted/20 p-3">
                  <div className="mb-2 text-xs font-semibold">关联 ASN 发运批次（{detailAsns.length}）</div>
                  <div className="flex flex-wrap gap-2 text-xs">
                    {detailAsns.map((a) => (
                      <div key={a.asnNo} className="flex items-center gap-2 rounded border bg-card px-2.5 py-1.5">
                        <span className="font-mono font-medium">{a.asnNo}</span>
                        <span>发运 {formatNumber(a.shipQty)}</span>
                        <span className="text-muted-foreground">实收 {formatNumber(a.erpReceivedQty)}</span>
                        <StatusBadge tone={getSrmStatusTone(a.asnStatus)}>{a.asnStatus}</StatusBadge>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setDetailPo(undefined)}>关闭</Button>
            {detailPo && !detailPo.closedLocked && detailPo.lines.some((l) => l.erpPushableQty > 0) && (detailPo.businessStatus === '已确认履约中' || detailPo.businessStatus === '部分收货') && (
              <Button
                onClick={() => {
                  setDetailPo(undefined)
                  navigate('/portal/asn')
                }}
              >
                前往创建 ASN 发运
              </Button>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <FormDialog
        open={Boolean(suggestPo)}
        onOpenChange={(o) => !o && setSuggestPo(undefined)}
        title={`提报交期调整建议 · ${suggestPo?.poNo ?? ''}`}
        description="建议交期须经强盛采购审核通过后方能生效并同步ERP"
        onSubmit={() => {
          if (!suggestPo) return
          const res = submitDeliverySuggestionAction({
            poNo: suggestPo.poNo,
            suggestedDate,
            reason,
            actor,
            channel: 'PC门户',
          })
          if (res.ok) {
            toast.success(res.message)
            setSuggestPo(undefined)
          } else toast.error(res.message)
        }}
      >
        <div className="space-y-4">
          <FormField label="建议新承诺交期" required>
            <Input type="date" value={suggestedDate} onChange={(e) => setSuggestedDate(e.target.value)} />
          </FormField>
          <FormField label="调整说明" required>
            <Textarea value={reason} onChange={(e) => setReason(e.target.value)} rows={2} placeholder="如：电芯主料排产顺延3天" />
          </FormField>
        </div>
      </FormDialog>

      <FormDialog
        open={Boolean(rejectPo)}
        onOpenChange={(o) => !o && setRejectPo(undefined)}
        title={`拒绝接单 · ${rejectPo?.poNo ?? ''}`}
        onSubmit={() => {
          if (!rejectPo) return
          const res = rejectPurchaseOrderAction({ poNo: rejectPo.poNo, reason: rejectReason, actor, channel: 'PC门户' })
          if (res.ok) {
            toast.success(res.message)
            setRejectPo(undefined)
          } else toast.error(res.message)
        }}
      >
        <FormField label="拒绝接单原因" required>
          <Textarea value={rejectReason} onChange={(e) => setRejectReason(e.target.value)} rows={2} placeholder="请说明停产/产能饱和等具体原因" />
        </FormField>
      </FormDialog>
    </PageContainer>
  )
}

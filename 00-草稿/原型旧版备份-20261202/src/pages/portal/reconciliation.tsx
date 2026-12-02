import { useMemo, useState } from 'react'
import { CheckCircle2, Clock3, FileCheck2, FileSpreadsheet, Landmark, Receipt } from 'lucide-react'
import { toast } from 'sonner'
import { type Column, DataTable, TableCard } from '@/components/common/data-table'
import { Descriptions } from '@/components/common/detail-layout'
import { FormDialog, FormField } from '@/components/common/form-dialog'
import { MetricStrip, type MetricItem } from '@/components/common/metric-strip'
import { OptionSelect } from '@/components/common/option-select'
import { PageContainer, PageHeader } from '@/components/common/page-header'
import { SearchField, SearchPanel } from '@/components/common/search-panel'
import { StatusBadge } from '@/components/common/status-badge'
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Textarea } from '@/components/ui/textarea'
import {
  confirmOrDisputeReconAction,
  type InvoiceRecord,
  type PaymentRecord,
  type ReconStatementRecord,
  registerInvoiceAction,
  useSrmState,
} from '@/data/srmWorkspace'
import { ALL, getSrmStatusTone, stringsToOptions } from '@/lib/dict'
import { formatMoney, formatNumber } from '@/lib/format'
import { useSrmPortalContext } from '@/lib/srm-context'

const invTypeOptions = stringsToOptions(['数电专票', '纸质专票', '红字发票'])
const reconStatusOptions = stringsToOptions(['待供应商确认', '已确认待开票', '已开票待付款', '异议退回', '已结清'])

export default function PortalReconciliationPage() {
  const srm = useSrmState()
  const ctx = useSrmPortalContext()
  const sup = srm.suppliers.find((s) => s.supCode === ctx.currentSupCode) ?? srm.suppliers[0]
  const actor = `${sup.contactName}（供应商PC端）`

  const myRecons = useMemo(() => srm.reconStatements.filter((r) => r.supCode === sup.supCode), [srm.reconStatements, sup.supCode])
  const myInvoices = useMemo(() => srm.invoices.filter((i) => i.supCode === sup.supCode), [srm.invoices, sup.supCode])
  const myPayments = useMemo(() => srm.payments.filter((p) => p.supCode === sup.supCode), [srm.payments, sup.supCode])

  const [kw, setKw] = useState('')
  const [periodFilter, setPeriodFilter] = useState(ALL)
  const [statusFilter, setStatusFilter] = useState(ALL)

  const [detailRecon, setDetailRecon] = useState<ReconStatementRecord>()
  const [detailInvoice, setDetailInvoice] = useState<InvoiceRecord>()
  const [detailPayment, setDetailPayment] = useState<PaymentRecord>()

  const [disputeTarget, setDisputeTarget] = useState<ReconStatementRecord>()
  const [disputeReason, setDisputeReason] = useState('')

  const [invTarget, setInvTarget] = useState<ReconStatementRecord>()
  const [invoiceNo, setInvoiceNo] = useState('')
  const [invoiceType, setInvoiceType] = useState<InvoiceRecord['invoiceType']>('数电专票')
  const [amountTaxIncl, setAmountTaxIncl] = useState('')

  const periodOptions = useMemo(
    () => stringsToOptions(Array.from(new Set(myRecons.map((r) => r.period))).sort().reverse()),
    [myRecons],
  )

  const filteredRecons = useMemo(() => {
    const k = kw.trim().toLowerCase()
    return myRecons.filter(
      (r) =>
        (!k || r.reconNo.toLowerCase().includes(k) || r.period.includes(k)) &&
        (periodFilter === ALL || r.period === periodFilter) &&
        (statusFilter === ALL || r.status === statusFilter),
    )
  }, [myRecons, kw, periodFilter, statusFilter])

  const filteredInvoices = useMemo(() => {
    const k = kw.trim().toLowerCase()
    return myInvoices.filter(
      (i) => !k || i.invoiceNo.toLowerCase().includes(k) || i.reconNo.toLowerCase().includes(k),
    )
  }, [myInvoices, kw])

  const filteredPayments = useMemo(() => {
    const k = kw.trim().toLowerCase()
    return myPayments.filter(
      (p) =>
        !k ||
        p.payAppNo.toLowerCase().includes(k) ||
        (p.payOrderNo ?? '').toLowerCase().includes(k) ||
        (p.reconNo ?? '').toLowerCase().includes(k) ||
        (p.bankReceiptNo ?? '').toLowerCase().includes(k),
    )
  }, [myPayments, kw])

  const metrics: MetricItem[] = useMemo(() => {
    const pendingConfirm = myRecons.filter((r) => r.status === '待供应商确认')
    const waitInvoice = myRecons.filter((r) => r.status === '已确认待开票')
    const waitPay = myRecons.filter((r) => r.status === '已开票待付款')
    const paidSum = myPayments.filter((p) => p.auditStatus === '已线下打款标记').reduce((s, p) => s + p.amount, 0)
    return [
      {
        key: 'confirm',
        label: '待确认对账单',
        value: pendingConfirm.length,
        unit: '张',
        hint: `金额 ${formatMoney(pendingConfirm.reduce((s, r) => s + r.netPayableAmount, 0))}`,
        icon: Clock3,
        tone: pendingConfirm.length > 0 ? 'warning' : 'default',
      },
      {
        key: 'invoice',
        label: '已确认待开票',
        value: formatMoney(waitInvoice.reduce((s, r) => s + r.netPayableAmount, 0)),
        hint: `${waitInvoice.length} 张可立即登记数电专票`,
        icon: Receipt,
        tone: 'primary',
      },
      {
        key: 'waitPay',
        label: '已开票待收款',
        value: formatMoney(waitPay.reduce((s, r) => s + r.netPayableAmount, 0)),
        hint: `${waitPay.length} 张账单财务审批/打款中`,
        icon: FileSpreadsheet,
        tone: 'default',
      },
      {
        key: 'paid',
        label: '累计已到账回款',
        value: formatMoney(paidSum),
        hint: `含 ${myPayments.filter((p) => p.auditStatus === '已线下打款标记').length} 笔网银回单`,
        icon: CheckCircle2,
        tone: 'success',
      },
    ]
  }, [myRecons, myPayments])

  const reconColumns: Column<ReconStatementRecord>[] = [
    {
      key: 'reconNo',
      title: '对账单号 / 账期',
      width: 132,
      render: (r) => (
        <div>
          <button type="button" className="font-mono font-medium text-primary hover:underline" onClick={() => setDetailRecon(r)}>
            {r.reconNo}
          </button>
          <div className="text-[11px] text-muted-foreground">{r.period} · 税{r.taxRate ?? 13}%</div>
        </div>
      ),
    },
    {
      key: 'docs',
      title: '入 / 退',
      width: 78,
      align: 'center',
      render: (r) => {
        const inCnt = r.cgrkCount ?? r.docNos.filter((d) => d.startsWith('CGRK')).length
        const retCnt = r.ctckCount ?? r.docNos.filter((d) => d.startsWith('CTCK')).length
        return <span className="font-mono text-xs">{inCnt}入/{retCnt}退</span>
      },
    },
    { key: 'cgrkAmount', title: '入库金额', align: 'right', width: 98, render: (r) => formatMoney(r.cgrkAmount) },
    {
      key: 'ctckAmount',
      title: '扣减 / 预付',
      align: 'right',
      width: 112,
      render: (r) => (
        <div>
          <div className={r.ctckAmount + r.deductionAmount > 0 ? 'text-red-600' : 'text-muted-foreground'}>
            -{formatMoney(r.ctckAmount + r.deductionAmount)}
          </div>
          <div className="text-[11px] text-amber-700">
            {r.prepayOffsetAmount > 0 ? `抵-${formatMoney(r.prepayOffsetAmount)}` : '无预付'}
          </div>
        </div>
      ),
    },
    { key: 'netPayableAmount', title: '应结净额', align: 'right', width: 102, render: (r) => <span className="font-semibold">{formatMoney(r.netPayableAmount)}</span> },
    {
      key: 'status',
      title: '状态',
      width: 114,
      render: (r) => <StatusBadge tone={getSrmStatusTone(r.status)}>{r.status}</StatusBadge>,
    },
    {
      key: 'actions',
      title: '操作',
      width: 175,
      fixedRight: true,
      render: (r) => (
        <div className="flex items-center gap-2">
          <Button variant="link" size="xs" className="px-0" onClick={() => setDetailRecon(r)}>
            明细
          </Button>
          {r.status === '待供应商确认' && (
            <>
              <Button
                variant="link"
                size="xs"
                className="px-0"
                onClick={() => {
                  const res = confirmOrDisputeReconAction({ reconNo: r.reconNo, confirm: true, actor, channel: 'PC门户' })
                  if (res.ok) toast.success(res.message)
                  else toast.error(res.message)
                }}
              >
                确认无误
              </Button>
              <Button
                variant="link"
                size="xs"
                className="px-0 text-destructive"
                onClick={() => {
                  setDisputeTarget(r)
                  setDisputeReason('')
                }}
              >
                异议
              </Button>
            </>
          )}
          {r.status === '已确认待开票' && (
            <Button
              variant="link"
              size="xs"
              className="px-0"
              onClick={() => {
                setInvTarget(r)
                setInvoiceNo(`26442000${String(Math.floor(100000 + Math.random() * 899999))}`)
                setAmountTaxIncl(String(r.netPayableAmount))
              }}
            >
              登记开票
            </Button>
          )}
        </div>
      ),
    },
  ]

  const invColumns: Column<InvoiceRecord>[] = [
    {
      key: 'invoiceNo',
      title: '发票号码 / 日期',
      width: 175,
      render: (i) => (
        <div>
          <div className="font-mono font-medium">{i.invoiceNo}</div>
          <div className="text-[11px] text-muted-foreground">{i.invoiceType} · {i.invoiceDate ?? i.createdAt.slice(0, 10)}</div>
        </div>
      ),
    },
    { key: 'reconNo', title: '关联对账单', width: 125, render: (i) => <span className="font-mono">{i.reconNo}</span> },
    {
      key: 'amountExclTax',
      title: '不含税额 / 税额',
      align: 'right',
      width: 145,
      render: (i) => {
        const rate = i.taxRate ?? 13
        const excl = i.amountExclTax ?? i.amountTaxIncl / (1 + rate / 100)
        const tax = i.taxAmount ?? i.amountTaxIncl - excl
        return (
          <div>
            <div>{formatMoney(excl)}</div>
            <div className="text-[11px] text-muted-foreground">税 {formatMoney(tax)} ({rate}%)</div>
          </div>
        )
      },
    },
    { key: 'amountTaxIncl', title: '价税合计', align: 'right', width: 112, render: (i) => <span className="font-semibold">{formatMoney(i.amountTaxIncl)}</span> },
    {
      key: 'threeWayMatchStatus',
      title: '三单匹配',
      width: 112,
      render: (i) => (
        <span className={i.threeWayMatchStatus === '金额差异预警' ? 'text-xs font-medium text-red-600' : 'text-xs text-emerald-700'}>
          {i.threeWayMatchStatus ?? '三单匹配通过'}
        </span>
      ),
    },
    {
      key: 'auditStatus',
      title: '财务复核',
      width: 108,
      render: (i) => <StatusBadge tone={getSrmStatusTone(i.auditStatus)}>{i.auditStatus}</StatusBadge>,
    },
    {
      key: 'actions',
      title: '操作',
      width: 96,
      fixedRight: true,
      render: (i) => (
        <Button variant="link" size="xs" className="px-0" onClick={() => setDetailInvoice(i)}>
          开票明细
        </Button>
      ),
    },
  ]

  const payColumns: Column<PaymentRecord>[] = [
    {
      key: 'payAppNo',
      title: '付款申请 / 正式单号',
      width: 162,
      render: (p) => (
        <div>
          <div className="font-mono font-medium">{p.payAppNo}</div>
          <div className="font-mono text-[11px] text-muted-foreground">{p.payOrderNo ?? '待打款生成'}</div>
        </div>
      ),
    },
    { key: 'payType', title: '款项类型', width: 100 },
    { key: 'reconNo', title: '对账/预付单', width: 132, render: (p) => <span className="font-mono">{p.reconNo ?? p.prepayNo ?? '-'}</span> },
    { key: 'amount', title: '收款金额', align: 'right', width: 112, render: (p) => <span className="font-semibold">{formatMoney(p.amount)}</span> },
    {
      key: 'auditStatus',
      title: '打款进度',
      width: 122,
      render: (p) => <StatusBadge tone={getSrmStatusTone(p.auditStatus)}>{p.auditStatus}</StatusBadge>,
    },
    { key: 'bankReceiptNo', title: '网银回单号', width: 165, render: (p) => <span className="font-mono text-xs text-muted-foreground">{p.bankReceiptNo ?? '-'}</span> },
    {
      key: 'actions',
      title: '操作',
      width: 90,
      fixedRight: true,
      render: (p) => (
        <Button variant="link" size="xs" className="px-0" onClick={() => setDetailPayment(p)}>
          回单详情
        </Button>
      ),
    },
  ]

  const reconDocs = detailRecon ? srm.erpInouts.filter((d) => detailRecon.docNos.includes(d.erpDocNo)) : []
  const reconAdjs = detailRecon ? srm.deductions.filter((a) => detailRecon.adjNos.includes(a.adjNo)) : []

  const invRecon = detailInvoice ? srm.reconStatements.find((r) => r.reconNo === detailInvoice.reconNo) : undefined
  const invDocs = invRecon ? srm.erpInouts.filter((d) => invRecon.docNos.includes(d.erpDocNo)) : []

  return (
    <PageContainer>
      <PageHeader
        title="对账确认开票与收款"
        description="严格执行先对账确认后开票，系统自动对发票号码全司防重校验并完成 PO-CGRK-发票三单匹配校验"
      />

      <MetricStrip items={metrics} columns={4} />

      <SearchPanel
        onSearch={() => {}}
        onReset={() => {
          setKw('')
          setPeriodFilter(ALL)
          setStatusFilter(ALL)
        }}
      >
        <SearchField label="对账单 / 发票号 / 付款回单">
          <Input value={kw} onChange={(e) => setKw(e.target.value)} placeholder="输入单号、发票号或回单号" />
        </SearchField>
        <SearchField label="结算账期">
          <OptionSelect value={periodFilter} onChange={setPeriodFilter} options={periodOptions} withAll />
        </SearchField>
        <SearchField label="对账单状态">
          <OptionSelect value={statusFilter} onChange={setStatusFilter} options={reconStatusOptions} withAll />
        </SearchField>
      </SearchPanel>

      <Tabs defaultValue="recon" className="space-y-4">
        <TabsList variant="line">
          <TabsTrigger value="recon">采购对账单（{filteredRecons.length}）</TabsTrigger>
          <TabsTrigger value="invoices">已登记发票与三单匹配（{filteredInvoices.length}）</TabsTrigger>
          <TabsTrigger value="payments">收款回单查询（{filteredPayments.length}）</TabsTrigger>
        </TabsList>

        <TabsContent value="recon">
          <TableCard>
            <DataTable columns={reconColumns} data={filteredRecons} rowKey={(r) => r.reconNo} />
          </TableCard>
        </TabsContent>

        <TabsContent value="invoices">
          <TableCard>
            <DataTable columns={invColumns} data={filteredInvoices} rowKey={(i) => i.id} />
          </TableCard>
        </TabsContent>

        <TabsContent value="payments">
          <TableCard>
            <DataTable columns={payColumns} data={filteredPayments} rowKey={(p) => p.payAppNo} />
          </TableCard>
        </TabsContent>
      </Tabs>

      {/* 对账单明细与出入库核对弹窗 */}
      <Dialog open={Boolean(detailRecon)} onOpenChange={(o) => !o && setDetailRecon(undefined)}>
        <DialogContent className="sm:max-w-[820px]">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <FileSpreadsheet className="size-4 text-primary" />
              对账单源头明细核对 · {detailRecon?.reconNo}
            </DialogTitle>
            <DialogDescription>核对本账期纳入的 CGRK 入库、CTCK 采退及扣款/预付冲抵明细</DialogDescription>
          </DialogHeader>
          {detailRecon && (
            <div className="max-h-[70vh] space-y-4 overflow-y-auto pr-1">
              <Descriptions
                columns={3}
                items={[
                  { label: '对账单号', value: <span className="font-mono font-medium">{detailRecon.reconNo}</span> },
                  { label: '账期 / 税率', value: `${detailRecon.period} · ${detailRecon.taxRate ?? 13}%` },
                  { label: '状态', value: <StatusBadge tone={getSrmStatusTone(detailRecon.status)}>{detailRecon.status}</StatusBadge> },
                  { label: '合格入库', value: formatMoney(detailRecon.cgrkAmount) },
                  { label: '采退+扣款', value: <span className="text-red-600">-{formatMoney(detailRecon.ctckAmount + detailRecon.deductionAmount)}</span> },
                  { label: '预付冲抵', value: <span className="text-amber-700">-{formatMoney(detailRecon.prepayOffsetAmount)}</span> },
                  { label: '不含税净额', value: formatMoney(detailRecon.amountExclTax ?? detailRecon.netPayableAmount / 1.13) },
                  { label: '应付含税净额', value: <span className="font-semibold text-primary">{formatMoney(detailRecon.netPayableAmount)}</span> },
                  { label: '确认/异议', value: detailRecon.disputeReason ?? (detailRecon.confirmChannel ? `${detailRecon.confirmChannel} · ${detailRecon.confirmedAt ?? '-'}` : '待确认') },
                ]}
              />
              <div className="overflow-hidden rounded-md border">
                <DataTable
                  columns={[
                    { key: 'erpDocNo', title: 'ERP单据号', width: 135, render: (d) => <span className="font-mono">{d.erpDocNo}</span> },
                    { key: 'docType', title: '类型', width: 75, render: (d) => <StatusBadge tone={d.docType === 'CGRK' ? 'green' : 'red'}>{d.docType}</StatusBadge> },
                    { key: 'poNo', title: '来源PO', width: 115, render: (d) => <span className="font-mono">{d.poNo}</span> },
                    { key: 'spName', title: '商品' },
                    { key: 'qty', title: '数量', align: 'right', width: 75, render: (d) => formatNumber(d.qty) },
                    { key: 'amountTaxIncl', title: '含税额', align: 'right', width: 105, render: (d) => formatMoney(d.amountTaxIncl) },
                  ]}
                  data={reconDocs}
                  rowKey={(d) => d.erpDocNo}
                  showIndex={false}
                  density="compact"
                />
              </div>
              {reconAdjs.length > 0 && (
                <div className="rounded-md border bg-muted/20 p-3 text-xs">
                  <div className="mb-1.5 font-semibold">扣款/调整单明细</div>
                  {reconAdjs.map((a) => (
                    <div key={a.adjNo} className="flex items-center justify-between py-1">
                      <span><span className="font-mono">{a.adjNo}</span> · {a.category}（{a.reason}）</span>
                      <span className="font-medium text-red-600 tabular-nums">-{formatMoney(a.amount)}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setDetailRecon(undefined)}>关闭</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* 三单匹配与开票明细弹窗 */}
      <Dialog open={Boolean(detailInvoice)} onOpenChange={(o) => !o && setDetailInvoice(undefined)}>
        <DialogContent className="sm:max-w-[700px]">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <FileCheck2 className="size-4 text-primary" />
              三单匹配与发票核验明细 · {detailInvoice?.invoiceNo}
            </DialogTitle>
            <DialogDescription>展示采购订单(PO)、ERP入库/退货、对账单与本张发票的税号及价税一致性核验</DialogDescription>
          </DialogHeader>
          {detailInvoice && (() => {
            const rate = detailInvoice.taxRate ?? 13
            const excl = detailInvoice.amountExclTax ?? Number((detailInvoice.amountTaxIncl / (1 + rate / 100)).toFixed(2))
            const tax = detailInvoice.taxAmount ?? Number((detailInvoice.amountTaxIncl - excl).toFixed(2))
            return (
              <div className="space-y-4">
                <Descriptions
                  columns={2}
                  items={[
                    { label: '发票号码', value: <span className="font-mono font-medium">{detailInvoice.invoiceNo}</span> },
                    { label: '票据类型/日期', value: `${detailInvoice.invoiceType} · ${detailInvoice.invoiceDate ?? detailInvoice.createdAt.slice(0, 10)}` },
                    { label: '购方税号', value: <span className="font-mono text-xs">{detailInvoice.buyerTaxNo ?? '91440300MA51QS001A'}</span> },
                    { label: '销方税号', value: <span className="font-mono text-xs">{detailInvoice.sellerTaxNo ?? sup.taxNo ?? sup.creditCode}</span> },
                    { label: '不含税 / 税额', value: `${formatMoney(excl)} / ${formatMoney(tax)} (${rate}%)` },
                    { label: '价税合计', value: <span className="font-semibold text-primary">{formatMoney(detailInvoice.amountTaxIncl)}</span> },
                    { label: '三单匹配结论', value: <StatusBadge tone={getSrmStatusTone(detailInvoice.threeWayMatchStatus ?? '三单匹配通过')}>{detailInvoice.threeWayMatchStatus ?? '三单匹配通过'}</StatusBadge> },
                    { label: '金蝶凭证号', value: <span className="font-mono">{detailInvoice.kingdeeVoucherNo ?? '复核通过后生成'}</span> },
                  ]}
                />
                <div className="rounded-md border bg-muted/25 p-3 text-xs">
                  <div className="mb-1.5 font-semibold">关联 PO 与入库单据溯源</div>
                  <div className="text-muted-foreground">
                    来源 PO：<span className="font-mono text-foreground">{Array.from(new Set(invDocs.map((d) => d.poNo))).join('、') || '-'}</span>
                    {' · '}关联出入库：<span className="font-mono text-foreground">{invDocs.map((d) => d.erpDocNo).join('、') || '-'}</span>
                  </div>
                </div>
              </div>
            )
          })()}
          <DialogFooter>
            <Button variant="outline" onClick={() => setDetailInvoice(undefined)}>关闭</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* 收款回单详情弹窗 */}
      <Dialog open={Boolean(detailPayment)} onOpenChange={(o) => !o && setDetailPayment(undefined)}>
        <DialogContent className="sm:max-w-[620px]">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Landmark className="size-4 text-primary" />
              收款与网银回单详情 · {detailPayment?.payAppNo}
            </DialogTitle>
            <DialogDescription>查看付款单号、收款银企信息与金蝶云·星空核销状态</DialogDescription>
          </DialogHeader>
          {detailPayment && (
            <Descriptions
              columns={2}
              items={[
                { label: '付款申请单', value: <span className="font-mono">{detailPayment.payAppNo}</span> },
                { label: '正式付款单', value: <span className="font-mono font-medium">{detailPayment.payOrderNo ?? '待打款生成'}</span> },
                { label: '收款金额', value: <span className="font-semibold text-primary">{formatMoney(detailPayment.amount)}</span> },
                { label: '打款状态', value: <StatusBadge tone={getSrmStatusTone(detailPayment.auditStatus)}>{detailPayment.auditStatus}</StatusBadge> },
                { label: '收款开户行', value: detailPayment.bankName ?? sup.bankName },
                { label: '收款账号', value: <span className="font-mono">{detailPayment.bankAccount ?? sup.bankAccount}</span> },
                { label: '网银回单号', value: <span className="font-mono">{detailPayment.bankReceiptNo ?? '-'}</span> },
                { label: '打款时间', value: detailPayment.paidAt ?? '-' },
                { label: '金蝶核销', value: `${detailPayment.kingdeeSyncStatus} (${detailPayment.kingdeeVoucherNo ?? '-'})`, span: 2 },
              ]}
            />
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setDetailPayment(undefined)}>关闭</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <FormDialog
        open={Boolean(disputeTarget)}
        onOpenChange={(o) => !o && setDisputeTarget(undefined)}
        title={`对账单异议退回 · ${disputeTarget?.reconNo ?? ''}`}
        onSubmit={() => {
          if (!disputeTarget) return
          const res = confirmOrDisputeReconAction({
            reconNo: disputeTarget.reconNo,
            confirm: false,
            reason: disputeReason,
            actor,
            channel: 'PC门户',
          })
          if (res.ok) {
            toast.success(res.message)
            setDisputeTarget(undefined)
          } else toast.error(res.message)
        }}
      >
        <FormField label="差异行与异议说明" required>
          <Textarea value={disputeReason} onChange={(e) => setDisputeReason(e.target.value)} rows={3} placeholder="请写明差异入库单号或扣款争议金额" />
        </FormField>
      </FormDialog>

      <FormDialog
        open={Boolean(invTarget)}
        onOpenChange={(o) => !o && setInvTarget(undefined)}
        title={`登记发票并提交付款申请 · ${invTarget?.reconNo ?? ''}`}
        description={`须保证价税合计严格等于应结金额 ${invTarget ? formatMoney(invTarget.netPayableAmount) : ''}`}
        onSubmit={() => {
          if (!invTarget) return
          const res = registerInvoiceAction({
            reconNo: invTarget.reconNo,
            invoiceNo,
            invoiceType,
            amountTaxIncl: Number(amountTaxIncl) || 0,
            attachmentName: `数电票_${invoiceNo}.pdf`,
            actor,
          })
          if (res.ok) {
            toast.success(res.message)
            setInvTarget(undefined)
          } else toast.error(res.message)
        }}
      >
        <div className="space-y-4">
          <FormField label="发票类型" required>
            <OptionSelect value={invoiceType} onChange={(v) => setInvoiceType(v as InvoiceRecord['invoiceType'])} options={invTypeOptions} />
          </FormField>
          <FormField label="发票号码（全司查重）" required>
            <Input value={invoiceNo} onChange={(e) => setInvoiceNo(e.target.value)} />
          </FormField>
          <FormField label="价税合计金额(元)" required>
            <Input type="number" step="0.01" value={amountTaxIncl} onChange={(e) => setAmountTaxIncl(e.target.value)} />
          </FormField>
        </div>
      </FormDialog>
    </PageContainer>
  )
}

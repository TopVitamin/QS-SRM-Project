import { useMemo, useState } from 'react'
import { CheckCircle2, FileCheck2, Landmark, Plus, Receipt, ShieldAlert } from 'lucide-react'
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
import {
  approvePaymentAppAction,
  approvePrepaymentAndMarkPaidAction,
  createPrepaymentAction,
  type InvoiceRecord,
  markOfflinePaidAndPushKingdeeAction,
  type PaymentRecord,
  type PrepaymentRecord,
  useSrmState,
} from '@/data/srmWorkspace'
import { ALL, getSrmStatusTone, stringsToOptions } from '@/lib/dict'
import { formatMoney } from '@/lib/format'
import { getActiveBuyerActor } from '@/lib/srm-context'

const payAuditOptions = stringsToOptions(['待财务审批', '审批通过待打款', '已线下打款标记'])
const payTypeOptions = stringsToOptions(['月结结算款', '合同预付款'])
const invTypeOptions = stringsToOptions(['数电专票', '纸质专票', '红字发票'])
const invAuditOptions = stringsToOptions(['待财务复核', '已审通过', '已驳回'])

export default function InvoiceListPage() {
  const srm = useSrmState()
  const actor = getActiveBuyerActor()

  const [activeTab, setActiveTab] = useState('payments')
  const [payKeyword, setPayKeyword] = useState('')
  const [payTypeFilter, setPayTypeFilter] = useState(ALL)
  const [payStatusFilter, setPayStatusFilter] = useState(ALL)

  const [invKeyword, setInvKeyword] = useState('')
  const [invTypeFilter, setInvTypeFilter] = useState(ALL)
  const [invStatusFilter, setInvStatusFilter] = useState(ALL)

  const [payTarget, setPayTarget] = useState<PaymentRecord>()
  const [bankReceiptNo, setBankReceiptNo] = useState('')
  const [payDetailTarget, setPayDetailTarget] = useState<PaymentRecord>()
  const [invMatchTarget, setInvMatchTarget] = useState<InvoiceRecord>()

  const [openPrepay, setOpenPrepay] = useState(false)
  const [poNo, setPoNo] = useState(srm.purchaseOrders[0]?.poNo ?? '')
  const [prepayAmount, setPrepayAmount] = useState('15000')

  const [prepayPayTarget, setPrepayPayTarget] = useState<PrepaymentRecord>()
  const [prepayBankNo, setPrepayBankNo] = useState('')

  const poOptions = srm.purchaseOrders.map((p) => ({ label: `${p.poNo} (${p.supName})`, value: p.poNo }))

  const filteredPayments = useMemo(() => {
    const kw = payKeyword.trim().toLowerCase()
    return srm.payments.filter(
      (p) =>
        (!kw ||
          p.payAppNo.toLowerCase().includes(kw) ||
          (p.payOrderNo ?? '').toLowerCase().includes(kw) ||
          p.supName.toLowerCase().includes(kw) ||
          (p.invoiceNo ?? '').toLowerCase().includes(kw)) &&
        (payTypeFilter === ALL || p.payType === payTypeFilter) &&
        (payStatusFilter === ALL || p.auditStatus === payStatusFilter),
    )
  }, [srm.payments, payKeyword, payTypeFilter, payStatusFilter])

  const filteredInvoices = useMemo(() => {
    const kw = invKeyword.trim().toLowerCase()
    return srm.invoices.filter(
      (i) =>
        (!kw ||
          i.invoiceNo.toLowerCase().includes(kw) ||
          i.supName.toLowerCase().includes(kw) ||
          i.reconNo.toLowerCase().includes(kw)) &&
        (invTypeFilter === ALL || i.invoiceType === invTypeFilter) &&
        (invStatusFilter === ALL || i.auditStatus === invStatusFilter),
    )
  }, [srm.invoices, invKeyword, invTypeFilter, invStatusFilter])

  const metrics: MetricItem[] = useMemo(() => {
    const validInvoices = srm.invoices.filter((i) => i.auditStatus !== '已驳回')
    const invTotal = validInvoices.reduce((s, i) => s + i.amountTaxIncl, 0)
    const pendingInv = srm.invoices.filter((i) => i.auditStatus === '待财务复核')
    const unpaid = srm.payments.filter((p) => p.auditStatus !== '已线下打款标记')
    const kingdeeCleared = srm.payments.filter((p) => p.kingdeeSyncStatus === '金蝶已核销')
    return [
      {
        key: 'invTotal',
        label: '有效发票价税合计',
        value: formatMoney(invTotal),
        hint: `共 ${validInvoices.length} 张 · 含红冲调整`,
        icon: Receipt,
        tone: 'primary',
        onClick: () => setActiveTab('invoices'),
      },
      {
        key: 'pendingInv',
        label: '待复核 / 校验异常发票',
        value: pendingInv.length,
        unit: '张',
        hint: `异常拦截 ${srm.invoices.filter((i) => i.precheckStatus === '校验异常').length} 张`,
        icon: ShieldAlert,
        tone: 'warning',
        onClick: () => setActiveTab('invoices'),
      },
      {
        key: 'unpaid',
        label: '待审批 / 待打款总额',
        value: formatMoney(unpaid.reduce((s, p) => s + p.amount, 0)),
        hint: `共 ${unpaid.length} 笔待办付款`,
        icon: Landmark,
        tone: 'default',
        onClick: () => setActiveTab('payments'),
      },
      {
        key: 'kingdee',
        label: '金蝶已核销付款额',
        value: formatMoney(kingdeeCleared.reduce((s, p) => s + p.amount, 0)),
        hint: `已核销 ${kingdeeCleared.length} 笔 · 预付可抵 ${formatMoney(srm.prepayments.reduce((s, p) => s + p.remainingOffsetAmount, 0))}`,
        icon: CheckCircle2,
        tone: 'success',
        onClick: () => setActiveTab('payments'),
      },
    ]
  }, [srm.invoices, srm.payments, srm.prepayments])

  const invColumns: Column<InvoiceRecord>[] = [
    {
      key: 'invoiceNo',
      title: '发票号码 / 日期',
      width: 155,
      render: (i) => (
        <div className="max-w-[148px]">
          <div className="truncate font-mono font-medium" title={i.invoiceNo}>{i.invoiceNo}</div>
          <div className="text-[11px] text-muted-foreground">{i.invoiceDate ?? i.createdAt.slice(0, 10)} · {i.invoiceType}</div>
        </div>
      ),
    },
    {
      key: 'supName',
      title: '开票供应商',
      render: (i) => (
        <div className="max-w-[145px]">
          <div className="truncate font-medium" title={i.supName}>{i.supName}</div>
          <div className="truncate font-mono text-[11px] text-muted-foreground">{i.sellerTaxNo ?? i.supCode}</div>
        </div>
      ),
    },
    { key: 'reconNo', title: '对账单', width: 108, render: (i) => <span className="font-mono text-xs">{i.reconNo}</span> },
    {
      key: 'taxSplit',
      title: '不含税 / 税额',
      align: 'right',
      width: 120,
      render: (i) => {
        const rate = i.taxRate ?? 13
        const excl = i.amountExclTax ?? i.amountTaxIncl / (1 + rate / 100)
        const tax = i.taxAmount ?? i.amountTaxIncl - excl
        return (
          <div>
            <div>{formatMoney(excl)}</div>
            <div className="text-[11px] text-muted-foreground">税{formatMoney(tax)}({rate}%)</div>
          </div>
        )
      },
    },
    {
      key: 'amountTaxIncl',
      title: '价税合计',
      align: 'right',
      width: 98,
      render: (i) => <span className="font-semibold">{formatMoney(i.amountTaxIncl)}</span>,
    },
    {
      key: 'threeWayMatchStatus',
      title: '三单匹配',
      width: 108,
      render: (i) => (
        <div className="text-xs">
          <div className={i.threeWayMatchStatus === '金额差异预警' ? 'font-medium text-red-600' : 'text-emerald-700'}>
            {i.threeWayMatchStatus ?? '三单匹配通过'}
          </div>
          <div className="text-[11px] text-muted-foreground">{i.precheckStatus}</div>
        </div>
      ),
    },
    {
      key: 'auditStatus',
      title: '财务复核',
      width: 98,
      render: (i) => <StatusBadge tone={getSrmStatusTone(i.auditStatus)}>{i.auditStatus}</StatusBadge>,
    },
    {
      key: 'actions',
      title: '操作',
      width: 78,
      fixedRight: true,
      render: (i) => (
        <Button variant="link" size="xs" className="px-0" onClick={() => setInvMatchTarget(i)}>
          三单匹配
        </Button>
      ),
    },
  ]

  const payColumns: Column<PaymentRecord>[] = [
    {
      key: 'payAppNo',
      title: '付款单号 / 性质',
      width: 140,
      render: (p) => (
        <div className="max-w-[132px]">
          <div className="truncate font-mono font-medium">{p.payAppNo}</div>
          <div className="truncate text-[11px] text-muted-foreground">{p.payType} · {p.payOrderNo ?? '待生FKD'}</div>
        </div>
      ),
    },
    {
      key: 'supName',
      title: '收款供应商 / 开户行',
      render: (p) => (
        <div className="max-w-[130px]">
          <div className="truncate font-medium" title={p.supName}>{p.supName}</div>
          <div className="truncate text-[11px] text-muted-foreground" title={p.bankName}>{p.bankName ?? p.supCode}</div>
        </div>
      ),
    },
    {
      key: 'reconNo',
      title: '关联单据 / 发票',
      width: 120,
      render: (p) => (
        <div className="max-w-[112px]">
          <div className="truncate font-mono text-xs">{p.reconNo ?? p.prepayNo ?? '-'}</div>
          <div className="truncate font-mono text-[11px] text-muted-foreground" title={p.invoiceNo}>{p.invoiceNo ?? '预付款无发票'}</div>
        </div>
      ),
    },
    { key: 'amount', title: '付款金额', align: 'right', width: 100, render: (p) => <span className="font-semibold">{formatMoney(p.amount)}</span> },
    {
      key: 'kingdeeSyncStatus',
      title: '金蝶凭证 / 同步',
      width: 118,
      render: (p) => (
        <div className="text-xs">
          <div className={p.kingdeeSyncStatus === '金蝶已核销' ? 'font-medium text-emerald-700' : 'text-muted-foreground'}>
            {p.kingdeeSyncStatus}
          </div>
          <div className="truncate font-mono text-[11px] text-muted-foreground">{p.kingdeeVoucherNo ?? '-'}</div>
        </div>
      ),
    },
    {
      key: 'auditStatus',
      title: '打款状态',
      width: 116,
      render: (p) => <StatusBadge tone={getSrmStatusTone(p.auditStatus)}>{p.auditStatus}</StatusBadge>,
    },
    {
      key: 'actions',
      title: '操作',
      width: 130,
      fixedRight: true,
      render: (p) => (
        <div className="flex items-center gap-2.5">
          {p.auditStatus === '待财务审批' && (
            <Button
              variant="link"
              size="xs"
              className="px-0"
              onClick={() => {
                approvePaymentAppAction(p.payAppNo, actor)
                toast.success(`付款申请 ${p.payAppNo} 审批通过`)
              }}
            >
              审批通过
            </Button>
          )}
          {p.auditStatus === '审批通过待打款' && (
            <Button
              variant="link"
              size="xs"
              className="px-0"
              onClick={() => {
                setPayTarget(p)
                setBankReceiptNo(`CCB-202611-${String(Math.floor(1000 + Math.random() * 8999))}`)
              }}
            >
              登记回单
            </Button>
          )}
          <Button variant="link" size="xs" className="px-0" onClick={() => setPayDetailTarget(p)}>
            核销详情
          </Button>
        </div>
      ),
    },
  ]

  const prepayColumns: Column<PrepaymentRecord>[] = [
    { key: 'prepayNo', title: '预付申请单', width: 138, render: (p) => <span className="font-mono font-medium">{p.prepayNo}</span> },
    { key: 'supName', title: '供应商' },
    {
      key: 'contractNo',
      title: '关联合同 / PO',
      width: 145,
      render: (p) => (
        <div>
          <div className="font-mono text-xs">{p.contractNo}</div>
          <div className="font-mono text-[11px] text-muted-foreground">{p.poNo}</div>
        </div>
      ),
    },
    {
      key: 'applyAmount',
      title: '申请 / 已冲抵',
      align: 'right',
      width: 125,
      render: (p) => (
        <div>
          <div>{formatMoney(p.applyAmount)}</div>
          <div className="text-[11px] text-muted-foreground">已抵 {formatMoney(p.offsetUsedAmount)}</div>
        </div>
      ),
    },
    { key: 'remainingOffsetAmount', title: '可冲抵余额', align: 'right', width: 112, render: (p) => <span className="font-semibold text-primary">{formatMoney(p.remainingOffsetAmount)}</span> },
    { key: 'kingdeeVoucherNo', title: '金蝶凭证', width: 132, render: (p) => <span className="font-mono text-xs text-muted-foreground">{p.kingdeeVoucherNo ?? '-'}</span> },
    {
      key: 'status',
      title: '状态',
      width: 115,
      render: (p) => <StatusBadge tone={getSrmStatusTone(p.status)}>{p.status}</StatusBadge>,
    },
    {
      key: 'actions',
      title: '操作',
      width: 125,
      fixedRight: true,
      render: (p) =>
        p.status === '待财务审核' || p.status === '待线下打款' ? (
          <Button
            variant="link"
            size="xs"
            className="px-0"
            onClick={() => {
              setPrepayPayTarget(p)
              setPrepayBankNo(`CMB-PRE-${String(Math.floor(1000 + Math.random() * 8999))}`)
            }}
          >
            审核并打款
          </Button>
        ) : (
          <span className="font-mono text-xs text-muted-foreground">{p.bankReceiptNo ?? '已入账'}</span>
        ),
    },
  ]

  const invMatchRecon = invMatchTarget ? srm.reconStatements.find((r) => r.reconNo === invMatchTarget.reconNo) : undefined
  const invMatchDocs = invMatchRecon ? srm.erpInouts.filter((d) => invMatchRecon.docNos.includes(d.erpDocNo)) : []

  return (
    <PageContainer>
      <PageHeader
        title="发票核验与付款"
        description="全司发票防重与 PO-CGRK-发票三单匹配校验，线下网银实付登记后自动推送金蝶云·星空核销应付账款"
        actions={
          <Button onClick={() => setOpenPrepay(true)}>
            <Plus /> 发起预付申请
          </Button>
        }
      />

      <MetricStrip items={metrics} columns={4} />

      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4">
        <TabsList variant="line">
          <TabsTrigger value="payments">付款申请与金蝶核销（{srm.payments.length}）</TabsTrigger>
          <TabsTrigger value="invoices">发票登记与三单校验（{srm.invoices.length}）</TabsTrigger>
          <TabsTrigger value="prepayments">合同预付款台账（{srm.prepayments.length}）</TabsTrigger>
        </TabsList>

        <TabsContent value="payments" className="space-y-4">
          <SearchPanel
            onSearch={() => {}}
            onReset={() => {
              setPayKeyword('')
              setPayTypeFilter(ALL)
              setPayStatusFilter(ALL)
            }}
          >
            <SearchField label="付款单 / 发票 / 供应商">
              <Input value={payKeyword} onChange={(e) => setPayKeyword(e.target.value)} placeholder="输入单号、发票号或供应商" />
            </SearchField>
            <SearchField label="付款性质">
              <OptionSelect value={payTypeFilter} onChange={setPayTypeFilter} options={payTypeOptions} withAll />
            </SearchField>
            <SearchField label="打款审批状态">
              <OptionSelect value={payStatusFilter} onChange={setPayStatusFilter} options={payAuditOptions} withAll />
            </SearchField>
          </SearchPanel>
          <TableCard>
            <DataTable columns={payColumns} data={filteredPayments} rowKey={(p) => p.payAppNo} />
          </TableCard>
        </TabsContent>

        <TabsContent value="invoices" className="space-y-4">
          <SearchPanel
            onSearch={() => {}}
            onReset={() => {
              setInvKeyword('')
              setInvTypeFilter(ALL)
              setInvStatusFilter(ALL)
            }}
          >
            <SearchField label="发票号码 / 对账单 / 供应商">
              <Input value={invKeyword} onChange={(e) => setInvKeyword(e.target.value)} placeholder="输入发票号、对账单号或供应商" />
            </SearchField>
            <SearchField label="票据类型">
              <OptionSelect value={invTypeFilter} onChange={setInvTypeFilter} options={invTypeOptions} withAll />
            </SearchField>
            <SearchField label="财务复核状态">
              <OptionSelect value={invStatusFilter} onChange={setInvStatusFilter} options={invAuditOptions} withAll />
            </SearchField>
          </SearchPanel>
          <TableCard>
            <DataTable columns={invColumns} data={filteredInvoices} rowKey={(i) => i.id} />
          </TableCard>
        </TabsContent>

        <TabsContent value="prepayments">
          <TableCard>
            <DataTable columns={prepayColumns} data={srm.prepayments} rowKey={(p) => p.prepayNo} />
          </TableCard>
        </TabsContent>
      </Tabs>

      {/* 三单匹配（PO-CGRK-发票）校验状态弹窗 */}
      <Dialog open={Boolean(invMatchTarget)} onOpenChange={(o) => !o && setInvMatchTarget(undefined)}>
        <DialogContent className="sm:max-w-[720px]">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <FileCheck2 className="size-4 text-primary" />
              三单匹配校验详情 · {invMatchTarget?.invoiceNo}
            </DialogTitle>
            <DialogDescription>比对采购订单(PO)、ERP入库/采退(CGRK/CTCK)、对账单与数电发票税额/税号校验结果</DialogDescription>
          </DialogHeader>
          {invMatchTarget && (() => {
            const rate = invMatchTarget.taxRate ?? 13
            const excl = invMatchTarget.amountExclTax ?? Number((invMatchTarget.amountTaxIncl / (1 + rate / 100)).toFixed(2))
            const tax = invMatchTarget.taxAmount ?? Number((invMatchTarget.amountTaxIncl - excl).toFixed(2))
            const diffAmt = invMatchRecon ? Math.abs(invMatchTarget.amountTaxIncl - invMatchRecon.netPayableAmount) : 0
            return (
              <div className="space-y-4">
                <Descriptions
                  columns={2}
                  items={[
                    { label: '发票号码', value: <span className="font-mono font-medium">{invMatchTarget.invoiceNo}</span> },
                    { label: '三单匹配结论', value: <StatusBadge tone={getSrmStatusTone(invMatchTarget.threeWayMatchStatus ?? '三单匹配通过')}>{invMatchTarget.threeWayMatchStatus ?? '三单匹配通过'}</StatusBadge> },
                    { label: '购方税号校验', value: `${invMatchTarget.buyerTaxNo ?? '91440300MA51QS001A'}（${invMatchTarget.buyerTaxNoMatch ? '匹配强盛主体' : '不匹配'}）` },
                    { label: '销方税号校验', value: `${invMatchTarget.sellerTaxNo ?? '-'}（${invMatchTarget.duplicateCheckPassed ? '全司查重通过' : '重号拦截'}）` },
                    { label: '不含税 / 税额', value: `${formatMoney(excl)} / ${formatMoney(tax)}（税率 ${rate}%）` },
                    { label: '金蝶发票凭证', value: <span className="font-mono">{invMatchTarget.kingdeeVoucherNo ?? '复核通过后生成'}</span> },
                  ]}
                />
                <div className="rounded-md border bg-muted/25 p-3">
                  <div className="mb-2 text-xs font-semibold text-foreground">PO - CGRK - 发票金额核对链</div>
                  <div className="grid grid-cols-3 gap-3 text-xs">
                    <div className="rounded border bg-card p-2.5">
                      <div className="text-muted-foreground">来源 PO 单据</div>
                      <div className="mt-1 font-mono font-medium">{Array.from(new Set(invMatchDocs.map((d) => d.poNo))).join('、') || '-'}</div>
                    </div>
                    <div className="rounded border bg-card p-2.5">
                      <div className="text-muted-foreground">对账单净额 ({invMatchTarget.reconNo})</div>
                      <div className="mt-1 font-semibold tabular-nums">{invMatchRecon ? formatMoney(invMatchRecon.netPayableAmount) : '-'}</div>
                    </div>
                    <div className="rounded border bg-card p-2.5">
                      <div className="text-muted-foreground">发票价税合计 / 差额</div>
                      <div className="mt-1 font-semibold tabular-nums">
                        {formatMoney(invMatchTarget.amountTaxIncl)}
                        <span className={diffAmt > 0.01 ? 'ml-1.5 text-red-600' : 'ml-1.5 text-emerald-700'}>
                          ({diffAmt > 0.01 ? `差异 ${formatMoney(diffAmt)}` : '零差异'})
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )
          })()}
          <DialogFooter>
            <Button variant="outline" onClick={() => setInvMatchTarget(undefined)}>关闭</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* 金蝶AP凭证与银行回单核销详情弹窗 */}
      <Dialog open={Boolean(payDetailTarget)} onOpenChange={(o) => !o && setPayDetailTarget(undefined)}>
        <DialogContent className="sm:max-w-[680px]">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Landmark className="size-4 text-primary" />
              金蝶AP凭证与网银回单核销详情 · {payDetailTarget?.payAppNo}
            </DialogTitle>
            <DialogDescription>展示收款银企信息、线下网银回单凭证与金蝶云·星空应付核销链路</DialogDescription>
          </DialogHeader>
          {payDetailTarget && (
            <div className="space-y-4">
              <Descriptions
                columns={2}
                items={[
                  { label: '付款申请单', value: <span className="font-mono">{payDetailTarget.payAppNo}</span> },
                  { label: '正式付款单', value: <span className="font-mono font-medium">{payDetailTarget.payOrderNo ?? '尚未生成'}</span> },
                  { label: '收款供应商', value: `${payDetailTarget.supCode} ${payDetailTarget.supName}` },
                  { label: '付款金额', value: <span className="font-semibold text-primary tabular-nums">{formatMoney(payDetailTarget.amount)}</span> },
                  { label: '收款开户行', value: payDetailTarget.bankName ?? '-' },
                  { label: '收款银行账号', value: <span className="font-mono">{payDetailTarget.bankAccount ?? '-'}</span> },
                  { label: '网银回单号', value: <span className="font-mono">{payDetailTarget.bankReceiptNo ?? '待打款登记'}</span> },
                  { label: '实际打款时间', value: payDetailTarget.paidAt ?? '-' },
                  { label: '金蝶核销状态', value: <StatusBadge tone={getSrmStatusTone(payDetailTarget.kingdeeSyncStatus)}>{payDetailTarget.kingdeeSyncStatus}</StatusBadge> },
                  { label: '金蝶AP凭证号', value: <span className="font-mono font-medium">{payDetailTarget.kingdeeVoucherNo ?? '-'}</span> },
                  { label: '财务审批人', value: payDetailTarget.approver ?? '待审批' },
                  { label: '关联出入库单', value: payDetailTarget.relatedInoutNos.length > 0 ? payDetailTarget.relatedInoutNos.join('、') : '合同预付款（无入库单）' },
                ]}
              />
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setPayDetailTarget(undefined)}>关闭</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <FormDialog
        open={Boolean(payTarget)}
        onOpenChange={(o) => !o && setPayTarget(undefined)}
        title={`登记线下网银打款 · ${payTarget?.payAppNo ?? ''}`}
        description="登记打款回单号后，系统将自动推送金蝶ERP核销应付账款并同步完结对账单"
        onSubmit={() => {
          if (!payTarget) return
          const res = markOfflinePaidAndPushKingdeeAction(payTarget.payAppNo, bankReceiptNo, actor)
          if (res.ok) {
            toast.success(res.message)
            setPayTarget(undefined)
          } else toast.error(res.message)
        }}
      >
        <div className="space-y-3">
          <div className="text-sm">应付金额：<span className="font-semibold text-primary">{payTarget ? formatMoney(payTarget.amount) : ''}</span></div>
          <FormField label="银行付款回单号" required>
            <Input value={bankReceiptNo} onChange={(e) => setBankReceiptNo(e.target.value)} />
          </FormField>
        </div>
      </FormDialog>

      <FormDialog
        open={openPrepay}
        onOpenChange={setOpenPrepay}
        title="发起合同预付款申请"
        onSubmit={() => {
          const targetPo = srm.purchaseOrders.find((p) => p.poNo === poNo)
          const res = createPrepaymentAction({
            supCode: targetPo?.supCode ?? '',
            poNo,
            applyAmount: Number(prepayAmount) || 0,
            actor,
            channel: '采购PC工作台',
          })
          if (res.ok) {
            toast.success(res.message)
            setOpenPrepay(false)
          } else toast.error(res.message)
        }}
      >
        <div className="space-y-4">
          <FormField label="关联采购订单" required>
            <OptionSelect value={poNo} onChange={setPoNo} options={poOptions} />
          </FormField>
          <FormField label="申请预付金额(元)" required>
            <Input type="number" step="0.01" value={prepayAmount} onChange={(e) => setPrepayAmount(e.target.value)} />
          </FormField>
        </div>
      </FormDialog>

      <FormDialog
        open={Boolean(prepayPayTarget)}
        onOpenChange={(o) => !o && setPrepayPayTarget(undefined)}
        title={`预付款核准与线下打款 · ${prepayPayTarget?.prepayNo ?? ''}`}
        onSubmit={() => {
          if (!prepayPayTarget) return
          approvePrepaymentAndMarkPaidAction(prepayPayTarget.prepayNo, prepayBankNo, actor)
          toast.success('预付款已登记打款并生成可冲抵余额，后续对账将自动抵扣')
          setPrepayPayTarget(undefined)
        }}
      >
        <FormField label="银行预付回单号" required>
          <Input value={prepayBankNo} onChange={(e) => setPrepayBankNo(e.target.value)} />
        </FormField>
      </FormDialog>
    </PageContainer>
  )
}

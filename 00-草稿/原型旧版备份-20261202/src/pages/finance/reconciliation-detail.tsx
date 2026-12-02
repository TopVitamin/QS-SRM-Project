import { useMemo, useState } from 'react'
import { FileCheck2, FileSearch, PlusCircle, Printer } from 'lucide-react'
import { useNavigate, useParams } from 'react-router'
import { toast } from 'sonner'
import { type Column, DataTable } from '@/components/common/data-table'
import { Descriptions, FooterBar, ProcessStepper, type ProcessStep, SectionCard } from '@/components/common/detail-layout'
import { EmptyState } from '@/components/common/empty-state'
import { FormDialog, FormField } from '@/components/common/form-dialog'
import { OptionSelect } from '@/components/common/option-select'
import { PageContainer, PageHeader } from '@/components/common/page-header'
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
  type AuditLogRecord,
  type DeductionRecord,
  type ErpInoutRecord,
  useSrmState,
} from '@/data/srmWorkspace'
import { getSrmStatusTone } from '@/lib/dict'
import { formatMoney, formatNumber } from '@/lib/format'

export default function ReconciliationDetailPage() {
  const { reconNo } = useParams()
  const navigate = useNavigate()
  const srm = useSrmState()
  const recon = srm.reconStatements.find((r) => r.reconNo === reconNo)
  const back = () => navigate('/finance/reconciliation')

  const [openThreeWay, setOpenThreeWay] = useState(false)
  const [openSimulate, setOpenSimulate] = useState(false)
  const [simPeriod, setSimPeriod] = useState('2026-12期')
  const [simSupCode, setSimSupCode] = useState('')

  const docs = useMemo(
    () => (recon ? srm.erpInouts.filter((d) => recon.docNos.includes(d.erpDocNo)) : []),
    [recon, srm.erpInouts],
  )
  const cgrkDocs = useMemo(() => docs.filter((d) => d.docType === 'CGRK'), [docs])
  const ctckDocs = useMemo(() => docs.filter((d) => d.docType === 'CTCK'), [docs])
  const adjList = useMemo(
    () => (recon ? srm.deductions.filter((a) => recon.adjNos.includes(a.adjNo) || a.lockedReconNo === recon.reconNo) : []),
    [recon, srm.deductions],
  )
  const prepay = useMemo(
    () => (recon?.prepayNo ? srm.prepayments.find((p) => p.prepayNo === recon.prepayNo) : undefined),
    [recon, srm.prepayments],
  )
  const relatedInvoices = useMemo(
    () => (recon ? srm.invoices.filter((i) => i.reconNo === recon.reconNo) : []),
    [recon, srm.invoices],
  )
  const relatedLogs = useMemo(() => {
    if (!recon) return []
    return srm.auditLogs.filter(
      (l) => l.target === recon.reconNo || recon.docNos.includes(l.target) || l.detail.includes(recon.reconNo),
    )
  }, [recon, srm.auditLogs])

  const unlockedDocs = useMemo(() => srm.erpInouts.filter((d) => !d.reconLocked), [srm.erpInouts])
  const simSupOptions = useMemo(() => {
    const codes = Array.from(new Set(unlockedDocs.map((d) => d.supCode)))
    return codes.map((c) => {
      const sup = srm.suppliers.find((s) => s.supCode === c)
      return { label: `${c} ${sup?.shortName ?? ''}`, value: c }
    })
  }, [unlockedDocs, srm.suppliers])

  const targetSimSup = simSupCode || simSupOptions[0]?.value || ''
  const simCandidates = useMemo(
    () => unlockedDocs.filter((d) => d.supCode === targetSimSup),
    [unlockedDocs, targetSimSup],
  )
  const simCgrk = simCandidates.filter((d) => d.docType === 'CGRK').reduce((s, d) => s + d.amountTaxIncl, 0)
  const simCtck = simCandidates.filter((d) => d.docType === 'CTCK').reduce((s, d) => s + d.amountTaxIncl, 0)
  const simNet = Math.max(0, simCgrk - simCtck)

  if (!recon) {
    return (
      <PageContainer>
        <PageHeader title="对账单详情" onBack={back} />
        <div className="panel">
          <EmptyState icon={FileSearch} className="py-20" title="未找到对账单" action={<Button onClick={back}>返回列表</Button>} />
        </div>
      </PageContainer>
    )
  }

  const steps: ProcessStep[] = (() => {
    const isDispute = recon.status === '异议退回'
    const confirmed = ['已确认待开票', '已开票待付款', '已结清'].includes(recon.status)
    const invoiced = ['已开票待付款', '已结清'].includes(recon.status)
    const settled = recon.status === '已结清'
    return [
      { title: 'ERP单据抽取锁账', description: `${recon.docNos.length} 笔出入库单`, status: 'done' },
      {
        title: '供应商对账确认',
        description: isDispute ? '已发起异议退回' : confirmed ? `${recon.confirmChannel ?? 'PC门户'} 已确认` : '待供应商确认',
        status: isDispute ? 'error' : confirmed ? 'done' : 'current',
      },
      {
        title: '登记发票与三单匹配',
        description: invoiced ? `已登记 ${relatedInvoices.length} 张发票` : '确认后解锁开票',
        status: invoiced ? 'done' : confirmed ? 'current' : 'upcoming',
      },
      {
        title: '财务审批与付款核销',
        description: settled ? '已完成线下打款' : invoiced ? '待审批/打款' : '待开票后触发',
        status: settled ? 'done' : invoiced ? 'current' : 'upcoming',
      },
      {
        title: '金蝶AP凭证归档',
        description: recon.kingdeeVoucherNo ?? '待推送核销',
        status: settled ? 'done' : 'upcoming',
      },
    ]
  })()

  const cgrkColumns: Column<ErpInoutRecord>[] = [
    { key: 'erpDocNo', title: 'CGRK入库单号', width: 145, render: (d) => <span className="font-mono font-medium">{d.erpDocNo}</span> },
    { key: 'poNo', title: '来源PO', width: 120, render: (d) => <span className="font-mono">{d.poNo}</span> },
    { key: 'asnNo', title: '关联ASN', width: 125, render: (d) => <span className="font-mono text-muted-foreground">{d.asnNo ?? '-'}</span> },
    {
      key: 'spName',
      title: '入库商品',
      render: (d) => (
        <div>
          <div className="font-medium">{d.spName}</div>
          <div className="font-mono text-xs text-muted-foreground">{d.spCode} · 批次 {d.batchNo}</div>
        </div>
      ),
    },
    { key: 'warehouseLocation', title: '收货库位', width: 115, render: (d) => d.warehouseLocation ?? d.destName },
    {
      key: 'qty',
      title: '实收 / 良品',
      align: 'right',
      width: 110,
      render: (d) => `${formatNumber(d.qty)} / ${formatNumber(d.goodQty)}`,
    },
    {
      key: 'iqcPassRate',
      title: 'IQC良率',
      align: 'right',
      width: 85,
      render: (d) => (d.iqcPassRate !== undefined ? `${d.iqcPassRate.toFixed(1)}%` : '-'),
    },
    {
      key: 'amountExclTax',
      title: '不含税额',
      align: 'right',
      width: 110,
      render: (d) => formatMoney(d.amountExclTax ?? d.amountTaxIncl / (1 + (d.taxRate ?? 13) / 100)),
    },
    {
      key: 'amountTaxIncl',
      title: '含税对账额',
      align: 'right',
      width: 115,
      render: (d) => <span className="font-medium">{formatMoney(d.amountTaxIncl)}</span>,
    },
    { key: 'kingdeeVoucherNo', title: '暂估凭证', width: 140, render: (d) => <span className="font-mono text-xs text-muted-foreground">{d.kingdeeVoucherNo ?? d.kingdeeEstimateStatus}</span> },
  ]

  const ctckColumns: Column<ErpInoutRecord>[] = [
    { key: 'erpDocNo', title: 'CTCK采退单号', width: 145, render: (d) => <span className="font-mono font-medium">{d.erpDocNo}</span> },
    { key: 'poNo', title: '原PO号', width: 120, render: (d) => <span className="font-mono">{d.poNo}</span> },
    { key: 'spName', title: '退货商品' },
    { key: 'qty', title: '退货数量', align: 'right', width: 95, render: (d) => formatNumber(d.qty) },
    { key: 'priceTaxIncl', title: '含税单价', align: 'right', width: 100, render: (d) => formatMoney(d.priceTaxIncl) },
    {
      key: 'amountTaxIncl',
      title: '扣减含税额',
      align: 'right',
      width: 115,
      render: (d) => <span className="font-medium text-red-600">-{formatMoney(d.amountTaxIncl)}</span>,
    },
    {
      key: 'returnConfirmStatus',
      title: '确认状态',
      width: 115,
      render: (d) => <StatusBadge tone={getSrmStatusTone(d.returnConfirmStatus ?? '待供应商确认')}>{d.returnConfirmStatus ?? '待供应商确认'}</StatusBadge>,
    },
    { key: 'defectReason', title: '不良/退货原因', render: (d) => d.defectReason ?? d.eightDReportNo ?? '-' },
  ]

  const adjColumns: Column<DeductionRecord>[] = [
    { key: 'adjNo', title: '调整单号', width: 140, render: (a) => <span className="font-mono">{a.adjNo}</span> },
    { key: 'direction', title: '方向', width: 85 },
    { key: 'category', title: '调整分类', width: 125 },
    { key: 'basisDocNo', title: '依据单号', width: 135, render: (a) => <span className="font-mono">{a.basisDocNo}</span> },
    { key: 'eightDReportNo', title: '8D报告号', width: 135, render: (a) => <span className="font-mono text-muted-foreground">{a.eightDReportNo ?? '-'}</span> },
    {
      key: 'amount',
      title: '调整金额',
      align: 'right',
      width: 110,
      render: (a) => <span className="font-medium text-red-600">{a.direction === '扣款' ? '-' : '+'}{formatMoney(a.amount)}</span>,
    },
    { key: 'reason', title: '扣款依据说明' },
    { key: 'auditStatus', title: '状态', width: 105, render: (a) => <StatusBadge tone={getSrmStatusTone(a.auditStatus)}>{a.auditStatus}</StatusBadge> },
  ]

  const logColumns: Column<AuditLogRecord>[] = [
    { key: 'time', title: '操作时间', width: 145, className: 'text-muted-foreground' },
    { key: 'channel', title: '操作终端', width: 120 },
    { key: 'actor', title: '操作人', width: 140 },
    { key: 'action', title: '动作', width: 135 },
    { key: 'target', title: '单据对象', width: 140, render: (l) => <span className="font-mono">{l.target}</span> },
    { key: 'detail', title: '详情说明' },
  ]

  const taxRate = recon.taxRate ?? 13
  const exclTax = recon.amountExclTax ?? Number((recon.netPayableAmount / (1 + taxRate / 100)).toFixed(2))
  const taxAmt = recon.taxAmount ?? Number((recon.netPayableAmount - exclTax).toFixed(2))

  return (
    <PageContainer className="flex min-h-full flex-col">
      <PageHeader
        title={`对账单 ${recon.reconNo}`}
        extra={<StatusBadge tone={getSrmStatusTone(recon.status)}>{recon.status}</StatusBadge>}
        description={`对账期间：${recon.period} · 归属部门：${recon.buyerDept ?? '供应链中心'} · 生成时间：${recon.createdAt}`}
        onBack={back}
        actions={
          <div className="flex items-center gap-2">
            <Button variant="outline" onClick={() => setOpenSimulate(true)}>
              <PlusCircle /> 模拟生成下期对账单
            </Button>
            <Button variant="outline" onClick={() => setOpenThreeWay(true)}>
              <FileCheck2 /> 查看三单匹配
            </Button>
            <Button variant="outline" onClick={() => window.print()}>
              <Printer /> 打印对账单
            </Button>
          </div>
        }
      />

      <ProcessStepper steps={steps} />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
        {[
          { label: `合格入库 (${cgrkDocs.length}笔 CGRK)`, value: formatMoney(recon.cgrkAmount), sub: '含税入库暂估总计' },
          { label: `采退扣减 (${ctckDocs.length}笔 CTCK)`, value: `-${formatMoney(recon.ctckAmount)}`, sub: '采购退货红字冲抵' },
          { label: `品质/逾期扣款 (${adjList.length}笔)`, value: `-${formatMoney(recon.deductionAmount)}`, sub: '关联8D质量/违约单' },
          { label: '预付款冲抵', value: `-${formatMoney(recon.prepayOffsetAmount)}`, sub: recon.prepayNo ? `来源 ${recon.prepayNo}` : '无预付抵扣' },
          {
            label: '应付结算净额',
            value: formatMoney(recon.netPayableAmount),
            sub: `不含税 ${formatMoney(exclTax)} · 税 ${formatMoney(taxAmt)}`,
            primary: true,
          },
        ].map((box) => (
          <div key={box.label} className="panel p-3.5">
            <div className="text-xs text-muted-foreground">{box.label}</div>
            <div className={`mt-1.5 text-lg font-semibold tabular-nums ${box.primary ? 'text-primary' : 'text-foreground'}`}>
              {box.value}
            </div>
            <div className="mt-1 truncate text-[11px] text-muted-foreground">{box.sub}</div>
          </div>
        ))}
      </div>

      <SectionCard title="对账协同基本信息">
        <Descriptions
          columns={3}
          items={[
            { label: '对账单号', value: <span className="font-mono font-medium">{recon.reconNo}</span> },
            { label: '供应商', value: `${recon.supCode} ${recon.supName}` },
            { label: '对账期间', value: recon.period },
            { label: '币种 / 税率', value: `${recon.currency ?? 'CNY'} · 增值税 ${taxRate}%` },
            { label: '不含税 / 税额', value: <span className="tabular-nums">{formatMoney(exclTax)} / {formatMoney(taxAmt)}</span> },
            { label: '财务负责人', value: recon.ownerName ?? '阿兰（财务中心）' },
            { label: '确认渠道/时间', value: recon.confirmChannel ? `${recon.confirmChannel} · ${recon.confirmedAt ?? '-'}` : '尚未确认' },
            { label: '金蝶AP凭证号', value: <span className="font-mono">{recon.kingdeeVoucherNo ?? '待核销生成'}</span> },
            { label: '异议原因说明', value: recon.disputeReason ?? '无异议' },
          ]}
        />
      </SectionCard>

      <SectionCard
        title="对账明细核验与协同轨迹"
        description="严格锁定关联 CGRK/CTCK 源头单据与扣款/预付台账，异议退回即自动解锁源头单据"
        bodyClassName="pt-3"
      >
        <Tabs defaultValue="cgrk" className="space-y-3">
          <TabsList variant="line">
            <TabsTrigger value="cgrk">关联CGRK入库单明细（{cgrkDocs.length}）</TabsTrigger>
            <TabsTrigger value="ctck">关联CTCK采退扣减（{ctckDocs.length}）</TabsTrigger>
            <TabsTrigger value="adj">品质扣款与预付款冲抵（{adjList.length + (prepay ? 1 : 0)}）</TabsTrigger>
            <TabsTrigger value="logs">对账操作与开票记录（{relatedLogs.length + relatedInvoices.length}）</TabsTrigger>
          </TabsList>

          <TabsContent value="cgrk">
            <DataTable columns={cgrkColumns} data={cgrkDocs} rowKey={(d) => d.erpDocNo} emptyText="本账期无关联 CGRK 入库单" />
          </TabsContent>

          <TabsContent value="ctck">
            <DataTable columns={ctckColumns} data={ctckDocs} rowKey={(d) => d.erpDocNo} emptyText="本账期无关联 CTCK 采购退货单" />
          </TabsContent>

          <TabsContent value="adj" className="space-y-4">
            <DataTable columns={adjColumns} data={adjList} rowKey={(a) => a.adjNo} emptyText="本账期无品质或逾期扣款调整单" />
            {prepay && (
              <div className="rounded-md border bg-muted/20 p-3.5">
                <div className="mb-2 text-xs font-semibold text-foreground">关联预付款冲抵明细</div>
                <Descriptions
                  columns={4}
                  items={[
                    { label: '预付单号', value: <span className="font-mono">{prepay.prepayNo}</span> },
                    { label: '关联合同/PO', value: <span className="font-mono">{prepay.contractNo} / {prepay.poNo}</span> },
                    { label: '已打款金额', value: formatMoney(prepay.paidAmount) },
                    { label: '本次冲抵额', value: <span className="font-semibold text-amber-700">{formatMoney(recon.prepayOffsetAmount)}</span> },
                  ]}
                />
              </div>
            )}
          </TabsContent>

          <TabsContent value="logs" className="space-y-4">
            {relatedInvoices.length > 0 && (
              <div className="rounded-md border bg-muted/20 p-3">
                <div className="mb-2 text-xs font-semibold text-foreground">已关联发票单据</div>
                <div className="flex flex-wrap gap-3 text-xs">
                  {relatedInvoices.map((inv) => (
                    <div key={inv.id} className="flex items-center gap-2 rounded border bg-card px-3 py-1.5">
                      <span className="font-mono font-medium">{inv.invoiceNo}</span>
                      <span className="text-muted-foreground">{inv.invoiceType}</span>
                      <span className="font-medium tabular-nums">{formatMoney(inv.amountTaxIncl)}</span>
                      <StatusBadge tone={getSrmStatusTone(inv.auditStatus)}>{inv.auditStatus}</StatusBadge>
                    </div>
                  ))}
                </div>
              </div>
            )}
            <DataTable columns={logColumns} data={relatedLogs} rowKey={(l) => l.id} emptyText="暂无关联协同操作日志" />
          </TabsContent>
        </Tabs>
      </SectionCard>

      <FooterBar extra="异议退回后将释放所有关联CGRK/CTCK对账锁，确认后即解锁供应商PC端登记发票">
        <Button variant="outline" onClick={back}>
          返回列表
        </Button>
        <Button onClick={() => setOpenThreeWay(true)}>三单匹配校验</Button>
      </FooterBar>

      <Dialog open={openThreeWay} onOpenChange={setOpenThreeWay}>
        <DialogContent className="sm:max-w-[700px]">
          <DialogHeader>
            <DialogTitle>PO - CGRK - 发票 三单匹配校验 · {recon.reconNo}</DialogTitle>
            <DialogDescription>自动溯源采购订单协议价与入库实收数量，核验发票价税合计一致性</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="grid grid-cols-3 gap-3">
              <div className="rounded-md border p-3">
                <div className="text-xs text-muted-foreground">1. 采购订单 (PO)</div>
                <div className="mt-1 font-mono text-sm font-semibold">{Array.from(new Set(docs.map((d) => d.poNo))).join('、') || '-'}</div>
                <div className="mt-1 text-xs text-muted-foreground">按确认成交单价快照锁价</div>
              </div>
              <div className="rounded-md border p-3">
                <div className="text-xs text-muted-foreground">2. 入库/采退净额 (ERP)</div>
                <div className="mt-1 text-sm font-semibold tabular-nums">{formatMoney(recon.netPayableAmount)}</div>
                <div className="mt-1 text-xs text-muted-foreground">{cgrkDocs.length} 笔入库 / {ctckDocs.length} 笔采退</div>
              </div>
              <div className="rounded-md border p-3">
                <div className="text-xs text-muted-foreground">3. 登记发票 (Invoice)</div>
                <div className="mt-1 text-sm font-semibold tabular-nums">
                  {relatedInvoices.length > 0 ? formatMoney(relatedInvoices.reduce((s, i) => s + i.amountTaxIncl, 0)) : '未开票'}
                </div>
                <div className="mt-1 text-xs text-muted-foreground">
                  {relatedInvoices[0]?.threeWayMatchStatus ?? '待供应商确认后登记'}
                </div>
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpenThreeWay(false)}>关闭</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <FormDialog
        open={openSimulate}
        onOpenChange={setOpenSimulate}
        title="模拟生成下期采购对账单（试算预览）"
        description="基于当前系统内尚未锁账（reconLocked=false）的 CGRK/CTCK 单据进行对账归集试算"
        submitText="确认试算归集"
        onSubmit={() => {
          if (simCandidates.length === 0) {
            toast.info('当前所选供应商暂无未锁账的 CGRK/CTCK 单据')
            return
          }
          toast.success(`已完成 ${targetSimSup} ${simPeriod} 试算：归集 ${simCandidates.length} 笔单据，预计应付净额 ${formatMoney(simNet)}`)
          setOpenSimulate(false)
        }}
      >
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <FormField label="归集账期" required>
              <Input value={simPeriod} onChange={(e) => setSimPeriod(e.target.value)} />
            </FormField>
            <FormField label="待归集供应商（含未锁账单据）" required>
              {simSupOptions.length > 0 ? (
                <OptionSelect value={targetSimSup} onChange={setSimSupCode} options={simSupOptions} />
              ) : (
                <Input value="全部单据已锁账" disabled />
              )}
            </FormField>
          </div>
          <div className="rounded-md border bg-muted/25 p-3 text-xs">
            <div className="mb-1.5 font-medium text-foreground">未锁账单据试算结果（共 {simCandidates.length} 笔）</div>
            <div className="grid grid-cols-3 gap-2">
              <div>合格入库：<span className="font-medium tabular-nums">{formatMoney(simCgrk)}</span></div>
              <div>采退扣减：<span className="font-medium text-red-600 tabular-nums">-{formatMoney(simCtck)}</span></div>
              <div>预计应结：<span className="font-semibold text-primary tabular-nums">{formatMoney(simNet)}</span></div>
            </div>
          </div>
        </div>
      </FormDialog>
    </PageContainer>
  )
}

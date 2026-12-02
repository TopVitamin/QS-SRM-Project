import { useMemo, useState } from 'react'
import { AlertTriangle, CheckCircle2, RotateCcw, ShieldAlert } from 'lucide-react'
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
  confirmReturnAction,
  type DeductionRecord,
  type ErpInoutRecord,
  useSrmState,
} from '@/data/srmWorkspace'
import { ALL, getSrmStatusTone, stringsToOptions } from '@/lib/dict'
import { formatMoney, formatNumber } from '@/lib/format'
import { useSrmPortalContext } from '@/lib/srm-context'

const returnStatusOptions = stringsToOptions(['待供应商确认', '供应商已确认', '退货已发运'])

export default function PortalReturnsPage() {
  const srm = useSrmState()
  const ctx = useSrmPortalContext()
  const sup = srm.suppliers.find((s) => s.supCode === ctx.currentSupCode) ?? srm.suppliers[0]
  const actor = `${sup.contactName}（供应商PC端）`

  const myReturns = useMemo(() => srm.erpInouts.filter((d) => d.supCode === sup.supCode && d.docType === 'CTCK'), [srm.erpInouts, sup.supCode])
  const myDeductions = useMemo(() => srm.deductions.filter((d) => d.supCode === sup.supCode), [srm.deductions, sup.supCode])

  const [kw, setKw] = useState('')
  const [statusFilter, setStatusFilter] = useState(ALL)
  const [targetDoc, setTargetDoc] = useState<ErpInoutRecord>()
  const [trackingNo, setTrackingNo] = useState('')
  const [detailReturn, setDetailReturn] = useState<ErpInoutRecord>()

  const filteredReturns = useMemo(() => {
    const k = kw.trim().toLowerCase()
    return myReturns.filter(
      (r) =>
        (!k || r.erpDocNo.toLowerCase().includes(k) || r.poNo.toLowerCase().includes(k) || r.spName.toLowerCase().includes(k)) &&
        (statusFilter === ALL || (r.returnConfirmStatus ?? '待供应商确认') === statusFilter),
    )
  }, [myReturns, kw, statusFilter])

  const filteredDeductions = useMemo(() => {
    const k = kw.trim().toLowerCase()
    return myDeductions.filter(
      (d) => !k || d.adjNo.toLowerCase().includes(k) || d.basisDocNo.toLowerCase().includes(k) || d.reason.toLowerCase().includes(k),
    )
  }, [myDeductions, kw])

  const metrics: MetricItem[] = useMemo(() => {
    const pendingCount = myReturns.filter((r) => r.returnConfirmStatus === '待供应商确认').length
    const retAmt = myReturns.reduce((s, r) => s + r.amountTaxIncl, 0)
    const adjAmt = myDeductions.filter((d) => d.auditStatus === '已审核生效').reduce((s, d) => s + d.amount, 0)
    return [
      { key: 'ctck', label: '采购退货单 (CTCK)', value: myReturns.length, unit: '笔', hint: 'ERP已审核出库采退', icon: RotateCcw, tone: 'primary' },
      { key: 'pending', label: '待确认退货单', value: pendingCount, unit: '笔', hint: '请及时确认并回填物流单号', icon: AlertTriangle, tone: pendingCount > 0 ? 'warning' : 'default' },
      { key: 'retAmt', label: '采退扣减总额', value: formatMoney(retAmt), hint: '将在当期对账单内负项抵扣', icon: ShieldAlert, tone: 'danger' },
      { key: 'adjAmt', label: '已生效品质/逾期扣款', value: formatMoney(adjAmt), hint: `关联 ${myDeductions.length} 笔调整单`, icon: CheckCircle2, tone: 'default' },
    ]
  }, [myReturns, myDeductions])

  const retColumns: Column<ErpInoutRecord>[] = [
    {
      key: 'erpDocNo',
      title: '采退单 / 原PO',
      width: 136,
      render: (r) => (
        <div>
          <div className="font-mono font-medium">{r.erpDocNo}</div>
          <div className="font-mono text-[11px] text-muted-foreground">{r.poNo}</div>
        </div>
      ),
    },
    {
      key: 'spName',
      title: '退货商品与8D报告',
      render: (r) => (
        <div className="max-w-[175px]">
          <div className="truncate font-medium" title={r.spName}>{r.spName}</div>
          <div className="truncate text-[11px] text-muted-foreground">{r.eightDReportNo ?? r.spCode} · {r.defectReason ?? '来料不良退供'}</div>
        </div>
      ),
    },
    { key: 'qty', title: '退货量', align: 'right', width: 72, render: (r) => formatNumber(r.qty) },
    { key: 'amountTaxIncl', title: '扣减额', align: 'right', width: 100, render: (r) => <span className="font-semibold text-red-600">-{formatMoney(r.amountTaxIncl)}</span> },
    { key: 'returnTrackingNo', title: '退运物流单号', width: 122, render: (r) => <span className="font-mono text-xs">{r.returnTrackingNo ?? '-'}</span> },
    {
      key: 'returnConfirmStatus',
      title: '协同状态',
      width: 114,
      render: (r) => (
        <StatusBadge tone={getSrmStatusTone(r.returnConfirmStatus ?? '待供应商确认')}>
          {r.returnConfirmStatus ?? '待供应商确认'}
        </StatusBadge>
      ),
    },
    {
      key: 'actions',
      title: '操作',
      width: 135,
      fixedRight: true,
      render: (r) => (
        <div className="flex items-center gap-2.5">
          <Button variant="link" size="xs" className="px-0" onClick={() => setDetailReturn(r)}>
            详情
          </Button>
          {r.returnConfirmStatus === '待供应商确认' && (
            <Button
              variant="link"
              size="xs"
              className="px-0"
              onClick={() => {
                setTargetDoc(r)
                setTrackingNo(`SF-${String(Math.floor(100000 + Math.random() * 899999))}`)
              }}
            >
              确认并回填
            </Button>
          )}
        </div>
      ),
    },
  ]

  const adjColumns: Column<DeductionRecord>[] = [
    { key: 'adjNo', title: '扣款单号', width: 140, render: (d) => <span className="font-mono font-medium">{d.adjNo}</span> },
    { key: 'category', title: '扣款分类', width: 125 },
    { key: 'basisDocNo', title: '依据单号', width: 135, render: (d) => <span className="font-mono">{d.basisDocNo}</span> },
    { key: 'eightDReportNo', title: '8D整改单', width: 135, render: (d) => <span className="font-mono text-xs text-muted-foreground">{d.eightDReportNo ?? '-'}</span> },
    { key: 'amount', title: '扣款金额', align: 'right', width: 110, render: (d) => <span className="font-semibold text-red-600">-{formatMoney(d.amount)}</span> },
    { key: 'reason', title: '原因说明' },
    {
      key: 'auditStatus',
      title: '生效状态',
      width: 110,
      render: (d) => <StatusBadge tone={getSrmStatusTone(d.auditStatus)}>{d.auditStatus}</StatusBadge>,
    },
  ]

  return (
    <PageContainer>
      <PageHeader title="采退确认与扣款申诉" description={`当前租户：${sup.supCode} ${sup.name}，采退单在月末对账单内按负项抵扣且不恢复原PO可发额度`} />

      <MetricStrip items={metrics} columns={4} />

      <SearchPanel
        onSearch={() => {}}
        onReset={() => {
          setKw('')
          setStatusFilter(ALL)
        }}
      >
        <SearchField label="采退单 / PO / 商品 / 扣款单">
          <Input value={kw} onChange={(e) => setKw(e.target.value)} placeholder="输入CTCK单号、PO或商品" />
        </SearchField>
        <SearchField label="退货协同状态">
          <OptionSelect value={statusFilter} onChange={setStatusFilter} options={returnStatusOptions} withAll />
        </SearchField>
      </SearchPanel>

      <Tabs defaultValue="returns" className="space-y-4">
        <TabsList variant="line">
          <TabsTrigger value="returns">采购退货单 CTCK（{filteredReturns.length}）</TabsTrigger>
          <TabsTrigger value="deductions">品质与逾期扣款（{filteredDeductions.length}）</TabsTrigger>
        </TabsList>

        <TabsContent value="returns">
          <TableCard>
            <DataTable columns={retColumns} data={filteredReturns} rowKey={(r) => r.erpDocNo} />
          </TableCard>
        </TabsContent>

        <TabsContent value="deductions">
          <TableCard>
            <DataTable columns={adjColumns} data={filteredDeductions} rowKey={(d) => d.adjNo} />
          </TableCard>
        </TabsContent>
      </Tabs>

      <Dialog open={Boolean(detailReturn)} onOpenChange={(o) => !o && setDetailReturn(undefined)}>
        <DialogContent className="sm:max-w-[660px]">
          <DialogHeader>
            <DialogTitle>采退单(CTCK)与品质溯源详情 · {detailReturn?.erpDocNo}</DialogTitle>
            <DialogDescription>采退单由ERP红字冲减对账结算额，确认后请安排退运物流</DialogDescription>
          </DialogHeader>
          {detailReturn && (
            <Descriptions
              columns={2}
              items={[
                { label: '采退单号', value: <span className="font-mono font-medium">{detailReturn.erpDocNo}</span> },
                { label: '原PO / 采退单', value: <span className="font-mono">{detailReturn.poNo} / {detailReturn.cgthNo ?? '-'}</span> },
                { label: '退货商品', value: `${detailReturn.spCode} ${detailReturn.spName}`, span: 2 },
                { label: '退货数量', value: `${formatNumber(detailReturn.qty)} 件（批次 ${detailReturn.batchNo}）` },
                { label: '含税扣减额', value: <span className="font-semibold text-red-600">-{formatMoney(detailReturn.amountTaxIncl)}</span> },
                { label: '退货出库仓', value: `${detailReturn.destName} (${detailReturn.warehouseLocation ?? '-'})` },
                { label: '8D质量报告', value: <span className="font-mono">{detailReturn.eightDReportNo ?? '-'}</span> },
                { label: '不良原因', value: detailReturn.defectReason ?? 'IQC/产线检验不良退供', span: 2 },
                { label: '退运物流', value: `${detailReturn.trackingCompany ?? '-'} ${detailReturn.returnTrackingNo ?? '待回填'}` },
                { label: '协同状态', value: <StatusBadge tone={getSrmStatusTone(detailReturn.returnConfirmStatus ?? '待供应商确认')}>{detailReturn.returnConfirmStatus ?? '待供应商确认'}</StatusBadge> },
              ]}
            />
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setDetailReturn(undefined)}>关闭</Button>
            {detailReturn?.returnConfirmStatus === '待供应商确认' && (
              <Button
                onClick={() => {
                  const doc = detailReturn
                  setDetailReturn(undefined)
                  setTargetDoc(doc)
                  setTrackingNo(`SF-${String(Math.floor(100000 + Math.random() * 899999))}`)
                }}
              >
                确认并回填物流单号
              </Button>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <FormDialog
        open={Boolean(targetDoc)}
        onOpenChange={(o) => !o && setTargetDoc(undefined)}
        title={`确认采退单 · ${targetDoc?.erpDocNo ?? ''}`}
        onSubmit={() => {
          if (!targetDoc) return
          confirmReturnAction(targetDoc.erpDocNo, trackingNo, actor, 'PC门户')
          toast.success(`已确认采退单 ${targetDoc.erpDocNo}`)
          setTargetDoc(undefined)
        }}
      >
        <FormField label="退运/自提物流单号（选填）">
          <Input value={trackingNo} onChange={(e) => setTrackingNo(e.target.value)} placeholder="填写快递单号或车牌信息" />
        </FormField>
      </FormDialog>
    </PageContainer>
  )
}

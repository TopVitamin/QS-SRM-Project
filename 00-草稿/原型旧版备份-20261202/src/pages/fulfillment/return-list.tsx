import { useMemo, useState } from 'react'
import { AlertOctagon, FileWarning, Plus, RotateCcw, ShieldAlert } from 'lucide-react'
import { Link } from 'react-router'
import { toast } from 'sonner'
import { type Column, DataTable, TableCard } from '@/components/common/data-table'
import { Descriptions } from '@/components/common/detail-layout'
import { FormDialog, FormField } from '@/components/common/form-dialog'
import { type MetricItem, MetricStrip } from '@/components/common/metric-strip'
import { OptionSelect } from '@/components/common/option-select'
import { PageContainer, PageHeader } from '@/components/common/page-header'
import { SearchField, SearchPanel } from '@/components/common/search-panel'
import { StatusBadge } from '@/components/common/status-badge'
import { TablePagination } from '@/components/common/table-pagination'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Textarea } from '@/components/ui/textarea'
import {
  createDeductionAction,
  type DeductionRecord,
  type ErpInoutRecord,
  useSrmState,
} from '@/data/srmWorkspace'
import { useLocalTable } from '@/hooks/use-local-table'
import { ALL, getSrmStatusTone, stringsToOptions } from '@/lib/dict'
import { formatMoney, formatNumber } from '@/lib/format'
import { getActiveBuyerActor } from '@/lib/srm-context'

interface CtckQuery {
  keyword: string
  supCode: string
  confirmStatus: string
}

interface AdjQuery {
  keyword: string
  supCode: string
  direction: string
  auditStatus: string
}

const initCtckQuery: CtckQuery = { keyword: '', supCode: ALL, confirmStatus: ALL }
const initAdjQuery: AdjQuery = { keyword: '', supCode: ALL, direction: ALL, auditStatus: ALL }

const dirOptions = stringsToOptions(['扣款', '费用加计'])
const catOptions = stringsToOptions(['品质不良扣款', '逾期交货扣款', '模具/返修费用'])
const confirmStatusOptions = stringsToOptions(['待供应商确认', '供应商已确认', '退货已发运'])
const auditStatusOptions = stringsToOptions(['待审核', '已审核生效', '已驳回'])

function filterCtck(r: ErpInoutRecord, q: CtckQuery) {
  const kw = q.keyword.trim().toLowerCase()
  return (
    (!kw ||
      r.erpDocNo.toLowerCase().includes(kw) ||
      (r.cgthNo ?? '').toLowerCase().includes(kw) ||
      r.poNo.toLowerCase().includes(kw) ||
      (r.eightDReportNo ?? '').toLowerCase().includes(kw) ||
      r.spName.toLowerCase().includes(kw)) &&
    (q.supCode === ALL || r.supCode === q.supCode) &&
    (q.confirmStatus === ALL || (r.returnConfirmStatus ?? '待供应商确认') === q.confirmStatus)
  )
}

function filterAdj(d: DeductionRecord, q: AdjQuery) {
  const kw = q.keyword.trim().toLowerCase()
  return (
    (!kw ||
      d.adjNo.toLowerCase().includes(kw) ||
      d.basisDocNo.toLowerCase().includes(kw) ||
      (d.eightDReportNo ?? '').toLowerCase().includes(kw) ||
      d.reason.toLowerCase().includes(kw)) &&
    (q.supCode === ALL || d.supCode === q.supCode) &&
    (q.direction === ALL || d.direction === q.direction) &&
    (q.auditStatus === ALL || d.auditStatus === q.auditStatus)
  )
}

export default function ReturnListPage() {
  const srm = useSrmState()
  const actor = getActiveBuyerActor()
  const ctckDocs = useMemo(() => srm.erpInouts.filter((d) => d.docType === 'CTCK'), [srm.erpInouts])

  const [activeTab, setActiveTab] = useState<'ctck' | 'adj'>('ctck')
  const [openAdj, setOpenAdj] = useState(false)
  const [supCode, setSupCode] = useState('SUP-001')
  const [direction, setDirection] = useState<'扣款' | '费用加计'>('扣款')
  const [category, setCategory] = useState<DeductionRecord['category']>('品质不良扣款')
  const [amount, setAmount] = useState('1200')
  const [basisDocNo, setBasisDocNo] = useState('')
  const [reason, setReason] = useState('')

  const [detailCtck, setDetailCtck] = useState<ErpInoutRecord>()
  const [detailAdj, setDetailAdj] = useState<DeductionRecord>()

  const ctckTable = useLocalTable(ctckDocs, initCtckQuery, filterCtck)
  const adjTable = useLocalTable(srm.deductions, initAdjQuery, filterAdj)

  const supOptions = useMemo(
    () => srm.suppliers.map((s) => ({ label: `${s.supCode} ${s.shortName}`, value: s.supCode })),
    [srm.suppliers],
  )

  const stats = useMemo(() => {
    const ctckAmount = ctckDocs.reduce((s, d) => s + d.amountTaxIncl, 0)
    const activeDeductNet = srm.deductions
      .filter((d) => d.auditStatus === '已审核生效')
      .reduce((s, d) => (d.direction === '扣款' ? s + d.amount : s - d.amount), 0)
    const eightDSet = new Set<string>()
    ctckDocs.forEach((d) => d.eightDReportNo && eightDSet.add(d.eightDReportNo))
    srm.deductions.forEach((d) => d.eightDReportNo && eightDSet.add(d.eightDReportNo))
    return {
      ctckCount: ctckDocs.length,
      ctckAmount,
      activeDeductNet,
      eightDCount: eightDSet.size,
    }
  }, [ctckDocs, srm.deductions])

  const metrics: MetricItem[] = [
    {
      key: 'ctckCount',
      label: 'ERP采退单 (CTCK)',
      value: formatNumber(stats.ctckCount),
      unit: '笔',
      hint: '采退不恢复原PO可发额度',
      icon: RotateCcw,
      tone: 'default',
      active: activeTab === 'ctck',
      onClick: () => setActiveTab('ctck'),
    },
    {
      key: 'ctckAmount',
      label: '采退扣减总额',
      value: formatMoney(stats.ctckAmount),
      hint: '月末对账自动冲减应付货款',
      icon: AlertOctagon,
      tone: 'danger',
    },
    {
      key: 'deductNet',
      label: '生效质量/逾期净扣款',
      value: formatMoney(stats.activeDeductNet),
      hint: `共 ${srm.deductions.length} 笔调差单据`,
      icon: FileWarning,
      tone: 'warning',
      active: activeTab === 'adj',
      onClick: () => setActiveTab('adj'),
    },
    {
      key: 'eightD',
      label: '关联8D质量整改单',
      value: formatNumber(stats.eightDCount),
      unit: '份',
      hint: '点击列表单号可查看8D闭环详情',
      icon: ShieldAlert,
      tone: 'primary',
    },
  ]

  const ctckColumns: Column<ErpInoutRecord>[] = [
    {
      key: 'erpDocNo',
      title: '采退单 / 原PO',
      width: 132,
      render: (r) => (
        <div>
          <button type="button" onClick={() => setDetailCtck(r)} className="font-mono text-[13px] font-medium text-primary hover:underline">
            {r.erpDocNo}
          </button>
          <div className="truncate font-mono text-[11px] text-muted-foreground">
            <Link to={`/purchase/orders/${r.poNo}`} className="hover:underline">
              {r.poNo}
            </Link>
            {r.cgthNo ? ` · ${r.cgthNo.replace('CGTH-', 'TH-')}` : ''}
          </div>
        </div>
      ),
    },
    {
      key: 'supName',
      title: '供应商 / 退货商品',
      width: 168,
      render: (r) => (
        <div className="min-w-0">
          <div className="truncate text-[13px] font-medium" title={r.supName}>
            {r.supName}
          </div>
          <div className="truncate text-[11px] text-muted-foreground" title={r.spName}>
            {r.spName}
          </div>
        </div>
      ),
    },
    {
      key: 'amountTaxIncl',
      title: '采退数 / 扣减额',
      align: 'right',
      width: 108,
      render: (r) => (
        <div className="tabular-nums whitespace-nowrap">
          <div className="text-[13px] font-medium">{formatMoney(r.amountTaxIncl)}</div>
          <div className="text-[11px] text-muted-foreground">退 {formatNumber(r.qty)} 件</div>
        </div>
      ),
    },
    {
      key: 'logistics',
      title: '退货承运与单号',
      width: 128,
      render: (r) => (
        <div className="text-xs">
          <div className="truncate">{r.trackingCompany ?? '-'}</div>
          <div className="truncate font-mono text-[11px] text-muted-foreground">{r.returnTrackingNo ?? '待回填运单'}</div>
        </div>
      ),
    },
    {
      key: 'eightDReportNo',
      title: '8D整改 / 金蝶凭证',
      width: 142,
      render: (r) => (
        <div className="text-xs">
          <div className="truncate font-mono text-foreground">{r.eightDReportNo ?? '未关联8D'}</div>
          <div className="truncate font-mono text-[11px] text-muted-foreground">{r.kingdeeVoucherNo ?? r.kingdeeEstimateStatus}</div>
        </div>
      ),
    },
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
      width: 80,
      fixedRight: true,
      render: (r) => (
        <Button variant="link" size="xs" className="px-0" onClick={() => setDetailCtck(r)}>
          8D详情
        </Button>
      ),
    },
  ]

  const adjColumns: Column<DeductionRecord>[] = [
    {
      key: 'adjNo',
      title: '调差单 / 依据',
      width: 132,
      render: (d) => (
        <div>
          <button type="button" onClick={() => setDetailAdj(d)} className="font-mono text-[13px] font-medium text-primary hover:underline">
            {d.adjNo}
          </button>
          <div className="truncate font-mono text-[11px] text-muted-foreground">{d.basisDocNo}</div>
        </div>
      ),
    },
    {
      key: 'supName',
      title: '供应商',
      width: 145,
      render: (d) => (
        <div className="min-w-0">
          <div className="truncate font-medium" title={d.supName}>
            {d.supName}
          </div>
          <div className="text-[11px] text-muted-foreground">{d.supCode}</div>
        </div>
      ),
    },
    {
      key: 'category',
      title: '方向 / 费用分类',
      width: 120,
      render: (d) => (
        <div>
          <div className="text-xs font-medium">{d.direction}</div>
          <div className="truncate text-[11px] text-muted-foreground">{d.category}</div>
        </div>
      ),
    },
    {
      key: 'amount',
      title: '金额',
      align: 'right',
      width: 96,
      render: (d) => <span className="font-medium tabular-nums">{formatMoney(d.amount)}</span>,
    },
    {
      key: 'reason',
      title: '原因说明 / 8D单号',
      width: 180,
      render: (d) => (
        <div className="min-w-0">
          <div className="truncate text-xs" title={d.reason}>
            {d.reason}
          </div>
          <div className="truncate font-mono text-[11px] text-muted-foreground">
            {d.eightDReportNo ? `8D: ${d.eightDReportNo}` : `制单 ${d.creator ?? '-'}`}
          </div>
        </div>
      ),
    },
    {
      key: 'auditStatus',
      title: '审核状态',
      width: 102,
      render: (d) => <StatusBadge tone={getSrmStatusTone(d.auditStatus)}>{d.auditStatus}</StatusBadge>,
    },
    {
      key: 'actions',
      title: '操作',
      width: 78,
      fixedRight: true,
      render: (d) => (
        <Button variant="link" size="xs" className="px-0" onClick={() => setDetailAdj(d)}>
          详情
        </Button>
      ),
    },
  ]

  return (
    <PageContainer>
      <PageHeader
        title="采退协同与扣款"
        description="承接ERP采购退货出库单(CTCK)协同确认，联动8D质量整改闭环与品质索赔/逾期调差"
        actions={
          <Button onClick={() => setOpenAdj(true)}>
            <Plus /> 发起扣款/调差
          </Button>
        }
      />

      <MetricStrip items={metrics} />

      <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as 'ctck' | 'adj')} className="space-y-4">
        <TabsList variant="line">
          <TabsTrigger value="ctck">ERP采退单协同（{ctckDocs.length}）</TabsTrigger>
          <TabsTrigger value="adj">质量扣款与调差（{srm.deductions.length}）</TabsTrigger>
        </TabsList>

        <TabsContent value="ctck" className="space-y-4">
          <SearchPanel onSearch={ctckTable.search} onReset={ctckTable.reset}>
            <SearchField label="CTCK / 退货单 / PO / 8D单号">
              <Input
                value={ctckTable.draft.keyword}
                onChange={(e) => ctckTable.updateDraft({ keyword: e.target.value })}
                placeholder="输入CTCK、PO或8D报告号"
              />
            </SearchField>
            <SearchField label="供应商">
              <OptionSelect
                value={ctckTable.draft.supCode}
                onChange={(v) => ctckTable.updateDraft({ supCode: v })}
                options={supOptions}
                withAll
              />
            </SearchField>
            <SearchField label="协同状态">
              <OptionSelect
                value={ctckTable.draft.confirmStatus}
                onChange={(v) => ctckTable.updateDraft({ confirmStatus: v })}
                options={confirmStatusOptions}
                withAll
              />
            </SearchField>
          </SearchPanel>

          <TableCard footer={<TablePagination {...ctckTable.pagination} />}>
            <DataTable
              columns={ctckColumns}
              data={ctckTable.pageData}
              rowKey={(r) => r.erpDocNo}
              indexOffset={ctckTable.indexOffset}
            />
          </TableCard>
        </TabsContent>

        <TabsContent value="adj" className="space-y-4">
          <SearchPanel onSearch={adjTable.search} onReset={adjTable.reset}>
            <SearchField label="调差单号 / 依据单号 / 8D">
              <Input
                value={adjTable.draft.keyword}
                onChange={(e) => adjTable.updateDraft({ keyword: e.target.value })}
                placeholder="输入ADJ单号、依据单号或8D号"
              />
            </SearchField>
            <SearchField label="供应商">
              <OptionSelect
                value={adjTable.draft.supCode}
                onChange={(v) => adjTable.updateDraft({ supCode: v })}
                options={supOptions}
                withAll
              />
            </SearchField>
            <SearchField label="调差方向">
              <OptionSelect
                value={adjTable.draft.direction}
                onChange={(v) => adjTable.updateDraft({ direction: v })}
                options={dirOptions}
                withAll
              />
            </SearchField>
            <SearchField label="审核状态">
              <OptionSelect
                value={adjTable.draft.auditStatus}
                onChange={(v) => adjTable.updateDraft({ auditStatus: v })}
                options={auditStatusOptions}
                withAll
              />
            </SearchField>
          </SearchPanel>

          <TableCard footer={<TablePagination {...adjTable.pagination} />}>
            <DataTable
              columns={adjColumns}
              data={adjTable.pageData}
              rowKey={(d) => d.adjNo}
              indexOffset={adjTable.indexOffset}
            />
          </TableCard>
        </TabsContent>
      </Tabs>

      {/* CTCK 8D整改与退货详情弹窗 */}
      <Dialog open={Boolean(detailCtck)} onOpenChange={(o) => !o && setDetailCtck(undefined)}>
        <DialogContent className="sm:max-w-[660px]">
          <DialogHeader>
            <DialogTitle>采退与8D质量整改详情 · {detailCtck?.erpDocNo}</DialogTitle>
            <DialogDescription>核查不良品采退批次、8D整改单号、退货承运物流及金蝶红字暂估凭证</DialogDescription>
          </DialogHeader>
          {detailCtck && (
            <Descriptions
              columns={2}
              items={[
                { label: 'ERP采退单', value: <span className="font-mono font-medium">{detailCtck.erpDocNo}</span> },
                { label: '原PO号', value: <span className="font-mono">{detailCtck.poNo}</span> },
                { label: '来源退货单', value: <span className="font-mono">{detailCtck.cgthNo ?? '-'}</span> },
                { label: '退货通知单', value: <span className="font-mono">{detailCtck.ctfhtzNo ?? '-'}</span> },
                { label: '供应商', value: `${detailCtck.supCode} ${detailCtck.supName}`, span: 2 },
                { label: '退货商品', value: `${detailCtck.spCode} ${detailCtck.spName}`, span: 2 },
                { label: '采退数量', value: `${formatNumber(detailCtck.qty)}（不良 ${formatNumber(detailCtck.defectQty)}）` },
                { label: '含税扣减额', value: <span className="font-medium text-red-700">{formatMoney(detailCtck.amountTaxIncl)}</span> },
                { label: 'WMS批次 / 库位', value: <span className="font-mono">{detailCtck.wmsBatchNo} / {detailCtck.warehouseLocation ?? '-'}</span> },
                {
                  label: '协同状态',
                  value: (
                    <StatusBadge tone={getSrmStatusTone(detailCtck.returnConfirmStatus ?? '待供应商确认')}>
                      {detailCtck.returnConfirmStatus ?? '待供应商确认'}
                    </StatusBadge>
                  ),
                },
                { label: '8D整改单号', value: <span className="font-mono font-medium text-primary">{detailCtck.eightDReportNo ?? '未关联8D'}</span> },
                { label: '金蝶红字凭证', value: <span className="font-mono">{detailCtck.kingdeeVoucherNo ?? detailCtck.kingdeeEstimateStatus}</span> },
                { label: '退货物流公司', value: detailCtck.trackingCompany ?? '-' },
                { label: '退货物流单号', value: <span className="font-mono">{detailCtck.returnTrackingNo ?? '待供应商回填'}</span> },
                { label: '对账锁定', value: detailCtck.reconLocked ? `已锁入 ${detailCtck.lockedReconNo}` : '待归集对账', span: 2 },
                { label: '8D不良描述', value: detailCtck.defectReason ?? '暂无具体不良描述', span: 2 },
              ]}
            />
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setDetailCtck(undefined)}>
              关闭
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* 质量扣款与8D调差详情弹窗 */}
      <Dialog open={Boolean(detailAdj)} onOpenChange={(o) => !o && setDetailAdj(undefined)}>
        <DialogContent className="sm:max-w-[620px]">
          <DialogHeader>
            <DialogTitle>质量扣款与8D调差详情 · {detailAdj?.adjNo}</DialogTitle>
            <DialogDescription>核查质量索赔/逾期扣款依据、关联8D整改单与财务对账锁入情况</DialogDescription>
          </DialogHeader>
          {detailAdj && (
            <Descriptions
              columns={2}
              items={[
                { label: '调差单号', value: <span className="font-mono font-medium">{detailAdj.adjNo}</span> },
                { label: '审核状态', value: <StatusBadge tone={getSrmStatusTone(detailAdj.auditStatus)}>{detailAdj.auditStatus}</StatusBadge> },
                { label: '供应商', value: `${detailAdj.supCode} ${detailAdj.supName}`, span: 2 },
                { label: '调差方向', value: detailAdj.direction },
                { label: '费用分类', value: detailAdj.category },
                { label: '依据单号', value: <span className="font-mono">{detailAdj.basisDocNo}</span> },
                { label: '8D整改单号', value: <span className="font-mono text-primary">{detailAdj.eightDReportNo ?? '-'}</span> },
                { label: '调差金额', value: <span className="font-semibold">{formatMoney(detailAdj.amount)}</span> },
                { label: '币种', value: detailAdj.currency ?? 'CNY' },
                { label: '制单人', value: detailAdj.creator ?? '-' },
                { label: '财务复核人', value: detailAdj.reviewer ?? '待复核' },
                { label: '创建时间', value: detailAdj.createdAt },
                { label: '对账状态', value: detailAdj.reconLocked ? `已锁入 ${detailAdj.lockedReconNo}` : '待月末对账归集' },
                { label: '原因与核算依据', value: detailAdj.reason, span: 2 },
              ]}
            />
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setDetailAdj(undefined)}>
              关闭
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <FormDialog
        open={openAdj}
        onOpenChange={setOpenAdj}
        title="发起品质/逾期扣款或费用调差"
        onSubmit={() => {
          if (!basisDocNo.trim() || !reason.trim()) {
            toast.error('请填写依据单号与扣款/调差原因')
            return
          }
          createDeductionAction({
            supCode,
            direction,
            category,
            amount: Number(amount) || 0,
            basisDocNo,
            reason,
            actor,
          })
          toast.success('扣款/调差单已审核生效，待月末自动汇总对账')
          setOpenAdj(false)
          setBasisDocNo('')
          setReason('')
        }}
      >
        <div className="grid grid-cols-2 gap-4">
          <FormField label="供应商" required className="col-span-2">
            <OptionSelect value={supCode} onChange={setSupCode} options={supOptions} />
          </FormField>
          <FormField label="调差方向" required>
            <OptionSelect value={direction} onChange={(v) => setDirection(v as '扣款' | '费用加计')} options={dirOptions} />
          </FormField>
          <FormField label="费用分类" required>
            <OptionSelect value={category} onChange={(v) => setCategory(v as DeductionRecord['category'])} options={catOptions} />
          </FormField>
          <FormField label="金额(元)" required>
            <Input type="number" step="0.01" value={amount} onChange={(e) => setAmount(e.target.value)} />
          </FormField>
          <FormField label="依据单号（如IQC报告/8D/PO）" required>
            <Input value={basisDocNo} onChange={(e) => setBasisDocNo(e.target.value)} placeholder="如 8D-20261125-02" />
          </FormField>
          <FormField label="扣款/调差原因" required className="col-span-2">
            <Textarea value={reason} onChange={(e) => setReason(e.target.value)} rows={2} />
          </FormField>
        </div>
      </FormDialog>
    </PageContainer>
  )
}

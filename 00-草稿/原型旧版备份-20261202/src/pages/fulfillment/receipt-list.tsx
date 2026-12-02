import { useMemo, useState } from 'react'
import { ClipboardCheck, FileSpreadsheet, PackageCheck, Wallet } from 'lucide-react'
import { Link } from 'react-router'
import { type Column, DataTable, TableCard } from '@/components/common/data-table'
import { Descriptions } from '@/components/common/detail-layout'
import { type MetricItem, MetricStrip } from '@/components/common/metric-strip'
import { OptionSelect } from '@/components/common/option-select'
import { PageContainer, PageHeader } from '@/components/common/page-header'
import { SearchField, SearchPanel } from '@/components/common/search-panel'
import { StatusBadge } from '@/components/common/status-badge'
import { TablePagination } from '@/components/common/table-pagination'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { type ErpInoutRecord, useSrmState } from '@/data/srmWorkspace'
import { useLocalTable } from '@/hooks/use-local-table'
import { ALL, getSrmStatusTone, stringsToOptions } from '@/lib/dict'
import { formatMoney, formatNumber } from '@/lib/format'

interface ReceiptQuery {
  keyword: string
  supCode: string
  destName: string
  kingdeeStatus: string
}

type ReconTab = 'ALL' | 'unlocked' | 'locked'

const initialQuery: ReceiptQuery = { keyword: '', supCode: ALL, destName: ALL, kingdeeStatus: ALL }
const kingdeeOptions = stringsToOptions(['已推暂估', '待推送'])

function filterReceipt(r: ErpInoutRecord, q: ReceiptQuery) {
  const kw = q.keyword.trim().toLowerCase()
  return (
    (!kw ||
      r.erpDocNo.toLowerCase().includes(kw) ||
      (r.asnNo ?? '').toLowerCase().includes(kw) ||
      r.poNo.toLowerCase().includes(kw) ||
      r.spName.toLowerCase().includes(kw) ||
      (r.kingdeeVoucherNo ?? '').toLowerCase().includes(kw)) &&
    (q.supCode === ALL || r.supCode === q.supCode) &&
    (q.destName === ALL || r.destName === q.destName) &&
    (q.kingdeeStatus === ALL || r.kingdeeEstimateStatus === q.kingdeeStatus)
  )
}

export default function ReceiptListPage() {
  const srm = useSrmState()
  const [activeTab, setActiveTab] = useState<ReconTab>('ALL')
  const [detailDoc, setDetailDoc] = useState<ErpInoutRecord>()

  const allCgrkDocs = useMemo(() => srm.erpInouts.filter((d) => d.docType === 'CGRK'), [srm.erpInouts])

  const scopedDocs = useMemo(() => {
    if (activeTab === 'unlocked') return allCgrkDocs.filter((d) => !d.reconLocked)
    if (activeTab === 'locked') return allCgrkDocs.filter((d) => d.reconLocked)
    return allCgrkDocs
  }, [allCgrkDocs, activeTab])

  const table = useLocalTable(scopedDocs, initialQuery, filterReceipt)
  const { draft, updateDraft } = table

  const supOptions = useMemo(
    () => srm.suppliers.map((s) => ({ label: `${s.supCode} ${s.shortName}`, value: s.supCode })),
    [srm.suppliers],
  )
  const destOptions = useMemo(
    () => stringsToOptions(Array.from(new Set(allCgrkDocs.map((d) => d.destName)))),
    [allCgrkDocs],
  )

  const stats = useMemo(() => {
    const totalCount = allCgrkDocs.length
    const lockedCount = allCgrkDocs.filter((d) => d.reconLocked).length
    const unlockedCount = totalCount - lockedCount
    const totalGoodQty = allCgrkDocs.reduce((s, d) => s + d.goodQty, 0)
    const totalAmount = allCgrkDocs.reduce((s, d) => s + d.amountTaxIncl, 0)
    const estimatedCount = allCgrkDocs.filter((d) => d.kingdeeEstimateStatus === '已推暂估').length
    return { totalCount, lockedCount, unlockedCount, totalGoodQty, totalAmount, estimatedCount }
  }, [allCgrkDocs])

  const metrics: MetricItem[] = [
    {
      key: 'count',
      label: 'ERP入库单 (CGRK)',
      value: formatNumber(stats.totalCount),
      unit: '笔',
      hint: `已推金蝶暂估 ${stats.estimatedCount} 笔`,
      icon: ClipboardCheck,
      tone: 'default',
      active: activeTab === 'ALL',
      onClick: () => setActiveTab('ALL'),
    },
    {
      key: 'goodQty',
      label: '实收合格总量',
      value: formatNumber(stats.totalGoodQty),
      unit: '件/套',
      hint: '已通过WMS过账与IQC抽检放行',
      icon: PackageCheck,
      tone: 'success',
    },
    {
      key: 'amount',
      label: '入库含税总金额',
      value: formatMoney(stats.totalAmount),
      hint: '作为月结对账与暂估应付正项数据源',
      icon: Wallet,
      tone: 'primary',
    },
    {
      key: 'unlocked',
      label: '待归集对账单据',
      value: formatNumber(stats.unlockedCount),
      unit: '笔',
      hint: `已归集锁定 ${stats.lockedCount} 笔`,
      icon: FileSpreadsheet,
      tone: stats.unlockedCount > 0 ? 'warning' : 'success',
      active: activeTab === 'unlocked',
      onClick: () => setActiveTab((prev) => (prev === 'unlocked' ? 'ALL' : 'unlocked')),
    },
  ]

  const columns: Column<ErpInoutRecord>[] = [
    {
      key: 'erpDocNo',
      title: '入库单 / PO',
      width: 128,
      render: (r) => (
        <div className="max-w-[104px]">
          <button type="button" onClick={() => setDetailDoc(r)} className="block truncate font-mono text-[13px] font-medium text-primary hover:underline">
            {r.erpDocNo}
          </button>
          <div className="truncate font-mono text-[11px] text-muted-foreground">
            <Link to={`/purchase/orders/${r.poNo}`} className="hover:underline">
              {r.poNo}
            </Link>
            {r.asnNo ? ` · ${r.asnNo.replace('ASN-', '')}` : ''}
          </div>
        </div>
      ),
    },
    {
      key: 'supName',
      title: '供应商 / 商品',
      width: 150,
      render: (r) => (
        <div className="max-w-[126px]">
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
      key: 'destName',
      title: '入库仓 / WMS批次',
      width: 136,
      render: (r) => (
        <div className="max-w-[112px]">
          <div className="truncate text-xs" title={r.destName}>
            {r.destName}
          </div>
          <div className="truncate font-mono text-[11px] text-muted-foreground">
            {r.wmsBatchNo} · {r.warehouseLocation ?? '-'}
          </div>
        </div>
      ),
    },
    {
      key: 'qtyIqc',
      title: '合格/不良 · IQC',
      align: 'right',
      width: 112,
      render: (r) => (
        <div className="max-w-[88px] tabular-nums whitespace-nowrap">
          <div className="text-xs">
            <strong className="font-medium text-emerald-700">{formatNumber(r.goodQty)}</strong>
            <span className="mx-0.5 text-muted-foreground">/</span>
            <span className={r.defectQty > 0 ? 'font-medium text-red-600' : 'text-muted-foreground'}>
              {formatNumber(r.defectQty)}
            </span>
          </div>
          <div className="truncate text-[11px] text-muted-foreground">
            {r.iqcSampleQty !== undefined ? `抽${r.iqcSampleQty} (${r.iqcPassRate ?? 100}%)` : '免检/待录'}
          </div>
        </div>
      ),
    },
    {
      key: 'amountTaxIncl',
      title: '含税 / 不含税额',
      align: 'right',
      width: 106,
      render: (r) => {
        const excl = r.amountExclTax ?? Number((r.amountTaxIncl / (1 + (r.taxRate ?? 13) / 100)).toFixed(2))
        return (
          <div className="max-w-[82px] tabular-nums whitespace-nowrap">
            <div className="text-[13px] font-medium">{formatMoney(r.amountTaxIncl)}</div>
            <div className="truncate text-[11px] text-muted-foreground">不含 {formatMoney(excl)}</div>
          </div>
        )
      },
    },
    {
      key: 'kingdee',
      title: '金蝶暂估凭证',
      width: 114,
      render: (r) => (
        <div className="max-w-[90px] text-xs">
          <div className={r.kingdeeEstimateStatus === '已推暂估' ? 'font-medium text-foreground' : 'text-amber-700'}>
            {r.kingdeeEstimateStatus}
          </div>
          <div className="truncate font-mono text-[11px] text-muted-foreground">{r.kingdeeVoucherNo ?? '待生成'}</div>
        </div>
      ),
    },
    {
      key: 'reconLocked',
      title: '对账状态',
      width: 102,
      render: (r) =>
        r.reconLocked ? <StatusBadge tone="green">已归集锁定</StatusBadge> : <StatusBadge tone="orange">待归集对账</StatusBadge>,
    },
    {
      key: 'actions',
      title: '操作',
      width: 70,
      fixedRight: true,
      render: (r) => (
        <Button variant="link" size="xs" className="px-0" onClick={() => setDetailDoc(r)}>
          详情
        </Button>
      ),
    },
  ]

  return (
    <PageContainer>
      <PageHeader
        title="收货实绩与直发核验"
        description="只读同步ERP实收入库单(CGRK)，呈现WMS批次、IQC抽检良率及金蝶暂估凭证状态，作为对账结算正项唯一数据源"
      />

      <MetricStrip items={metrics} />

      <SearchPanel
        onSearch={table.search}
        onReset={() => {
          setActiveTab('ALL')
          table.reset()
        }}
      >
        <SearchField label="CGRK / ASN / PO / 凭证号">
          <Input
            value={draft.keyword}
            onChange={(e) => updateDraft({ keyword: e.target.value })}
            placeholder="输入入库单号、PO或金蝶凭证"
          />
        </SearchField>
        <SearchField label="供应商">
          <OptionSelect value={draft.supCode} onChange={(v) => updateDraft({ supCode: v })} options={supOptions} withAll />
        </SearchField>
        <SearchField label="入库仓别">
          <OptionSelect value={draft.destName} onChange={(v) => updateDraft({ destName: v })} options={destOptions} withAll />
        </SearchField>
        <SearchField label="金蝶暂估状态">
          <OptionSelect
            value={draft.kingdeeStatus}
            onChange={(v) => updateDraft({ kingdeeStatus: v })}
            options={kingdeeOptions}
            withAll
          />
        </SearchField>
      </SearchPanel>

      <TableCard
        toolbar={
          <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as ReconTab)}>
            <TabsList variant="line">
              <TabsTrigger value="ALL">全部入库单（{stats.totalCount}）</TabsTrigger>
              <TabsTrigger value="unlocked">待归集对账（{stats.unlockedCount}）</TabsTrigger>
              <TabsTrigger value="locked">已归集锁定（{stats.lockedCount}）</TabsTrigger>
            </TabsList>
          </Tabs>
        }
        footer={<TablePagination {...table.pagination} />}
      >
        <DataTable columns={columns} data={table.pageData} rowKey={(r) => r.erpDocNo} indexOffset={table.indexOffset} />
      </TableCard>

      <Dialog open={Boolean(detailDoc)} onOpenChange={(o) => !o && setDetailDoc(undefined)}>
        <DialogContent className="sm:max-w-[660px]">
          <DialogHeader>
            <DialogTitle>入库实绩与IQC质量/金蝶暂估详情 · {detailDoc?.erpDocNo}</DialogTitle>
            <DialogDescription>核查ERP入库单对应的WMS库位批次、IQC抽检明细及金蝶应付暂估凭证</DialogDescription>
          </DialogHeader>
          {detailDoc && (
            <Descriptions
              columns={2}
              items={[
                { label: 'ERP入库单', value: <span className="font-mono font-medium">{detailDoc.erpDocNo}</span> },
                { label: '审核过账时间', value: detailDoc.auditedAt },
                { label: '来源ASN', value: <span className="font-mono">{detailDoc.asnNo ?? '-'}</span> },
                { label: '原PO号', value: <span className="font-mono">{detailDoc.poNo}</span> },
                { label: '供应商', value: `${detailDoc.supCode} ${detailDoc.supName}`, span: 2 },
                { label: '入库商品', value: `${detailDoc.spCode} ${detailDoc.spName}`, span: 2 },
                { label: '入库仓别', value: detailDoc.destName },
                { label: 'WMS库位', value: <span className="font-mono">{detailDoc.warehouseLocation ?? '-'}</span> },
                { label: '出厂批号', value: <span className="font-mono">{detailDoc.batchNo}</span> },
                { label: 'WMS批次号', value: <span className="font-mono">{detailDoc.wmsBatchNo}</span> },
                { label: '实收 / 合格数', value: `${formatNumber(detailDoc.qty)} / ${formatNumber(detailDoc.goodQty)}` },
                { label: '不良 / 拒收数', value: `${formatNumber(detailDoc.defectQty)} / ${formatNumber(detailDoc.rejectQty ?? detailDoc.defectQty)}` },
                {
                  label: 'IQC抽检明细',
                  value:
                    detailDoc.iqcSampleQty !== undefined
                      ? `抽检 ${detailDoc.iqcSampleQty} 件，合格 ${detailDoc.iqcPassQty ?? detailDoc.iqcSampleQty} 件，良率 ${detailDoc.iqcPassRate ?? 100}%`
                      : '暂未录入抽检数量',
                  span: 2,
                },
                { label: '含税单价 / 税率', value: `${formatMoney(detailDoc.priceTaxIncl)}（${detailDoc.taxRate ?? 13}%）` },
                {
                  label: '不含税 / 含税额',
                  value: `${formatMoney(detailDoc.amountExclTax ?? Number((detailDoc.amountTaxIncl / (1 + (detailDoc.taxRate ?? 13) / 100)).toFixed(2)))} / ${formatMoney(detailDoc.amountTaxIncl)}`,
                },
                { label: '金蝶暂估状态', value: detailDoc.kingdeeEstimateStatus },
                { label: '金蝶暂估凭证', value: <span className="font-mono">{detailDoc.kingdeeVoucherNo ?? '待推送生成'}</span> },
                {
                  label: '对账锁定状态',
                  value: detailDoc.reconLocked ? (
                    <StatusBadge tone={getSrmStatusTone('已审查生效')}>已锁入 {detailDoc.lockedReconNo ?? '对账单'}</StatusBadge>
                  ) : (
                    <StatusBadge tone="orange">待归集对账</StatusBadge>
                  ),
                  span: 2,
                },
              ]}
            />
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setDetailDoc(undefined)}>
              关闭
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </PageContainer>
  )
}

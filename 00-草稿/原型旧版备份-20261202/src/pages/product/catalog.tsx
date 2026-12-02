import { useMemo, useState } from 'react'
import { Boxes, CheckCircle2, Clock, Download, Layers, Package } from 'lucide-react'
import { toast } from 'sonner'
import { type Column, DataTable, TableCard } from '@/components/common/data-table'
import { Descriptions, SectionCard } from '@/components/common/detail-layout'
import { type MetricItem, MetricStrip } from '@/components/common/metric-strip'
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
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { type ProductSpRecord, useSrmState } from '@/data/srmWorkspace'
import { useLocalTable } from '@/hooks/use-local-table'
import { ALL, getSrmStatusTone, stringsToOptions } from '@/lib/dict'
import { formatMoney, formatNumber } from '@/lib/format'

interface SpQuery {
  keyword: string
  category: string
  sampleStatus: string
  taxRate: string
  erpSyncStatus: string
}

const initialQuery: SpQuery = {
  keyword: '',
  category: ALL,
  sampleStatus: ALL,
  taxRate: ALL,
  erpSyncStatus: ALL,
}

const catOptions = stringsToOptions(['成品', '半成品', '核心主料/包材'])
const sampleOptions = stringsToOptions(['样品已确认', '待签样'])
const taxOptions = [
  { label: '13% 增值税', value: '13' },
  { label: '9% 增值税', value: '9' },
]
const syncOptions = stringsToOptions(['已同步ERP', '同步异常'])

type QuickScope = 'all' | '成品' | '半成品' | '核心主料/包材' | 'pendingSample'

function filterSp(p: ProductSpRecord, q: SpQuery) {
  const kw = q.keyword.trim().toLowerCase()
  return (
    (!kw ||
      p.spCode.toLowerCase().includes(kw) ||
      p.name.toLowerCase().includes(kw) ||
      p.spec.toLowerCase().includes(kw) ||
      (p.erpMaterialNo ?? '').toLowerCase().includes(kw)) &&
    (q.category === ALL || p.category === q.category) &&
    (q.sampleStatus === ALL || p.sampleStatus === q.sampleStatus) &&
    (q.taxRate === ALL || String(p.taxRate) === q.taxRate) &&
    (q.erpSyncStatus === ALL || p.erpSyncStatus === q.erpSyncStatus)
  )
}

function downloadProductsCsv(rows: ProductSpRecord[]) {
  const headers = [
    'SP主编码',
    'ERP物料号',
    '商品名称',
    '规格型号',
    '商品大类',
    '物料组',
    '品牌/系列',
    '单位',
    '标准装箱数',
    '税率',
    'IQC检验标准',
    '签样状态',
    'ERP同步状态',
    '同步时间',
  ]
  const lines = rows.map((p) =>
    [
      p.spCode,
      p.erpMaterialNo ?? '-',
      p.name,
      p.spec,
      p.category,
      p.materialGroup ?? '-',
      p.brandOrSeries ?? '-',
      p.unit,
      p.packQty ?? '-',
      `${p.taxRate}%`,
      p.iqcStandard ?? '-',
      p.sampleStatus,
      p.erpSyncStatus,
      p.updatedAt,
    ]
      .map((cell) => `"${String(cell).replaceAll('"', '""')}"`)
      .join(','),
  )
  const blob = new Blob([`\uFEFF${[headers.join(','), ...lines].join('\n')}`], {
    type: 'text/csv;charset=utf-8;',
  })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = `商品主数据镜像台账_${new Date().toISOString().slice(0, 10)}.csv`
  link.click()
  URL.revokeObjectURL(url)
}

export default function ProductCatalogPage() {
  const srm = useSrmState()
  const [quickScope, setQuickScope] = useState<QuickScope>('all')
  const [detailSp, setDetailSp] = useState<ProductSpRecord>()

  const scopedProducts = useMemo(() => {
    if (quickScope === 'pendingSample') return srm.products.filter((p) => p.sampleStatus === '待签样')
    if (quickScope !== 'all') return srm.products.filter((p) => p.category === quickScope)
    return srm.products
  }, [srm.products, quickScope])

  const table = useLocalTable(scopedProducts, initialQuery, filterSp)
  const { draft, updateDraft } = table

  const finishedCount = srm.products.filter((p) => p.category === '成品').length
  const semiCount = srm.products.filter((p) => p.category === '半成品').length
  const matCount = srm.products.filter((p) => p.category === '核心主料/包材').length
  const confirmedCount = srm.products.filter((p) => p.sampleStatus === '样品已确认').length
  const pendingSampleCount = srm.products.filter((p) => p.sampleStatus === '待签样').length

  const metrics: MetricItem[] = [
    {
      key: 'total',
      label: 'SP主数据镜像总数',
      value: srm.products.length,
      unit: '个',
      hint: 'ERP单源同步锁定，SRM内只读不可改名',
      icon: Package,
      tone: 'primary',
      active: quickScope === 'all',
      onClick: () => setQuickScope('all'),
    },
    {
      key: 'structure',
      label: '品类结构（成品/半成品/主材）',
      value: `${finishedCount}/${semiCount}/${matCount}`,
      hint: '仅纳入成品、半成品与核心主料/包材',
      icon: Layers,
      tone: 'default',
    },
    {
      key: 'confirmed',
      label: '已签样确认物料',
      value: confirmedCount,
      unit: '个',
      hint: '具备量产IQC抽检基准与装箱规范',
      icon: CheckCircle2,
      tone: 'success',
    },
    {
      key: 'pending',
      label: '待签样 / 待确认商品',
      value: pendingSampleCount,
      unit: '个',
      hint: '签样通过前仅作主数据预同步',
      icon: Clock,
      tone: pendingSampleCount > 0 ? 'warning' : 'default',
      active: quickScope === 'pendingSample',
      onClick: () => setQuickScope((prev) => (prev === 'pendingSample' ? 'all' : 'pendingSample')),
    },
  ]

  const columns: Column<ProductSpRecord>[] = [
    {
      key: 'spCode',
      title: 'SP / ERP料号',
      width: 132,
      render: (p) => (
        <div className="space-y-0.5">
          <button
            type="button"
            onClick={() => setDetailSp(p)}
            className="block font-mono text-xs font-medium text-primary hover:underline"
          >
            {p.spCode}
          </button>
          <div className="font-mono text-[11px] text-muted-foreground">{p.erpMaterialNo ?? '-'}</div>
        </div>
      ),
    },
    {
      key: 'name',
      title: '商品名称 / 规格型号',
      width: 245,
      render: (p) => (
        <div className="min-w-0 space-y-0.5">
          <button
            type="button"
            onClick={() => setDetailSp(p)}
            className="block max-w-[228px] truncate text-left text-[13px] font-medium hover:text-primary"
            title={p.name}
          >
            {p.name}
          </button>
          <div className="max-w-[228px] truncate text-[11px] text-muted-foreground" title={p.spec}>
            {p.spec}
          </div>
        </div>
      ),
    },
    {
      key: 'category',
      title: '大类 / 物料组',
      width: 130,
      render: (p) => (
        <div className="space-y-0.5">
          <div className="text-xs">{p.category}</div>
          <div className="max-w-[118px] truncate text-[11px] text-muted-foreground">
            {p.materialGroup ?? p.brandOrSeries ?? '-'}
          </div>
        </div>
      ),
    },
    {
      key: 'packQty',
      title: '单位 / 装箱数',
      width: 110,
      render: (p) => (
        <span className="whitespace-nowrap text-xs tabular-nums">
          {p.unit} {p.packQty ? `· ${formatNumber(p.packQty)}/箱` : ''}
        </span>
      ),
    },
    {
      key: 'taxRate',
      title: '税率',
      width: 62,
      align: 'right',
      render: (p) => <span className="tabular-nums">{p.taxRate}%</span>,
    },
    {
      key: 'erpSyncStatus',
      title: 'ERP同步',
      width: 96,
      render: (p) => (
        <div className="space-y-0.5">
          <div className="text-xs">{p.erpSyncStatus}</div>
          <div className="font-mono text-[11px] text-muted-foreground">{p.updatedAt.slice(5, 16)}</div>
        </div>
      ),
    },
    {
      key: 'sampleStatus',
      title: '签样状态',
      width: 105,
      render: (p) => <StatusBadge tone={getSrmStatusTone(p.sampleStatus)}>{p.sampleStatus}</StatusBadge>,
    },
    {
      key: 'actions',
      title: '操作',
      width: 120,
      fixedRight: true,
      render: (p) => {
        const supCount = srm.supplyCatalog.filter((c) => c.spCode === p.spCode && c.effectiveStatus === '生效中').length
        return (
          <div className="flex items-center gap-2 whitespace-nowrap">
            <Button variant="link" size="xs" className="px-0" onClick={() => setDetailSp(p)}>
              详情
            </Button>
            <span className="text-xs text-muted-foreground tabular-nums">供方({supCount})</span>
          </div>
        )
      },
    },
  ]

  const detailCatalogs = detailSp ? srm.supplyCatalog.filter((c) => c.spCode === detailSp.spCode) : []
  const detailOrders = detailSp
    ? srm.purchaseOrders.filter((po) => po.lines.some((l) => l.spCode === detailSp.spCode))
    : []

  const quickButtons: { key: QuickScope; label: string; count: number }[] = [
    { key: 'all', label: '全部物料', count: srm.products.length },
    { key: '成品', label: '成品', count: finishedCount },
    { key: '半成品', label: '半成品', count: semiCount },
    { key: '核心主料/包材', label: '核心主料/包材', count: matCount },
    { key: 'pendingSample', label: '待签样', count: pendingSampleCount },
  ]

  return (
    <PageContainer>
      <PageHeader
        title="商品主数据镜像"
        description="ERP主数据单源同步镜像（SP编码、名称、规格在SRM内只读锁定，禁止直接改名改规格）"
        actions={
          <>
            <Button
              variant="outline"
              onClick={() => {
                downloadProductsCsv(scopedProducts.filter((p) => filterSp(p, table.draft)))
                toast.success('已导出商品主数据镜像台账CSV')
              }}
            >
              <Download /> 导出台账
            </Button>
            <Button
              onClick={() => {
                setQuickScope('pendingSample')
                toast.info(`当前待签样商品共 ${pendingSampleCount} 个`)
              }}
            >
              <Boxes /> 待签样排查（{pendingSampleCount}）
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
          setQuickScope('all')
          table.reset()
        }}
      >
        <SearchField label="SP编码 / ERP料号 / 名称">
          <Input
            value={draft.keyword}
            onChange={(e) => updateDraft({ keyword: e.target.value })}
            placeholder="输入SP编码、ERP物料号或名称"
          />
        </SearchField>
        <SearchField label="商品大类">
          <OptionSelect value={draft.category} onChange={(v) => updateDraft({ category: v })} options={catOptions} withAll />
        </SearchField>
        <SearchField label="签样状态">
          <OptionSelect
            value={draft.sampleStatus}
            onChange={(v) => updateDraft({ sampleStatus: v })}
            options={sampleOptions}
            withAll
          />
        </SearchField>
        <SearchField label="增值税率">
          <OptionSelect value={draft.taxRate} onChange={(v) => updateDraft({ taxRate: v })} options={taxOptions} withAll />
        </SearchField>
        <SearchField label="ERP同步状态">
          <OptionSelect
            value={draft.erpSyncStatus}
            onChange={(v) => updateDraft({ erpSyncStatus: v })}
            options={syncOptions}
            withAll
          />
        </SearchField>
      </SearchPanel>

      <TableCard
        title={
          <div className="flex flex-wrap items-center gap-1.5">
            {quickButtons.map((btn) => (
              <button
                key={btn.key}
                type="button"
                onClick={() => setQuickScope(btn.key)}
                className={
                  quickScope === btn.key
                    ? 'rounded-md bg-primary px-2.5 py-1 text-xs font-medium text-primary-foreground'
                    : 'rounded-md bg-muted/60 px-2.5 py-1 text-xs text-muted-foreground hover:bg-muted hover:text-foreground'
                }
              >
                {btn.label} ({btn.count})
              </button>
            ))}
          </div>
        }
        actions={<span className="text-xs text-muted-foreground">共 {table.pagination.total} 条SP主数据</span>}
        footer={<TablePagination {...table.pagination} />}
      >
        <DataTable
          striped
          columns={columns}
          data={table.pageData}
          rowKey={(p) => p.spCode}
          indexOffset={table.indexOffset}
        />
      </TableCard>

      {/* 物料主数据详情弹窗 */}
      <Dialog open={Boolean(detailSp)} onOpenChange={(o) => !o && setDetailSp(undefined)}>
        <DialogContent className="gap-0 overflow-hidden p-0 sm:max-w-[820px]">
          <DialogHeader className="border-b border-border/80 bg-muted/20 px-5 py-4">
            <div className="flex flex-wrap items-center gap-2 pr-6">
              <DialogTitle className="text-base font-semibold">商品主数据镜像 · {detailSp?.spCode}</DialogTitle>
              {detailSp && <StatusBadge tone={getSrmStatusTone(detailSp.sampleStatus)}>{detailSp.sampleStatus}</StatusBadge>}
            </div>
            <DialogDescription className="text-xs">
              {detailSp?.name} · ERP物料号：{detailSp?.erpMaterialNo ?? '-'} · 只读镜像锁定
            </DialogDescription>
          </DialogHeader>

          {detailSp && (
            <div className="max-h-[72vh] overflow-y-auto px-5 py-4">
              <Tabs defaultValue="spec" className="space-y-4">
                <TabsList variant="line">
                  <TabsTrigger value="spec">主数据与物流品控参数</TabsTrigger>
                  <TabsTrigger value="suppliers">已准入供方与协议价（{detailCatalogs.length}）</TabsTrigger>
                  <TabsTrigger value="orders">关联采购订单（{detailOrders.length}）</TabsTrigger>
                </TabsList>

                <TabsContent value="spec">
                  <Descriptions
                    columns={2}
                    items={[
                      { label: 'SP主编码', value: <span className="font-mono font-medium">{detailSp.spCode}</span> },
                      { label: 'ERP物料号', value: <span className="font-mono">{detailSp.erpMaterialNo ?? '-'}</span> },
                      { label: '商品名称', value: detailSp.name, span: 2 },
                      { label: '规格型号', value: detailSp.spec, span: 2 },
                      { label: '商品大类', value: detailSp.category },
                      { label: '物料组', value: detailSp.materialGroup ?? '-' },
                      { label: '品牌 / 系列', value: detailSp.brandOrSeries ?? '-' },
                      { label: '计量单位 / 税率', value: `${detailSp.unit} · ${detailSp.taxRate}% 增值税` },
                      { label: '单品毛重', value: detailSp.grossWeightKg ? `${detailSp.grossWeightKg} kg` : '-' },
                      { label: '标准装箱数', value: detailSp.packQty ? `${formatNumber(detailSp.packQty)} ${detailSp.unit}/箱` : '-' },
                      { label: '海关HS编码', value: <span className="font-mono">{detailSp.hsCode ?? '-'}</span> },
                      { label: 'ERP同步状态', value: `${detailSp.erpSyncStatus}（${detailSp.updatedAt}）` },
                      { label: 'IQC检验标准', value: detailSp.iqcStandard ?? 'GB/T 2828.1 常规抽检', span: 2 },
                    ]}
                  />
                </TabsContent>

                <TabsContent value="suppliers">
                  <SectionCard title="一品多供协议价对比" bodyClassName="p-0">
                    <DataTable
                      density="compact"
                      columns={[
                        { key: 'supCode', title: '供应商', render: (c) => `${c.supCode} ${c.supName}` },
                        { key: 'supplierSkuCode', title: '供方料号', width: 130, render: (c) => <span className="font-mono text-xs">{c.supplierSkuCode}</span> },
                        { key: 'quotaShare', title: '配额', align: 'right', width: 70, render: (c) => `${c.quotaShare ?? 100}%` },
                        { key: 'moq', title: 'MOQ', align: 'right', width: 75, render: (c) => formatNumber(c.moq) },
                        { key: 'leadTimeDays', title: 'L/T', align: 'right', width: 65, render: (c) => `${c.leadTimeDays}天` },
                        {
                          key: 'agreedPriceTaxIncl',
                          title: '含税协议价',
                          align: 'right',
                          width: 105,
                          render: (c) => <span className="font-medium">{formatMoney(c.agreedPriceTaxIncl)}</span>,
                        },
                        {
                          key: 'effectiveStatus',
                          title: '状态',
                          width: 90,
                          render: (c) => <StatusBadge tone={getSrmStatusTone(c.effectiveStatus)}>{c.effectiveStatus}</StatusBadge>,
                        },
                      ]}
                      data={detailCatalogs}
                      rowKey={(c) => c.id}
                      emptyText="暂未绑定供货关系与协议价"
                    />
                  </SectionCard>
                </TabsContent>

                <TabsContent value="orders">
                  <SectionCard title="近期关联采购订单" bodyClassName="p-0">
                    <DataTable
                      density="compact"
                      columns={[
                        { key: 'poNo', title: 'PO单号', width: 130, render: (p) => <span className="font-mono text-xs">{p.poNo}</span> },
                        { key: 'supName', title: '供应商', render: (p) => `${p.supCode} ${p.supName}` },
                        { key: 'publishedAt', title: '下单时间', width: 135 },
                        {
                          key: 'totalAmountTaxIncl',
                          title: '订单金额',
                          align: 'right',
                          width: 115,
                          render: (p) => formatMoney(p.totalAmountTaxIncl),
                        },
                        {
                          key: 'businessStatus',
                          title: '状态',
                          width: 115,
                          render: (p) => <StatusBadge tone={getSrmStatusTone(p.businessStatus)}>{p.businessStatus}</StatusBadge>,
                        },
                      ]}
                      data={detailOrders}
                      rowKey={(p) => p.poNo}
                      emptyText="暂无包含该物料的采购订单"
                    />
                  </SectionCard>
                </TabsContent>
              </Tabs>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </PageContainer>
  )
}

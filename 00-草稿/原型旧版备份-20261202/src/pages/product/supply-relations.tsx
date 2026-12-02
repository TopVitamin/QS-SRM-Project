import { useMemo, useState } from 'react'
import { Clock, Download, GitCompare, Layers, Plus, TrendingDown } from 'lucide-react'
import { toast } from 'sonner'
import { type Column, DataTable, TableCard } from '@/components/common/data-table'
import { Descriptions, SectionCard } from '@/components/common/detail-layout'
import { FormDialog, FormField } from '@/components/common/form-dialog'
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
import {
  bindSecondSupplierAction,
  type SupplyCatalogRecord,
  updateCatalogPriceAction,
  useSrmState,
} from '@/data/srmWorkspace'
import { useLocalTable } from '@/hooks/use-local-table'
import { ALL, getSrmStatusTone, stringsToOptions } from '@/lib/dict'
import { formatMoney, formatNumber } from '@/lib/format'
import { getActiveBuyerActor } from '@/lib/srm-context'

interface SupplyQuery {
  keyword: string
  category: string
  effectiveStatus: string
  taxRate: string
  multiSource: string
}

const initialQuery: SupplyQuery = {
  keyword: '',
  category: ALL,
  effectiveStatus: ALL,
  taxRate: ALL,
  multiSource: ALL,
}

const statusOptions = stringsToOptions(['生效中', '已失效'])
const catOptions = stringsToOptions(['成品', '半成品', '核心主料/包材'])
const taxOptions = [
  { label: '13% 增值税', value: '13' },
  { label: '9% 增值税', value: '9' },
]
const multiSourceOptions = [
  { label: '仅一品多供SP', value: 'multi' },
  { label: '仅独供SP', value: 'single' },
]

type QuickScope = 'all' | 'active' | 'multi' | 'priceReduced'

function downloadCatalogCsv(rows: SupplyCatalogRecord[]) {
  const headers = [
    'SUP编码',
    '供应商名称',
    'SP编码',
    '商品名称',
    '供方料号',
    '商品大类',
    '配额占比',
    'MOQ',
    '标准交期L/T(天)',
    '税率',
    '含税协议价',
    '未税协议价',
    '上一版含税价',
    '阶梯价格说明',
    '价格版本',
    '有效期至',
    '状态',
  ]
  const lines = rows.map((r) => {
    const excl = r.priceExclTax ?? Number((r.agreedPriceTaxIncl / (1 + r.taxRate / 100)).toFixed(2))
    return [
      r.supCode,
      r.supName,
      r.spCode,
      r.spName,
      r.supplierSkuCode,
      r.category,
      `${r.quotaShare ?? 100}%`,
      r.moq,
      r.leadTimeDays,
      `${r.taxRate}%`,
      r.agreedPriceTaxIncl,
      excl,
      r.prevPriceTaxIncl ?? '-',
      r.tierPriceNote ?? '-',
      r.priceVersion,
      r.validTo,
      r.effectiveStatus,
    ]
      .map((cell) => `"${String(cell).replaceAll('"', '""')}"`)
      .join(',')
  })
  const blob = new Blob([`\uFEFF${[headers.join(','), ...lines].join('\n')}`], {
    type: 'text/csv;charset=utf-8;',
  })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = `供货关系与协议价格库_${new Date().toISOString().slice(0, 10)}.csv`
  link.click()
  URL.revokeObjectURL(url)
}

export default function SupplyRelationsPage() {
  const srm = useSrmState()
  const actor = getActiveBuyerActor()
  const [quickScope, setQuickScope] = useState<QuickScope>('all')

  // 统计每个 SP 关联的生效供方数量，用于识别一品多供
  const spSupplierCounts = useMemo(() => {
    const map = new Map<string, number>()
    srm.supplyCatalog.forEach((c) => {
      if (c.effectiveStatus === '生效中') {
        map.set(c.spCode, (map.get(c.spCode) ?? 0) + 1)
      }
    })
    return map
  }, [srm.supplyCatalog])

  const scopedCatalog = useMemo(() => {
    if (quickScope === 'active') return srm.supplyCatalog.filter((c) => c.effectiveStatus === '生效中')
    if (quickScope === 'multi') return srm.supplyCatalog.filter((c) => (spSupplierCounts.get(c.spCode) ?? 0) > 1)
    if (quickScope === 'priceReduced') {
      return srm.supplyCatalog.filter((c) => c.prevPriceTaxIncl && c.agreedPriceTaxIncl < c.prevPriceTaxIncl)
    }
    return srm.supplyCatalog
  }, [srm.supplyCatalog, quickScope, spSupplierCounts])

  const filterCatalog = useMemo(() => {
    return (sc: SupplyCatalogRecord, q: SupplyQuery) => {
      const kw = q.keyword.trim().toLowerCase()
      const count = spSupplierCounts.get(sc.spCode) ?? 0
      return (
        (!kw ||
          sc.supCode.toLowerCase().includes(kw) ||
          sc.supName.toLowerCase().includes(kw) ||
          sc.spCode.toLowerCase().includes(kw) ||
          sc.spName.toLowerCase().includes(kw) ||
          sc.supplierSkuCode.toLowerCase().includes(kw)) &&
        (q.category === ALL || sc.category === q.category) &&
        (q.effectiveStatus === ALL || sc.effectiveStatus === q.effectiveStatus) &&
        (q.taxRate === ALL || String(sc.taxRate) === q.taxRate) &&
        (q.multiSource === ALL || (q.multiSource === 'multi' ? count > 1 : count <= 1))
      )
    }
  }, [spSupplierCounts])

  const table = useLocalTable(scopedCatalog, initialQuery, filterCatalog)
  const { draft, updateDraft } = table

  const [detailRow, setDetailRow] = useState<SupplyCatalogRecord>()
  const [openBind, setOpenBind] = useState(false)
  const [supCode, setSupCode] = useState('SUP-002')
  const [spCode, setSpCode] = useState('SP-1001')
  const [supplierSkuCode, setSupplierSkuCode] = useState('HK-65W-V2')
  const [moq, setMoq] = useState('300')
  const [leadTimeDays, setLeadTimeDays] = useState('12')
  const [priceTaxIncl, setPriceTaxIncl] = useState('46.00')

  const [editingPrice, setEditingPrice] = useState<SupplyCatalogRecord>()
  const [nextPrice, setNextPrice] = useState('')

  const supOptions = srm.suppliers.map((s) => ({ label: `${s.supCode} ${s.shortName}`, value: s.supCode }))
  const spOptions = srm.products.map((p) => ({ label: `${p.spCode} ${p.name}`, value: p.spCode }))

  const activeCount = srm.supplyCatalog.filter((c) => c.effectiveStatus === '生效中').length
  const multiSpCount = Array.from(spSupplierCounts.values()).filter((cnt) => cnt > 1).length
  const priceReducedCount = srm.supplyCatalog.filter(
    (c) => c.prevPriceTaxIncl && c.agreedPriceTaxIncl < c.prevPriceTaxIncl,
  ).length
  const avgLt = srm.supplyCatalog.length
    ? (srm.supplyCatalog.reduce((sum, c) => sum + c.leadTimeDays, 0) / srm.supplyCatalog.length).toFixed(1)
    : '0.0'

  const metrics: MetricItem[] = [
    {
      key: 'active',
      label: '生效中供货关系',
      value: activeCount,
      unit: `条 / 共${srm.supplyCatalog.length}条`,
      hint: `覆盖 ${spSupplierCounts.size} 个SP主编码`,
      icon: Layers,
      tone: 'primary',
      active: quickScope === 'active',
      onClick: () => setQuickScope((prev) => (prev === 'active' ? 'all' : 'active')),
    },
    {
      key: 'multi',
      label: '一品多供备份覆盖',
      value: multiSpCount,
      unit: '个SP',
      hint: '直接引用既有SP绑定二供，严禁重复建码',
      icon: GitCompare,
      tone: 'default',
      active: quickScope === 'multi',
      onClick: () => setQuickScope((prev) => (prev === 'multi' ? 'all' : 'multi')),
    },
    {
      key: 'reduced',
      label: '历史降价调价条目',
      value: priceReducedCount,
      unit: '条',
      hint: '调价仅生效于新单，不回改在途PO快照',
      icon: TrendingDown,
      tone: 'success',
      active: quickScope === 'priceReduced',
      onClick: () => setQuickScope((prev) => (prev === 'priceReduced' ? 'all' : 'priceReduced')),
    },
    {
      key: 'avgLt',
      label: '平均标准交期 L/T',
      value: avgLt,
      unit: '天',
      hint: '自动参与交期承诺与备货窗口测算',
      icon: Clock,
      tone: 'default',
    },
  ]

  const columns: Column<SupplyCatalogRecord>[] = [
    {
      key: 'supCode',
      title: '供应商 / 配额',
      width: 140,
      render: (r) => (
        <div className="min-w-0 max-w-[124px] space-y-0.5">
          <div className="truncate text-xs font-medium" title={r.supName}>
            {r.supName}
          </div>
          <div className="truncate font-mono text-[11px] text-muted-foreground">
            {r.supCode} · {r.quotaShare ?? 100}%
          </div>
        </div>
      ),
    },
    {
      key: 'spCode',
      title: 'SP商品 / 供方料号',
      width: 178,
      render: (r) => (
        <div className="min-w-0 max-w-[162px] space-y-0.5">
          <button
            type="button"
            onClick={() => setDetailRow(r)}
            className="block max-w-full truncate text-left text-[13px] font-medium hover:text-primary"
            title={`${r.spCode} ${r.spName}`}
          >
            <span className="font-mono text-xs text-primary">{r.spCode}</span> {r.spName}
          </button>
          <div className="truncate font-mono text-[11px] text-muted-foreground" title={r.supplierSkuCode}>
            料号：{r.supplierSkuCode}
          </div>
        </div>
      ),
    },
    {
      key: 'moq',
      title: 'MOQ / L/T',
      align: 'right',
      width: 84,
      render: (r) => (
        <div className="space-y-0.5 text-xs tabular-nums">
          <div>{formatNumber(r.moq)}</div>
          <div className="text-[11px] text-muted-foreground">{r.leadTimeDays}天</div>
        </div>
      ),
    },
    {
      key: 'agreedPriceTaxIncl',
      title: '含税 / 未税价',
      align: 'right',
      width: 112,
      render: (r) => {
        const excl = r.priceExclTax ?? Number((r.agreedPriceTaxIncl / (1 + r.taxRate / 100)).toFixed(2))
        return (
          <div className="space-y-0.5 tabular-nums">
            <div className="text-xs font-medium text-foreground">{formatMoney(r.agreedPriceTaxIncl)}</div>
            <div className="text-[11px] text-muted-foreground">
              未税{formatMoney(excl)}·{r.taxRate}%
            </div>
          </div>
        )
      },
    },
    {
      key: 'tierPriceNote',
      title: '阶梯价格说明',
      width: 132,
      render: (r) => (
        <span className="block max-w-[116px] truncate text-xs text-muted-foreground" title={r.tierPriceNote ?? '标准单价执行'}>
          {r.tierPriceNote ?? '-'}
        </span>
      ),
    },
    {
      key: 'priceVersion',
      title: '版本 / 效期',
      width: 96,
      render: (r) => (
        <div className="min-w-0 max-w-[84px] space-y-0.5">
          <div className="truncate text-xs" title={r.priceVersion}>{r.priceVersion}</div>
          <div className="font-mono text-[11px] text-muted-foreground">{r.validTo.slice(2)}</div>
        </div>
      ),
    },
    {
      key: 'effectiveStatus',
      title: '状态',
      width: 80,
      render: (r) => <StatusBadge tone={getSrmStatusTone(r.effectiveStatus)}>{r.effectiveStatus}</StatusBadge>,
    },
    {
      key: 'actions',
      title: '操作',
      width: 96,
      fixedRight: true,
      render: (r) => (
        <div className="flex items-center gap-2 whitespace-nowrap">
          <Button variant="link" size="xs" className="px-0" onClick={() => setDetailRow(r)}>
            对比
          </Button>
          <Button
            variant="link"
            size="xs"
            className="px-0"
            onClick={() => {
              setEditingPrice(r)
              setNextPrice(String(r.agreedPriceTaxIncl))
            }}
          >
            调价
          </Button>
        </div>
      ),
    },
  ]

  const sameSpPeers = detailRow ? srm.supplyCatalog.filter((c) => c.spCode === detailRow.spCode) : []
  const relatedLogs = detailRow
    ? srm.auditLogs.filter((l) => l.target === `${detailRow.supCode}×${detailRow.spCode}` || l.detail.includes(detailRow.spCode))
    : []

  const quickButtons: { key: QuickScope; label: string; count: number }[] = [
    { key: 'all', label: '全部供货关系', count: srm.supplyCatalog.length },
    { key: 'active', label: '生效中', count: activeCount },
    { key: 'multi', label: '一品多供SP', count: srm.supplyCatalog.filter((c) => (spSupplierCounts.get(c.spCode) ?? 0) > 1).length },
    { key: 'priceReduced', label: '历史降价', count: priceReducedCount },
  ]

  const editExclPreview =
    editingPrice && Number(nextPrice) > 0
      ? Number((Number(nextPrice) / (1 + editingPrice.taxRate / 100)).toFixed(2))
      : 0

  return (
    <PageContainer>
      <PageHeader
        title="供货关系与价格库"
        description="维护供应商与商品多供方准入关系、供应商料号、MOQ、标准交期L/T及阶梯含税协议价，新建PO时自动带出当前生效价"
        actions={
          <>
            <Button
              variant="outline"
              onClick={() => {
                downloadCatalogCsv(scopedCatalog.filter((c) => filterCatalog(c, table.draft)))
                toast.success('已导出供货关系与价格库台账CSV')
              }}
            >
              <Download /> 导出台账
            </Button>
            <Button onClick={() => setOpenBind(true)}>
              <Plus /> 绑定二供与协议价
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
        <SearchField label="SUP / SP编码 / 供方料号">
          <Input
            value={draft.keyword}
            onChange={(e) => updateDraft({ keyword: e.target.value })}
            placeholder="输入SUP、SP或供应商料号"
          />
        </SearchField>
        <SearchField label="商品大类">
          <OptionSelect value={draft.category} onChange={(v) => updateDraft({ category: v })} options={catOptions} withAll />
        </SearchField>
        <SearchField label="协议生效状态">
          <OptionSelect
            value={draft.effectiveStatus}
            onChange={(v) => updateDraft({ effectiveStatus: v })}
            options={statusOptions}
            withAll
          />
        </SearchField>
        <SearchField label="税率">
          <OptionSelect value={draft.taxRate} onChange={(v) => updateDraft({ taxRate: v })} options={taxOptions} withAll />
        </SearchField>
        <SearchField label="供方配置模式">
          <OptionSelect
            value={draft.multiSource}
            onChange={(v) => updateDraft({ multiSource: v })}
            options={multiSourceOptions}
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
        actions={<span className="text-xs text-muted-foreground">共 {table.pagination.total} 条供货协议价</span>}
        footer={<TablePagination {...table.pagination} />}
      >
        <DataTable
          striped
          columns={columns}
          data={table.pageData}
          rowKey={(r) => r.id}
          indexOffset={table.indexOffset}
        />
      </TableCard>

      {/* 协议价详情与历史版本/多供方对比弹窗 */}
      <Dialog open={Boolean(detailRow)} onOpenChange={(o) => !o && setDetailRow(undefined)}>
        <DialogContent className="gap-0 overflow-hidden p-0 sm:max-w-[820px]">
          <DialogHeader className="border-b border-border/80 bg-muted/20 px-5 py-4">
            <div className="flex flex-wrap items-center gap-2 pr-6">
              <DialogTitle className="text-base font-semibold">
                协议价版本对比 · {detailRow?.supCode} × {detailRow?.spCode}
              </DialogTitle>
              {detailRow && (
                <StatusBadge tone={getSrmStatusTone(detailRow.effectiveStatus)}>{detailRow.effectiveStatus}</StatusBadge>
              )}
            </div>
            <DialogDescription className="text-xs">
              {detailRow?.supName} · {detailRow?.spName}（供方料号：{detailRow?.supplierSkuCode}）
            </DialogDescription>
          </DialogHeader>

          {detailRow && (
            <div className="max-h-[72vh] space-y-4 overflow-y-auto px-5 py-4">
              <Descriptions
                columns={2}
                items={[
                  { label: '当前含税协议价', value: <span className="font-semibold text-primary tabular-nums">{formatMoney(detailRow.agreedPriceTaxIncl)}</span> },
                  {
                    label: '未税折算单价',
                    value: formatMoney(
                      detailRow.priceExclTax ?? Number((detailRow.agreedPriceTaxIncl / (1 + detailRow.taxRate / 100)).toFixed(2)),
                    ),
                  },
                  { label: '价格版本 / 税率', value: `${detailRow.priceVersion} · ${detailRow.taxRate}% (${detailRow.currency ?? 'CNY'})` },
                  { label: '协议有效期', value: <span className="font-mono">{detailRow.validFrom} ~ {detailRow.validTo}</span> },
                  { label: 'MOQ / 交期L/T', value: `${formatNumber(detailRow.moq)} · ${detailRow.leadTimeDays} 天` },
                  { label: '供货配额 / 良率', value: `${detailRow.quotaShare ?? 100}% · IQC良率 ${detailRow.iqcPassRate ?? 99.0}%` },
                  { label: '阶梯价格政策', value: detailRow.tierPriceNote ?? '暂无阶梯价约定，按标准协议价执行', span: 2 },
                ]}
              />

              <SectionCard title="历史调价版本对比" bodyClassName="p-0">
                <DataTable
                  showIndex={false}
                  density="compact"
                  columns={[
                    { key: 'ver', title: '价格版本', width: 120, render: (v) => <span className="font-medium">{v.ver}</span> },
                    { key: 'taxIncl', title: '含税单价', align: 'right', width: 115, render: (v) => formatMoney(v.taxIncl) },
                    { key: 'excl', title: '未税单价', align: 'right', width: 115, render: (v) => formatMoney(v.excl) },
                    { key: 'diff', title: '较上一版变动', align: 'right', width: 130 },
                    { key: 'note', title: '版本说明' },
                  ]}
                  data={[
                    {
                      ver: `${detailRow.priceVersion} (当前生效)`,
                      taxIncl: detailRow.agreedPriceTaxIncl,
                      excl:
                        detailRow.priceExclTax ??
                        Number((detailRow.agreedPriceTaxIncl / (1 + detailRow.taxRate / 100)).toFixed(2)),
                      diff: detailRow.prevPriceTaxIncl
                        ? `${(detailRow.agreedPriceTaxIncl - detailRow.prevPriceTaxIncl).toFixed(2)} (${(
                            ((detailRow.agreedPriceTaxIncl - detailRow.prevPriceTaxIncl) / detailRow.prevPriceTaxIncl) *
                            100
                          ).toFixed(1)}%)`
                        : '初始核价',
                      note: `更新于 ${detailRow.updatedAt}，新建PO自动带出`,
                    },
                    ...(detailRow.prevPriceTaxIncl
                      ? [
                          {
                            ver: '上一历史版本',
                            taxIncl: detailRow.prevPriceTaxIncl,
                            excl: Number((detailRow.prevPriceTaxIncl / (1 + detailRow.taxRate / 100)).toFixed(2)),
                            diff: '-',
                            note: '仅锁定于历史在途已确认PO成交快照',
                          },
                        ]
                      : []),
                  ]}
                  rowKey={(v) => v.ver}
                />
              </SectionCard>

              <SectionCard title={`同商品（${detailRow.spCode}）多供方比价（${sameSpPeers.length}家）`} bodyClassName="p-0">
                <DataTable
                  density="compact"
                  columns={[
                    { key: 'supName', title: '供货厂商', render: (c) => `${c.supCode} ${c.supName}` },
                    { key: 'supplierSkuCode', title: '供方料号', width: 120, render: (c) => <span className="font-mono text-xs">{c.supplierSkuCode}</span> },
                    { key: 'quotaShare', title: '配额', align: 'right', width: 65, render: (c) => `${c.quotaShare ?? 100}%` },
                    { key: 'moq', title: 'MOQ', align: 'right', width: 70, render: (c) => formatNumber(c.moq) },
                    { key: 'leadTimeDays', title: 'L/T', align: 'right', width: 65, render: (c) => `${c.leadTimeDays}天` },
                    {
                      key: 'agreedPriceTaxIncl',
                      title: '含税协议价',
                      align: 'right',
                      width: 100,
                      render: (c) => <span className="font-medium">{formatMoney(c.agreedPriceTaxIncl)}</span>,
                    },
                  ]}
                  data={sameSpPeers}
                  rowKey={(c) => c.id}
                />
              </SectionCard>

              {relatedLogs.length > 0 && (
                <SectionCard title={`调价与绑定审计记录（${relatedLogs.length}）`} bodyClassName="p-0">
                  <DataTable
                    showIndex={false}
                    density="compact"
                    columns={[
                      { key: 'time', title: '时间', width: 135, render: (l) => <span className="font-mono text-xs">{l.time}</span> },
                      { key: 'actor', title: '操作人', width: 115 },
                      { key: 'detail', title: '变更明细' },
                    ]}
                    data={relatedLogs}
                    rowKey={(l) => l.id}
                  />
                </SectionCard>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>

      <FormDialog
        open={openBind}
        onOpenChange={setOpenBind}
        title="绑定二供关系与协议价"
        description="直接引用ERP同步的既有SP编码增绑第二供方，严禁为同一商品重复新建SP编码"
        onSubmit={() => {
          const res = bindSecondSupplierAction({
            supCode,
            spCode,
            moq: Number(moq) || 100,
            leadTimeDays: Number(leadTimeDays) || 10,
            price: Number(priceTaxIncl) || 0,
            supplierSkuCode: supplierSkuCode.trim() || `SUP2-${spCode}`,
            actor,
          })
          if (res.ok) {
            toast.success(res.message)
            setOpenBind(false)
          } else toast.error(res.message)
        }}
      >
        <div className="grid grid-cols-2 gap-4">
          <FormField label="供应商" required>
            <OptionSelect value={supCode} onChange={setSupCode} options={supOptions} />
          </FormField>
          <FormField label="目标SP商品" required>
            <OptionSelect value={spCode} onChange={setSpCode} options={spOptions} />
          </FormField>
          <FormField label="供应商料号" required>
            <Input value={supplierSkuCode} onChange={(e) => setSupplierSkuCode(e.target.value)} placeholder="如：HK-65W-V2" />
          </FormField>
          <FormField label="最小起订量(MOQ)" required>
            <Input type="number" value={moq} onChange={(e) => setMoq(e.target.value)} />
          </FormField>
          <FormField label="标准交期(天)" required>
            <Input type="number" value={leadTimeDays} onChange={(e) => setLeadTimeDays(e.target.value)} />
          </FormField>
          <FormField label="含税协议价(元)" required>
            <Input type="number" step="0.01" value={priceTaxIncl} onChange={(e) => setPriceTaxIncl(e.target.value)} />
          </FormField>
        </div>
      </FormDialog>

      <FormDialog
        open={Boolean(editingPrice)}
        onOpenChange={(o) => !o && setEditingPrice(undefined)}
        title={`含税协议价调价 · ${editingPrice?.spCode ?? ''}`}
        description="调价后将生成新价格版本，仅作用于调价后新建PO，不回改在途已确认PO单价快照"
        onSubmit={() => {
          if (!editingPrice) return
          const parsed = Number(nextPrice) || 0
          if (parsed <= 0) {
            toast.error('请输入有效的含税协议价')
            return
          }
          updateCatalogPriceAction(editingPrice.id, parsed, actor)
          toast.success(`已更新 ${editingPrice.spCode} 含税协议价至 ${formatMoney(parsed)}`)
          setEditingPrice(undefined)
        }}
      >
        {editingPrice && (
          <div className="space-y-4">
            <Descriptions
              columns={2}
              items={[
                { label: '供货厂商', value: editingPrice.supName, span: 2 },
                { label: '当前版本', value: editingPrice.priceVersion },
                { label: '现行含税价', value: formatMoney(editingPrice.agreedPriceTaxIncl) },
                { label: '适用税率', value: `${editingPrice.taxRate}%` },
                { label: '调价后未税价', value: editExclPreview > 0 ? formatMoney(editExclPreview) : '-' },
              ]}
            />
            <FormField label="新含税协议价(元)" required>
              <Input type="number" step="0.01" value={nextPrice} onChange={(e) => setNextPrice(e.target.value)} />
            </FormField>
          </div>
        )}
      </FormDialog>
    </PageContainer>
  )
}

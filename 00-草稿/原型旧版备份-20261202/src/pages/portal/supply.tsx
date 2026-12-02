import { useMemo, useState } from 'react'
import { Award, CheckCircle2, Clock3, PackageSearch } from 'lucide-react'
import { type Column, DataTable, TableCard } from '@/components/common/data-table'
import { MetricStrip, type MetricItem } from '@/components/common/metric-strip'
import { OptionSelect } from '@/components/common/option-select'
import { PageContainer, PageHeader } from '@/components/common/page-header'
import { SearchField, SearchPanel } from '@/components/common/search-panel'
import { StatusBadge } from '@/components/common/status-badge'
import { Input } from '@/components/ui/input'
import { type SupplyCatalogRecord, useSrmState } from '@/data/srmWorkspace'
import { ALL, getSrmStatusTone, stringsToOptions } from '@/lib/dict'
import { formatMoney, formatNumber } from '@/lib/format'
import { useSrmPortalContext } from '@/lib/srm-context'

const catOptions = stringsToOptions(['成品', '半成品', '核心主料/包材'])
const effOptions = stringsToOptions(['生效中', '已失效'])

export default function PortalSupplyPage() {
  const srm = useSrmState()
  const ctx = useSrmPortalContext()
  const sup = srm.suppliers.find((s) => s.supCode === ctx.currentSupCode) ?? srm.suppliers[0]
  const myCatalog = useMemo(() => srm.supplyCatalog.filter((c) => c.supCode === sup.supCode), [srm.supplyCatalog, sup.supCode])

  const [kw, setKw] = useState('')
  const [catFilter, setCatFilter] = useState(ALL)
  const [effFilter, setEffFilter] = useState(ALL)

  const filtered = useMemo(() => {
    const k = kw.trim().toLowerCase()
    return myCatalog.filter(
      (r) =>
        (!k ||
          r.spCode.toLowerCase().includes(k) ||
          r.spName.toLowerCase().includes(k) ||
          r.supplierSkuCode.toLowerCase().includes(k)) &&
        (catFilter === ALL || r.category === catFilter) &&
        (effFilter === ALL || r.effectiveStatus === effFilter),
    )
  }, [myCatalog, kw, catFilter, effFilter])

  const metrics: MetricItem[] = useMemo(() => {
    const active = myCatalog.filter((c) => c.effectiveStatus === '生效中')
    const avgIqc = myCatalog.length
      ? (myCatalog.reduce((s, c) => s + (c.iqcPassRate ?? 98.5), 0) / myCatalog.length).toFixed(1)
      : '100.0'
    const avgLead = myCatalog.length
      ? Math.round(myCatalog.reduce((s, c) => s + c.leadTimeDays, 0) / myCatalog.length)
      : 0
    return [
      { key: 'total', label: '已准入供货SKU', value: myCatalog.length, unit: '个', hint: '绑定强盛唯一 SP 主数据编码', icon: PackageSearch, tone: 'primary' },
      { key: 'active', label: '生效中协议价目', value: active.length, unit: '条', hint: '下单时自动锁定最新协议版本', icon: CheckCircle2, tone: 'success' },
      { key: 'iqc', label: '供货平均IQC良率', value: `${avgIqc}%`, hint: '基于近期入库质检实绩', icon: Award, tone: 'default' },
      { key: 'lead', label: '平均承诺供货交期', value: avgLead, unit: '天', hint: '含标准备料与产线排产周期', icon: Clock3, tone: 'default' },
    ]
  }, [myCatalog])

  const columns: Column<SupplyCatalogRecord>[] = [
    {
      key: 'spCode',
      title: 'SP编码 / 贵司料号',
      width: 138,
      render: (r) => (
        <div>
          <div className="font-mono font-medium text-primary">{r.spCode}</div>
          <div className="truncate font-mono text-[11px] text-muted-foreground">{r.supplierSkuCode}</div>
        </div>
      ),
    },
    {
      key: 'spName',
      title: '商品名称 / 阶梯价备注',
      render: (r) => (
        <div className="max-w-[215px]">
          <div className="truncate font-medium" title={r.spName}>{r.spName}</div>
          <div className="truncate text-[11px] text-muted-foreground">{r.tierPriceNote ?? r.category}</div>
        </div>
      ),
    },
    { key: 'moq', title: 'MOQ / 交期', align: 'right', width: 110, render: (r) => `${formatNumber(r.moq)} / ${r.leadTimeDays}天` },
    { key: 'quotaShare', title: '配额占比', align: 'right', width: 82, render: (r) => (r.quotaShare !== undefined ? `${r.quotaShare}%` : '-') },
    {
      key: 'priceExclTax',
      title: '不含税价 (税率)',
      align: 'right',
      width: 118,
      render: (r) => `${formatMoney(r.priceExclTax ?? r.agreedPriceTaxIncl / (1 + r.taxRate / 100))} (${r.taxRate}%)`,
    },
    {
      key: 'agreedPriceTaxIncl',
      title: '含税协议价',
      align: 'right',
      width: 115,
      render: (r) => (
        <div>
          <div className="font-semibold">{formatMoney(r.agreedPriceTaxIncl)}</div>
          {r.prevPriceTaxIncl !== undefined && (
            <div className="text-[11px] text-muted-foreground">上版 {formatMoney(r.prevPriceTaxIncl)}</div>
          )}
        </div>
      ),
    },
    { key: 'priceVersion', title: '版本 / 到期', width: 128, render: (r) => <span className="text-xs">{r.priceVersion} · {r.validTo}</span> },
    {
      key: 'effectiveStatus',
      title: '状态',
      width: 88,
      render: (r) => <StatusBadge tone={getSrmStatusTone(r.effectiveStatus)}>{r.effectiveStatus}</StatusBadge>,
    },
  ]

  return (
    <PageContainer>
      <PageHeader title="供货目录与协议价" description={`仅显示 ${sup.supCode} ${sup.shortName} 的已准入供货商品与最新协议价版本`} />

      <MetricStrip items={metrics} columns={4} />

      <SearchPanel
        onSearch={() => {}}
        onReset={() => {
          setKw('')
          setCatFilter(ALL)
          setEffFilter(ALL)
        }}
      >
        <SearchField label="SP编码 / 商品名称 / 贵司料号">
          <Input value={kw} onChange={(e) => setKw(e.target.value)} placeholder="输入SP编码、商品名或贵司料号" />
        </SearchField>
        <SearchField label="商品大类">
          <OptionSelect value={catFilter} onChange={setCatFilter} options={catOptions} withAll />
        </SearchField>
        <SearchField label="生效状态">
          <OptionSelect value={effFilter} onChange={setEffFilter} options={effOptions} withAll />
        </SearchField>
      </SearchPanel>

      <TableCard>
        <DataTable columns={columns} data={filtered} rowKey={(r) => r.id} />
      </TableCard>
    </PageContainer>
  )
}

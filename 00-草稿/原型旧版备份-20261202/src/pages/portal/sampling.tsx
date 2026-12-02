import { useMemo, useState } from 'react'
import { CheckCircle2, Clock3, FlaskConical, Plus, XCircle } from 'lucide-react'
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
import { createNewProductAction, type ProductOnboardingRecord, useSrmState } from '@/data/srmWorkspace'
import { ALL, getSrmStatusTone, stringsToOptions } from '@/lib/dict'
import { formatMoney, formatNumber } from '@/lib/format'
import { useSrmPortalContext } from '@/lib/srm-context'

const catOptions = stringsToOptions(['成品', '半成品', '核心主料/包材'])
const auditOptions = stringsToOptions(['待品质审核', '已通过建SP', '已驳回'])

export default function PortalSamplingPage() {
  const srm = useSrmState()
  const ctx = useSrmPortalContext()
  const sup = srm.suppliers.find((s) => s.supCode === ctx.currentSupCode) ?? srm.suppliers[0]
  const actor = `${sup.contactName}（供应商PC端）`
  const myList = useMemo(() => srm.productOnboardings.filter((p) => p.supCode === sup.supCode), [srm.productOnboardings, sup.supCode])

  const [kw, setKw] = useState('')
  const [catFilter, setCatFilter] = useState(ALL)
  const [statusFilter, setStatusFilter] = useState(ALL)
  const [detailItem, setDetailItem] = useState<ProductOnboardingRecord>()

  const [openAdd, setOpenAdd] = useState(false)
  const [name, setName] = useState('')
  const [spec, setSpec] = useState('')
  const [category, setCategory] = useState('成品')
  const [unit, setUnit] = useState('件')
  const [quotePrice, setQuotePrice] = useState('39.8')

  const filtered = useMemo(() => {
    const k = kw.trim().toLowerCase()
    return myList.filter(
      (r) =>
        (!k ||
          r.applyNo.toLowerCase().includes(k) ||
          r.name.toLowerCase().includes(k) ||
          r.spec.toLowerCase().includes(k) ||
          (r.generatedSpCode ?? '').toLowerCase().includes(k)) &&
        (catFilter === ALL || r.category === catFilter) &&
        (statusFilter === ALL || r.auditStatus === statusFilter),
    )
  }, [myList, kw, catFilter, statusFilter])

  const metrics: MetricItem[] = useMemo(() => {
    const pending = myList.filter((r) => r.auditStatus === '待品质审核').length
    const passed = myList.filter((r) => r.auditStatus === '已通过建SP').length
    const rejected = myList.filter((r) => r.auditStatus === '已驳回').length
    return [
      { key: 'all', label: '打样申请总数', value: myList.length, unit: '项', hint: '支持成品/半成品/核心主料包材', icon: FlaskConical, tone: 'primary' },
      { key: 'pending', label: '待品质签样审核', value: pending, unit: '项', hint: '等待SQE与工程样品确认', icon: Clock3, tone: pending > 0 ? 'warning' : 'default' },
      { key: 'passed', label: '已通过并生成SP', value: passed, unit: '项', hint: '已自动纳入供货目录与协议价', icon: CheckCircle2, tone: 'success' },
      { key: 'rejected', label: '已驳回需整改', value: rejected, unit: '项', hint: '请根据样品反馈调整后重新提报', icon: XCircle, tone: rejected > 0 ? 'danger' : 'default' },
    ]
  }, [myList])

  const columns: Column<ProductOnboardingRecord>[] = [
    { key: 'applyNo', title: '打样申请单', width: 140, render: (r) => <span className="font-mono font-medium">{r.applyNo}</span> },
    {
      key: 'name',
      title: '新品名称 / 品类规格',
      render: (r) => (
        <div className="max-w-[235px]">
          <div className="truncate font-medium" title={r.name}>{r.name}</div>
          <div className="truncate text-[11px] text-muted-foreground" title={r.spec}>{r.category} · {r.spec}</div>
        </div>
      ),
    },
    { key: 'moq', title: 'MOQ / 交期', width: 115, render: (r) => `${r.moq ? formatNumber(r.moq) : 500} ${r.unit} / ${r.leadTimeDays ?? 14}天` },
    { key: 'quotePrice', title: '含税报价', align: 'right', width: 102, render: (r) => <span className="font-semibold">{formatMoney(r.quotePrice)}</span> },
    { key: 'iqcPassRate', title: '试样良率', align: 'right', width: 85, render: (r) => (r.iqcPassRate !== undefined ? `${r.iqcPassRate.toFixed(1)}%` : '-') },
    { key: 'generatedSpCode', title: '生成SP', width: 95, render: (r) => <span className="font-mono text-primary">{r.generatedSpCode ?? '-'}</span> },
    {
      key: 'auditStatus',
      title: '审核状态',
      width: 112,
      render: (r) => <StatusBadge tone={getSrmStatusTone(r.auditStatus)}>{r.auditStatus}</StatusBadge>,
    },
    {
      key: 'actions',
      title: '操作',
      width: 80,
      fixedRight: true,
      render: (r) => (
        <Button variant="link" size="xs" className="px-0" onClick={() => setDetailItem(r)}>
          详情
        </Button>
      ),
    },
  ]

  return (
    <PageContainer>
      <PageHeader
        title="打样申请与报价"
        description={`当前供应商：${sup.supCode} ${sup.name}，品质签样通过后自动建档纳入供货目录`}
        actions={
          <Button onClick={() => setOpenAdd(true)}>
            <Plus /> 提交新品打样报价
          </Button>
        }
      />

      <MetricStrip items={metrics} columns={4} />

      <SearchPanel
        onSearch={() => {}}
        onReset={() => {
          setKw('')
          setCatFilter(ALL)
          setStatusFilter(ALL)
        }}
      >
        <SearchField label="申请单号 / 新品 / 规格 / SP">
          <Input value={kw} onChange={(e) => setKw(e.target.value)} placeholder="输入单号、名称或规格" />
        </SearchField>
        <SearchField label="商品大类">
          <OptionSelect value={catFilter} onChange={setCatFilter} options={catOptions} withAll />
        </SearchField>
        <SearchField label="审核状态">
          <OptionSelect value={statusFilter} onChange={setStatusFilter} options={auditOptions} withAll />
        </SearchField>
      </SearchPanel>

      <TableCard>
        <DataTable columns={columns} data={filtered} rowKey={(r) => r.id} />
      </TableCard>

      <Dialog open={Boolean(detailItem)} onOpenChange={(o) => !o && setDetailItem(undefined)}>
        <DialogContent className="sm:max-w-[640px]">
          <DialogHeader>
            <DialogTitle>打样报价详情 · {detailItem?.applyNo}</DialogTitle>
            <DialogDescription>查看工程样品备注、试样检验表现及附件文档</DialogDescription>
          </DialogHeader>
          {detailItem && (
            <Descriptions
              columns={2}
              items={[
                { label: '申请单号', value: <span className="font-mono font-medium">{detailItem.applyNo}</span> },
                { label: '审核状态', value: <StatusBadge tone={getSrmStatusTone(detailItem.auditStatus)}>{detailItem.auditStatus}</StatusBadge> },
                { label: '新品名称', value: detailItem.name, span: 2 },
                { label: '规格参数', value: detailItem.spec, span: 2 },
                { label: '品类/单位', value: `${detailItem.category} / ${detailItem.unit}` },
                { label: '含税报价', value: <span className="font-semibold text-primary">{formatMoney(detailItem.quotePrice)} (税率 {detailItem.taxRate}%)</span> },
                { label: 'MOQ / 交期', value: `${detailItem.moq ?? 500} ${detailItem.unit} / ${detailItem.leadTimeDays ?? 14} 天` },
                { label: '生成SP编码', value: <span className="font-mono text-primary">{detailItem.generatedSpCode ?? '审核通过后生成'}</span> },
                { label: '打样说明', value: detailItem.sampleNote, span: 2 },
                { label: '资料附件', value: detailItem.attachments.join('、') || '-', span: 2 },
              ]}
            />
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setDetailItem(undefined)}>关闭</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <FormDialog
        open={openAdd}
        onOpenChange={setOpenAdd}
        title="提交新品打样与核价申请"
        onSubmit={() => {
          const res = createNewProductAction({
            supCode: sup.supCode,
            name,
            spec,
            category,
            unit,
            quotePrice: Number(quotePrice) || 0,
            actor,
            channel: '供应商PC门户',
          })
          if (res.ok) {
            toast.success(res.message)
            setOpenAdd(false)
            setName('')
            setSpec('')
          } else toast.error(res.message)
        }}
      >
        <div className="grid grid-cols-2 gap-4">
          <FormField label="新品名称" required>
            <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="如：65W 2C1A 氮化镓桌面充" />
          </FormField>
          <FormField label="规格型号" required>
            <Input value={spec} onChange={(e) => setSpec(e.target.value)} placeholder="如：1.5米线 / 黑色磨砂" />
          </FormField>
          <FormField label="商品大类" required>
            <OptionSelect value={category} onChange={setCategory} options={catOptions} />
          </FormField>
          <FormField label="计量单位" required>
            <Input value={unit} onChange={(e) => setUnit(e.target.value)} placeholder="如：件 / 套" />
          </FormField>
          <FormField label="含税报价(元)" required className="col-span-2">
            <Input type="number" step="0.01" value={quotePrice} onChange={(e) => setQuotePrice(e.target.value)} />
          </FormField>
        </div>
      </FormDialog>
    </PageContainer>
  )
}

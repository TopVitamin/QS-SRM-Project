import { useMemo, useState } from 'react'
import { CheckCircle2, ClipboardCheck, Download, FlaskConical, Plus, XCircle } from 'lucide-react'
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
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import {
  approveNewProductAction,
  createNewProductAction,
  type ProductOnboardingRecord,
  useSrmState,
} from '@/data/srmWorkspace'
import { useLocalTable } from '@/hooks/use-local-table'
import { ALL, getSrmStatusTone, stringsToOptions } from '@/lib/dict'
import { formatMoney, formatNumber } from '@/lib/format'
import { getActiveBuyerActor } from '@/lib/srm-context'

interface SamplingQuery {
  keyword: string
  category: string
  auditStatus: string
  buyerDept: string
}

const initialQuery: SamplingQuery = {
  keyword: '',
  category: ALL,
  auditStatus: ALL,
  buyerDept: ALL,
}

const catOptions = stringsToOptions(['成品', '半成品', '核心主料/包材'])
const auditOptions = stringsToOptions(['待品质审核', '已通过建SP', '已驳回'])
const deptOptions = stringsToOptions(['电源整机采购部', '核心主料采购组', '结构件采购部'])

type QuickScope = 'all' | '待品质审核' | '已通过建SP' | '已驳回'

function filterSampling(r: ProductOnboardingRecord, q: SamplingQuery) {
  const kw = q.keyword.trim().toLowerCase()
  return (
    (!kw ||
      r.applyNo.toLowerCase().includes(kw) ||
      r.name.toLowerCase().includes(kw) ||
      r.supCode.toLowerCase().includes(kw) ||
      r.supName.toLowerCase().includes(kw) ||
      (r.generatedSpCode ?? '').toLowerCase().includes(kw)) &&
    (q.category === ALL || r.category === q.category) &&
    (q.auditStatus === ALL || r.auditStatus === q.auditStatus) &&
    (q.buyerDept === ALL || (r.buyerDept ?? '') === q.buyerDept)
  )
}

function downloadSamplingCsv(rows: ProductOnboardingRecord[]) {
  const headers = [
    '打样申请单',
    'SUP编码',
    '提报供应商',
    '拟建商品名称',
    '规格参数',
    '商品大类',
    '归属部门',
    'MOQ',
    '标准L/T(天)',
    '税率',
    '含税报价',
    '生成SP编码',
    '审核状态',
    '申请时间',
  ]
  const lines = rows.map((r) =>
    [
      r.applyNo,
      r.supCode,
      r.supName,
      r.name,
      r.spec,
      r.category,
      r.buyerDept ?? '-',
      r.moq ?? 500,
      r.leadTimeDays ?? 14,
      `${r.taxRate}%`,
      r.quotePrice,
      r.generatedSpCode ?? '-',
      r.auditStatus,
      r.createdAt,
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
  link.download = `打样与新品开发台账_${new Date().toISOString().slice(0, 10)}.csv`
  link.click()
  URL.revokeObjectURL(url)
}

export default function ProductSamplingPage() {
  const srm = useSrmState()
  const actor = getActiveBuyerActor()
  const [quickScope, setQuickScope] = useState<QuickScope>('all')

  const scopedRows = useMemo(() => {
    if (quickScope === 'all') return srm.productOnboardings
    return srm.productOnboardings.filter((r) => r.auditStatus === quickScope)
  }, [srm.productOnboardings, quickScope])

  const table = useLocalTable(scopedRows, initialQuery, filterSampling)
  const { draft, updateDraft } = table

  const [detailRow, setDetailRow] = useState<ProductOnboardingRecord>()
  const [openCreate, setOpenCreate] = useState(false)
  const [supCode, setSupCode] = useState('SUP-001')
  const [name, setName] = useState('')
  const [spec, setSpec] = useState('')
  const [category, setCategory] = useState('成品')
  const [unit, setUnit] = useState('件')
  const [quotePrice, setQuotePrice] = useState('48.5')

  const supOptions = srm.suppliers.map((s) => ({ label: `${s.supCode} ${s.shortName}`, value: s.supCode }))

  const pendingCount = srm.productOnboardings.filter((r) => r.auditStatus === '待品质审核').length
  const passedCount = srm.productOnboardings.filter((r) => r.auditStatus === '已通过建SP').length
  const rejectedCount = srm.productOnboardings.filter((r) => r.auditStatus === '已驳回').length

  const metrics: MetricItem[] = [
    {
      key: 'all',
      label: '打样开发申请总数',
      value: srm.productOnboardings.length,
      unit: '单',
      hint: '品质单级审核通过即联动ERP建SP',
      icon: FlaskConical,
      tone: 'primary',
      active: quickScope === 'all',
      onClick: () => setQuickScope('all'),
    },
    {
      key: 'pending',
      label: '待品质签样审核',
      value: pendingCount,
      unit: '单',
      hint: '待IQC工程验证与核价签样',
      icon: ClipboardCheck,
      tone: pendingCount > 0 ? 'warning' : 'success',
      active: quickScope === '待品质审核',
      onClick: () => setQuickScope((prev) => (prev === '待品质审核' ? 'all' : '待品质审核')),
    },
    {
      key: 'passed',
      label: '已签样建SP入库',
      value: passedCount,
      unit: '单',
      hint: '同步初始化供货关系与协议价V1.0',
      icon: CheckCircle2,
      tone: 'success',
      active: quickScope === '已通过建SP',
      onClick: () => setQuickScope((prev) => (prev === '已通过建SP' ? 'all' : '已通过建SP')),
    },
    {
      key: 'rejected',
      label: '超品类边界拦截',
      value: rejectedCount,
      unit: '单',
      hint: '零碎BOM辅料禁止进入共用SP池',
      icon: XCircle,
      tone: rejectedCount > 0 ? 'danger' : 'default',
      active: quickScope === '已驳回',
      onClick: () => setQuickScope((prev) => (prev === '已驳回' ? 'all' : '已驳回')),
    },
  ]

  const columns: Column<ProductOnboardingRecord>[] = [
    {
      key: 'applyNo',
      title: '打样单号 / 提报供方',
      width: 158,
      render: (r) => (
        <div className="min-w-0 max-w-[142px] space-y-0.5">
          <button
            type="button"
            onClick={() => setDetailRow(r)}
            className="block max-w-full truncate font-mono text-xs font-medium text-primary hover:underline"
            title={r.applyNo}
          >
            {r.applyNo}
          </button>
          <div className="max-w-full truncate text-[11px] text-muted-foreground" title={`${r.supCode} ${r.supName}`}>
            <span className="font-mono">{r.supCode}</span> {r.supName}
          </div>
        </div>
      ),
    },
    {
      key: 'name',
      title: '拟建商品 / 规格参数',
      width: 185,
      render: (r) => (
        <div className="min-w-0 max-w-[168px] space-y-0.5">
          <button
            type="button"
            onClick={() => setDetailRow(r)}
            className="block max-w-full truncate text-left text-[13px] font-medium hover:text-primary"
            title={r.name}
          >
            {r.name}
          </button>
          <div className="max-w-full truncate text-[11px] text-muted-foreground" title={r.spec}>
            {r.spec}
          </div>
        </div>
      ),
    },
    {
      key: 'category',
      title: '大类 / 部门',
      width: 108,
      render: (r) => (
        <div className="min-w-0 max-w-[96px] space-y-0.5">
          <div className="truncate text-xs">{r.category}</div>
          <div className="truncate text-[11px] text-muted-foreground" title={r.buyerDept ?? '采购中心'}>
            {r.buyerDept ?? '采购中心'}
          </div>
        </div>
      ),
    },
    {
      key: 'moq',
      title: 'MOQ / L/T',
      align: 'right',
      width: 88,
      render: (r) => (
        <div className="space-y-0.5 text-xs tabular-nums">
          <div>{formatNumber(r.moq ?? 500)}{r.unit}</div>
          <div className="text-[11px] text-muted-foreground">{r.leadTimeDays ?? 14}天</div>
        </div>
      ),
    },
    {
      key: 'quotePrice',
      title: '含税报价',
      align: 'right',
      width: 92,
      render: (r) => (
        <div className="space-y-0.5 tabular-nums">
          <div className="text-xs font-medium">{formatMoney(r.quotePrice)}</div>
          <div className="text-[11px] text-muted-foreground">{r.taxRate}%税</div>
        </div>
      ),
    },
    {
      key: 'generatedSpCode',
      title: '生成SP',
      width: 76,
      render: (r) => <span className="font-mono text-xs">{r.generatedSpCode ?? '-'}</span>,
    },
    {
      key: 'auditStatus',
      title: '审核状态',
      width: 100,
      render: (r) => <StatusBadge tone={getSrmStatusTone(r.auditStatus)}>{r.auditStatus}</StatusBadge>,
    },
    {
      key: 'actions',
      title: '操作',
      width: 112,
      fixedRight: true,
      render: (r) => (
        <div className="flex items-center gap-2 whitespace-nowrap">
          <Button variant="link" size="xs" className="px-0" onClick={() => setDetailRow(r)}>
            核价
          </Button>
          {r.auditStatus === '待品质审核' && (
            <Button
              variant="link"
              size="xs"
              className="px-0"
              onClick={() => {
                approveNewProductAction(r.id, actor)
                toast.success('已审签通过并推ERP建SP编码，同时生成供货价格记录')
              }}
            >
              签样建SP
            </Button>
          )}
        </div>
      ),
    },
  ]

  const quickButtons: { key: QuickScope; label: string; count: number }[] = [
    { key: 'all', label: '全部申请', count: srm.productOnboardings.length },
    { key: '待品质审核', label: '待品质审核', count: pendingCount },
    { key: '已通过建SP', label: '已通过建SP', count: passedCount },
    { key: '已驳回', label: '已驳回', count: rejectedCount },
  ]

  return (
    <PageContainer>
      <PageHeader
        title="打样与新品开发"
        description="承接新品打样与核价：品质签样通过后自动联动ERP建SP编码，并初始化供货关系与协议价"
        actions={
          <>
            <Button
              variant="outline"
              onClick={() => {
                downloadSamplingCsv(scopedRows.filter((r) => filterSampling(r, table.draft)))
                toast.success('已导出打样与新品开发台账CSV')
              }}
            >
              <Download /> 导出台账
            </Button>
            <Button onClick={() => setOpenCreate(true)}>
              <Plus /> 发起打样开发
            </Button>
          </>
        }
      />

      <MetricStrip items={metrics} />

      <SearchPanel
        onSearch={table.search}
        onReset={() => {
          setQuickScope('all')
          table.reset()
        }}
      >
        <SearchField label="申请单号 / 商品 / 供应商">
          <Input
            value={draft.keyword}
            onChange={(e) => updateDraft({ keyword: e.target.value })}
            placeholder="打样单号、商品名或SP编码"
          />
        </SearchField>
        <SearchField label="商品大类">
          <OptionSelect value={draft.category} onChange={(v) => updateDraft({ category: v })} options={catOptions} withAll />
        </SearchField>
        <SearchField label="审核状态">
          <OptionSelect
            value={draft.auditStatus}
            onChange={(v) => updateDraft({ auditStatus: v })}
            options={auditOptions}
            withAll
          />
        </SearchField>
        <SearchField label="归属采购部门">
          <OptionSelect
            value={draft.buyerDept}
            onChange={(v) => updateDraft({ buyerDept: v })}
            options={deptOptions}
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
        actions={<span className="text-xs text-muted-foreground">共 {table.pagination.total} 条打样记录</span>}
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

      {/* 打样核价详情弹窗 */}
      <Dialog open={Boolean(detailRow)} onOpenChange={(o) => !o && setDetailRow(undefined)}>
        <DialogContent className="gap-0 overflow-hidden p-0 sm:max-w-[740px]">
          <DialogHeader className="border-b border-border/80 bg-muted/20 px-5 py-4">
            <div className="flex flex-wrap items-center gap-2 pr-6">
              <DialogTitle className="text-base font-semibold">打样核价与签样详情 · {detailRow?.applyNo}</DialogTitle>
              {detailRow && <StatusBadge tone={getSrmStatusTone(detailRow.auditStatus)}>{detailRow.auditStatus}</StatusBadge>}
            </div>
            <DialogDescription className="text-xs">
              {detailRow?.supCode} {detailRow?.supName} · 申请时间：{detailRow?.createdAt}
            </DialogDescription>
          </DialogHeader>

          {detailRow && (
            <div className="max-h-[68vh] space-y-4 overflow-y-auto px-5 py-4">
              <Descriptions
                columns={2}
                items={[
                  { label: '拟建商品名称', value: detailRow.name, span: 2 },
                  { label: '规格参数', value: detailRow.spec, span: 2 },
                  { label: '商品大类', value: detailRow.category },
                  { label: '归属采购部', value: detailRow.buyerDept ?? '供应链中心' },
                  { label: '计量单位 / 税率', value: `${detailRow.unit} · ${detailRow.taxRate}% 增值税` },
                  {
                    label: '含税报价 / 未税',
                    value: `${formatMoney(detailRow.quotePrice)}（未税 ${formatMoney(detailRow.quotePrice / (1 + detailRow.taxRate / 100))}）`,
                  },
                  { label: '拟定MOQ', value: `${formatNumber(detailRow.moq ?? 500)} ${detailRow.unit}` },
                  { label: '标准交期 L/T', value: `${detailRow.leadTimeDays ?? 14} 天` },
                  {
                    label: 'IQC试产良率',
                    value: detailRow.iqcPassRate ? `${detailRow.iqcPassRate}%` : '工程样验证中',
                  },
                  { label: '生成SP编码', value: <span className="font-mono font-medium">{detailRow.generatedSpCode ?? '待签样后推ERP生成'}</span> },
                  { label: '样品与验证说明', value: detailRow.sampleNote, span: 2 },
                ]}
              />

              <SectionCard title={`打样规格书与测试附件（${detailRow.attachments.length}）`}>
                <div className="flex flex-wrap gap-2">
                  {detailRow.attachments.map((file) => (
                    <span
                      key={file}
                      className="inline-flex items-center rounded-md border border-border bg-muted/30 px-2.5 py-1 font-mono text-xs text-foreground"
                    >
                      {file}
                    </span>
                  ))}
                </div>
              </SectionCard>
            </div>
          )}

          {detailRow?.auditStatus === '待品质审核' && (
            <DialogFooter className="mx-0 mb-0 border-t border-border/80 bg-muted/35 px-5 py-3">
              <Button variant="outline" onClick={() => setDetailRow(undefined)}>
                关闭
              </Button>
              <Button
                onClick={() => {
                  approveNewProductAction(detailRow.id, actor)
                  toast.success('已审签通过并推ERP建SP编码，同时生成供货价格记录')
                  setDetailRow(undefined)
                }}
              >
                <CheckCircle2 /> 品质签样通过并建SP
              </Button>
            </DialogFooter>
          )}
        </DialogContent>
      </Dialog>

      <FormDialog
        open={openCreate}
        onOpenChange={setOpenCreate}
        title="发起新品打样开发"
        description="严格执行品类准入边界：仅允许成品、半成品、核心主料/包材进入ERP共用SP主数据池"
        onSubmit={() => {
          const res = createNewProductAction({
            supCode,
            name,
            spec,
            category,
            unit,
            quotePrice: Number(quotePrice) || 0,
            actor,
            channel: '采购PC工作台',
          })
          if (res.ok) {
            toast.success(res.message)
            setOpenCreate(false)
            setName('')
            setSpec('')
          } else toast.error(res.message)
        }}
      >
        <div className="grid grid-cols-2 gap-4">
          <FormField label="打样供应商" required className="col-span-2">
            <OptionSelect value={supCode} onChange={setSupCode} options={supOptions} />
          </FormField>
          <FormField label="商品名称" required>
            <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="如：35W折叠氮化镓快充头" />
          </FormField>
          <FormField label="规格型号" required>
            <Input value={spec} onChange={(e) => setSpec(e.target.value)} placeholder="如：单C口 / 折叠插脚 / 白色" />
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

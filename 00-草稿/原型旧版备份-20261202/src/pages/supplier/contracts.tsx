import { useMemo, useState } from 'react'
import { AlertCircle, Download, FileCheck2, FileClock, FileSignature, Wallet } from 'lucide-react'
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
import { Textarea } from '@/components/ui/textarea'
import { type ContractRecord, useSrmState } from '@/data/srmWorkspace'
import { useLocalTable } from '@/hooks/use-local-table'
import { ALL, getSrmStatusTone, stringsToOptions } from '@/lib/dict'
import { formatMoney } from '@/lib/format'

interface ContractQuery {
  keyword: string
  contractType: string
  auditStatus: string
  expiryStatus: string
  buyerDept: string
}

const initialQuery: ContractQuery = {
  keyword: '',
  contractType: ALL,
  auditStatus: ALL,
  expiryStatus: ALL,
  buyerDept: ALL,
}

const typeOptions = stringsToOptions(['合作框架协议', '单笔采购合同'])
const auditOptions = stringsToOptions(['已审查生效', '待财务审查', '待上传盖章件', '已驳回'])
const expiryOptions = stringsToOptions(['有效', '临期预警', '已过期'])
const deptOptions = stringsToOptions(['电源整机采购部', '核心主料采购组', '结构件采购部', '包材辅料采购组'])

type QuickScope = 'all' | 'active' | 'expiring30' | 'pendingAudit'

function filterContract(c: ContractRecord, q: ContractQuery) {
  const kw = q.keyword.trim().toLowerCase()
  return (
    (!kw ||
      c.contractNo.toLowerCase().includes(kw) ||
      c.supCode.toLowerCase().includes(kw) ||
      c.supName.toLowerCase().includes(kw) ||
      c.title.toLowerCase().includes(kw)) &&
    (q.contractType === ALL || c.contractType === q.contractType) &&
    (q.auditStatus === ALL || c.auditStatus === q.auditStatus) &&
    (q.expiryStatus === ALL || c.expiryStatus === q.expiryStatus) &&
    (q.buyerDept === ALL || (c.buyerDept ?? '') === q.buyerDept)
  )
}

function downloadContractsCsv(rows: ContractRecord[]) {
  const headers = [
    '合同编号',
    '协议名称',
    'SUP编码',
    '供应商名称',
    '协议类型',
    '采购部门',
    '金额上限',
    '已执行金额',
    '预付比例',
    '结算条款',
    '双方签署人',
    '有效期起',
    '有效期止',
    '剩余天数',
    '效期状态',
    '归档状态',
  ]
  const lines = rows.map((c) =>
    [
      c.contractNo,
      c.title,
      c.supCode,
      c.supName,
      c.contractType,
      c.buyerDept ?? '-',
      c.amountCap ?? 0,
      c.usedAmount ?? 0,
      `${c.prepayRatio}%`,
      c.paymentTerm,
      `${c.signerBuyer ?? '-'} / ${c.signerSupplier ?? '-'}`,
      c.startDate,
      c.endDate,
      c.daysLeft,
      c.expiryStatus,
      c.auditStatus,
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
  link.download = `框架协议与合同台账_${new Date().toISOString().slice(0, 10)}.csv`
  link.click()
  URL.revokeObjectURL(url)
}

export default function SupplierContractsPage() {
  const srm = useSrmState()
  const [quickScope, setQuickScope] = useState<QuickScope>('all')

  const scopedContracts = useMemo(() => {
    if (quickScope === 'active') return srm.contracts.filter((c) => c.auditStatus === '已审查生效' && c.expiryStatus !== '已过期')
    if (quickScope === 'expiring30') return srm.contracts.filter((c) => c.daysLeft > 0 && c.daysLeft <= 30)
    if (quickScope === 'pendingAudit') {
      return srm.contracts.filter((c) => c.auditStatus === '待财务审查' || c.auditStatus === '待上传盖章件')
    }
    return srm.contracts
  }, [srm.contracts, quickScope])

  const table = useLocalTable(scopedContracts, initialQuery, filterContract)
  const { draft, updateDraft } = table

  const [detailContract, setDetailContract] = useState<ContractRecord>()
  const [renewTarget, setRenewTarget] = useState<ContractRecord>()
  const [actionMode, setActionMode] = useState<'renew' | 'upload'>('renew')
  const [fileName, setFileName] = useState('')
  const [renewEndDate, setRenewEndDate] = useState('2027-12-31')
  const [renewCap, setRenewCap] = useState('')
  const [renewNote, setRenewNote] = useState('')

  const activeContracts = srm.contracts.filter((c) => c.auditStatus === '已审查生效' && c.expiryStatus !== '已过期')
  const expiring30Count = srm.contracts.filter((c) => c.daysLeft > 0 && c.daysLeft <= 30).length
  const pendingAuditCount = srm.contracts.filter(
    (c) => c.auditStatus === '待财务审查' || c.auditStatus === '待上传盖章件',
  ).length
  const totalCapAmount = activeContracts.reduce((sum, c) => sum + (c.amountCap ?? 0), 0)
  const totalUsedAmount = activeContracts.reduce((sum, c) => sum + (c.usedAmount ?? 0), 0)

  const metrics: MetricItem[] = [
    {
      key: 'active',
      label: '生效中框架协议',
      value: activeContracts.length,
      unit: `份 / 共${srm.contracts.length}份`,
      hint: '满足PO下单合同强前置校验',
      icon: FileCheck2,
      tone: 'primary',
      active: quickScope === 'active',
      onClick: () => setQuickScope((prev) => (prev === 'active' ? 'all' : 'active')),
    },
    {
      key: 'expiring30',
      label: '30天内到期预警',
      value: expiring30Count,
      unit: '份',
      hint: '到期后将自动阻断对应供方新PO',
      icon: FileClock,
      tone: expiring30Count > 0 ? 'warning' : 'success',
      active: quickScope === 'expiring30',
      onClick: () => setQuickScope((prev) => (prev === 'expiring30' ? 'all' : 'expiring30')),
    },
    {
      key: 'totalCap',
      label: '生效协议额度上限',
      value: `¥${(totalCapAmount / 10000).toFixed(0)}`,
      unit: '万元',
      hint: `累计已执行 ${formatMoney(totalUsedAmount)}`,
      icon: Wallet,
      tone: 'default',
    },
    {
      key: 'pendingAudit',
      label: '待审查 / 待传盖章件',
      value: pendingAuditCount,
      unit: '份',
      hint: '未双签归档前不可关联采购下单',
      icon: AlertCircle,
      tone: pendingAuditCount > 0 ? 'danger' : 'default',
      active: quickScope === 'pendingAudit',
      onClick: () => setQuickScope((prev) => (prev === 'pendingAudit' ? 'all' : 'pendingAudit')),
    },
  ]

  const columns: Column<ContractRecord>[] = [
    {
      key: 'contractNo',
      title: '合同编号 / 类型',
      width: 122,
      render: (c) => (
        <div className="space-y-0.5">
          <button
            type="button"
            onClick={() => setDetailContract(c)}
            className="block font-mono text-xs font-medium text-primary hover:underline"
          >
            {c.contractNo}
          </button>
          <div className="text-[11px] text-muted-foreground">{c.contractType}</div>
        </div>
      ),
    },
    {
      key: 'title',
      title: '协议名称 / 供应商',
      width: 215,
      render: (c) => (
        <div className="min-w-0 space-y-0.5">
          <button
            type="button"
            onClick={() => setDetailContract(c)}
            className="block max-w-[198px] truncate text-left text-[13px] font-medium hover:text-primary"
            title={c.title}
          >
            {c.title}
          </button>
          <div className="max-w-[198px] truncate text-[11px] text-muted-foreground" title={`${c.supCode} ${c.supName}`}>
            <span className="font-mono">{c.supCode}</span> {c.supName}
          </div>
        </div>
      ),
    },
    {
      key: 'amountCap',
      title: '额度上限 / 已执行',
      align: 'right',
      width: 128,
      render: (c) => {
        const cap = c.amountCap ?? 0
        const used = c.usedAmount ?? 0
        const pct = cap > 0 ? Math.min(100, Math.round((used / cap) * 100)) : 0
        return (
          <div className="space-y-0.5 text-xs tabular-nums">
            <div className="font-medium text-foreground">
              {cap > 0 ? `¥${(cap / 10000).toFixed(0)}万` : '-'}
              <span className="ml-1 text-[11px] font-normal text-muted-foreground">({pct}%)</span>
            </div>
            <div className="text-[11px] text-muted-foreground">已用 ¥{(used / 10000).toFixed(1)}万</div>
          </div>
        )
      },
    },
    {
      key: 'paymentTerm',
      title: '结算条款 / 签署人',
      width: 148,
      render: (c) => (
        <div className="min-w-0 space-y-0.5">
          <div className="max-w-[134px] truncate text-xs" title={c.paymentTerm}>
            {c.prepayRatio > 0 ? `预付${c.prepayRatio}% · ` : ''}
            {c.paymentTerm}
          </div>
          <div className="text-[11px] text-muted-foreground">
            签署：{c.signerBuyer ?? '-'} / {c.signerSupplier ?? '-'}
          </div>
        </div>
      ),
    },
    {
      key: 'daysLeft',
      title: '到期提醒',
      width: 122,
      render: (c) => {
        const isExpired = c.daysLeft <= 0 || c.expiryStatus === '已过期'
        const isWarn = c.daysLeft > 0 && c.daysLeft <= 35
        const ratio = isExpired ? 0 : Math.min(100, Math.round((c.daysLeft / 365) * 100))
        return (
          <div className="space-y-1">
            <div className="flex items-center justify-between gap-1 text-xs tabular-nums">
              <span className={isExpired ? 'font-medium text-destructive' : isWarn ? 'font-medium text-amber-700' : 'text-foreground'}>
                {isExpired ? `过期${Math.abs(c.daysLeft)}天` : `余${c.daysLeft}天`}
              </span>
              <span className="font-mono text-[11px] text-muted-foreground">{c.endDate.slice(2)}</span>
            </div>
            <div className="h-1 w-full overflow-hidden rounded-full bg-muted">
              <div
                className={isExpired ? 'h-full bg-destructive' : isWarn ? 'h-full bg-amber-500' : 'h-full bg-primary'}
                style={{ width: `${ratio}%` }}
              />
            </div>
          </div>
        )
      },
    },
    {
      key: 'auditStatus',
      title: '归档状态',
      width: 102,
      render: (c) => <StatusBadge tone={getSrmStatusTone(c.auditStatus)}>{c.auditStatus}</StatusBadge>,
    },
    {
      key: 'actions',
      title: '操作',
      width: 125,
      fixedRight: true,
      render: (c) => (
        <div className="flex items-center gap-2 whitespace-nowrap">
          <Button variant="link" size="xs" className="px-0" onClick={() => setDetailContract(c)}>
            条款
          </Button>
          <Button
            variant="link"
            size="xs"
            className="px-0"
            onClick={() => {
              setRenewTarget(c)
              setActionMode(c.auditStatus === '待上传盖章件' ? 'upload' : 'renew')
              setFileName(c.sealedFile || `${c.contractNo}_双签盖章件.pdf`)
              setRenewCap(String(c.amountCap ?? 2000000))
              setRenewNote('')
            }}
          >
            {c.auditStatus === '待上传盖章件' ? '传盖章件' : '续签'}
          </Button>
        </div>
      ),
    },
  ]

  const detailOrders = detailContract ? srm.purchaseOrders.filter((p) => p.contractNo === detailContract.contractNo) : []

  const quickButtons: { key: QuickScope; label: string; count: number }[] = [
    { key: 'all', label: '全部合同', count: srm.contracts.length },
    { key: 'active', label: '已审查生效', count: activeContracts.length },
    { key: 'expiring30', label: '30天临期', count: expiring30Count },
    { key: 'pendingAudit', label: '待审/待盖章', count: pendingAuditCount },
  ]

  return (
    <PageContainer>
      <PageHeader
        title="框架协议与合同"
        description="合同强前置校验源：只有已审查生效且未过期的框架协议或采购合同，才允许发起新建采购订单"
        actions={
          <>
            <Button
              variant="outline"
              onClick={() => {
                downloadContractsCsv(scopedContracts.filter((c) => filterContract(c, table.draft)))
                toast.success('已导出框架协议与合同台账CSV')
              }}
            >
              <Download /> 导出台账
            </Button>
            <Button
              onClick={() => {
                setQuickScope('expiring30')
                toast.info(`当前有 ${expiring30Count} 份协议将在30天内到期`)
              }}
            >
              <FileSignature /> 临期续签排查（{expiring30Count}）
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
        <SearchField label="合同号 / 协议名 / 供应商">
          <Input
            value={draft.keyword}
            onChange={(e) => updateDraft({ keyword: e.target.value })}
            placeholder="输入合同编号、协议名或供应商"
          />
        </SearchField>
        <SearchField label="协议类型">
          <OptionSelect
            value={draft.contractType}
            onChange={(v) => updateDraft({ contractType: v })}
            options={typeOptions}
            withAll
          />
        </SearchField>
        <SearchField label="归档审核状态">
          <OptionSelect
            value={draft.auditStatus}
            onChange={(v) => updateDraft({ auditStatus: v })}
            options={auditOptions}
            withAll
          />
        </SearchField>
        <SearchField label="效期预警">
          <OptionSelect
            value={draft.expiryStatus}
            onChange={(v) => updateDraft({ expiryStatus: v })}
            options={expiryOptions}
            withAll
          />
        </SearchField>
        <SearchField label="归口采购部门">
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
        actions={<span className="text-xs text-muted-foreground">共 {table.pagination.total} 份合同</span>}
        footer={<TablePagination {...table.pagination} />}
      >
        <DataTable
          striped
          columns={columns}
          data={table.pageData}
          rowKey={(c) => c.contractNo}
          indexOffset={table.indexOffset}
        />
      </TableCard>

      {/* 条款摘要与执行明细弹窗 */}
      <Dialog open={Boolean(detailContract)} onOpenChange={(o) => !o && setDetailContract(undefined)}>
        <DialogContent className="gap-0 overflow-hidden p-0 sm:max-w-[780px]">
          <DialogHeader className="border-b border-border/80 bg-muted/20 px-5 py-4">
            <div className="flex flex-wrap items-center gap-2 pr-6">
              <DialogTitle className="text-base font-semibold">合同条款摘要 · {detailContract?.contractNo}</DialogTitle>
              {detailContract && (
                <StatusBadge tone={getSrmStatusTone(detailContract.auditStatus)}>{detailContract.auditStatus}</StatusBadge>
              )}
            </div>
            <DialogDescription className="text-xs">
              {detailContract?.title} · {detailContract?.supCode} {detailContract?.supName}
            </DialogDescription>
          </DialogHeader>

          {detailContract && (
            <div className="max-h-[70vh] space-y-4 overflow-y-auto px-5 py-4">
              <Descriptions
                columns={2}
                items={[
                  { label: '协议类型', value: detailContract.contractType },
                  { label: '归口采购部门', value: detailContract.buyerDept ?? '供应链中心' },
                  { label: '有效期间', value: <span className="font-mono">{detailContract.startDate} ~ {detailContract.endDate}</span> },
                  {
                    label: '距到期天数',
                    value:
                      detailContract.daysLeft > 0
                        ? `剩余 ${detailContract.daysLeft} 天（${detailContract.expiryStatus}）`
                        : `已过期 ${Math.abs(detailContract.daysLeft)} 天`,
                  },
                  {
                    label: '协议额度上限',
                    value: detailContract.amountCap ? formatMoney(detailContract.amountCap) : '-',
                  },
                  {
                    label: '累计已执行额',
                    value: `${formatMoney(detailContract.usedAmount ?? 0)}${
                      detailContract.amountCap
                        ? `（占比 ${Math.round(((detailContract.usedAmount ?? 0) / detailContract.amountCap) * 100)}%）`
                        : ''
                    }`,
                  },
                  { label: '结算条款', value: detailContract.paymentTerm },
                  {
                    label: '预付比例 / 税率',
                    value: `${detailContract.prepayRatio}% · ${detailContract.taxRate ?? 13}% (${detailContract.currency ?? 'CNY'})`,
                  },
                  { label: '我方签署人', value: detailContract.signerBuyer ?? '-' },
                  { label: '供方签署人', value: detailContract.signerSupplier ?? '-' },
                  { label: '双签盖章扫描件', value: detailContract.sealedFile || '尚未上传盖章件', span: 2 },
                ]}
              />

              <SectionCard title="核心商业条款与风控约束摘要">
                <p className="text-sm leading-6 text-foreground">
                  {detailContract.clauseSummary ?? '按采购框架通用质量保证、交期违约扣减及月结对账条款执行。'}
                </p>
              </SectionCard>

              <SectionCard title={`关联执行采购订单（${detailOrders.length}）`} bodyClassName="p-0">
                <DataTable
                  density="compact"
                  columns={[
                    { key: 'poNo', title: 'PO单号', width: 130, render: (p) => <span className="font-mono text-xs">{p.poNo}</span> },
                    { key: 'publishedAt', title: '下单时间', width: 135 },
                    { key: 'destName', title: '交货流向' },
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
                  emptyText="该协议下暂无已下达的采购订单"
                />
              </SectionCard>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* 发起续签 / 上传盖章件弹窗 */}
      <FormDialog
        open={Boolean(renewTarget)}
        onOpenChange={(o) => !o && setRenewTarget(undefined)}
        title={
          actionMode === 'upload'
            ? `上传双签盖章件 · ${renewTarget?.contractNo ?? ''}`
            : `发起协议续签 · ${renewTarget?.contractNo ?? ''}`
        }
        description="上传盖章件后流转财务复核；续签申请将基于原协议条款生成新年度框架协议草案"
        submitText={actionMode === 'upload' ? '提交财务审查' : '生成续签申请'}
        onSubmit={() => {
          if (!renewTarget) return
          if (!fileName.trim()) {
            toast.error('请填写或选择双签盖章附件名称')
            return
          }
          toast.success(
            actionMode === 'upload'
              ? `已上传 ${fileName}，${renewTarget.contractNo} 已推送财务复核归档`
              : `已为 ${renewTarget.supName} 发起续签申请（新到期日 ${renewEndDate}），待法务与双方用印`,
          )
          setRenewTarget(undefined)
        }}
      >
        {renewTarget && (
          <div className="space-y-4">
            <div className="rounded-md border border-border/80 bg-muted/25 px-3 py-2 text-xs text-muted-foreground">
              当前协议：{renewTarget.title} · 供应商：{renewTarget.supName}
            </div>
            <FormField label="操作类型">
              <OptionSelect
                value={actionMode}
                onChange={(v) => setActionMode(v as 'renew' | 'upload')}
                options={[
                  { label: '发起协议续签（延长效期/调整额度）', value: 'renew' },
                  { label: '补传双签盖章扫描件', value: 'upload' },
                ]}
              />
            </FormField>
            <FormField label="盖章扫描件文件名" required>
              <Input value={fileName} onChange={(e) => setFileName(e.target.value)} placeholder="如：CON-2026-012_双签盖章.pdf" />
            </FormField>
            {actionMode === 'renew' && (
              <div className="grid grid-cols-2 gap-4">
                <FormField label="拟续签到期日" required>
                  <Input type="date" value={renewEndDate} onChange={(e) => setRenewEndDate(e.target.value)} />
                </FormField>
                <FormField label="续签额度上限(元)" required>
                  <Input type="number" value={renewCap} onChange={(e) => setRenewCap(e.target.value)} />
                </FormField>
              </div>
            )}
            <FormField label="商务变更说明">
              <Textarea
                value={renewNote}
                onChange={(e) => setRenewNote(e.target.value)}
                rows={3}
                placeholder="如：维持月结30天结算条款，年度额度上调20%并补充二供备货SLA"
              />
            </FormField>
          </div>
        )}
      </FormDialog>
    </PageContainer>
  )
}

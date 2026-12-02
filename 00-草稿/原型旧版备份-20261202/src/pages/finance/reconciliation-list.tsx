import { useMemo, useState } from 'react'
import { CheckCircle2, Clock3, Download, FileCheck2, ReceiptText, Wallet } from 'lucide-react'
import { Link, useNavigate } from 'react-router'
import { toast } from 'sonner'
import { type Column, DataTable, TableCard } from '@/components/common/data-table'
import { Descriptions } from '@/components/common/detail-layout'
import { MetricStrip, type MetricItem } from '@/components/common/metric-strip'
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
import { type ReconStatementRecord, useSrmState } from '@/data/srmWorkspace'
import { useLocalTable } from '@/hooks/use-local-table'
import { ALL, getSrmStatusTone, stringsToOptions } from '@/lib/dict'
import { formatMoney } from '@/lib/format'
import { cn } from '@/lib/utils'

interface ReconQuery {
  keyword: string
  period: string
  status: string
  buyerDept: string
}

const initialQuery: ReconQuery = { keyword: '', period: ALL, status: ALL, buyerDept: ALL }
const statusList = ['待供应商确认', '已确认待开票', '已开票待付款', '异议退回', '已结清'] as const
const statusOptions = stringsToOptions([...statusList])

function filterRecon(r: ReconStatementRecord, q: ReconQuery) {
  const kw = q.keyword.trim().toLowerCase()
  return (
    (!kw ||
      r.reconNo.toLowerCase().includes(kw) ||
      r.supName.toLowerCase().includes(kw) ||
      r.supCode.toLowerCase().includes(kw) ||
      r.period.toLowerCase().includes(kw)) &&
    (q.period === ALL || r.period === q.period) &&
    (q.status === ALL || r.status === q.status) &&
    (q.buyerDept === ALL || (r.buyerDept ?? '') === q.buyerDept)
  )
}

export default function ReconciliationListPage() {
  const srm = useSrmState()
  const navigate = useNavigate()
  const table = useLocalTable(srm.reconStatements, initialQuery, filterRecon)
  const { draft, updateDraft } = table
  const [activeQuickStatus, setActiveQuickStatus] = useState<string>(ALL)
  const [matchPreview, setMatchPreview] = useState<ReconStatementRecord>()

  const periodOptions = useMemo(
    () => stringsToOptions(Array.from(new Set(srm.reconStatements.map((r) => r.period))).sort().reverse()),
    [srm.reconStatements],
  )
  const deptOptions = useMemo(
    () => stringsToOptions(Array.from(new Set(srm.reconStatements.map((r) => r.buyerDept).filter(Boolean) as string[]))),
    [srm.reconStatements],
  )

  const stats = useMemo(() => {
    const all = srm.reconStatements
    const totalNet = all.reduce((s, r) => s + r.netPayableAmount, 0)
    const totalExcl = all.reduce((s, r) => s + (r.amountExclTax ?? r.netPayableAmount / (1 + (r.taxRate ?? 13) / 100)), 0)
    const pendingConfirm = all.filter((r) => r.status === '待供应商确认')
    const invoicedUnpaid = all.filter((r) => r.status === '已开票待付款' || r.status === '已确认待开票')
    const settled = all.filter((r) => r.status === '已结清')
    const disputed = all.filter((r) => r.status === '异议退回')
    return { totalNet, totalExcl, pendingConfirm, invoicedUnpaid, settled, disputed }
  }, [srm.reconStatements])

  const applyQuickStatus = (nextStatus: string) => {
    setActiveQuickStatus(nextStatus)
    updateDraft({ status: nextStatus })
  }

  const displayedData = useMemo(() => {
    if (activeQuickStatus === ALL) return table.pageData
    return srm.reconStatements.filter((r) => filterRecon(r, { ...draft, status: activeQuickStatus }))
  }, [activeQuickStatus, table.pageData, srm.reconStatements, draft])

  const metrics: MetricItem[] = [
    {
      key: 'total',
      label: '应付净额总计',
      value: formatMoney(stats.totalNet),
      hint: `共 ${srm.reconStatements.length} 张 · 不含税 ${formatMoney(stats.totalExcl)}`,
      icon: Wallet,
      tone: 'primary',
      active: activeQuickStatus === ALL,
      onClick: () => applyQuickStatus(ALL),
    },
    {
      key: 'pending',
      label: '待确认账单',
      value: stats.pendingConfirm.length,
      unit: '张',
      hint: `涉及金额 ${formatMoney(stats.pendingConfirm.reduce((s, r) => s + r.netPayableAmount, 0))}`,
      icon: Clock3,
      tone: 'warning',
      active: activeQuickStatus === '待供应商确认',
      onClick: () => applyQuickStatus('待供应商确认'),
    },
    {
      key: 'invoiced',
      label: '待开票 / 已开票待付',
      value: formatMoney(stats.invoicedUnpaid.reduce((s, r) => s + r.netPayableAmount, 0)),
      hint: `${stats.invoicedUnpaid.length} 张待开票或待排期付款`,
      icon: ReceiptText,
      tone: 'default',
      active: activeQuickStatus === '已开票待付款',
      onClick: () => applyQuickStatus('已开票待付款'),
    },
    {
      key: 'settled',
      label: '本月已结清',
      value: formatMoney(stats.settled.reduce((s, r) => s + r.netPayableAmount, 0)),
      hint: `已结清 ${stats.settled.length} 张 · 异议退回 ${stats.disputed.length} 张`,
      icon: CheckCircle2,
      tone: 'success',
      active: activeQuickStatus === '已结清',
      onClick: () => applyQuickStatus('已结清'),
    },
  ]

  const columns: Column<ReconStatementRecord>[] = [
    {
      key: 'reconNo',
      title: '对账单号 / 账期渠道',
      width: 138,
      render: (r) => (
        <div>
          <Link to={`/finance/reconciliation/${r.reconNo}`} className="font-mono font-medium text-primary hover:underline">
            {r.reconNo}
          </Link>
          <div className="text-[11px] text-muted-foreground">
            {r.period} · {r.confirmChannel ?? (r.disputeChannel ? `${r.disputeChannel}(异议)` : '未确认')}
          </div>
        </div>
      ),
    },
    {
      key: 'supName',
      title: '供应商 / 归属部门',
      render: (r) => (
        <div className="max-w-[130px]">
          <div className="truncate font-medium" title={r.supName}>{r.supName}</div>
          <div className="truncate font-mono text-[11px] text-muted-foreground">{r.supCode} · {r.buyerDept ?? '采购中心'}</div>
        </div>
      ),
    },
    {
      key: 'docCounts',
      title: '入 / 退',
      width: 76,
      align: 'center',
      render: (r) => {
        const inCount = r.cgrkCount ?? r.docNos.filter((d) => d.startsWith('CGRK')).length
        const retCount = r.ctckCount ?? r.docNos.filter((d) => d.startsWith('CTCK')).length
        return (
          <span className="inline-flex items-center gap-0.5 rounded bg-muted px-1.5 py-0.5 font-mono text-xs text-foreground">
            <span>{inCount}入</span>
            <span className="text-muted-foreground">/</span>
            <span className={retCount > 0 ? 'text-red-600' : 'text-muted-foreground'}>{retCount}退</span>
          </span>
        )
      },
    },
    {
      key: 'cgrkAmount',
      title: '入库金额',
      align: 'right',
      width: 98,
      render: (r) => formatMoney(r.cgrkAmount),
    },
    {
      key: 'ctckAmount',
      title: '扣减 / 预付',
      align: 'right',
      width: 112,
      render: (r) => {
        const deductTotal = r.ctckAmount + r.deductionAmount
        return (
          <div>
            <div className={deductTotal > 0 ? 'text-red-600' : 'text-muted-foreground'}>
              {deductTotal > 0 ? `-${formatMoney(deductTotal)}` : '¥0.00'}
            </div>
            <div className="text-[11px] text-amber-700">
              {r.prepayOffsetAmount > 0 ? `抵-${formatMoney(r.prepayOffsetAmount)}` : '无预付'}
            </div>
          </div>
        )
      },
    },
    {
      key: 'netPayableAmount',
      title: '应付结算净额',
      align: 'right',
      width: 105,
      render: (r) => <span className="font-semibold text-foreground">{formatMoney(r.netPayableAmount)}</span>,
    },
    {
      key: 'status',
      title: '协同状态',
      width: 112,
      render: (r) => <StatusBadge tone={getSrmStatusTone(r.status)}>{r.status}</StatusBadge>,
    },
    {
      key: 'actions',
      title: '操作',
      width: 105,
      fixedRight: true,
      render: (r) => (
        <div className="flex items-center gap-2.5">
          <Button variant="link" size="xs" className="px-0" onClick={() => navigate(`/finance/reconciliation/${r.reconNo}`)}>
            明细
          </Button>
          <Button variant="link" size="xs" className="px-0" onClick={() => setMatchPreview(r)}>
            三单核验
          </Button>
        </div>
      ),
    },
  ]

  const matchInvoice = matchPreview ? srm.invoices.find((i) => i.reconNo === matchPreview.reconNo) : undefined
  const matchDocs = matchPreview ? srm.erpInouts.filter((d) => matchPreview.docNos.includes(d.erpDocNo)) : []

  return (
    <PageContainer>
      <PageHeader
        title="采购对账单"
        description="应结净额 = Σ合格入库(CGRK) - Σ采退扣减(CTCK) - Σ品质/逾期扣款 - Σ预付冲抵（严格执行先对账确认后开票）"
        actions={
          <Button
            variant="outline"
            onClick={() => toast.success(`已导出 ${displayedData.length} 条采购对账单台账（含税/不含税及凭证流水）`)}
          >
            <Download /> 导出对账台账
          </Button>
        }
      />

      <MetricStrip items={metrics} columns={4} />

      <SearchPanel
        onSearch={() => {
          setActiveQuickStatus(draft.status)
          table.search()
        }}
        onReset={() => {
          setActiveQuickStatus(ALL)
          table.reset()
        }}
      >
        <SearchField label="对账单号 / 供应商 / 编码">
          <Input value={draft.keyword} onChange={(e) => updateDraft({ keyword: e.target.value })} placeholder="如 REC-202605 或 华科" />
        </SearchField>
        <SearchField label="结算账期">
          <OptionSelect value={draft.period} onChange={(v) => updateDraft({ period: v })} options={periodOptions} withAll />
        </SearchField>
        <SearchField label="协同状态">
          <OptionSelect value={draft.status} onChange={(v) => updateDraft({ status: v })} options={statusOptions} withAll />
        </SearchField>
        <SearchField label="归属采购部">
          <OptionSelect value={draft.buyerDept} onChange={(v) => updateDraft({ buyerDept: v })} options={deptOptions} withAll />
        </SearchField>
      </SearchPanel>

      <TableCard
        toolbar={
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5">
              {[ALL, ...statusList].map((st) => {
                const count = st === ALL ? srm.reconStatements.length : srm.reconStatements.filter((r) => r.status === st).length
                const active = activeQuickStatus === st
                return (
                  <button
                    key={st}
                    type="button"
                    onClick={() => applyQuickStatus(st)}
                    className={cn(
                      'inline-flex h-7 items-center gap-1.5 rounded-md border px-2.5 text-xs transition-colors',
                      active
                        ? 'border-primary bg-primary/8 font-medium text-primary'
                        : 'border-border/80 bg-card text-muted-foreground hover:text-foreground',
                    )}
                  >
                    <span>{st === ALL ? '全部账单' : st}</span>
                    <span className="rounded bg-muted px-1 text-[11px] tabular-nums text-muted-foreground">{count}</span>
                  </button>
                )
              })}
            </div>
            <span className="text-xs text-muted-foreground">点击指标卡或状态标签可快速筛选</span>
          </div>
        }
        footer={activeQuickStatus === ALL ? <TablePagination {...table.pagination} /> : undefined}
      >
        <DataTable columns={columns} data={displayedData} rowKey={(r) => r.reconNo} indexOffset={activeQuickStatus === ALL ? table.indexOffset : 0} />
      </TableCard>

      <Dialog open={Boolean(matchPreview)} onOpenChange={(o) => !o && setMatchPreview(undefined)}>
        <DialogContent className="sm:max-w-[680px]">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <FileCheck2 className="size-4 text-primary" />
              三单匹配快速核验 · {matchPreview?.reconNo}
            </DialogTitle>
            <DialogDescription>比对采购订单(PO)、ERP入库/退货单(CGRK/CTCK)与已登记发票金额税率一致性</DialogDescription>
          </DialogHeader>
          {matchPreview && (
            <div className="space-y-4">
              <Descriptions
                columns={2}
                items={[
                  { label: '对账供应商', value: `${matchPreview.supCode} ${matchPreview.supName}` },
                  { label: '对账状态', value: <StatusBadge tone={getSrmStatusTone(matchPreview.status)}>{matchPreview.status}</StatusBadge> },
                  { label: '关联单据', value: `${matchDocs.length} 笔（${matchPreview.docNos.join('、')}）`, span: 2 },
                  { label: '对账应结净额', value: <span className="font-semibold text-primary tabular-nums">{formatMoney(matchPreview.netPayableAmount)}</span> },
                  {
                    label: '发票核验状态',
                    value: matchInvoice ? (
                      <StatusBadge tone={getSrmStatusTone(matchInvoice.threeWayMatchStatus ?? matchInvoice.precheckStatus)}>
                        {matchInvoice.threeWayMatchStatus ?? matchInvoice.precheckStatus}
                      </StatusBadge>
                    ) : (
                      <span className="text-muted-foreground">尚未登记发票</span>
                    ),
                  },
                ]}
              />
              <div className="rounded-md border bg-muted/25 p-3 text-xs">
                <div className="mb-2 font-medium text-foreground">源头单据金额汇总校验</div>
                <div className="grid grid-cols-4 gap-2 text-muted-foreground">
                  <div>CGRK 入库：<span className="font-medium text-foreground tabular-nums">{formatMoney(matchPreview.cgrkAmount)}</span></div>
                  <div>CTCK 采退：<span className="font-medium text-red-600 tabular-nums">-{formatMoney(matchPreview.ctckAmount)}</span></div>
                  <div>扣款/预付：<span className="font-medium text-amber-700 tabular-nums">-{formatMoney(matchPreview.deductionAmount + matchPreview.prepayOffsetAmount)}</span></div>
                  <div>发票价税：<span className="font-medium text-primary tabular-nums">{matchInvoice ? formatMoney(matchInvoice.amountTaxIncl) : '待开票'}</span></div>
                </div>
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setMatchPreview(undefined)}>关闭</Button>
            {matchPreview && (
              <Button
                onClick={() => {
                  const no = matchPreview.reconNo
                  setMatchPreview(undefined)
                  navigate(`/finance/reconciliation/${no}`)
                }}
              >
                进入对账详情
              </Button>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </PageContainer>
  )
}

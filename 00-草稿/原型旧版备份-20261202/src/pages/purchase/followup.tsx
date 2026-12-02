import { useMemo, useState } from 'react'
import { CalendarClock, CheckCircle2, Package, XCircle } from 'lucide-react'
import { Link } from 'react-router'
import { toast } from 'sonner'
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
import { decideDeliverySuggestionAction, type DeliverySuggestionRecord, useSrmState } from '@/data/srmWorkspace'
import { useLocalTable } from '@/hooks/use-local-table'
import { ALL, getSrmStatusTone, stringsToOptions } from '@/lib/dict'
import { formatNumber } from '@/lib/format'
import { getActiveBuyerActor } from '@/lib/srm-context'

interface FollowupQuery {
  keyword: string
  supCode: string
  channel: string
  status: string
}

type FollowupTab = 'ALL' | '待采购裁决' | '已接受更新' | '已驳回'

const initialQuery: FollowupQuery = { keyword: '', supCode: ALL, channel: ALL, status: ALL }
const channelOptions = stringsToOptions(['PC门户', '独立H5', '采购代录'])
const statusOptions = stringsToOptions(['待采购裁决', '已接受更新', '已驳回'])

function diffDays(from: string, to: string) {
  const a = new Date(from).getTime()
  const b = new Date(to).getTime()
  if (Number.isNaN(a) || Number.isNaN(b)) return 0
  return Math.round((b - a) / 86400000)
}

function filterSuggestion(d: DeliverySuggestionRecord, q: FollowupQuery) {
  const kw = q.keyword.trim().toLowerCase()
  return (
    (!kw ||
      d.poNo.toLowerCase().includes(kw) ||
      d.spName.toLowerCase().includes(kw) ||
      d.spCode.toLowerCase().includes(kw) ||
      d.reason.toLowerCase().includes(kw)) &&
    (q.supCode === ALL || d.supCode === q.supCode) &&
    (q.channel === ALL || d.channel === q.channel) &&
    (q.status === ALL || d.status === q.status)
  )
}

export default function PurchaseFollowupPage() {
  const srm = useSrmState()
  const actor = getActiveBuyerActor()
  const [activeTab, setActiveTab] = useState<FollowupTab>('ALL')
  const [detailSug, setDetailSug] = useState<DeliverySuggestionRecord>()

  const scopedData = useMemo(
    () =>
      activeTab === 'ALL'
        ? srm.deliverySuggestions
        : srm.deliverySuggestions.filter((d) => d.status === activeTab),
    [srm.deliverySuggestions, activeTab],
  )

  const table = useLocalTable(scopedData, initialQuery, filterSuggestion)
  const { draft, updateDraft } = table

  const supOptions = useMemo(
    () => srm.suppliers.map((s) => ({ label: `${s.supCode} ${s.shortName}`, value: s.supCode })),
    [srm.suppliers],
  )

  const stats = useMemo(() => {
    const all = srm.deliverySuggestions
    const pending = all.filter((d) => d.status === '待采购裁决').length
    const accepted = all.filter((d) => d.status === '已接受更新').length
    const rejected = all.filter((d) => d.status === '已驳回').length
    const totalQty = all.reduce((s, d) => s + (d.qty ?? 0), 0)
    return { all: all.length, pending, accepted, rejected, totalQty }
  }, [srm.deliverySuggestions])

  const metrics: MetricItem[] = [
    {
      key: 'pending',
      label: '待采购裁决',
      value: formatNumber(stats.pending),
      unit: '条',
      hint: '须采购审核后才更新PO交期',
      icon: CalendarClock,
      tone: 'warning',
      active: activeTab === '待采购裁决',
      onClick: () => setActiveTab((prev) => (prev === '待采购裁决' ? 'ALL' : '待采购裁决')),
    },
    {
      key: 'accepted',
      label: '已接受更新',
      value: formatNumber(stats.accepted),
      unit: '条',
      hint: '已同步回写ERP承诺交期',
      icon: CheckCircle2,
      tone: 'success',
      active: activeTab === '已接受更新',
      onClick: () => setActiveTab((prev) => (prev === '已接受更新' ? 'ALL' : '已接受更新')),
    },
    {
      key: 'rejected',
      label: '已驳回建议',
      value: formatNumber(stats.rejected),
      unit: '条',
      hint: '已退回供应商按原交期执行',
      icon: XCircle,
      tone: 'danger',
      active: activeTab === '已驳回',
      onClick: () => setActiveTab((prev) => (prev === '已驳回' ? 'ALL' : '已驳回')),
    },
    {
      key: 'qty',
      label: '协商涉及总货量',
      value: formatNumber(stats.totalQty),
      unit: '件/套',
      hint: `累计协商申请 ${stats.all} 笔`,
      icon: Package,
      tone: 'primary',
    },
  ]

  const columns: Column<DeliverySuggestionRecord>[] = [
    {
      key: 'poNo',
      title: 'PO / 提报端',
      width: 120,
      render: (d) => (
        <div className="max-w-[96px]">
          <Link to={`/purchase/orders/${d.poNo}`} className="block truncate font-mono text-[13px] font-medium text-primary hover:underline">
            {d.poNo}
          </Link>
          <div className="truncate text-[11px] text-muted-foreground">
            {d.channel} · {d.buyerOwner ?? '-'}
          </div>
        </div>
      ),
    },
    {
      key: 'supName',
      title: '供应商',
      width: 136,
      render: (d) => (
        <div className="max-w-[112px]">
          <div className="truncate font-medium" title={d.supName}>
            {d.supName}
          </div>
          <div className="truncate text-[11px] text-muted-foreground">{d.supCode}</div>
        </div>
      ),
    },
    {
      key: 'spName',
      title: '商品及涉及数量',
      width: 160,
      render: (d) => (
        <div className="max-w-[136px]">
          <div className="truncate" title={d.spName}>
            {d.spName}
          </div>
          <div className="truncate font-mono text-[11px] text-muted-foreground">
            行#{d.lineNo} · {d.qty ? `${formatNumber(d.qty)} 件` : '-'}
          </div>
        </div>
      ),
    },
    {
      key: 'dates',
      title: '原交期 → 建议交期',
      width: 158,
      render: (d) => {
        const days = diffDays(d.originalDate, d.suggestedDate)
        return (
          <div className="max-w-[134px]">
            <div className="flex items-center gap-1 text-xs tabular-nums whitespace-nowrap">
              <span className="text-muted-foreground">{d.originalDate.slice(5)}</span>
              <span>→</span>
              <span className="font-medium text-foreground">{d.suggestedDate.slice(5)}</span>
              {days !== 0 && (
                <span className="rounded bg-amber-50 px-1 py-px text-[10px] font-medium text-amber-700 ring-1 ring-amber-600/20">
                  {days > 0 ? `+${days}天` : `${days}天`}
                </span>
              )}
            </div>
            <div className="truncate text-[11px] text-muted-foreground tabular-nums">提报 {d.createdAt.slice(5)}</div>
          </div>
        )
      },
    },
    {
      key: 'reason',
      title: '调整原因说明',
      width: 144,
      render: (d) => (
        <span className="block max-w-[120px] truncate text-xs" title={d.reason}>
          {d.reason}
        </span>
      ),
    },
    {
      key: 'status',
      title: '裁决状态',
      width: 104,
      render: (d) => <StatusBadge tone={getSrmStatusTone(d.status)}>{d.status}</StatusBadge>,
    },
    {
      key: 'actions',
      title: '操作',
      width: 106,
      fixedRight: true,
      render: (d) => (
        <div className="flex items-center gap-2 whitespace-nowrap">
          <Button variant="link" size="xs" className="px-0" onClick={() => setDetailSug(d)}>
            详情
          </Button>
          {d.status === '待采购裁决' && (
            <>
              <Button
                variant="link"
                size="xs"
                className="px-0"
                onClick={() => {
                  decideDeliverySuggestionAction(d.id, true, actor)
                  toast.success(`已接受 ${d.poNo} 新交期 ${d.suggestedDate} 并同步ERP`)
                }}
              >
                接受
              </Button>
              <Button
                variant="link"
                size="xs"
                className="px-0 text-destructive"
                onClick={() => {
                  decideDeliverySuggestionAction(d.id, false, actor)
                  toast.info(`已驳回 ${d.poNo} 交期建议，退回供应商重确`)
                }}
              >
                驳回
              </Button>
            </>
          )}
        </div>
      ),
    },
  ]

  return (
    <PageContainer>
      <PageHeader
        title="交期协商与跟单"
        description="供应商提报交期调整后仅进入待采购裁决状态，须采购审核通过方更新PO承诺交期并推ERP"
      />

      <MetricStrip items={metrics} />

      <SearchPanel
        onSearch={table.search}
        onReset={() => {
          setActiveTab('ALL')
          table.reset()
        }}
      >
        <SearchField label="PO单号 / 商品 / 原因">
          <Input
            value={draft.keyword}
            onChange={(e) => updateDraft({ keyword: e.target.value })}
            placeholder="输入PO号、商品名称或原因"
          />
        </SearchField>
        <SearchField label="供应商">
          <OptionSelect value={draft.supCode} onChange={(v) => updateDraft({ supCode: v })} options={supOptions} withAll />
        </SearchField>
        <SearchField label="提报端别">
          <OptionSelect value={draft.channel} onChange={(v) => updateDraft({ channel: v })} options={channelOptions} withAll />
        </SearchField>
        <SearchField label="裁决状态">
          <OptionSelect value={draft.status} onChange={(v) => updateDraft({ status: v })} options={statusOptions} withAll />
        </SearchField>
      </SearchPanel>

      <TableCard
        toolbar={
          <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as FollowupTab)}>
            <TabsList variant="line">
              <TabsTrigger value="ALL">全部（{stats.all}）</TabsTrigger>
              <TabsTrigger value="待采购裁决">待采购裁决（{stats.pending}）</TabsTrigger>
              <TabsTrigger value="已接受更新">已接受更新（{stats.accepted}）</TabsTrigger>
              <TabsTrigger value="已驳回">已驳回（{stats.rejected}）</TabsTrigger>
            </TabsList>
          </Tabs>
        }
        footer={<TablePagination {...table.pagination} />}
      >
        <DataTable columns={columns} data={table.pageData} rowKey={(d) => d.id} indexOffset={table.indexOffset} />
      </TableCard>

      <Dialog open={Boolean(detailSug)} onOpenChange={(o) => !o && setDetailSug(undefined)}>
        <DialogContent className="sm:max-w-[640px]">
          <DialogHeader>
            <DialogTitle>交期协商详情 · {detailSug?.poNo}</DialogTitle>
            <DialogDescription>核查供应商提报的排产交期调整申请与物料齐套影响评估</DialogDescription>
          </DialogHeader>
          {detailSug && (
            <Descriptions
              columns={2}
              items={[
                { label: '关联PO号', value: <span className="font-mono font-medium">{detailSug.poNo}</span> },
                { label: '订单行号', value: `第 ${detailSug.lineNo} 行` },
                { label: '供应商', value: `${detailSug.supCode} ${detailSug.supName}`, span: 2 },
                { label: '商品名称', value: `${detailSug.spCode} ${detailSug.spName}`, span: 2 },
                { label: '涉及数量', value: detailSug.qty ? formatNumber(detailSug.qty) : '-' },
                { label: '跟单采购', value: detailSug.buyerOwner ?? '-' },
                { label: '原承诺交期', value: detailSug.originalDate },
                {
                  label: '建议新交期',
                  value: (
                    <span className="font-medium text-primary">
                      {detailSug.suggestedDate}（+{diffDays(detailSug.originalDate, detailSug.suggestedDate)}天）
                    </span>
                  ),
                },
                { label: '提报端别', value: detailSug.channel },
                { label: '裁决状态', value: <StatusBadge tone={getSrmStatusTone(detailSug.status)}>{detailSug.status}</StatusBadge> },
                { label: '提报时间', value: detailSug.createdAt, span: 2 },
                { label: '调整原因', value: detailSug.reason, span: 2 },
                { label: '齐套影响评估', value: detailSug.impactNote ?? '暂未补充排产缓冲说明', span: 2 },
              ]}
            />
          )}
          <DialogFooter>
            {detailSug?.status === '待采购裁决' && (
              <>
                <Button
                  variant="destructive"
                  onClick={() => {
                    decideDeliverySuggestionAction(detailSug.id, false, actor)
                    toast.info(`已驳回 ${detailSug.poNo} 交期建议`)
                    setDetailSug(undefined)
                  }}
                >
                  驳回重确
                </Button>
                <Button
                  onClick={() => {
                    decideDeliverySuggestionAction(detailSug.id, true, actor)
                    toast.success(`已接受 ${detailSug.poNo} 新交期 ${detailSug.suggestedDate} 并同步ERP`)
                    setDetailSug(undefined)
                  }}
                >
                  接受更新并推ERP
                </Button>
              </>
            )}
            <Button variant="outline" onClick={() => setDetailSug(undefined)}>
              关闭
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </PageContainer>
  )
}

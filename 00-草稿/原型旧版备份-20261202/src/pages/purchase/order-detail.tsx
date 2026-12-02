import { useMemo, useState } from 'react'
import { FileSearch, Lock, Printer } from 'lucide-react'
import { useNavigate, useParams } from 'react-router'
import { toast } from 'sonner'
import { ConfirmDialog } from '@/components/common/confirm-dialog'
import { type Column, DataTable } from '@/components/common/data-table'
import { Descriptions, FooterBar, type ProcessStep, ProcessStepper, SectionCard } from '@/components/common/detail-layout'
import { EmptyState } from '@/components/common/empty-state'
import { FormDialog, FormField } from '@/components/common/form-dialog'
import { PageContainer, PageHeader } from '@/components/common/page-header'
import { StatusBadge } from '@/components/common/status-badge'
import { Button } from '@/components/ui/button'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Textarea } from '@/components/ui/textarea'
import {
  type AsnRecord,
  type AuditLogRecord,
  closePoRemainingBalanceAction,
  confirmPurchaseOrderAction,
  type DeliverySuggestionRecord,
  type ErpInoutRecord,
  type PurchaseOrderLine,
  useSrmState,
} from '@/data/srmWorkspace'
import { getSrmStatusTone } from '@/lib/dict'
import { formatMoney, formatNumber } from '@/lib/format'
import { getActiveBuyerActor } from '@/lib/srm-context'

export default function PurchaseOrderDetailPage() {
  const { poNo } = useParams()
  const navigate = useNavigate()
  const srm = useSrmState()
  const actor = getActiveBuyerActor()
  const order = srm.purchaseOrders.find((o) => o.poNo === poNo)
  const back = () => navigate('/purchase/orders')

  const [openProxy, setOpenProxy] = useState(false)
  const [proxyBasis, setProxyBasis] = useState('')
  const [openCloseConfirm, setOpenCloseConfirm] = useState(false)

  const relatedContract = useMemo(
    () => (order ? srm.contracts.find((c) => c.contractNo === order.contractNo) : undefined),
    [srm.contracts, order],
  )
  const relatedAsns = useMemo(
    () => (order ? srm.asns.filter((a) => a.poNo === order.poNo) : []),
    [srm.asns, order],
  )
  const relatedInouts = useMemo(
    () => (order ? srm.erpInouts.filter((d) => d.poNo === order.poNo) : []),
    [srm.erpInouts, order],
  )
  const relatedSuggestions = useMemo(
    () => (order ? srm.deliverySuggestions.filter((s) => s.poNo === order.poNo) : []),
    [srm.deliverySuggestions, order],
  )
  const relatedLogs = useMemo(() => {
    if (!order) return []
    const targets = new Set<string>([
      order.poNo,
      ...relatedAsns.map((a) => a.asnNo),
      ...relatedInouts.map((d) => d.erpDocNo),
    ])
    return srm.auditLogs.filter((l) => targets.has(l.target) || l.detail.includes(order.poNo))
  }, [srm.auditLogs, order, relatedAsns, relatedInouts])

  if (!order) {
    return (
      <PageContainer>
        <PageHeader title="采购订单详情" onBack={back} />
        <div className="panel">
          <EmptyState
            icon={FileSearch}
            className="py-20"
            title="未找到该采购订单"
            description="单据编号有误或已被重置"
            action={<Button onClick={back}>返回列表</Button>}
          />
        </div>
      </PageContainer>
    )
  }

  const totalOrdered = order.lines.reduce((s, l) => s + l.qty, 0)
  const totalPushable = order.lines.reduce((s, l) => s + l.erpPushableQty, 0)
  const totalInTransit = order.lines.reduce((s, l) => s + l.srmInTransitAsnQty, 0)
  const totalReceived = order.lines.reduce((s, l) => s + l.erpReceivedQty, 0)
  const totalExclTax =
    order.totalAmountExclTax ??
    Number((order.totalAmountTaxIncl / (1 + (order.taxRate ?? order.lines[0]?.taxRate ?? 13) / 100)).toFixed(2))

  const cgrkDocs = relatedInouts.filter((d) => d.docType === 'CGRK')
  const lockedCgrks = cgrkDocs.filter((d) => d.reconLocked)
  const isRejected = order.businessStatus === '已拒绝' || order.businessStatus === '已作废'
  const isConfirmed = Boolean(order.erpCgddNo)

  const steps: ProcessStep[] = [
    {
      title: '建单三前置校验',
      description: '供方/证照/合同/价目通过',
      status: 'done',
    },
    {
      title: '发布门户',
      description: order.publishedAt.slice(5),
      status: 'done',
    },
    {
      title: '确认接单推CGDD',
      description: order.erpCgddNo ?? (isRejected ? order.businessStatus : order.isOvertime24h ? '已超24h未确认' : '待供应商确认'),
      status: isRejected ? 'error' : isConfirmed ? 'done' : 'current',
    },
    {
      title: 'ASN发运',
      description: relatedAsns.length > 0 ? `共 ${relatedAsns.length} 笔ASN · 在途 ${formatNumber(totalInTransit)}` : '待创建发运单',
      status: isRejected
        ? 'upcoming'
        : order.businessStatus === '全部收货' || (relatedAsns.length > 0 && totalPushable === 0 && totalInTransit === 0)
          ? 'done'
          : isConfirmed
            ? relatedAsns.length > 0
              ? 'done'
              : 'current'
            : 'upcoming',
    },
    {
      title: '仓库实收',
      description: cgrkDocs.length > 0 ? `已收 ${formatNumber(totalReceived)} / 订 ${formatNumber(totalOrdered)}` : '待仓库过账',
      status:
        order.businessStatus === '全部收货'
          ? 'done'
          : order.businessStatus === '部分收货' || cgrkDocs.length > 0
            ? 'current'
            : order.businessStatus === '已关闭'
              ? 'done'
              : 'upcoming',
    },
    {
      title: '月结对账',
      description:
        lockedCgrks.length > 0
          ? `已锁 ${lockedCgrks[0]?.lockedReconNo ?? `${lockedCgrks.length}笔`}`
          : cgrkDocs.length > 0
            ? '待月末归集对账'
            : '未生成入库结算单',
      status:
        cgrkDocs.length > 0 && lockedCgrks.length === cgrkDocs.length
          ? 'done'
          : cgrkDocs.length > 0
            ? 'current'
            : 'upcoming',
    },
  ]

  const lineColumns: Column<PurchaseOrderLine>[] = [
    { key: 'lineNo', title: '行号', width: 58, align: 'center', render: (l) => <span className="font-mono text-xs">#{l.lineNo}</span> },
    {
      key: 'spCode',
      title: 'SP编码 / 供方料号',
      width: 155,
      render: (l) => (
        <div>
          <div className="font-mono text-xs font-medium text-primary">{l.spCode}</div>
          <div className="font-mono text-[11px] text-muted-foreground">{l.supplierSkuCode ?? '-'}</div>
        </div>
      ),
    },
    {
      key: 'spName',
      title: '商品名称与规格',
      width: 225,
      render: (l) => (
        <div className="min-w-0">
          <div className="truncate font-medium" title={l.spName}>
            {l.spName}
          </div>
          <div className="truncate text-xs text-muted-foreground" title={l.spec}>
            {l.spec}
          </div>
        </div>
      ),
    },
    { key: 'unit', title: '单位', width: 54, align: 'center' },
    { key: 'qty', title: '订购数', align: 'right', width: 85, render: (l) => formatNumber(l.qty) },
    {
      key: 'erpPushableQty',
      title: '剩余可发',
      align: 'right',
      width: 88,
      render: (l) => <span className="font-medium text-primary">{formatNumber(l.erpPushableQty)}</span>,
    },
    {
      key: 'srmInTransitAsnQty',
      title: '在途ASN',
      align: 'right',
      width: 82,
      render: (l) => formatNumber(l.srmInTransitAsnQty),
    },
    {
      key: 'erpReceivedQty',
      title: '实收 / 采退',
      align: 'right',
      width: 98,
      render: (l) => (
        <span>
          {formatNumber(l.erpReceivedQty)}
          {l.erpReturnedQty > 0 && <span className="text-red-600"> / -{formatNumber(l.erpReturnedQty)}</span>}
        </span>
      ),
    },
    {
      key: 'iqcPassRate',
      title: 'IQC良率',
      align: 'right',
      width: 82,
      render: (l) => (l.iqcPassRate !== undefined ? `${l.iqcPassRate}%` : '-'),
    },
    {
      key: 'priceTaxIncl',
      title: '含税 / 不含税单价',
      align: 'right',
      width: 135,
      render: (l) => (
        <div>
          <div className="font-medium">{formatMoney(l.priceTaxIncl)}</div>
          <div className="text-[11px] text-muted-foreground">
            不含税 {formatMoney(l.priceExclTax ?? Number((l.priceTaxIncl / (1 + l.taxRate / 100)).toFixed(2)))}
          </div>
        </div>
      ),
    },
    {
      key: 'amountTaxIncl',
      title: '行价税合计',
      align: 'right',
      width: 112,
      render: (l) => <span className="font-medium">{formatMoney(l.amountTaxIncl ?? l.qty * l.priceTaxIncl)}</span>,
    },
    { key: 'promisedDate', title: '承诺交期', width: 105 },
  ]

  const asnColumns: Column<AsnRecord>[] = [
    { key: 'asnNo', title: 'ASN单号', width: 130, render: (a) => <span className="font-mono font-medium">{a.asnNo}</span> },
    { key: 'erpCgshtzNo', title: 'ERP通知单', width: 135, render: (a) => <span className="font-mono text-xs">{a.erpCgshtzNo ?? '-'}</span> },
    { key: 'spName', title: '商品', render: (a) => <span className="block max-w-[180px] truncate">{a.spName}</span> },
    {
      key: 'qty',
      title: '发运 / 实收',
      align: 'right',
      width: 110,
      render: (a) => `${formatNumber(a.shipQty)} / ${formatNumber(a.erpReceivedQty)}`,
    },
    {
      key: 'carrier',
      title: '承运商 / 车牌',
      width: 170,
      render: (a) => `${a.trackingCompany ?? a.carrierInfo} ${a.vehiclePlate ?? ''}`,
    },
    { key: 'wmsBatchNo', title: 'WMS批次', width: 145, render: (a) => <span className="font-mono text-xs">{a.wmsBatchNo ?? '-'}</span> },
    { key: 'asnStatus', title: '状态', width: 115, render: (a) => <StatusBadge tone={getSrmStatusTone(a.asnStatus)}>{a.asnStatus}</StatusBadge> },
    { key: 'createdAt', title: '创建时间', width: 125 },
  ]

  const inoutColumns: Column<ErpInoutRecord>[] = [
    { key: 'erpDocNo', title: 'ERP单据号', width: 145, render: (d) => <span className="font-mono font-medium">{d.erpDocNo}</span> },
    { key: 'docType', title: '单据类型', width: 90, render: (d) => (d.docType === 'CGRK' ? '采购入库' : '采购退货') },
    { key: 'source', title: '来源单据', width: 135, render: (d) => <span className="font-mono text-xs">{d.asnNo ?? d.cgthNo ?? '-'}</span> },
    { key: 'spName', title: '商品名称', render: (d) => <span className="block max-w-[180px] truncate">{d.spName}</span> },
    { key: 'qty', title: '合格 / 不良', align: 'right', width: 105, render: (d) => `${formatNumber(d.goodQty)} / ${formatNumber(d.defectQty)}` },
    { key: 'amountTaxIncl', title: '含税金额', align: 'right', width: 112, render: (d) => formatMoney(d.amountTaxIncl) },
    {
      key: 'kingdee',
      title: '金蝶暂估 / 凭证',
      width: 165,
      render: (d) => (
        <span className="text-xs">
          {d.kingdeeEstimateStatus}
          {d.kingdeeVoucherNo ? ` · ${d.kingdeeVoucherNo}` : ''}
        </span>
      ),
    },
    {
      key: 'reconLocked',
      title: '对账状态',
      width: 135,
      render: (d) =>
        d.reconLocked ? (
          <StatusBadge tone="green">{d.lockedReconNo ?? '已锁定'}</StatusBadge>
        ) : (
          <StatusBadge tone="orange">待归集</StatusBadge>
        ),
    },
    { key: 'auditedAt', title: '过账时间', width: 125 },
  ]

  const logColumns: Column<AuditLogRecord>[] = [
    { key: 'time', title: '时间', width: 135, render: (l) => <span className="text-xs tabular-nums">{l.time}</span> },
    { key: 'actor', title: '操作人', width: 125 },
    { key: 'channel', title: '端别通道', width: 115 },
    { key: 'action', title: '操作动作', width: 135, render: (l) => <span className="font-medium">{l.action}</span> },
    { key: 'detail', title: '协同详情' },
  ]

  const sugColumns: Column<DeliverySuggestionRecord>[] = [
    { key: 'lineNo', title: '行号', width: 65, align: 'center', render: (s) => `#${s.lineNo}` },
    { key: 'spName', title: '商品' },
    { key: 'originalDate', title: '原交期', width: 105 },
    { key: 'suggestedDate', title: '建议交期', width: 105 },
    { key: 'reason', title: '调整原因' },
    { key: 'channel', title: '提报端别', width: 95 },
    { key: 'status', title: '裁决状态', width: 115, render: (s) => <StatusBadge tone={getSrmStatusTone(s.status)}>{s.status}</StatusBadge> },
  ]

  return (
    <PageContainer className="flex min-h-full flex-col">
      <PageHeader
        title={`采购订单 ${order.poNo}`}
        extra={<StatusBadge tone={getSrmStatusTone(order.businessStatus)}>{order.businessStatus}</StatusBadge>}
        description={`采购组织：${order.purchaseOrg ?? '深圳强盛实业有限公司'} · 发布时间：${order.publishedAt} · 关联合同：${order.contractNo}`}
        onBack={back}
        actions={
          <Button
            variant="outline"
            onClick={() => {
              window.print()
            }}
          >
            <Printer /> 打印订单
          </Button>
        }
      />

      <SectionCard title="业务全链路流转追踪" description="建单三前置校验 → 门户发布 → 接单推CGDD → ASN发运 → 仓库实收 → 月结对账">
        <ProcessStepper steps={steps} />
      </SectionCard>

      <SectionCard title="单据头与协同要素">
        <Descriptions
          items={[
            { label: 'SRM单号', value: <span className="font-mono font-medium">{order.poNo}</span> },
            { label: 'ERP CGDD', value: <span className="font-mono">{order.erpCgddNo ?? '尚未生成'}</span> },
            { label: 'ERP同步状态', value: <StatusBadge tone={getSrmStatusTone(order.erpSyncStatus)}>{order.erpSyncStatus}</StatusBadge> },
            { label: '采购组织', value: order.purchaseOrg ?? '深圳强盛实业有限公司' },
            { label: '采购部门 / 员', value: `${order.buyerDept ?? '供应链采购部'} / ${order.buyerName ?? '-'}` },
            {
              label: '框架合同',
              value: (
                <span className="font-mono">
                  {order.contractNo}
                  {relatedContract ? `（${relatedContract.contractType}）` : ''}
                </span>
              ),
            },
            { label: '供应商', value: `${order.supCode} ${order.supName}` },
            {
              label: '币种与税率',
              value: `${order.currency ?? 'CNY'} · ${order.taxRate ?? order.lines[0]?.taxRate ?? 13}% 增值税`,
            },
            { label: '结算条款', value: order.paymentTerm ?? relatedContract?.paymentTerm ?? '月结30天' },
            { label: '履约流向', value: `${order.destType} · ${order.destName}` },
            { label: '收货仓地址', value: order.deliveryAddress ?? order.destName, span: 2 },
            { label: '代录凭据', value: order.isProxyAction ? `是（${order.proxyBasis ?? '采购代录'}）` : '否（正常门户协同）' },
            {
              label: '确认时间',
              value: order.confirmedAt ?? (order.isOvertime24h ? `等待中（已超 ${order.hoursWaiting}h 预警）` : '待供应商确认'),
            },
            { label: '拒绝 / 异常', value: order.rejectReason ?? '-' },
            { label: '订单备注', value: order.remark ?? '-', span: 3 },
          ]}
        />
      </SectionCard>

      <SectionCard title="关联执行单据与明细" bodyClassName="p-0">
        <Tabs defaultValue="lines" className="gap-0">
          <div className="border-b border-border/80 px-4">
            <TabsList variant="line">
              <TabsTrigger value="lines">商品明细与执行额度（{order.lines.length}）</TabsTrigger>
              <TabsTrigger value="asns">关联ASN发运单（{relatedAsns.length}）</TabsTrigger>
              <TabsTrigger value="inouts">下游ERP入/退库单（{relatedInouts.length}）</TabsTrigger>
              <TabsTrigger value="logs">
                操作审计日志（{relatedLogs.length + relatedSuggestions.length}）
              </TabsTrigger>
            </TabsList>
          </div>

          <TabsContent value="lines">
            <DataTable columns={lineColumns} data={order.lines} rowKey={(l) => String(l.lineNo)} showIndex={false} />
            <div className="flex flex-wrap items-center justify-end gap-6 border-t bg-muted/35 px-4 py-3 text-sm tabular-nums">
              <span>
                订购总量：<strong className="font-medium">{formatNumber(totalOrdered)}</strong>
              </span>
              <span>
                在途ASN：<strong className="font-medium text-primary">{formatNumber(totalInTransit)}</strong>
              </span>
              <span>
                ERP实收：<strong className="font-medium text-emerald-700">{formatNumber(totalReceived)}</strong>
              </span>
              <span>
                剩余可发：<strong className="font-medium">{formatNumber(totalPushable)}</strong>
              </span>
              <span>
                不含税总额：<strong className="font-medium">{formatMoney(totalExclTax)}</strong>
              </span>
              <span>
                价税合计：<strong className="text-base font-semibold text-primary">{formatMoney(order.totalAmountTaxIncl)}</strong>
              </span>
            </div>
          </TabsContent>

          <TabsContent value="asns">
            <DataTable
              columns={asnColumns}
              data={relatedAsns}
              rowKey={(a) => a.asnNo}
              emptyText="该采购订单暂无关联ASN发运单"
            />
          </TabsContent>

          <TabsContent value="inouts">
            <DataTable
              columns={inoutColumns}
              data={relatedInouts}
              rowKey={(d) => d.erpDocNo}
              emptyText="该采购订单暂无下游ERP入库或采退单"
            />
          </TabsContent>

          <TabsContent value="logs" className="space-y-4 p-4">
            {relatedSuggestions.length > 0 && (
              <div className="space-y-2">
                <div className="text-xs font-medium text-muted-foreground">交期协商记录</div>
                <div className="overflow-hidden rounded-md border border-border/80">
                  <DataTable columns={sugColumns} data={relatedSuggestions} rowKey={(s) => s.id} showIndex={false} density="compact" />
                </div>
              </div>
            )}
            <div className="space-y-2">
              <div className="text-xs font-medium text-muted-foreground">全链路操作审计日志</div>
              <div className="overflow-hidden rounded-md border border-border/80">
                <DataTable
                  columns={logColumns}
                  data={relatedLogs}
                  rowKey={(l) => l.id}
                  showIndex={false}
                  density="compact"
                  emptyText="暂无操作审计日志"
                />
              </div>
            </div>
          </TabsContent>
        </Tabs>
      </SectionCard>

      <FooterBar extra={order.closedLocked ? '该订单已永久关闭未发余额（不可反关闭）' : '支持代录确认推ERP或未发余额关单同步ERP'}>
        <Button variant="outline" onClick={back}>
          返回
        </Button>
        {order.businessStatus === '待供应商确认' && (
          <Button
            onClick={() => {
              setProxyBasis('')
              setOpenProxy(true)
            }}
          >
            代录确认接单推ERP
          </Button>
        )}
        {!order.closedLocked && totalPushable > 0 && order.businessStatus !== '已拒绝' && (
          <Button variant="destructive" onClick={() => setOpenCloseConfirm(true)}>
            <Lock /> 未发余额关单
          </Button>
        )}
      </FooterBar>

      <FormDialog
        open={openProxy}
        onOpenChange={setOpenProxy}
        title={`采购代录确认接单 · ${order.poNo}`}
        description="紧急场景代供应商确认接单并同步ERP生成CGDD，须留存明确沟通凭据与代录依据"
        onSubmit={() => {
          const res = confirmPurchaseOrderAction({
            poNo: order.poNo,
            actor,
            channel: '采购代录',
            proxyBasis,
          })
          if (res.ok) {
            toast.success(res.message)
            setOpenProxy(false)
          } else toast.error(res.message)
        }}
      >
        <FormField label="代录凭据与沟通依据" required>
          <Textarea
            value={proxyBasis}
            onChange={(e) => setProxyBasis(e.target.value)}
            rows={3}
            placeholder="如：已与供应商厂长微信语音及邮件确认交期与单价，附会议纪要号"
          />
        </FormField>
      </FormDialog>

      <ConfirmDialog
        open={openCloseConfirm}
        onOpenChange={setOpenCloseConfirm}
        title={`确认关闭 ${order.poNo} 未发余额？`}
        description="未发余额关单将由SRM单源主控同步关闭ERP行余数，并永久锁定禁止再建ASN（不可反关闭）。"
        confirmText="确认永久关单"
        destructive
        onConfirm={() => {
          const res = closePoRemainingBalanceAction(order.poNo, actor)
          if (res.ok) toast.success(res.message)
          else toast.error(res.message)
          setOpenCloseConfirm(false)
        }}
      />
    </PageContainer>
  )
}

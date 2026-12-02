import { useMemo, useState } from 'react'
import { Box, CalendarCheck2, CheckCircle2, Truck } from 'lucide-react'
import { Link } from 'react-router'
import { toast } from 'sonner'
import { type Column, DataTable, TableCard } from '@/components/common/data-table'
import { Descriptions } from '@/components/common/detail-layout'
import { FormDialog, FormField } from '@/components/common/form-dialog'
import { type MetricItem, MetricStrip } from '@/components/common/metric-strip'
import { OptionSelect } from '@/components/common/option-select'
import { PageContainer, PageHeader } from '@/components/common/page-header'
import { SearchField, SearchPanel } from '@/components/common/search-panel'
import { StatusBadge } from '@/components/common/status-badge'
import { TablePagination } from '@/components/common/table-pagination'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import {
  type AsnRecord,
  type CartonCodeRecord,
  type DockAppointmentRecord,
  mockWmsReceiveAction,
  reviewDockAppointmentAction,
  useSrmState,
  voidAndReissueCartonAction,
} from '@/data/srmWorkspace'
import { useLocalTable } from '@/hooks/use-local-table'
import { ALL, getSrmStatusTone, stringsToOptions } from '@/lib/dict'
import { formatNumber } from '@/lib/format'
import { getActiveBuyerActor } from '@/lib/srm-context'

interface AsnQuery {
  keyword: string
  supCode: string
  asnStatus: string
  destType: string
}

interface AptQuery {
  keyword: string
  destType: string
  status: string
}

interface CartonQuery {
  keyword: string
  status: string
}

const initAsnQuery: AsnQuery = { keyword: '', supCode: ALL, asnStatus: ALL, destType: ALL }
const initAptQuery: AptQuery = { keyword: '', destType: ALL, status: ALL }
const initCartonQuery: CartonQuery = { keyword: '', status: ALL }

const asnStatusOptions = stringsToOptions(['草稿', '已推ERP转通知', '部分实收', '全额实收', '零收取消'])
const destTypeOptions = stringsToOptions(['自营仓', '三方仓', '直送代工厂'])
const aptStatusOptions = stringsToOptions(['待仓管审核', '已批准月台', '已驳回重约', 'ETA已报备', '待采购核验签收', '已核验入代工仓'])
const cartonStatusOptions = stringsToOptions(['有效', '已作废'])

function filterAsn(a: AsnRecord, q: AsnQuery) {
  const kw = q.keyword.trim().toLowerCase()
  return (
    (!kw ||
      a.asnNo.toLowerCase().includes(kw) ||
      a.poNo.toLowerCase().includes(kw) ||
      (a.trackingNo ?? '').toLowerCase().includes(kw) ||
      (a.vehiclePlate ?? '').toLowerCase().includes(kw) ||
      a.spName.toLowerCase().includes(kw)) &&
    (q.supCode === ALL || a.supCode === q.supCode) &&
    (q.asnStatus === ALL || a.asnStatus === q.asnStatus) &&
    (q.destType === ALL || a.destType === q.destType)
  )
}

function filterApt(d: DockAppointmentRecord, q: AptQuery) {
  const kw = q.keyword.trim().toLowerCase()
  return (
    (!kw ||
      d.asnNo.toLowerCase().includes(kw) ||
      d.poNo.toLowerCase().includes(kw) ||
      d.supName.toLowerCase().includes(kw) ||
      (d.vehiclePlate ?? '').toLowerCase().includes(kw)) &&
    (q.destType === ALL || d.destType === q.destType) &&
    (q.status === ALL || d.status === q.status)
  )
}

function filterCarton(c: CartonCodeRecord, q: CartonQuery) {
  const kw = q.keyword.trim().toLowerCase()
  return (
    (!kw ||
      c.cartonNo.toLowerCase().includes(kw) ||
      c.asnNo.toLowerCase().includes(kw) ||
      c.batchNo.toLowerCase().includes(kw) ||
      c.spName.toLowerCase().includes(kw)) &&
    (q.status === ALL || c.status === q.status)
  )
}

export default function BuyerAsnListPage() {
  const srm = useSrmState()
  const actor = getActiveBuyerActor()
  const [activeTab, setActiveTab] = useState<'asn' | 'apt' | 'carton'>('asn')
  const [detailAsn, setDetailAsn] = useState<AsnRecord>()
  const [rejectApt, setRejectApt] = useState<DockAppointmentRecord>()
  const [rejectReason, setRejectReason] = useState('')

  const asnTable = useLocalTable(srm.asns, initAsnQuery, filterAsn)
  const aptTable = useLocalTable(srm.dockAppointments, initAptQuery, filterApt)
  const cartonTable = useLocalTable(srm.cartonCodes, initCartonQuery, filterCarton)

  const supOptions = useMemo(
    () => srm.suppliers.map((s) => ({ label: `${s.supCode} ${s.shortName}`, value: s.supCode })),
    [srm.suppliers],
  )

  const stats = useMemo(() => {
    const inTransit = srm.asns.filter((a) => a.asnStatus === '已推ERP转通知').length
    const received = srm.asns.filter((a) => a.asnStatus === '全额实收' || a.asnStatus === '部分实收').length
    const pendingApt = srm.dockAppointments.filter(
      (d) => d.status === '待仓管审核' || d.status === '待采购核验签收',
    ).length
    const validCartons = srm.cartonCodes.filter((c) => c.status === '有效').length
    return { inTransit, received, pendingApt, validCartons }
  }, [srm.asns, srm.dockAppointments, srm.cartonCodes])

  const metrics: MetricItem[] = [
    {
      key: 'inTransit',
      label: '在途待收ASN',
      value: formatNumber(stats.inTransit),
      unit: '票',
      hint: '已推送ERP生成CGSHTZ通知单',
      icon: Truck,
      tone: 'primary',
      active: activeTab === 'asn',
      onClick: () => setActiveTab('asn'),
    },
    {
      key: 'received',
      label: '已实收完结ASN',
      value: formatNumber(stats.received),
      unit: '票',
      hint: '含全额实收与少收自动回补',
      icon: CheckCircle2,
      tone: 'success',
    },
    {
      key: 'pendingApt',
      label: '待审月台 / 直发签收',
      value: formatNumber(stats.pendingApt),
      unit: '单',
      hint: '自营仓月台预约及代工直发凭据',
      icon: CalendarCheck2,
      tone: 'warning',
      active: activeTab === 'apt',
      onClick: () => setActiveTab('apt'),
    },
    {
      key: 'cartons',
      label: '有效跨仓通用箱码',
      value: formatNumber(stats.validCartons),
      unit: '箱',
      hint: `累计生成 ${srm.cartonCodes.length} 个唯一箱码`,
      icon: Box,
      tone: 'default',
      active: activeTab === 'carton',
      onClick: () => setActiveTab('carton'),
    },
  ]

  const detailCartons = useMemo(
    () => (detailAsn ? srm.cartonCodes.filter((c) => c.asnNo === detailAsn.asnNo) : []),
    [srm.cartonCodes, detailAsn],
  )

  const asnColumns: Column<AsnRecord>[] = [
    {
      key: 'asnNo',
      title: 'ASN / PO / 通知',
      width: 132,
      render: (a) => (
        <div className="max-w-[108px]">
          <button type="button" onClick={() => setDetailAsn(a)} className="block truncate font-mono text-[13px] font-medium text-primary hover:underline">
            {a.asnNo}
          </button>
          <div className="truncate font-mono text-[11px] text-muted-foreground">
            <Link to={`/purchase/orders/${a.poNo}`} className="hover:underline">
              {a.poNo}
            </Link>
            {a.erpCgshtzNo ? ` · ${a.erpCgshtzNo.replace('CGSHTZ-', 'TZ-')}` : ''}
          </div>
        </div>
      ),
    },
    {
      key: 'supName',
      title: '供应商 / 商品',
      width: 164,
      render: (a) => (
        <div className="max-w-[140px]">
          <div className="truncate text-[13px] font-medium" title={a.supName}>
            {a.supName}
          </div>
          <div className="truncate text-[11px] text-muted-foreground" title={`${a.spName} · 批号 ${a.batchNo}`}>
            {a.spName} · {a.batchNo}
          </div>
        </div>
      ),
    },
    {
      key: 'qty',
      title: '发运 / 实收',
      align: 'right',
      width: 98,
      render: (a) => (
        <div className="max-w-[74px] tabular-nums whitespace-nowrap">
          <div className="text-[13px]">
            {formatNumber(a.shipQty)} / <strong className="font-medium">{formatNumber(a.erpReceivedQty)}</strong>
          </div>
          <div className="truncate text-[11px] text-muted-foreground">
            {a.cartonCount ? `${a.cartonCount}箱` : '-'} · {a.destType}
          </div>
        </div>
      ),
    },
    {
      key: 'logistics',
      title: '承运 / 车牌 / 司机',
      width: 148,
      render: (a) => (
        <div className="max-w-[124px]">
          <div className="truncate text-xs font-medium" title={`${a.trackingCompany ?? a.carrierInfo} ${a.vehiclePlate ?? ''}`}>
            {a.trackingCompany ?? a.carrierInfo}
            {a.vehiclePlate ? ` · ${a.vehiclePlate}` : ''}
          </div>
          <div className="truncate text-[11px] text-muted-foreground tabular-nums">
            {a.driverName ? `${a.driverName} ` : ''}
            {a.driverPhone ?? a.trackingNo ?? '-'}
          </div>
        </div>
      ),
    },
    {
      key: 'wms',
      title: 'WMS批次 / IQC良率',
      width: 142,
      render: (a) => (
        <div className="max-w-[118px]">
          <div className="truncate font-mono text-[11px] text-foreground">{a.wmsBatchNo ?? '待WMS过账'}</div>
          <div className="truncate text-[11px] text-muted-foreground tabular-nums">
            {a.iqcSampleQty !== undefined
              ? `抽${a.iqcSampleQty} 合${a.iqcPassQty ?? a.iqcSampleQty} (${a.iqcPassRate ?? 100}%)`
              : '待IQC检验'}
          </div>
        </div>
      ),
    },
    {
      key: 'asnStatus',
      title: '状态',
      width: 110,
      render: (a) => <StatusBadge tone={getSrmStatusTone(a.asnStatus)}>{a.asnStatus}</StatusBadge>,
    },
    {
      key: 'actions',
      title: '操作与仿真',
      width: 128,
      fixedRight: true,
      render: (a) => (
        <div className="space-y-0.5 whitespace-nowrap">
          <div className="flex items-center gap-2">
            <Button variant="link" size="xs" className="h-5 px-0" onClick={() => setDetailAsn(a)}>
              详情
            </Button>
            {a.asnStatus === '已推ERP转通知' && (
              <Button
                variant="link"
                size="xs"
                className="h-5 px-0"
                onClick={() => {
                  const res = mockWmsReceiveAction(a.asnNo, 'full', actor)
                  if (res.ok) toast.success(res.message)
                  else toast.error(res.message)
                }}
              >
                全额实收
              </Button>
            )}
          </div>
          {a.asnStatus === '已推ERP转通知' && (
            <div className="flex items-center gap-2">
              <Button
                variant="link"
                size="xs"
                className="h-5 px-0 text-xs"
                onClick={() => {
                  const res = mockWmsReceiveAction(a.asnNo, 'short', actor)
                  if (res.ok) toast.info(res.message)
                  else toast.error(res.message)
                }}
              >
                缺90%
              </Button>
              <Button
                variant="link"
                size="xs"
                className="h-5 px-0 text-xs"
                onClick={() => {
                  const res = mockWmsReceiveAction(a.asnNo, 'zero', actor)
                  if (res.ok) toast.info(res.message)
                  else toast.error(res.message)
                }}
              >
                零收
              </Button>
              <Button
                variant="link"
                size="xs"
                className="h-5 px-0 text-xs text-destructive"
                onClick={() => {
                  const res = mockWmsReceiveAction(a.asnNo, 'over', actor)
                  toast.error(res.message)
                }}
              >
                超量
              </Button>
            </div>
          )}
        </div>
      ),
    },
  ]

  const aptColumns: Column<DockAppointmentRecord>[] = [
    {
      key: 'asnNo',
      title: 'ASN / PO',
      width: 124,
      render: (d) => (
        <div className="max-w-[100px]">
          <div className="truncate font-mono text-[13px] font-medium">{d.asnNo}</div>
          <Link to={`/purchase/orders/${d.poNo}`} className="block truncate font-mono text-[11px] text-primary hover:underline">
            {d.poNo}
          </Link>
        </div>
      ),
    },
    {
      key: 'supName',
      title: '供应商 / 流向',
      width: 144,
      render: (d) => (
        <div className="max-w-[120px]">
          <div className="truncate font-medium" title={d.supName}>
            {d.supName}
          </div>
          <div className="truncate text-[11px] text-muted-foreground" title={`${d.destType} · ${d.destName}`}>
            {d.destType} · {d.destName}
          </div>
        </div>
      ),
    },
    {
      key: 'slotWindow',
      title: '预约月台 / ETA',
      width: 152,
      render: (d) => (
        <div className="max-w-[128px] text-xs">
          <div className="truncate tabular-nums" title={d.slotWindow ?? `ETA ${d.etaDate ?? '-'}`}>
            {d.slotWindow ?? `ETA ${d.etaDate ?? '-'}`}
          </div>
          <div className="truncate text-[11px] text-muted-foreground">
            {d.dockNo ? `${d.dockNo} · ` : ''}
            {d.warehouseLocation ?? '-'}
          </div>
        </div>
      ),
    },
    {
      key: 'vehicle',
      title: '承运 / 车牌 / 司机',
      width: 146,
      render: (d) => (
        <div className="max-w-[122px]">
          <div className="truncate text-xs">
            {d.trackingCompany ?? '-'} · {d.vehiclePlate ?? '-'}
          </div>
          <div className="truncate text-[11px] text-muted-foreground tabular-nums">
            {d.driverName ? `${d.driverName} ` : ''}
            {d.driverPhone ?? '-'}
          </div>
        </div>
      ),
    },
    {
      key: 'cartonCount',
      title: '箱数 / 签收凭据',
      width: 130,
      render: (d) => (
        <div className="max-w-[106px] text-xs">
          <div>{d.cartonCount ? `${d.cartonCount} 箱` : '-'}</div>
          <div className="truncate text-[11px] text-muted-foreground" title={d.receiptAttachment}>
            {d.receiptAttachment ?? '-'}
          </div>
        </div>
      ),
    },
    {
      key: 'status',
      title: '协同状态',
      width: 112,
      render: (d) => <StatusBadge tone={getSrmStatusTone(d.status)}>{d.status}</StatusBadge>,
    },
    {
      key: 'actions',
      title: '操作',
      width: 96,
      fixedRight: true,
      render: (d) =>
        d.status === '待仓管审核' || d.status === '待采购核验签收' ? (
          <div className="flex items-center gap-2.5 whitespace-nowrap">
            <Button
              variant="link"
              size="xs"
              className="px-0"
              onClick={() => {
                reviewDockAppointmentAction(d.id, true, '', actor)
                toast.success('协同审核通过')
              }}
            >
              通过
            </Button>
            <Button
              variant="link"
              size="xs"
              className="px-0 text-destructive"
              onClick={() => {
                setRejectApt(d)
                setRejectReason('')
              }}
            >
              驳回
            </Button>
          </div>
        ) : (
          <span className="text-xs text-muted-foreground tabular-nums">{d.updatedAt.slice(5)}</span>
        ),
    },
  ]

  const cartonColumns: Column<CartonCodeRecord>[] = [
    { key: 'cartonNo', title: '外箱唯一码', width: 152, render: (c) => <span className="block max-w-[128px] truncate font-mono text-xs font-medium">{c.cartonNo}</span> },
    {
      key: 'asnNo',
      title: 'ASN / PO',
      width: 122,
      render: (c) => (
        <div className="max-w-[98px]">
          <div className="truncate font-mono text-xs">{c.asnNo}</div>
          <div className="truncate font-mono text-[11px] text-muted-foreground">{c.poNo}</div>
        </div>
      ),
    },
    {
      key: 'spName',
      title: '商品与批号',
      width: 154,
      render: (c) => (
        <div className="max-w-[130px]">
          <div className="truncate text-[13px]" title={c.spName}>
            {c.spName}
          </div>
          <div className="truncate font-mono text-[11px] text-muted-foreground">
            {c.spCode} · {c.batchNo}
          </div>
        </div>
      ),
    },
    { key: 'qty', title: '箱内数', align: 'right', width: 74, render: (c) => formatNumber(c.qty) },
    {
      key: 'spec',
      title: '毛重 / 外箱尺寸',
      width: 130,
      render: (c) => (
        <span className="block max-w-[106px] truncate text-xs text-muted-foreground tabular-nums">
          {c.grossWeightKg ? `${c.grossWeightKg}kg` : '-'} · {c.dimensionsCm ?? '-'}
        </span>
      ),
    },
    {
      key: 'loc',
      title: '库位 / 托盘号',
      width: 118,
      render: (c) => (
        <span className="block max-w-[94px] truncate font-mono text-xs text-muted-foreground">
          {c.warehouseLocation ?? '-'} / {c.palletNo ?? '-'}
        </span>
      ),
    },
    {
      key: 'status',
      title: '状态',
      width: 84,
      render: (c) => <StatusBadge tone={getSrmStatusTone(c.status)}>{c.status}</StatusBadge>,
    },
    {
      key: 'actions',
      title: '操作',
      width: 92,
      fixedRight: true,
      render: (c) =>
        c.status === '有效' ? (
          <Button
            variant="link"
            size="xs"
            className="px-0"
            onClick={() => {
              voidAndReissueCartonAction(c.cartonNo, '标签破损换标重打', actor)
              toast.success(`已作废旧码 ${c.cartonNo} 并重打新码`)
            }}
          >
            作废重打
          </Button>
        ) : (
          <span className="block max-w-[70px] truncate text-xs text-muted-foreground" title={c.voidReason}>
            {c.voidReason ?? '已作废'}
          </span>
        ),
    },
  ]

  const detailCartonCols: Column<CartonCodeRecord>[] = [
    { key: 'cartonNo', title: '外箱码', render: (c) => <span className="font-mono text-xs">{c.cartonNo}</span> },
    { key: 'qty', title: '箱内数量', align: 'right', render: (c) => formatNumber(c.qty) },
    { key: 'batchNo', title: '批号', render: (c) => <span className="font-mono text-xs">{c.batchNo}</span> },
    { key: 'palletNo', title: '托盘号', render: (c) => c.palletNo ?? '-' },
    { key: 'status', title: '状态', render: (c) => <StatusBadge tone={getSrmStatusTone(c.status)}>{c.status}</StatusBadge> },
  ]

  return (
    <PageContainer>
      <PageHeader
        title="ASN发运与月台预约"
        description="支持自营仓月台审核、三方仓ETA报备与代工直发凭据核验，全链路跟踪车牌/司机/箱码/WMS批次与IQC抽检"
      />

      <MetricStrip items={metrics} />

      <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as 'asn' | 'apt' | 'carton')} className="space-y-4">
        <TabsList variant="line">
          <TabsTrigger value="asn">ASN发运单（{srm.asns.length}）</TabsTrigger>
          <TabsTrigger value="apt">月台预约与直发（{srm.dockAppointments.length}）</TabsTrigger>
          <TabsTrigger value="carton">跨仓通用箱码（{srm.cartonCodes.length}）</TabsTrigger>
        </TabsList>

        <TabsContent value="asn" className="space-y-4">
          <SearchPanel onSearch={asnTable.search} onReset={asnTable.reset}>
            <SearchField label="ASN / PO / 运单 / 车牌">
              <Input
                value={asnTable.draft.keyword}
                onChange={(e) => asnTable.updateDraft({ keyword: e.target.value })}
                placeholder="输入ASN、PO、物流单号或车牌"
              />
            </SearchField>
            <SearchField label="供应商">
              <OptionSelect
                value={asnTable.draft.supCode}
                onChange={(v) => asnTable.updateDraft({ supCode: v })}
                options={supOptions}
                withAll
              />
            </SearchField>
            <SearchField label="流向场景">
              <OptionSelect
                value={asnTable.draft.destType}
                onChange={(v) => asnTable.updateDraft({ destType: v })}
                options={destTypeOptions}
                withAll
              />
            </SearchField>
            <SearchField label="发运状态">
              <OptionSelect
                value={asnTable.draft.asnStatus}
                onChange={(v) => asnTable.updateDraft({ asnStatus: v })}
                options={asnStatusOptions}
                withAll
              />
            </SearchField>
          </SearchPanel>

          <TableCard footer={<TablePagination {...asnTable.pagination} />}>
            <DataTable
              columns={asnColumns}
              data={asnTable.pageData}
              rowKey={(a) => a.asnNo}
              indexOffset={asnTable.indexOffset}
            />
          </TableCard>
        </TabsContent>

        <TabsContent value="apt" className="space-y-4">
          <SearchPanel onSearch={aptTable.search} onReset={aptTable.reset}>
            <SearchField label="ASN / PO / 供应商 / 车牌">
              <Input
                value={aptTable.draft.keyword}
                onChange={(e) => aptTable.updateDraft({ keyword: e.target.value })}
                placeholder="输入ASN、PO、供应商或车牌号"
              />
            </SearchField>
            <SearchField label="流向场景">
              <OptionSelect
                value={aptTable.draft.destType}
                onChange={(v) => aptTable.updateDraft({ destType: v })}
                options={destTypeOptions}
                withAll
              />
            </SearchField>
            <SearchField label="协同状态">
              <OptionSelect
                value={aptTable.draft.status}
                onChange={(v) => aptTable.updateDraft({ status: v })}
                options={aptStatusOptions}
                withAll
              />
            </SearchField>
          </SearchPanel>

          <TableCard footer={<TablePagination {...aptTable.pagination} />}>
            <DataTable
              columns={aptColumns}
              data={aptTable.pageData}
              rowKey={(d) => d.id}
              indexOffset={aptTable.indexOffset}
            />
          </TableCard>
        </TabsContent>

        <TabsContent value="carton" className="space-y-4">
          <SearchPanel onSearch={cartonTable.search} onReset={cartonTable.reset}>
            <SearchField label="箱码 / ASN / 批号 / 商品">
              <Input
                value={cartonTable.draft.keyword}
                onChange={(e) => cartonTable.updateDraft({ keyword: e.target.value })}
                placeholder="输入箱码、ASN或出厂批号"
              />
            </SearchField>
            <SearchField label="箱码状态">
              <OptionSelect
                value={cartonTable.draft.status}
                onChange={(v) => cartonTable.updateDraft({ status: v })}
                options={cartonStatusOptions}
                withAll
              />
            </SearchField>
          </SearchPanel>

          <TableCard footer={<TablePagination {...cartonTable.pagination} />}>
            <DataTable
              columns={cartonColumns}
              data={cartonTable.pageData}
              rowKey={(c) => c.cartonNo}
              indexOffset={cartonTable.indexOffset}
            />
          </TableCard>
        </TabsContent>
      </Tabs>

      <Dialog open={Boolean(detailAsn)} onOpenChange={(o) => !o && setDetailAsn(undefined)}>
        <DialogContent className="sm:max-w-[740px]">
          <DialogHeader>
            <DialogTitle>ASN发运与质量检验详情 · {detailAsn?.asnNo}</DialogTitle>
            <DialogDescription>查看物流承运车辆、司机联络方式、WMS库位批次及IQC抽检合格情况</DialogDescription>
          </DialogHeader>
          {detailAsn && (
            <div className="max-h-[65vh] space-y-4 overflow-y-auto pr-1">
              <Descriptions
                columns={2}
                items={[
                  { label: 'ASN单号', value: <span className="font-mono font-medium">{detailAsn.asnNo}</span> },
                  { label: 'ERP CGSHTZ', value: <span className="font-mono">{detailAsn.erpCgshtzNo ?? '未生成'}</span> },
                  { label: '关联PO号', value: <span className="font-mono">{detailAsn.poNo}</span> },
                  { label: '单据状态', value: <StatusBadge tone={getSrmStatusTone(detailAsn.asnStatus)}>{detailAsn.asnStatus}</StatusBadge> },
                  { label: '供应商', value: `${detailAsn.supCode} ${detailAsn.supName}`, span: 2 },
                  { label: '商品名称', value: `${detailAsn.spCode} ${detailAsn.spName}`, span: 2 },
                  { label: '发运 / 实收', value: `${formatNumber(detailAsn.shipQty)} / ${formatNumber(detailAsn.erpReceivedQty)}` },
                  { label: '良品 / 不良', value: `${formatNumber(detailAsn.erpGoodQty)} / ${formatNumber(detailAsn.erpDefectQty)}` },
                  { label: '承运物流', value: detailAsn.trackingCompany ?? detailAsn.carrierInfo },
                  { label: '物流运单号', value: <span className="font-mono">{detailAsn.trackingNo ?? '-'}</span> },
                  { label: '车牌号', value: detailAsn.vehiclePlate ?? '-' },
                  { label: '司机与电话', value: `${detailAsn.driverName ?? '-'} · ${detailAsn.driverPhone ?? '-'}` },
                  { label: '外箱数', value: detailAsn.cartonCount ? `${detailAsn.cartonCount} 箱` : '-' },
                  { label: '预计到仓', value: detailAsn.estimatedArrival ?? '-' },
                  { label: 'WMS批次号', value: <span className="font-mono">{detailAsn.wmsBatchNo ?? '待WMS过账'}</span> },
                  { label: '入库库位', value: <span className="font-mono">{detailAsn.warehouseLocation ?? '-'}</span> },
                  {
                    label: 'IQC抽检情况',
                    value:
                      detailAsn.iqcSampleQty !== undefined
                        ? `抽检 ${detailAsn.iqcSampleQty} / 合格 ${detailAsn.iqcPassQty ?? detailAsn.iqcSampleQty} / 不良拒收 ${detailAsn.rejectQty ?? 0}（良率 ${detailAsn.iqcPassRate ?? 100}%）`
                        : '暂未完成IQC入库检验',
                    span: 2,
                  },
                ]}
              />

              <div className="space-y-2">
                <div className="text-xs font-medium text-muted-foreground">关联外箱唯一码（{detailCartons.length}）</div>
                <div className="overflow-hidden rounded-md border border-border/80">
                  <DataTable
                    columns={detailCartonCols}
                    data={detailCartons}
                    rowKey={(c) => c.cartonNo}
                    showIndex={false}
                    density="compact"
                    emptyText="该ASN暂无关联外箱码记录"
                  />
                </div>
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setDetailAsn(undefined)}>
              关闭
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <FormDialog
        open={Boolean(rejectApt)}
        onOpenChange={(o) => !o && setRejectApt(undefined)}
        title={`驳回预约 / 签收 · ${rejectApt?.asnNo ?? ''}`}
        onSubmit={() => {
          if (!rejectApt) return
          reviewDockAppointmentAction(rejectApt.id, false, rejectReason, actor)
          toast.info('已驳回并通知供应商重新预约')
          setRejectApt(undefined)
        }}
      >
        <FormField label="驳回原因" required>
          <Input
            value={rejectReason}
            onChange={(e) => setRejectReason(e.target.value)}
            placeholder="如：该月台时段已满，请改约次日上午"
          />
        </FormField>
      </FormDialog>
    </PageContainer>
  )
}

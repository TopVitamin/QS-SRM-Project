import { useMemo, useState } from 'react'
import { CalendarClock, CheckCircle2, Clock3, Upload } from 'lucide-react'
import { toast } from 'sonner'
import { type Column, DataTable, TableCard } from '@/components/common/data-table'
import { Descriptions } from '@/components/common/detail-layout'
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
import { type DockAppointmentRecord, uploadDirectReceiptPhotoAction, useSrmState } from '@/data/srmWorkspace'
import { ALL, getSrmStatusTone, stringsToOptions } from '@/lib/dict'
import { useSrmPortalContext } from '@/lib/srm-context'

const destOptions = stringsToOptions(['自营仓', '三方仓', '直送代工厂'])
const statusOptions = stringsToOptions(['待仓管审核', '已批准月台', '已驳回重约', 'ETA已报备', '待采购核验签收', '已核验入代工仓'])

export default function PortalAppointmentsPage() {
  const srm = useSrmState()
  const ctx = useSrmPortalContext()
  const sup = srm.suppliers.find((s) => s.supCode === ctx.currentSupCode) ?? srm.suppliers[0]
  const actor = `${sup.contactName}（供应商PC端）`
  const myApts = useMemo(() => srm.dockAppointments.filter((a) => a.supCode === sup.supCode), [srm.dockAppointments, sup.supCode])

  const [kw, setKw] = useState('')
  const [destFilter, setDestFilter] = useState(ALL)
  const [statusFilter, setStatusFilter] = useState(ALL)
  const [detailApt, setDetailApt] = useState<DockAppointmentRecord>()

  const filtered = useMemo(() => {
    const k = kw.trim().toLowerCase()
    return myApts.filter(
      (d) =>
        (!k ||
          d.asnNo.toLowerCase().includes(k) ||
          d.poNo.toLowerCase().includes(k) ||
          d.destName.toLowerCase().includes(k) ||
          (d.vehiclePlate ?? '').toLowerCase().includes(k)) &&
        (destFilter === ALL || d.destType === destFilter) &&
        (statusFilter === ALL || d.status === statusFilter),
    )
  }, [myApts, kw, destFilter, statusFilter])

  const metrics: MetricItem[] = useMemo(() => {
    const pending = myApts.filter((d) => d.status === '待仓管审核' || d.status === '已驳回重约').length
    const approved = myApts.filter((d) => d.status === '已批准月台' || d.status === 'ETA已报备' || d.status === '已核验入代工仓').length
    const directPending = myApts.filter((d) => d.destType === '直送代工厂' && d.status !== '已核验入代工仓').length
    return [
      { key: 'all', label: '预约与报备单总数', value: myApts.length, unit: '单', hint: '覆盖自营/三方/直送三种流向', icon: CalendarClock, tone: 'primary' },
      { key: 'pending', label: '待审核 / 需重约', value: pending, unit: '单', hint: '自营仓需仓管排班确认', icon: Clock3, tone: pending > 0 ? 'warning' : 'default' },
      { key: 'approved', label: '已获批放行 / 已报备', value: approved, unit: '单', hint: '可按时段凭箱码入场卸货', icon: CheckCircle2, tone: 'success' },
      { key: 'direct', label: '直送待签收核验', value: directPending, unit: '单', hint: 'OEM直送需回传物理签收照', icon: Upload, tone: directPending > 0 ? 'warning' : 'default' },
    ]
  }, [myApts])

  const columns: Column<DockAppointmentRecord>[] = [
    {
      key: 'asnNo',
      title: 'ASN / 关联PO',
      width: 126,
      render: (d) => (
        <div>
          <div className="font-mono font-medium">{d.asnNo}</div>
          <div className="font-mono text-[11px] text-muted-foreground">{d.poNo}</div>
        </div>
      ),
    },
    {
      key: 'destType',
      title: '流向 / 目的仓',
      render: (d) => (
        <div className="max-w-[155px]">
          <div className="text-xs font-medium">{d.destType} · {d.cartonCount ?? '-'}箱</div>
          <div className="truncate text-[11px] text-muted-foreground" title={d.destName}>{d.destName}</div>
        </div>
      ),
    },
    {
      key: 'slotWindow',
      title: '月台窗口 / ETA',
      width: 165,
      render: (d) => (
        <div className="max-w-[155px]">
          <div className="truncate text-xs font-medium" title={d.slotWindow ?? d.etaDate}>{d.slotWindow ?? `预计到达 ${d.etaDate ?? '-'}`}</div>
          <div className="truncate text-[11px] text-muted-foreground">{d.dockNo ? `${d.dockNo} · ` : ''}{d.warehouseLocation ?? '-'}</div>
        </div>
      ),
    },
    {
      key: 'vehiclePlate',
      title: '车辆 / 司机 / 凭据',
      width: 155,
      render: (d) => (
        <div className="max-w-[145px]">
          <div className="truncate text-xs" title={d.receiptAttachment ?? d.vehiclePlate ?? d.trackingCompany}>{d.receiptAttachment ?? d.vehiclePlate ?? d.trackingCompany ?? '-'}</div>
          <div className="truncate text-[11px] text-muted-foreground">{d.driverName ? `${d.driverName} ${d.driverPhone ?? ''}` : d.driverPhone ?? '-'}</div>
        </div>
      ),
    },
    {
      key: 'status',
      title: '协同状态',
      width: 122,
      render: (d) => <StatusBadge tone={getSrmStatusTone(d.status)}>{d.status}</StatusBadge>,
    },
    {
      key: 'actions',
      title: '操作',
      width: 125,
      fixedRight: true,
      render: (d) => (
        <div className="flex items-center gap-2.5">
          <Button variant="link" size="xs" className="px-0" onClick={() => setDetailApt(d)}>
            详情
          </Button>
          {d.destType === '直送代工厂' && (
            <Button
              variant="link"
              size="xs"
              className="px-0"
              onClick={() => {
                uploadDirectReceiptPhotoAction(d.id, `PC直发签收回单_${Date.now().toString().slice(-4)}.jpg`, actor, 'PC门户')
                toast.success('已上传代工厂签收凭据，等待采购核验入代工逻辑仓')
              }}
            >
              上传签收单
            </Button>
          )}
        </div>
      ),
    },
  ]

  return (
    <PageContainer>
      <PageHeader
        title="月台预约与ETA报备"
        description="自营仓执行月台预约审核，三方仓报备预计到达ETA，OEM直送代工厂须上传物理签收凭据供采购核验"
      />

      <MetricStrip items={metrics} columns={4} />

      <SearchPanel
        onSearch={() => {}}
        onReset={() => {
          setKw('')
          setDestFilter(ALL)
          setStatusFilter(ALL)
        }}
      >
        <SearchField label="ASN / PO / 仓库 / 车牌">
          <Input value={kw} onChange={(e) => setKw(e.target.value)} placeholder="输入单号、仓库或车牌" />
        </SearchField>
        <SearchField label="收货流向">
          <OptionSelect value={destFilter} onChange={setDestFilter} options={destOptions} withAll />
        </SearchField>
        <SearchField label="协同状态">
          <OptionSelect value={statusFilter} onChange={setStatusFilter} options={statusOptions} withAll />
        </SearchField>
      </SearchPanel>

      <TableCard>
        <DataTable columns={columns} data={filtered} rowKey={(d) => d.id} />
      </TableCard>

      <Dialog open={Boolean(detailApt)} onOpenChange={(o) => !o && setDetailApt(undefined)}>
        <DialogContent className="sm:max-w-[640px]">
          <DialogHeader>
            <DialogTitle>预约与交接详情 · {detailApt?.asnNo}</DialogTitle>
            <DialogDescription>查看月台分配、承运司机联系方式及签收凭据状态</DialogDescription>
          </DialogHeader>
          {detailApt && (
            <Descriptions
              columns={2}
              items={[
                { label: '关联ASN', value: <span className="font-mono font-medium">{detailApt.asnNo}</span> },
                { label: '关联PO', value: <span className="font-mono">{detailApt.poNo}</span> },
                { label: '收货流向', value: `${detailApt.destType} · ${detailApt.destName}` },
                { label: '状态', value: <StatusBadge tone={getSrmStatusTone(detailApt.status)}>{detailApt.status}</StatusBadge> },
                { label: '月台窗口/ETA', value: detailApt.slotWindow ?? `ETA ${detailApt.etaDate ?? '-'}` },
                { label: '分配月台/库位', value: `${detailApt.dockNo ?? '-'} · ${detailApt.warehouseLocation ?? '-'}` },
                { label: '物流/车牌', value: `${detailApt.trackingCompany ?? '-'} / ${detailApt.vehiclePlate ?? '-'}` },
                { label: '司机联系', value: `${detailApt.driverName ?? '-'} ${detailApt.driverPhone ?? ''}` },
                { label: '签收附件', value: detailApt.receiptAttachment ?? '-' },
                { label: '更新时间', value: detailApt.updatedAt },
              ]}
            />
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setDetailApt(undefined)}>关闭</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </PageContainer>
  )
}

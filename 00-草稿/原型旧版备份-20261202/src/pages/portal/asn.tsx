import { useMemo, useState } from 'react'
import { Boxes, CheckCircle2, Plus, Printer, QrCode, Truck } from 'lucide-react'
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import {
  type AsnRecord,
  type CartonCodeRecord,
  createAsnWithCartonsAction,
  useSrmState,
  voidAndReissueCartonAction,
} from '@/data/srmWorkspace'
import { ALL, getSrmStatusTone, stringsToOptions } from '@/lib/dict'
import { formatNumber } from '@/lib/format'
import { useSrmPortalContext } from '@/lib/srm-context'

const destOptions = stringsToOptions(['自营仓', '三方仓', '直送代工厂'])
const asnStatusOptions = stringsToOptions(['草稿', '已推ERP转通知', '部分实收', '全额实收', '零收取消'])

export default function PortalAsnPage() {
  const srm = useSrmState()
  const ctx = useSrmPortalContext()
  const sup = srm.suppliers.find((s) => s.supCode === ctx.currentSupCode) ?? srm.suppliers[0]
  const actor = `${sup.contactName}（供应商PC端）`

  const shippablePos = srm.purchaseOrders.filter(
    (p) =>
      p.supCode === sup.supCode &&
      !p.closedLocked &&
      (p.businessStatus === '已确认履约中' || p.businessStatus === '部分收货') &&
      (p.lines[0]?.erpPushableQty ?? 0) > 0,
  )
  const myAsns = useMemo(() => srm.asns.filter((a) => a.supCode === sup.supCode), [srm.asns, sup.supCode])
  const myCartons = useMemo(() => srm.cartonCodes.filter((c) => c.supCode === sup.supCode), [srm.cartonCodes, sup.supCode])

  const [kw, setKw] = useState('')
  const [destFilter, setDestFilter] = useState(ALL)
  const [statusFilter, setStatusFilter] = useState(ALL)

  const [openCreate, setOpenCreate] = useState(false)
  const [poNo, setPoNo] = useState(shippablePos[0]?.poNo ?? '')
  const [shipQty, setShipQty] = useState('100')
  const [batchNo, setBatchNo] = useState('LOT-20261128-A')
  const [cartonCount, setCartonCount] = useState('5')
  const [carrierInfo, setCarrierInfo] = useState('顺丰快运专线')

  const [packingAsn, setPackingAsn] = useState<AsnRecord>()
  const [labelPreview, setLabelPreview] = useState<CartonCodeRecord>()

  const selectedPo = srm.purchaseOrders.find((p) => p.poNo === poNo) ?? shippablePos[0]
  const poOptions = shippablePos.map((p) => ({
    label: `${p.poNo} · 剩余可发 ${p.lines[0]?.erpPushableQty ?? 0} 件`,
    value: p.poNo,
  }))

  const filteredAsns = useMemo(() => {
    const k = kw.trim().toLowerCase()
    return myAsns.filter(
      (a) =>
        (!k ||
          a.asnNo.toLowerCase().includes(k) ||
          a.poNo.toLowerCase().includes(k) ||
          (a.erpCgshtzNo ?? '').toLowerCase().includes(k) ||
          a.spName.toLowerCase().includes(k) ||
          (a.trackingNo ?? '').toLowerCase().includes(k)) &&
        (destFilter === ALL || a.destType === destFilter) &&
        (statusFilter === ALL || a.asnStatus === statusFilter),
    )
  }, [myAsns, kw, destFilter, statusFilter])

  const filteredCartons = useMemo(() => {
    const k = kw.trim().toLowerCase()
    return myCartons.filter(
      (c) =>
        !k ||
        c.cartonNo.toLowerCase().includes(k) ||
        c.asnNo.toLowerCase().includes(k) ||
        c.poNo.toLowerCase().includes(k) ||
        c.spName.toLowerCase().includes(k),
    )
  }, [myCartons, kw])

  const metrics: MetricItem[] = useMemo(() => {
    const inTransit = myAsns.filter((a) => a.asnStatus === '已推ERP转通知' || a.asnStatus === '部分实收')
    const totalShip = myAsns.reduce((s, a) => s + a.shipQty, 0)
    const totalGood = myAsns.reduce((s, a) => s + a.erpGoodQty, 0)
    const totalRecv = myAsns.reduce((s, a) => s + a.erpReceivedQty, 0)
    const passRate = totalRecv > 0 ? ((totalGood / totalRecv) * 100).toFixed(1) : '100.0'
    const validCartons = myCartons.filter((c) => c.status === '有效').length
    return [
      {
        key: 'all',
        label: '累计ASN发运批次',
        value: myAsns.length,
        unit: '批',
        hint: `累计申报发运 ${formatNumber(totalShip)} 件`,
        icon: Truck,
        tone: 'primary',
      },
      {
        key: 'transit',
        label: '在途待收货ASN',
        value: inTransit.length,
        unit: '批',
        hint: '已同步ERP生成 CGSHTZ 收货通知',
        icon: Boxes,
        tone: 'warning',
      },
      {
        key: 'iqc',
        label: '实收良品合格率',
        value: `${passRate}%`,
        hint: `累计实收 ${formatNumber(totalRecv)} · 良品 ${formatNumber(totalGood)}`,
        icon: CheckCircle2,
        tone: 'success',
      },
      {
        key: 'cartons',
        label: '有效跨仓通用箱码',
        value: validCartons,
        unit: '枚',
        hint: `共生成 ${myCartons.length} 枚（作废 ${myCartons.length - validCartons} 枚）`,
        icon: QrCode,
        tone: 'default',
      },
    ]
  }, [myAsns, myCartons])

  const asnColumns: Column<AsnRecord>[] = [
    {
      key: 'asnNo',
      title: 'ASN / 关联PO',
      width: 134,
      render: (a) => (
        <div>
          <div className="font-mono font-medium">{a.asnNo}</div>
          <div className="truncate font-mono text-[11px] text-muted-foreground">{a.poNo}</div>
        </div>
      ),
    },
    {
      key: 'spName',
      title: '发运商品与批号',
      render: (a) => (
        <div className="max-w-[160px]">
          <div className="truncate font-medium" title={a.spName}>{a.spName}</div>
          <div className="truncate font-mono text-[11px] text-muted-foreground">{a.spCode} · {a.batchNo}</div>
        </div>
      ),
    },
    {
      key: 'carrier',
      title: '承运商 / 单号',
      width: 130,
      render: (a) => (
        <div className="max-w-[122px]">
          <div className="truncate text-xs font-medium">{a.trackingCompany ?? a.carrierInfo}</div>
          <div className="truncate font-mono text-[11px] text-muted-foreground">{a.trackingNo ?? a.vehiclePlate ?? '-'}</div>
        </div>
      ),
    },
    {
      key: 'destType',
      title: '送货流向',
      width: 108,
      render: (a) => (
        <div className="max-w-[100px]">
          <div className="text-xs font-medium">{a.destType}</div>
          <div className="truncate text-[11px] text-muted-foreground" title={a.destName}>{a.destName}</div>
        </div>
      ),
    },
    {
      key: 'shipQty',
      title: '发运 / 实收',
      align: 'right',
      width: 106,
      render: (a) => (
        <div>
          <div className="font-medium">{formatNumber(a.shipQty)} / {formatNumber(a.erpReceivedQty)}</div>
          <div className="text-[11px] text-muted-foreground">{a.cartonCount ?? myCartons.filter((c) => c.asnNo === a.asnNo).length} 箱</div>
        </div>
      ),
    },
    {
      key: 'asnStatus',
      title: '状态',
      width: 112,
      render: (a) => <StatusBadge tone={getSrmStatusTone(a.asnStatus)}>{a.asnStatus}</StatusBadge>,
    },
    {
      key: 'actions',
      title: '操作',
      width: 92,
      fixedRight: true,
      render: (a) => (
        <Button variant="link" size="xs" className="px-0" onClick={() => setPackingAsn(a)}>
          分箱箱贴
        </Button>
      ),
    },
  ]

  const cartonColumns: Column<CartonCodeRecord>[] = [
    {
      key: 'cartonNo',
      title: '外箱码 / 所属ASN',
      width: 165,
      render: (c) => (
        <div>
          <div className="font-mono font-medium">{c.cartonNo}</div>
          <div className="font-mono text-[11px] text-muted-foreground">{c.asnNo} · {c.poNo}</div>
        </div>
      ),
    },
    { key: 'spName', title: '商品' },
    { key: 'qty', title: '箱装数', align: 'right', width: 78, render: (c) => formatNumber(c.qty) },
    {
      key: 'spec',
      title: '毛重 / 尺寸',
      width: 128,
      render: (c) => (
        <div className="text-xs">
          <div>{c.grossWeightKg ? `${c.grossWeightKg.toFixed(1)} kg` : '-'}</div>
          <div className="font-mono text-[11px] text-muted-foreground">{c.dimensionsCm ?? '-'}</div>
        </div>
      ),
    },
    { key: 'batchNo', title: '批次号', width: 112, render: (c) => <span className="font-mono text-xs">{c.batchNo}</span> },
    {
      key: 'status',
      title: '状态',
      width: 82,
      render: (c) => <StatusBadge tone={getSrmStatusTone(c.status)}>{c.status}</StatusBadge>,
    },
    {
      key: 'actions',
      title: '操作',
      width: 145,
      fixedRight: true,
      render: (c) => (
        <div className="flex items-center gap-3">
          <Button variant="link" size="xs" className="px-0" onClick={() => setLabelPreview(c)}>
            标签打印
          </Button>
          {c.status === '有效' && (
            <Button
              variant="link"
              size="xs"
              className="px-0 text-destructive"
              onClick={() => {
                voidAndReissueCartonAction(c.cartonNo, '破损换标重打', actor)
                toast.success(`旧码 ${c.cartonNo} 已作废，生成守恒新箱码`)
              }}
            >
              作废重打
            </Button>
          )}
        </div>
      ),
    },
  ]

  const packingCartons = packingAsn ? myCartons.filter((c) => c.asnNo === packingAsn.asnNo) : []

  return (
    <PageContainer>
      <PageHeader
        title="ASN发货与通用箱码"
        description="严格校验「剩余可发额度 = ERP可下推 - 在途ASN（零超收容差）」，随单生成跨仓通用外箱唯一码"
        actions={
          <Button
            onClick={() => {
              if (shippablePos[0] && !poNo) setPoNo(shippablePos[0].poNo)
              setOpenCreate(true)
            }}
          >
            <Plus /> 新建ASN发运与打码
          </Button>
        }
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
        <SearchField label="ASN / PO / 物流单号 / 箱码">
          <Input value={kw} onChange={(e) => setKw(e.target.value)} placeholder="输入单号、商品或箱码" />
        </SearchField>
        <SearchField label="送货流向">
          <OptionSelect value={destFilter} onChange={setDestFilter} options={destOptions} withAll />
        </SearchField>
        <SearchField label="ASN收货状态">
          <OptionSelect value={statusFilter} onChange={setStatusFilter} options={asnStatusOptions} withAll />
        </SearchField>
      </SearchPanel>

      <Tabs defaultValue="asn" className="space-y-4">
        <TabsList variant="line">
          <TabsTrigger value="asn">ASN发运单（{filteredAsns.length}）</TabsTrigger>
          <TabsTrigger value="cartons">通用外箱唯一码（{filteredCartons.length}）</TabsTrigger>
        </TabsList>

        <TabsContent value="asn">
          <TableCard>
            <DataTable columns={asnColumns} data={filteredAsns} rowKey={(a) => a.asnNo} />
          </TableCard>
        </TabsContent>

        <TabsContent value="cartons">
          <TableCard>
            <DataTable columns={cartonColumns} data={filteredCartons} rowKey={(c) => c.cartonNo} />
          </TableCard>
        </TabsContent>
      </Tabs>

      {/* ASN分箱预览与外箱标签批量打印弹窗 */}
      <Dialog open={Boolean(packingAsn)} onOpenChange={(o) => !o && setPackingAsn(undefined)}>
        <DialogContent className="sm:max-w-[780px]">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Boxes className="size-4 text-primary" />
              ASN分箱明细预览 · {packingAsn?.asnNo}
            </DialogTitle>
            <DialogDescription>
              查看物理装箱分配与通用箱码清单，支持单箱热敏标签预览与整批打印
            </DialogDescription>
          </DialogHeader>
          {packingAsn && (
            <div className="space-y-4">
              <Descriptions
                columns={3}
                items={[
                  { label: 'ASN单号', value: <span className="font-mono font-medium">{packingAsn.asnNo}</span> },
                  { label: '关联PO / CGSHTZ', value: <span className="font-mono">{packingAsn.poNo} / {packingAsn.erpCgshtzNo ?? '-'}</span> },
                  { label: '发运流向', value: `${packingAsn.destType} · ${packingAsn.destName}` },
                  { label: '发运商品', value: `${packingAsn.spCode} ${packingAsn.spName}`, span: 2 },
                  { label: '发运 / 实收', value: `${formatNumber(packingAsn.shipQty)} / ${formatNumber(packingAsn.erpReceivedQty)} 件` },
                  { label: '承运与单号', value: `${packingAsn.trackingCompany ?? packingAsn.carrierInfo} · ${packingAsn.trackingNo ?? '-'}` },
                  { label: '车牌与司机', value: packingAsn.vehiclePlate ? `${packingAsn.vehiclePlate} (${packingAsn.driverName ?? '-'})` : '-' },
                  { label: '预计到达', value: packingAsn.estimatedArrival ?? '-' },
                ]}
              />
              <div className="overflow-hidden rounded-md border">
                <DataTable
                  columns={[
                    { key: 'cartonNo', title: '通用箱码', width: 165, render: (c) => <span className="font-mono font-medium">{c.cartonNo}</span> },
                    { key: 'qty', title: '箱装数', align: 'right', width: 75, render: (c) => formatNumber(c.qty) },
                    { key: 'palletNo', title: '托盘号', width: 105, render: (c) => <span className="font-mono text-xs">{c.palletNo ?? '-'}</span> },
                    { key: 'warehouseLocation', title: '目标库位', width: 105, render: (c) => c.warehouseLocation ?? '-' },
                    { key: 'status', title: '状态', width: 80, render: (c) => <StatusBadge tone={getSrmStatusTone(c.status)}>{c.status}</StatusBadge> },
                    {
                      key: 'act',
                      title: '标签',
                      width: 90,
                      render: (c) => (
                        <Button variant="link" size="xs" className="px-0" onClick={() => setLabelPreview(c)}>
                          预览打印
                        </Button>
                      ),
                    },
                  ]}
                  data={packingCartons}
                  rowKey={(c) => c.cartonNo}
                  showIndex={false}
                  density="compact"
                  emptyText="该ASN暂无关联外箱码记录"
                />
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setPackingAsn(undefined)}>关闭</Button>
            {packingCartons.length > 0 && (
              <Button
                onClick={() => {
                  toast.success(`已向热敏打印机发送 ${packingCartons.filter((c) => c.status === '有效').length} 张外箱标签打印任务`)
                }}
              >
                <Printer /> 批量打印全部有效箱贴
              </Button>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <FormDialog
        open={openCreate}
        onOpenChange={setOpenCreate}
        title="创建ASN发货并生成跨仓通用箱码"
        description="超出可发额度将触发系统硬拦截；同时自动联动生成到货预约/ETA单"
        onSubmit={() => {
          if (!selectedPo) {
            toast.error('当前租户暂无可发运的已确认PO')
            return
          }
          const res = createAsnWithCartonsAction({
            poNo: selectedPo.poNo,
            shipQty: Number(shipQty) || 0,
            batchNo,
            cartonCount: Number(cartonCount) || 1,
            carrierInfo,
            actor,
            channel: 'PC门户',
          })
          if (res.ok) {
            toast.success(res.message)
            setOpenCreate(false)
          } else toast.error(res.message)
        }}
      >
        <div className="grid grid-cols-2 gap-4">
          <FormField label="选择已确认PO" required className="col-span-2">
            {poOptions.length > 0 ? (
              <OptionSelect value={selectedPo?.poNo ?? ''} onChange={setPoNo} options={poOptions} />
            ) : (
              <Input value="当前租户暂无可发额度PO" disabled />
            )}
          </FormField>
          <FormField label="本次发货数量" required>
            <Input type="number" value={shipQty} onChange={(e) => setShipQty(e.target.value)} />
          </FormField>
          <FormField label="总外箱数（箱码总数）" required>
            <Input type="number" min={1} value={cartonCount} onChange={(e) => setCartonCount(e.target.value)} />
          </FormField>
          <FormField label="出厂产品批号" required>
            <Input value={batchNo} onChange={(e) => setBatchNo(e.target.value)} />
          </FormField>
          <FormField label="承运物流信息" required>
            <Input value={carrierInfo} onChange={(e) => setCarrierInfo(e.target.value)} />
          </FormField>
        </div>
      </FormDialog>

      <Dialog open={Boolean(labelPreview)} onOpenChange={(o) => !o && setLabelPreview(undefined)}>
        <DialogContent className="sm:max-w-[460px]">
          <DialogHeader>
            <DialogTitle>强盛通用外箱标签（热敏100×70mm预览）</DialogTitle>
            <DialogDescription>一码通用自营仓、三方仓、代工直发仓扫码入库</DialogDescription>
          </DialogHeader>
          {labelPreview && (
            <div className="rounded-lg border-2 border-dashed bg-card p-4">
              <div className="flex items-start justify-between border-b pb-3">
                <div>
                  <div className="text-[11px] font-medium tracking-wider text-muted-foreground">QS-SRM CROSS-WAREHOUSE CARTON</div>
                  <div className="mt-0.5 font-mono text-base font-bold text-primary">{labelPreview.cartonNo}</div>
                  <div className="mt-1 font-mono text-[11px] text-muted-foreground">SUP: {labelPreview.supCode} · PO: {labelPreview.poNo}</div>
                </div>
                <div className="flex size-16 flex-col items-center justify-center rounded border bg-muted/40">
                  <QrCode className="size-11 text-foreground" />
                </div>
              </div>
              <div className="mt-3 grid grid-cols-2 gap-x-3 gap-y-2 text-xs">
                <div className="col-span-2"><span className="text-muted-foreground">商品名称：</span><span className="font-medium">{labelPreview.spName}</span></div>
                <div><span className="text-muted-foreground">SP编码：</span><span className="font-mono">{labelPreview.spCode}</span></div>
                <div><span className="text-muted-foreground">装箱数：</span><span className="font-semibold">{labelPreview.qty} 件</span></div>
                <div><span className="text-muted-foreground">出厂批号：</span><span className="font-mono">{labelPreview.batchNo}</span></div>
                <div><span className="text-muted-foreground">关联ASN：</span><span className="font-mono">{labelPreview.asnNo}</span></div>
                <div><span className="text-muted-foreground">毛重/尺寸：</span>{labelPreview.grossWeightKg ? `${labelPreview.grossWeightKg}kg` : '-'} {labelPreview.dimensionsCm ?? ''}</div>
                <div><span className="text-muted-foreground">库位/托盘：</span>{labelPreview.warehouseLocation ?? '-'} / {labelPreview.palletNo ?? '-'}</div>
                <div className="col-span-2 flex items-center gap-2 border-t pt-2">
                  <span className="text-muted-foreground">标签状态：</span>
                  <StatusBadge tone={getSrmStatusTone(labelPreview.status)}>{labelPreview.status}</StatusBadge>
                  <span className="ml-auto font-mono text-[11px] text-muted-foreground">{labelPreview.printedAt}</span>
                </div>
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setLabelPreview(undefined)}>关闭</Button>
            <Button
              onClick={() => {
                window.print()
                toast.success(`已触发热敏标签 ${labelPreview?.cartonNo} 打印`)
              }}
            >
              <Printer /> 打印热敏箱贴
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </PageContainer>
  )
}

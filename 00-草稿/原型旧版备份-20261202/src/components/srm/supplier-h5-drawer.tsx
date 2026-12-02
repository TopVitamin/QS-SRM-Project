import { useState } from 'react'
import {
  AlertTriangle,
  Camera,
  CheckCircle2,
  ClipboardCheck,
  FileSpreadsheet,
  LayoutDashboard,
  QrCode,
  Truck,
  XCircle,
} from 'lucide-react'
import { toast } from 'sonner'
import { StatusBadge } from '@/components/common/status-badge'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import {
  confirmOrDisputeReconAction,
  confirmPurchaseOrderAction,
  confirmReturnAction,
  formatCodeName,
  rejectPurchaseOrderAction,
  submitDeliverySuggestionAction,
  uploadDirectReceiptPhotoAction,
  useSrmState,
} from '@/data/srmWorkspace'
import { getSrmStatusTone } from '@/lib/dict'
import { formatMoney } from '@/lib/format'
import { cn } from '@/lib/utils'

type H5Tab = 'home' | 'orders' | 'shipping' | 'settlement'

export function SupplierH5Drawer({
  open,
  onOpenChange,
  activeSupCode,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  activeSupCode: string
}) {
  const state = useSrmState()
  const [tab, setTab] = useState<H5Tab>('home')
  const [scanResult, setScanResult] = useState('')
  const [activePoNo, setActivePoNo] = useState('')
  const [actionMode, setActionMode] = useState<'reject' | 'suggest' | null>(null)
  const [reasonText, setReasonText] = useState('')
  const [suggestDate, setSuggestDate] = useState('2026-12-22')
  const [disputeReconNo, setDisputeReconNo] = useState('')
  const [disputeReason, setDisputeReason] = useState('')

  const sup = state.suppliers.find((s) => s.supCode === activeSupCode) ?? state.suppliers[0]
  const myPos = state.purchaseOrders.filter((p) => p.supCode === sup.supCode)
  const myPendingPos = myPos.filter((p) => p.businessStatus === '待供应商确认')
  const myAsns = state.asns.filter((a) => a.supCode === sup.supCode)
  const myDirectApts = state.dockAppointments.filter((d) => d.supCode === sup.supCode && d.destType === '直送代工厂')
  const myReturns = state.erpInouts.filter((d) => d.supCode === sup.supCode && d.docType === 'CTCK')
  const myRecons = state.reconStatements.filter((r) => r.supCode === sup.supCode)
  const myPayments = state.payments.filter((p) => p.supCode === sup.supCode)
  const myCartons = state.cartonCodes.filter((c) => c.supCode === sup.supCode)
  const actor = `${sup.contactName}（H5端）`

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="gap-3 p-5 sm:max-w-[445px]">
        <DialogHeader>
          <DialogTitle>外部供应商独立H5移动端</DialogTitle>
          <DialogDescription>
            当前租户：{sup.supCode} {sup.shortName}（与PC门户共用状态流转与行级隔离）
          </DialogDescription>
        </DialogHeader>

        {/* 393px 手机屏幕模拟 */}
        <div className="mx-auto flex h-[min(620px,calc(100vh-190px))] min-h-[460px] w-[385px] max-w-full flex-col overflow-hidden rounded-[24px] border-4 border-foreground/80 bg-background shadow-lg">
          <div className="flex h-11 shrink-0 items-center justify-between bg-primary px-4 text-primary-foreground">
            <div className="truncate text-xs font-semibold">强盛SRM · {sup.shortName}</div>
            <span className="rounded bg-white/20 px-1.5 py-0.5 text-[10px]">H5 协同版</span>
          </div>

          <div className="min-h-0 flex-1 space-y-3 overflow-y-auto p-3">
            {tab === 'home' && (
              <>
                <div className="panel p-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold">待办快办流</span>
                    <StatusBadge tone={getSrmStatusTone(sup.status)}>{sup.status}</StatusBadge>
                  </div>
                  <div className="mt-2.5 grid grid-cols-3 gap-2">
                    <button type="button" onClick={() => setTab('orders')} className="rounded-lg bg-muted/60 p-2 text-left">
                      <div className="text-[11px] text-muted-foreground">待确认PO</div>
                      <div className="mt-1 text-lg font-bold text-amber-600 tabular-nums">{myPendingPos.length}</div>
                    </button>
                    <button type="button" onClick={() => setTab('shipping')} className="rounded-lg bg-muted/60 p-2 text-left">
                      <div className="text-[11px] text-muted-foreground">在途ASN</div>
                      <div className="mt-1 text-lg font-bold text-primary tabular-nums">{myAsns.length}</div>
                    </button>
                    <button type="button" onClick={() => setTab('settlement')} className="rounded-lg bg-muted/60 p-2 text-left">
                      <div className="text-[11px] text-muted-foreground">待对账确认</div>
                      <div className="mt-1 text-lg font-bold text-red-600 tabular-nums">
                        {myRecons.filter((r) => r.status === '待供应商确认').length}
                      </div>
                    </button>
                  </div>
                </div>

                {sup.licenseStatus !== '有效' && (
                  <div className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-700">
                    <AlertTriangle className="mt-0.5 size-4 shrink-0" />
                    <div>
                      <div className="font-semibold">证照效期提醒：{sup.licenseStatus}</div>
                      <div className="mt-0.5">请尽快在PC门户补传营业执照延续合作资格（不影响已发布在途老单）。</div>
                    </div>
                  </div>
                )}

                <div className="panel p-3">
                  <div className="text-xs font-semibold">仓库外箱扫码验真（跨仓通用码）</div>
                  <p className="mt-1 text-[11px] text-muted-foreground">点击下方箱码模拟扫码核验状态与装箱数</p>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {myCartons.slice(0, 3).map((c) => (
                      <button
                        key={c.cartonNo}
                        type="button"
                        onClick={() => setScanResult(`${c.cartonNo} · ${c.status} · ${c.spName} ${c.qty}件`)}
                        className="inline-flex items-center gap-1 rounded border bg-muted/40 px-2 py-1 font-mono text-[11px] hover:border-primary"
                      >
                        <QrCode className="size-3 text-primary" />
                        {c.cartonNo}
                      </button>
                    ))}
                  </div>
                  {scanResult && (
                    <div className="mt-2 rounded bg-accent px-2.5 py-1.5 text-[11px] font-medium text-accent-foreground">
                      扫码结果：{scanResult}
                    </div>
                  )}
                </div>
              </>
            )}

            {tab === 'orders' && (
              <div className="space-y-2.5">
                {myPos.map((po) => (
                  <div key={po.poNo} className="panel p-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-xs font-semibold text-primary">{po.poNo}</span>
                      <StatusBadge tone={getSrmStatusTone(po.businessStatus)}>{po.businessStatus}</StatusBadge>
                    </div>
                    <div className="mt-1 text-xs font-medium">
                      {po.lines[0] ? formatCodeName(po.lines[0].spCode, po.lines[0].spName) : '-'}
                    </div>
                    <div className="mt-1 flex justify-between text-[11px] text-muted-foreground">
                      <span>数量 {po.lines[0]?.qty ?? 0} · 交期 {po.lines[0]?.promisedDate ?? '-'}</span>
                      <span className="font-medium text-foreground">{formatMoney(po.totalAmountTaxIncl)}</span>
                    </div>

                    {po.businessStatus === '待供应商确认' && (
                      <div className="mt-2.5 flex flex-wrap gap-1.5 border-t pt-2">
                        <Button
                          size="xs"
                          onClick={() => {
                            const res = confirmPurchaseOrderAction({ poNo: po.poNo, actor, channel: '独立H5' })
                            if (res.ok) toast.success(res.message)
                            else toast.error(res.message)
                          }}
                        >
                          <CheckCircle2 /> 确认接单
                        </Button>
                        <Button
                          size="xs"
                          variant="outline"
                          onClick={() => {
                            setActivePoNo(po.poNo)
                            setActionMode('suggest')
                            setReasonText('')
                          }}
                        >
                          提报交期建议
                        </Button>
                        <Button
                          size="xs"
                          variant="destructive"
                          onClick={() => {
                            setActivePoNo(po.poNo)
                            setActionMode('reject')
                            setReasonText('')
                          }}
                        >
                          <XCircle /> 拒绝
                        </Button>
                      </div>
                    )}

                    {activePoNo === po.poNo && actionMode === 'suggest' && (
                      <div className="mt-2 space-y-1.5 rounded bg-muted/60 p-2">
                        <Input type="date" value={suggestDate} onChange={(e) => setSuggestDate(e.target.value)} className="h-7 text-xs" />
                        <Input value={reasonText} onChange={(e) => setReasonText(e.target.value)} placeholder="交期调整原因" className="h-7 text-xs" />
                        <div className="flex gap-1.5">
                          <Button
                            size="xs"
                            onClick={() => {
                              const res = submitDeliverySuggestionAction({
                                poNo: po.poNo,
                                suggestedDate: suggestDate,
                                reason: reasonText,
                                actor,
                                channel: '独立H5',
                              })
                              if (res.ok) {
                                toast.success(res.message)
                                setActionMode(null)
                              } else toast.error(res.message)
                            }}
                          >
                            提交建议
                          </Button>
                          <Button size="xs" variant="ghost" onClick={() => setActionMode(null)}>取消</Button>
                        </div>
                      </div>
                    )}

                    {activePoNo === po.poNo && actionMode === 'reject' && (
                      <div className="mt-2 space-y-1.5 rounded bg-red-50 p-2">
                        <Input value={reasonText} onChange={(e) => setReasonText(e.target.value)} placeholder="拒绝接单原因" className="h-7 text-xs" />
                        <div className="flex gap-1.5">
                          <Button
                            size="xs"
                            variant="destructive"
                            onClick={() => {
                              const res = rejectPurchaseOrderAction({ poNo: po.poNo, reason: reasonText, actor, channel: '独立H5' })
                              if (res.ok) {
                                toast.success(res.message)
                                setActionMode(null)
                              } else toast.error(res.message)
                            }}
                          >
                            确认拒绝
                          </Button>
                          <Button size="xs" variant="ghost" onClick={() => setActionMode(null)}>取消</Button>
                        </div>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}

            {tab === 'shipping' && (
              <div className="space-y-2.5">
                {myDirectApts.map((apt) => (
                  <div key={apt.id} className="panel p-3">
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-xs font-semibold text-primary">{apt.asnNo}（代工直发）</span>
                      <StatusBadge tone={getSrmStatusTone(apt.status)}>{apt.status}</StatusBadge>
                    </div>
                    <div className="mt-1 text-xs text-muted-foreground">{apt.destName} · 预计 {apt.etaDate ?? '-'}</div>
                    <Button
                      size="xs"
                      variant="outline"
                      className="mt-2"
                      onClick={() => {
                        uploadDirectReceiptPhotoAction(apt.id, `H5现场签收_${Date.now().toString().slice(-4)}.jpg`, actor, '独立H5')
                        toast.success('签收凭据照片已上传，等待采购核验')
                      }}
                    >
                      <Camera /> 拍照上传代工签收单
                    </Button>
                  </div>
                ))}

                {myReturns.map((ret) => (
                  <div key={ret.erpDocNo} className="panel p-3">
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-xs font-semibold text-red-600">{ret.erpDocNo}（采退）</span>
                      <StatusBadge tone={getSrmStatusTone(ret.returnConfirmStatus ?? '待供应商确认')}>
                        {ret.returnConfirmStatus ?? '待供应商确认'}
                      </StatusBadge>
                    </div>
                    <div className="mt-1 text-xs">{ret.spName} × {ret.qty} 件</div>
                    {ret.returnConfirmStatus === '待供应商确认' && (
                      <Button
                        size="xs"
                        className="mt-2"
                        onClick={() => {
                          confirmReturnAction(ret.erpDocNo, `SF-${Date.now().toString().slice(-6)}`, actor, '独立H5')
                          toast.success(`已确认采退单 ${ret.erpDocNo}`)
                        }}
                      >
                        <ClipboardCheck /> 一键确认退货
                      </Button>
                    )}
                  </div>
                ))}

                {myAsns.map((asn) => (
                  <div key={asn.asnNo} className="panel p-3">
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-xs font-semibold">{asn.asnNo}</span>
                      <StatusBadge tone={getSrmStatusTone(asn.asnStatus)}>{asn.asnStatus}</StatusBadge>
                    </div>
                    <div className="mt-1 text-xs">{asn.spName} · 发运 {asn.shipQty} / 实收 {asn.erpReceivedQty}</div>
                  </div>
                ))}
              </div>
            )}

            {tab === 'settlement' && (
              <div className="space-y-2.5">
                {myRecons.map((rec) => (
                  <div key={rec.reconNo} className="panel p-3">
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-xs font-semibold text-primary">{rec.reconNo}</span>
                      <StatusBadge tone={getSrmStatusTone(rec.status)}>{rec.status}</StatusBadge>
                    </div>
                    <div className="mt-1 text-xs text-muted-foreground">账期 {rec.period} · 关联 {rec.docNos.length} 笔出入库</div>
                    <div className="mt-1 text-sm font-semibold tabular-nums">{formatMoney(rec.netPayableAmount)}</div>
                    {rec.status === '待供应商确认' && (
                      <div className="mt-2 flex flex-wrap gap-1.5 border-t pt-2">
                        <Button
                          size="xs"
                          onClick={() => {
                            const res = confirmOrDisputeReconAction({ reconNo: rec.reconNo, confirm: true, actor, channel: '独立H5' })
                            if (res.ok) toast.success(res.message)
                            else toast.error(res.message)
                          }}
                        >
                          <CheckCircle2 /> 确认无误
                        </Button>
                        <Button
                          size="xs"
                          variant="outline"
                          onClick={() => {
                            setDisputeReconNo(rec.reconNo)
                            setDisputeReason('')
                          }}
                        >
                          异议退回
                        </Button>
                      </div>
                    )}
                    {disputeReconNo === rec.reconNo && (
                      <div className="mt-2 space-y-1.5 rounded bg-red-50 p-2">
                        <Input value={disputeReason} onChange={(e) => setDisputeReason(e.target.value)} placeholder="差异行与异议说明" className="h-7 text-xs" />
                        <div className="flex gap-1.5">
                          <Button
                            size="xs"
                            variant="destructive"
                            onClick={() => {
                              const res = confirmOrDisputeReconAction({
                                reconNo: rec.reconNo,
                                confirm: false,
                                reason: disputeReason,
                                actor,
                                channel: '独立H5',
                              })
                              if (res.ok) {
                                toast.success(res.message)
                                setDisputeReconNo('')
                              } else toast.error(res.message)
                            }}
                          >
                            提交退回
                          </Button>
                          <Button size="xs" variant="ghost" onClick={() => setDisputeReconNo('')}>取消</Button>
                        </div>
                      </div>
                    )}
                  </div>
                ))}

                {myPayments.map((pay) => (
                  <div key={pay.payAppNo} className="panel p-3">
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-xs font-semibold">{pay.payAppNo}</span>
                      <StatusBadge tone={getSrmStatusTone(pay.auditStatus)}>{pay.auditStatus}</StatusBadge>
                    </div>
                    <div className="mt-1 flex justify-between text-xs">
                      <span className="text-muted-foreground">{pay.payType}</span>
                      <span className="font-medium">{formatMoney(pay.amount)}</span>
                    </div>
                    {pay.bankReceiptNo && (
                      <div className="mt-1 text-[11px] text-emerald-700">银行回单号：{pay.bankReceiptNo}</div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="grid h-12 shrink-0 grid-cols-4 border-t bg-card text-[11px]">
            {[
              { id: 'home' as const, label: '工作台', icon: LayoutDashboard },
              { id: 'orders' as const, label: '订单', icon: ClipboardCheck },
              { id: 'shipping' as const, label: '发货/采退', icon: Truck },
              { id: 'settlement' as const, label: '对账/付款', icon: FileSpreadsheet },
            ].map((item) => {
              const Icon = item.icon
              const active = tab === item.id
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setTab(item.id)}
                  className={cn(
                    'flex flex-col items-center justify-center gap-0.5',
                    active ? 'font-medium text-primary' : 'text-muted-foreground hover:text-foreground',
                  )}
                >
                  <Icon className="size-4" />
                  <span>{item.label}</span>
                </button>
              )
            })}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}

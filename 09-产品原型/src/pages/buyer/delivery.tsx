import { Camera, ImageIcon, MapPin, Truck } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { toast } from 'sonner'
import { Btn, Callout, Chip, Drawer, Empty, Field, Flow, KV, Modal, Panel, Status, SubTitle, Tag, Textarea, ViewTabs } from '@/components/kit'
import { WorkArea } from '@/layouts/shell'
import { makeCartons } from '@/lib/carton'
import { addDays, codeName, md, mdhm, qty, weekday } from '@/lib/format'
import { cn } from '@/lib/utils'
import { TODAY } from '@/store/seed'
import { useStore } from '@/store/store'
import type { ASN, Appointment } from '@/store/types'

const modeTone = { 月台预约: 'blue', ETA报备: 'purple', 直送签收: 'amber' } as const

/* ================= 发运在途 ================= */
export function AsnPage() {
  const { db, supName, wh, prod } = useStore()
  const [sp, setSp] = useSearchParams()
  const [view, setView] = useState('active')
  const [sel, setSel] = useState<string | null>(null)
  useEffect(() => {
    const f = sp.get('focus')
    if (f) { setSel(f); setView('all'); setSp({}, { replace: true }) }
  }, [sp, setSp])
  const match = (a: ASN) =>
    view === 'all' ? true
      : view === 'active' ? ['待转通知', '已生成通知', '在途'].includes(a.status)
        : view === 'diff' ? ['部分收货', '零收取消'].includes(a.status)
          : view === 'sign' ? !!a.signoff && a.signoff !== '已核验'
            : a.status === view
  const list = db.asns.filter(match).sort((a, b) => a.eta.localeCompare(b.eta))
  const dates = [...new Set(list.map((a) => a.eta.slice(0, 10)))]
  const cur = db.asns.find((a) => a.no === sel)
  return (
    <WorkArea drawer={cur && <AsnDrawer asn={cur} onClose={() => setSel(null)} />}>
      <Panel>
        <div className="flex items-center gap-3 px-4 pt-3">
          <h1 className="shrink-0 whitespace-nowrap text-[16px] font-semibold">发运在途</h1>
          <span className="min-w-0 truncate text-xs text-tx3">发货单只是发运预告；ERP 校验可发数量并生成收货通知单（CGSHTZ）后，仓库才有合法收货指令</span>
        </div>
        <ViewTabs className="mt-1" value={view} onChange={setView} items={[
          { key: 'active', label: '在途与待到货', count: db.asns.filter((a) => ['待转通知', '已生成通知', '在途'].includes(a.status)).length },
          { key: '待转通知', label: '待 ERP 生成通知', count: db.asns.filter((a) => a.status === '待转通知').length },
          { key: 'sign', label: '直送待签收', count: db.asns.filter((a) => a.signoff && a.signoff !== '已核验').length, hot: true },
          { key: 'diff', label: '收货差异', count: db.asns.filter((a) => ['部分收货', '零收取消'].includes(a.status)).length },
          { key: '已收货', label: '已收货', count: db.asns.filter((a) => a.status === '已收货').length },
          { key: 'all', label: '全部', count: db.asns.length },
        ]} />
        <table className="grid-table">
          <thead><tr><th>发货单</th><th>订单</th><th>供应商</th><th>商品</th><th>送货地</th><th className="rt">数量 / 箱数</th><th>出厂批号</th><th>预计到达</th><th>通知单</th><th>状态</th><th>收货结果</th></tr></thead>
          <tbody>
            {dates.map((d) => [
              <tr key={d} className="is-group"><td colSpan={11}>▾ {d === TODAY ? '今天' : d === addDays(TODAY, 1) ? '明天' : md(d)} {weekday(d)} · {list.filter((a) => a.eta.startsWith(d)).length} 单</td></tr>,
              ...list.filter((a) => a.eta.startsWith(d)).map((a) => {
                const q = a.lines.reduce((n, l) => n + l.qty, 0)
                const rec = a.lines.reduce((n, l) => n + (l.received ?? 0), 0)
                const boxes = makeCartons(a, (s) => db.supply.find((r) => r.sup === a.sup && r.sp === s)).length
                const w = wh(a.dest)
                return (
                  <tr key={a.no} onClick={() => setSel(a.no)} className={cn('cursor-pointer', sel === a.no && 'is-sel')}>
                    <td className="num font-medium text-brand">{a.no}</td>
                    <td className="num text-tx2">{a.po}</td>
                    <td>{supName(a.sup)}</td>
                    <td className="max-w-48 truncate">{prod(a.lines[0].sp).name}</td>
                    <td><div className="max-w-36 truncate">{w.name.replace('（代工逻辑仓）', '')}</div><Tag tone={modeTone[w.mode]}>{w.mode}</Tag></td>
                    <td className="rt num">{qty(q)}<div className="text-xs text-tx3">{boxes} 箱</div></td>
                    <td className="num text-[12.5px]">{a.lines.map((l) => l.batch).join(' / ')}</td>
                    <td className="num">{mdhm(a.eta)}</td>
                    <td className="num text-xs">{a.noticeNo ?? <span className="text-warn">ERP 校验中</span>}</td>
                    <td><Status v={a.status} />{a.signoff && a.signoff !== '已核验' && <Tag tone="amber" className="ml-1">签收单{a.signoff}</Tag>}</td>
                    <td className="num text-[12.5px]">{a.status === '部分收货' ? <span className="text-warn">实收 {qty(rec)} · 缺 {qty(q - rec)}</span> : a.status === '零收取消' ? <span className="text-danger">零收 · 额度已释放</span> : a.status === '已收货' ? <span className="text-ok">实收 {qty(rec)}</span> : '—'}</td>
                  </tr>
                )
              }),
            ])}
          </tbody>
        </table>
        {list.length === 0 && <Empty />}
      </Panel>
    </WorkArea>
  )
}

function AsnDrawer({ asn, onClose }: { asn: ASN; onClose: () => void }) {
  const { db, sup, wh, prod, act } = useStore()
  const [photo, setPhoto] = useState(false)
  const cartons = makeCartons(asn, (s) => db.supply.find((r) => r.sup === asn.sup && r.sp === s))
  const appt = db.appointments.find((x) => x.asn === asn.no)
  const w = wh(asn.dest)
  const q = asn.lines.reduce((n, l) => n + l.qty, 0)
  return (
    <Drawer open onClose={onClose} width={460}
      head={<div><div className="flex items-center gap-2"><span className="num text-[16px] font-semibold">{asn.no}</span><Status v={asn.status} /></div><div className="mt-1 text-xs text-tx2">{sup(asn.sup).name} → {w.name}</div></div>}
      footer={asn.signoff === '待核验' ? <><span className="mr-auto text-xs text-tx3">核验后在 ERP 代工逻辑仓确认入库</span><Btn kind="primary" onClick={() => { act.verifySignoff(asn.no); toast.success('签收单已核验，ERP 代工逻辑仓已生成采购入库单'); onClose() }}>核验通过</Btn></> : undefined}>
      <Flow items={[
        { label: '发货单', sub: md(asn.created), state: 'done' },
        { label: '收货通知', sub: asn.noticeNo ? 'CGSHTZ' : '校验中', state: asn.noticeNo ? 'done' : 'doing' },
        { label: w.mode === '直送签收' ? '到厂签收' : '到仓', sub: md(asn.eta), state: ['已收货', '部分收货', '零收取消'].includes(asn.status) || asn.signoff === '待核验' ? 'done' : asn.status === '在途' ? 'doing' : 'todo' },
        { label: '入库回传', sub: asn.cgrk ? 'CGRK' : asn.status === '零收取消' ? '零收' : undefined, state: asn.cgrk ? 'done' : asn.status === '零收取消' ? 'warn' : 'todo' },
      ]} />
      {asn.status === '部分收货' && <div className="mt-3"><Callout tone="amber" title={`仓库实收 ${qty(asn.lines[0].received ?? 0)}，缺量 ${qty(q - (asn.lines[0].received ?? 0))}`}>按缺量入账，少收额度已回补到原订单可发数量。实收以 ERP 回传为准，不设超期自动收货。</Callout></div>}
      {asn.status === '零收取消' && <div className="mt-3"><Callout tone="red" title="零收取消">仓库最终确认实收为 0，ERP 已取消通知单，不生成零数量入库单，可发额度 {qty(q)} 全部释放。</Callout></div>}

      <SubTitle>送货信息</SubTitle>
      <KV cols={1} labelWidth={76} items={[
        ['送货方式', <><Tag tone={modeTone[w.mode]}>{w.mode}</Tag> <span className="text-xs text-tx3">{w.address}</span></>],
        ['预约 / ETA', appt ? <span className="num">{md(appt.date)} {appt.slot}{appt.dock ? ` · 月台 ${appt.dock}` : ''} · <Status v={appt.status} /></span> : <span className="num">{mdhm(asn.eta)}</span>],
        ['车辆', <span className="num">{asn.plate ?? '—'} · {asn.driver ?? '—'}</span>],
        ['通知单', <span className="num">{asn.noticeNo ?? 'ERP 校验可发数量中'}</span>],
        ['入库单', <span className="num">{asn.cgrk ?? '—'}</span>],
      ]} />

      {asn.signoff && (
        <>
          <SubTitle extra="半成品 / 主料直送代工厂">签收凭据</SubTitle>
          {asn.signoff === '待上传' ? <div className="rounded-md border border-dashed border-line p-3 text-center text-xs text-tx3"><Camera className="mx-auto mb-1 size-5" />司机到厂后用手机拍照上传签收单</div>
            : (
              <div className="flex gap-2">
                <button onClick={() => setPhoto(true)} className="grid h-20 w-28 place-items-center rounded-md bg-gradient-to-br from-[#e9edf3] to-[#d7dde6] text-xs text-tx2"><ImageIcon className="size-5" />签收单.jpg</button>
                <div className="text-xs leading-relaxed text-tx2">上传：{mdhm(asn.eta)} · 手机端<br />签收人：锐能 PACK 车间 · 王组长<br />签收数量：{qty(q)}{asn.signoff === '已核验' && <><br /><span className="text-ok">已核验</span></>}</div>
              </div>
            )}
        </>
      )}

      <SubTitle extra={`${cartons.length} 箱 · 总数 ${qty(q)}`}>外箱码明细</SubTitle>
      <table className="grid-table compact">
        <thead><tr><th>箱号</th><th>箱序</th><th className="rt">数量</th><th>批号</th><th className="rt">毛重</th></tr></thead>
        <tbody>
          {cartons.slice(0, 8).map((c) => <tr key={c.no}><td className="num text-[12px]">{c.no}</td><td className="num">{c.seq}</td><td className="rt num">{qty(c.qty)}{c.tail && <Tag className="ml-1">尾箱</Tag>}</td><td className="num">{c.batch}</td><td className="rt num">{c.kg}kg</td></tr>)}
          {cartons.length > 8 && <tr><td colSpan={5} className="text-center text-xs text-tx3">… 另有 {cartons.length - 8} 箱，箱内数量合计严格等于发货数量</td></tr>}
        </tbody>
      </table>
      <div className="mt-2 text-xs text-tx3">{codeName(asn.lines[0].sp, prod(asn.lines[0].sp).name)}</div>
      <Modal open={photo} onOpenChange={setPhoto} title="签收单" width={520}>
        <div className="grid h-72 place-items-center rounded-md bg-gradient-to-br from-[#eef1f5] to-[#dfe4eb] text-tx3"><div className="text-center"><ImageIcon className="mx-auto size-8" /><div className="mt-2 text-xs">签收单照片（演示）· {asn.no} · {qty(q)} PCS</div></div></div>
      </Modal>
    </Drawer>
  )
}

/* ================= 月台日历 ================= */
const SLOTS = ['08:00-10:00', '10:00-12:00', '13:30-15:30', '15:30-17:30']
const DOCKS = [1, 2, 3, 4]

export function DockPage() {
  const { db, act, supName } = useStore()
  const [sp] = useSearchParams()
  const [date, setDate] = useState(sp.get('date') ?? '2026-12-04')
  const [tab, setTab] = useState('dock')
  const [reject, setReject] = useState<Appointment | null>(null)
  const [reason, setReason] = useState('')
  const days = [0, 1, 2, 3].map((i) => addDays(TODAY, i))
  const sz = db.appointments.filter((a) => a.wh === 'WH-SZ01')
  const dayAppts = sz.filter((a) => a.date === date)
  const pending = sz.filter((a) => a.status === '待审核').sort((a, b) => (a.date + a.slot).localeCompare(b.date + b.slot))
  const freeDock = (a: Appointment) => DOCKS.find((d) => !sz.some((x) => x.date === a.date && x.slot === a.slot && x.dock === d && ['已批准', '已签到'].includes(x.status)))
  const used = dayAppts.filter((a) => a.dock && ['已批准', '已签到'].includes(a.status)).length
  const eta = db.appointments.filter((a) => a.wh === 'WH-DG01')
  const direct = db.asns.filter((a) => db.warehouses.find((w) => w.code === a.dest)?.mode === '直送签收')
  const approve = (a: Appointment) => {
    const d = freeDock(a)
    if (!d) return toast.error('该时段 4 个月台已满，请退回并建议供应商改约相邻时段')
    act.approveAppointment(a.id, d)
    toast.success(`已批准：${md(a.date)} ${a.slot} 月台 ${d}，供应商和司机会收到通知`)
  }
  return (
    <div className="p-4">
      <div className="mb-3 flex items-end gap-3">
        <div><h1 className="text-[18px] font-semibold">月台日历</h1><div className="mt-1 text-xs text-tx3">自营仓由仓管审批月台时段；三方仓只登记预计到达时间，不替代托管方排班；直送代工厂只管签收</div></div>
      </div>
      <Panel>
        <ViewTabs value={tab} onChange={setTab} items={[{ key: 'dock', label: '宝安主仓 · 月台预约', count: pending.length, hot: true }, { key: 'eta', label: '东莞菜鸟仓 · ETA 报备', count: eta.length }, { key: 'direct', label: '代工厂 · 直送签收', count: direct.filter((a) => a.signoff !== '已核验').length }]} />
        {tab === 'dock' && (
          <div className="grid grid-cols-[1fr_330px]">
            <div className="border-r border-line2 p-4">
              <div className="mb-3 flex items-center gap-2">
                {days.map((d) => {
                  const n = sz.filter((a) => a.date === d && a.dock && ['已批准', '已签到'].includes(a.status)).length
                  return (
                    <button key={d} onClick={() => setDate(d)} className={cn('rounded-md border px-3 py-1.5 text-left', date === d ? 'border-brand bg-brand-bg' : 'border-line hover:border-brand-line')}>
                      <div className={cn('text-[13px] font-medium', date === d && 'text-brand')}>{d === TODAY ? '今天' : md(d)} {weekday(d)}</div>
                      <div className="num text-[11px] text-tx3">已约 {n}/16</div>
                    </button>
                  )
                })}
                <div className="ml-auto text-xs text-tx3">4 个月台 × 4 个时段 · 每格 1 车（演示参数，OPEN-13）</div>
              </div>
              <div className="grid grid-cols-[96px_repeat(4,1fr)] overflow-hidden rounded-md border border-line">
                <div className="bg-head" />
                {DOCKS.map((d) => <div key={d} className="border-l border-line bg-head px-3 py-2 text-xs font-medium text-tx2">月台 {d}</div>)}
                {SLOTS.map((s) => [
                  <div key={s} className="num border-t border-line bg-head px-3 py-3 text-xs text-tx2">{s}</div>,
                  ...DOCKS.map((d) => {
                    const a = dayAppts.find((x) => x.slot === s && x.dock === d && ['已批准', '已签到'].includes(x.status))
                    const wait = dayAppts.filter((x) => x.slot === s && x.status === '待审核')
                    return (
                      <div key={s + d} className="min-h-[72px] border-l border-t border-line p-1.5">
                        {a ? (
                          <div className={cn('h-full rounded px-2 py-1.5 text-xs', a.status === '已签到' ? 'bg-gray-bg text-tx3' : 'bg-ok-bg text-[#155c36]')}>
                            <div className="font-semibold">{a.sup}</div>
                            <div className="num mt-0.5 opacity-80">{a.plate} · {a.boxes} 箱</div>
                            <div className="mt-0.5 opacity-70">{a.status}</div>
                          </div>
                        ) : d === 1 && wait.length ? (
                          <div className="grid h-full place-items-center rounded border border-dashed border-warn/60 bg-warn-bg text-xs text-warn">{wait.length} 个申请待排</div>
                        ) : <div className="grid h-full place-items-center text-[11px] text-[#c3c8d0]">空闲</div>}
                      </div>
                    )
                  }),
                ])}
              </div>
              <div className="mt-3 text-xs text-tx3">日占用 {used}/16。爽约与迟到规则见 OPEN-04；一张发货单只对应一次预约，不支持多张订单合并预约。</div>
            </div>
            <div className="p-4">
              <div className="mb-2 text-[13.5px] font-semibold">待审核申请 · {pending.length}</div>
              {pending.length === 0 && <Empty text="没有待审核的预约" />}
              {pending.map((a) => {
                const fd = freeDock(a)
                const asn = db.asns.find((x) => x.no === a.asn)
                return (
                  <div key={a.id} className={cn('mb-2 rounded-md border p-3', a.date === date ? 'border-brand-line' : 'border-line')}>
                    <div className="flex items-center gap-2"><b>{a.sup}</b><span className="num ml-auto text-xs text-tx3">{md(a.date)} {weekday(a.date)}</span></div>
                    <div className="num mt-1 text-[12.5px] text-tx2">{a.slot} · {a.boxes} 箱 · {a.plate}</div>
                    {asn && <div className="num mt-0.5 text-xs text-tx3">{asn.no} · {asn.po} · {supName(asn.sup)}</div>}
                    {a.note && <div className="mt-1 text-xs text-warn">{a.note}</div>}
                    <div className={cn('mt-1 text-xs', fd ? 'text-ok' : 'text-danger')}>{fd ? `月台 ${fd} 空闲，可直接批准` : '该时段已满'}</div>
                    <div className="mt-2 flex gap-2">
                      <Btn size="sm" kind="primary" disabled={!fd} onClick={() => approve(a)}>批准{fd ? ` · 月台 ${fd}` : ''}</Btn>
                      <Btn size="sm" onClick={() => { setReject(a); setReason('') }}>退回改约</Btn>
                      <Btn size="sm" kind="link" onClick={() => setDate(a.date)}>看当天</Btn>
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        )}
        {tab === 'eta' && (
          <table className="grid-table">
            <thead><tr><th>发货单</th><th>供应商</th><th>预计到达</th><th className="rt">箱数</th><th>车辆</th><th>说明</th></tr></thead>
            <tbody>{eta.map((a) => <tr key={a.id}><td className="num text-brand">{a.asn}</td><td>{a.sup}</td><td className="num">{md(a.date)} {a.slot}</td><td className="rt num">{a.boxes}</td><td className="num">{a.plate}</td><td className="text-tx3">{a.note}</td></tr>)}</tbody>
          </table>
        )}
        {tab === 'direct' && (
          <table className="grid-table">
            <thead><tr><th>发货单</th><th>供应商</th><th>代工厂</th><th>商品</th><th className="rt">数量</th><th>预计到厂</th><th>签收单</th><th /></tr></thead>
            <tbody>{direct.map((a) => (
              <tr key={a.no}>
                <td className="num text-brand">{a.no}</td><td>{supName(a.sup)}</td><td>{db.warehouses.find((w) => w.code === a.dest)!.name}</td>
                <td>{a.lines[0].sp}</td><td className="rt num">{qty(a.lines[0].qty)}</td><td className="num">{mdhm(a.eta)}</td>
                <td><Status v={a.signoff ?? '待上传'} /></td>
                <td><Link className="text-brand hover:underline" to={`/buyer/asn?focus=${a.no}`}>{a.signoff === '待核验' ? '去核验' : '查看'}</Link></td>
              </tr>
            ))}</tbody>
          </table>
        )}
      </Panel>
      <Modal open={!!reject} onOpenChange={(v) => !v && setReject(null)} title="退回预约" footer={<><Btn onClick={() => setReject(null)}>取消</Btn><Btn kind="danger" disabled={!reason} onClick={() => { act.rejectAppointment(reject!.id, reason); toast.success('已退回，供应商需重新预约'); setReject(null) }}>确认退回</Btn></>}>
        <Field label="退回原因" required><Textarea value={reason} onChange={(e) => setReason(e.target.value)} /></Field>
        <div className="mt-2 flex flex-wrap gap-1.5">{['该时段已满，建议改约 15:30-17:30', '当天盘点，请改约次日', '箱数超过单月台卸货能力，请分两车'].map((p) => <Chip key={p} label={p} onClick={() => setReason(p)} />)}</div>
      </Modal>
    </div>
  )
}

/* ================= 采购退货 ================= */
export function ReturnsPage() {
  const { db, supName, prod, wh } = useStore()
  return (
    <div className="p-4">
      <Panel>
        <div className="flex items-center gap-3 px-4 py-3">
          <h1 className="shrink-0 whitespace-nowrap text-[16px] font-semibold">采购退货</h1>
          <span className="min-w-0 truncate text-xs text-tx3">退货由 ERP 发起（CGTH → CTFHTZ → CTCK），同步到 SRM 供供应商确认和跟踪；退货不恢复原订单可发数量，需补货请新建订单</span>
        </div>
        <table className="grid-table">
          <thead><tr><th>退货单</th><th>原订单</th><th>供应商</th><th>商品</th><th className="rt">数量</th><th>原因</th><th>出库仓</th><th>单据链</th><th>退货物流</th><th>状态</th></tr></thead>
          <tbody>
            {db.returns.map((r) => (
              <tr key={r.no}>
                <td className="num font-medium">{r.no}<div className="text-xs text-tx3">{mdhm(r.created)}</div></td>
                <td className="num text-brand"><Link to={`/buyer/orders/${r.po}`}>{r.po}</Link></td>
                <td>{supName(r.sup)}</td>
                <td className="max-w-48 truncate">{prod(r.sp).name}</td>
                <td className="rt num">{qty(r.qty)}</td>
                <td className="max-w-56 truncate text-tx2">{r.reason}</td>
                <td>{wh(r.wh).name.replace('（代工逻辑仓）', '')}</td>
                <td className="num text-[11.5px] leading-relaxed text-tx2">{r.ctfhtz}<br />{r.ctck ?? <span className="text-tx3">CTCK 待出库</span>}</td>
                <td className="num text-[12.5px]">{r.logistics ?? '—'}</td>
                <td><Status v={r.status} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </Panel>
      <div className="mt-3 flex items-center gap-2 text-xs text-tx3"><Truck className="size-3.5" />退货出库单（CTCK）审核后自动进入当期对账，冲减应付金额。<MapPin className="ml-3 size-3.5" />供应商在门户或手机端确认退货并回填物流单号。</div>
    </div>
  )
}

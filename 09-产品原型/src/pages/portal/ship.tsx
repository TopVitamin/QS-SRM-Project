import { Camera, Printer } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router'
import { toast } from 'sonner'
import { Btn, Callout, Empty, Field, Input, KV, Modal, Panel, Section, Status, Steps, Tag, ViewTabs } from '@/components/kit'
import { usePortalSup } from '@/layouts/shell'
import { makeCartons } from '@/lib/carton'
import { addDays, md, mdhm, qty, weekday } from '@/lib/format'
import { cn } from '@/lib/utils'
import { NOW, TODAY } from '@/store/seed'
import { daysBetween, schedDate, schedRemaining, useStore } from '@/store/store'
import type { ASN, Appointment } from '@/store/types'

/* ================= 待发货池 ================= */
export function PortalShipPage() {
  const { db, prod, wh } = useStore()
  const { sup } = usePortalSup()
  const nav = useNavigate()
  const [checked, setChecked] = useState<Set<string>>(new Set())
  const pool = db.pos.filter((p) => p.sup === sup && p.status === '履约中' && p.erp === '已同步').flatMap((p) => p.lines.flatMap((l) => l.schedules.filter((s) => schedRemaining(s) > 0).map((s) => ({ p, l, s, key: `${p.no}:${l.no}:${s.no}` })))).sort((a, b) => schedDate(a.s).localeCompare(schedDate(b.s)))
  const blocked = db.pos.filter((p) => p.sup === sup && (p.status === '变更待确认' || p.erp === '同步失败' || (p.status === '待确认' && p.lines.some((l) => l.response === '已接受'))))
  const sel = pool.filter((r) => checked.has(r.key))
  const poSet = new Set(sel.map((r) => r.p.no))
  const go = () => nav(`/portal/ship/new?keys=${sel.map((r) => r.key).join(',')}`)
  return (
    <div className="p-4">
      <Panel>
        <div className="flex items-center gap-3 px-4 py-3">
          <h1 className="shrink-0 whitespace-nowrap text-[16px] font-semibold">待发货</h1>
          <span className="min-w-0 truncate text-xs text-tx3">只列出已确认且强盛 ERP 已生成订单的计划行；剩余可发 = ERP 剩余可下推数量 − 已提交未转通知的在途数量，不允许超发</span>
        </div>
        {blocked.length > 0 && <div className="mx-4 mb-3"><Callout tone="blue" title={`${blocked.length} 张订单暂时不能发货`}>{blocked.map((p) => `${p.no}（${p.status === '变更待确认' ? '变更待你确认' : p.erp === '同步失败' ? '强盛 ERP 同步中' : '部分行待强盛确认'}）`).join('、')}</Callout></div>}
        <table className="grid-table">
          <thead><tr><th style={{ width: 36 }} /><th>订单 · 计划行</th><th>商品 / 贵司料号</th><th>交期</th><th className="rt">计划数量</th><th className="rt">已发</th><th className="rt">剩余可发</th><th>送货地</th><th>箱规</th></tr></thead>
          <tbody>{pool.map((r) => {
            const d = daysBetween(TODAY, schedDate(r.s))
            const rel = db.supply.find((x) => x.sup === sup && x.sp === r.l.sp)
            return (
              <tr key={r.key} className={cn('cursor-pointer', checked.has(r.key) && 'is-sel')} onClick={() => setChecked((s) => { const n = new Set(s); if (n.has(r.key)) n.delete(r.key); else n.add(r.key); return n })}>
                <td><input type="checkbox" readOnly checked={checked.has(r.key)} /></td>
                <td className="num font-medium text-brand">{r.p.no} · {r.s.no}</td>
                <td><div className="max-w-64 truncate">{prod(r.l.sp).name}</div><div className="num text-xs text-tx3">{r.l.sp} · {rel?.supPart}</div></td>
                <td><span className="num">{md(schedDate(r.s))}</span> <Tag tone={d < 0 ? 'red' : d <= 3 ? 'amber' : 'gray'}>{d < 0 ? `逾期 ${-d} 天` : `${d} 天后`}</Tag></td>
                <td className="rt num">{qty(r.s.promiseQty ?? r.s.needQty)}</td>
                <td className="rt num text-tx2">{qty(r.s.shipped)}</td>
                <td className="rt num font-semibold">{qty(schedRemaining(r.s))}</td>
                <td><div>{wh(r.p.dest).name.replace('（代工逻辑仓）', '')}</div><Tag tone={wh(r.p.dest).mode === '月台预约' ? 'blue' : wh(r.p.dest).mode === 'ETA报备' ? 'purple' : 'amber'}>{wh(r.p.dest).mode}</Tag></td>
                <td className="num text-[12.5px] text-tx2">{rel ? `${rel.boxQty}/箱 · ${rel.boxKg}kg` : '—'}</td>
              </tr>
            )
          })}</tbody>
        </table>
        {pool.length === 0 && <Empty text="没有可发货的计划行" />}
        {sel.length > 0 && (
          <div className="sticky bottom-3 mx-4 my-3 flex h-12 items-center gap-2 rounded-lg border border-brand-line bg-white px-4 shadow-[0_8px_24px_rgba(31,95,214,.12)]">
            <span>已选 <b className="text-brand">{sel.length}</b> 个计划行</span>
            {poSet.size > 1 ? <span className="text-xs text-danger">来自 {poSet.size} 张订单。一张发货单只能对应一张订单和一次预约，请按订单分别创建</span> : <span className="text-xs text-tx3">{[...poSet][0]}</span>}
            <Btn kind="primary" className="ml-auto" disabled={poSet.size !== 1} onClick={go}>创建发货单</Btn>
          </div>
        )}
      </Panel>
    </div>
  )
}

/* ================= 发货向导 ================= */
const SLOTS = ['08:00-10:00', '10:00-12:00', '13:30-15:30', '15:30-17:30']

export function PortalShipNewPage() {
  const { db, prod, wh, act, sup: getSup } = useStore()
  const { sup } = usePortalSup()
  const nav = useNavigate()
  const [sp] = useSearchParams()
  const keys = (sp.get('keys') ?? '').split(',').filter(Boolean)
  const items = keys.map((k) => { const [no, ln, sn] = k.split(':'); const p = db.pos.find((x) => x.no === no)!; const l = p?.lines.find((x) => String(x.no) === ln); const s = l?.schedules.find((x) => x.no === sn); return { p, l: l!, s: s! } }).filter((x) => x.p && x.s)
  const po = items[0]?.p
  const [step, setStep] = useState(0)
  const [form, setForm] = useState(() => Object.fromEntries(items.map((i) => [i.s.no, { qty: String(schedRemaining(i.s)), batch: `${getSup(sup).short.slice(0, 1) === '强' ? 'QJ' : 'SP'}${TODAY.slice(2, 4)}${TODAY.slice(5, 7)}02A` }])))
  const [date, setDate] = useState(addDays(TODAY, 2))
  const [slot, setSlot] = useState('')
  const [eta, setEta] = useState(`${addDays(TODAY, 1)}T14:00`)
  const [plate, setPlate] = useState('粤S·')
  const [driver, setDriver] = useState(getSup(sup).contacts.find((c) => c.role === '发货')?.name ?? '')
  const [labelOpen, setLabelOpen] = useState(false)
  const no = useMemo(() => `ASN-2412-${String(30 + db.asns.length).padStart(4, '0')}`, [db.asns.length])
  if (!po) return <Empty text="请先在「待发货」中选择计划行" />
  const w = wh(po.dest)
  const errs = items.map((i) => { const q = Number(form[i.s.no].qty); return !q ? '请填写数量' : q > schedRemaining(i.s) ? `超过剩余可发 ${qty(schedRemaining(i.s))}，不允许超发` : !form[i.s.no].batch ? '请填写出厂批号' : '' })
  const asnDraft: Pick<ASN, 'no' | 'sup' | 'lines'> = { no, sup, lines: items.map((i) => ({ line: i.l.no, sched: i.s.no, sp: i.l.sp, qty: Number(form[i.s.no].qty), batch: form[i.s.no].batch })) }
  const relOf = (s: string) => db.supply.find((r) => r.sup === sup && r.sp === s)
  const cartons = makeCartons(asnDraft, relOf)
  const total = asnDraft.lines.reduce((a, l) => a + l.qty, 0)
  const capacity = (d: string, s: string) => 4 - db.appointments.filter((a) => a.wh === 'WH-SZ01' && a.date === d && a.slot === s && ['已批准', '已签到', '待审核'].includes(a.status)).length
  const step2ok = w.mode === '月台预约' ? !!slot && plate.length > 4 : w.mode === 'ETA报备' ? !!eta : true
  const submit = () => {
    const asn: ASN = { no, po: po.no, sup, dest: po.dest, status: '待转通知', created: NOW, shipDate: w.mode === '月台预约' ? date : eta.slice(0, 10), eta: w.mode === '月台预约' ? `${date} ${slot.slice(0, 5)}` : eta.replace('T', ' '), plate, driver, lines: asnDraft.lines, signoff: w.mode === '直送签收' ? '待上传' : undefined }
    const appt: Appointment | undefined = w.mode === '月台预约' ? { id: `AP-${Date.now() % 100000}`, asn: no, sup: getSup(sup).short, wh: po.dest, date, slot, status: '待审核', plate, boxes: cartons.length } : w.mode === 'ETA报备' ? { id: `AP-${Date.now() % 100000}`, asn: no, sup: getSup(sup).short, wh: po.dest, date: eta.slice(0, 10), slot: `${eta.slice(11, 16)} 预计到达`, status: '已批准', plate, boxes: cartons.length, note: 'ETA 报备' } : undefined
    act.createASN(asn, appt)
    toast.success(w.mode === '月台预约' ? '发货单已提交，月台预约等待宝安主仓审核' : '发货单已提交，强盛 ERP 正在生成收货通知')
    nav('/portal/asn')
  }
  return (
    <div className="mx-auto max-w-[1180px] p-4">
      <div className="mb-3 flex items-end gap-3">
        <div><h1 className="text-[18px] font-semibold">创建发货单 <span className="num text-tx3">{no}</span></h1><div className="mt-1 text-xs text-tx3">{po.no} · 送 {w.name}（{w.mode}）· 一张发货单对应一张订单和一次送货</div></div>
        <Btn className="ml-auto" onClick={() => nav('/portal/ship')}>取消</Btn>
      </div>
      <Panel className="mb-3 px-6 py-4"><Steps current={step} items={['发货数量与批号', '装箱与外箱码', w.mode === '月台预约' ? '预约月台' : w.mode === 'ETA报备' ? '报备到达时间' : '直送安排', '核对提交']} /></Panel>

      {step === 0 && (
        <Section title="填写本次发货数量和出厂批号" extra={<span className="text-xs text-tx3">批号会印在外箱码上，并原样传给强盛 ERP 和仓库</span>} bodyClass="p-0">
          <table className="grid-table">
            <thead><tr><th>计划行</th><th>商品</th><th>交期</th><th className="rt">剩余可发</th><th style={{ width: 150 }}>本次发货</th><th style={{ width: 180 }}>出厂批号</th><th>校验</th></tr></thead>
            <tbody>{items.map((i, k) => (
              <tr key={i.s.no}>
                <td className="num font-medium">{i.s.no}</td><td>{prod(i.l.sp).name}</td><td className="num">{md(schedDate(i.s))}</td><td className="rt num font-semibold">{qty(schedRemaining(i.s))}</td>
                <td><Input type="number" className="h-7" value={form[i.s.no].qty} onChange={(e) => setForm((f) => ({ ...f, [i.s.no]: { ...f[i.s.no], qty: e.target.value } }))} /></td>
                <td><Input className="num h-7" value={form[i.s.no].batch} onChange={(e) => setForm((f) => ({ ...f, [i.s.no]: { ...f[i.s.no], batch: e.target.value } }))} /></td>
                <td className="text-xs">{errs[k] ? <span className="text-danger">{errs[k]}</span> : <span className="text-ok">✓</span>}</td>
              </tr>
            ))}</tbody>
          </table>
          <div className="flex justify-end border-t border-line2 px-4 py-3"><Btn kind="primary" disabled={errs.some(Boolean)} onClick={() => setStep(1)}>下一步：装箱</Btn></div>
        </Section>
      )}

      {step === 1 && (
        <div className="grid grid-cols-[1fr_320px] gap-3">
          <Section title={`系统已按箱规装箱：${cartons.length} 箱`} extra={<Tag tone="green">箱内数量合计 {qty(cartons.reduce((a, c) => a + c.qty, 0))} = 发货数量 {qty(total)}</Tag>} bodyClass="p-0">
            <div className="scroll-thin max-h-[440px] overflow-auto">
              <table className="grid-table compact">
                <thead><tr><th>外箱码</th><th>箱序</th><th>商品</th><th className="rt">数量</th><th>批号</th><th className="rt">毛重</th></tr></thead>
                <tbody>{cartons.map((c) => <tr key={c.no}><td className="num text-[12px]">{c.no}</td><td className="num">{c.seq}</td><td className="num">{c.sp}</td><td className="rt num">{qty(c.qty)}{c.tail && <Tag tone="amber" className="ml-1">尾箱</Tag>}</td><td className="num">{c.batch}</td><td className="rt num">{c.kg}kg</td></tr>)}</tbody>
              </table>
            </div>
          </Section>
          <div className="space-y-3">
            <Section title="装箱规则">
              {asnDraft.lines.map((l) => { const r = relOf(l.sp)!; const full = Math.floor(l.qty / r.boxQty); const tail = l.qty - full * r.boxQty; return (
                <div key={l.sched} className="mb-2 text-[12.5px]"><div className="font-medium">{l.sched} · {qty(l.qty)}</div><div className="text-tx2">箱规 {r.boxQty}/箱 · {r.boxSize}cm → 整箱 {full}{tail ? ` + 尾箱 1（${tail}）` : ''}</div></div>
              ) })}
              <div className="text-xs text-tx3">箱规来自供货关系，如需调整请联系强盛采购。外箱码带贵司编码前缀，全局唯一；破损重打会作废旧码。</div>
            </Section>
            {prod(asnDraft.lines[0].sp).lithium && <Callout tone="amber" title="锂电产品">外箱需加贴 9 类危险品标识，并随货附 UN38.3 与 MSDS 复印件。</Callout>}
            <div className="flex gap-2"><Btn onClick={() => setStep(0)}>上一步</Btn><Btn className="flex-1" icon={<Printer className="size-3.5" />} onClick={() => setLabelOpen(true)}>预览标签</Btn><Btn kind="primary" onClick={() => setStep(2)}>下一步</Btn></div>
          </div>
        </div>
      )}

      {step === 2 && (
        <Section title={w.mode === '月台预约' ? `预约 ${w.name} 月台` : w.mode === 'ETA报备' ? `报备到达 ${w.name} 的时间` : `直送 ${w.name}`}>
          {w.mode === '月台预约' && (
            <>
              <div className="mb-3 flex gap-2">{[1, 2, 3, 4].map((i) => addDays(TODAY, i)).map((d) => <button key={d} onClick={() => { setDate(d); setSlot('') }} className={cn('rounded-md border px-3 py-1.5 text-[13px]', date === d ? 'border-brand bg-brand-bg font-medium text-brand' : 'border-line')}>{md(d)} {weekday(d)}</button>)}</div>
              <div className="grid grid-cols-4 gap-2">
                {SLOTS.map((s) => { const c = capacity(date, s); return (
                  <button key={s} disabled={c <= 0} onClick={() => setSlot(s)} className={cn('rounded-md border p-3 text-left disabled:cursor-not-allowed disabled:bg-gray-bg disabled:opacity-60', slot === s ? 'border-brand bg-brand-bg ring-2 ring-brand/15' : 'border-line hover:border-brand-line')}>
                    <div className="num text-[14px] font-semibold">{s}</div>
                    <div className={cn('mt-1 text-xs', c <= 0 ? 'text-danger' : c === 1 ? 'text-warn' : 'text-ok')}>{c <= 0 ? '已约满' : `剩余 ${c} 个月台`}</div>
                  </button>
                ) })}
              </div>
              <div className="mt-2 text-xs text-tx3">预约提交后由宝安主仓审核；请按时到达，爽约需在时段开始前申请改约。</div>
            </>
          )}
          {w.mode === 'ETA报备' && <div className="max-w-xs"><Field label="预计到达时间" required hint="三方仓自行排班，SRM 只登记 ETA"><Input type="datetime-local" value={eta} onChange={(e) => setEta(e.target.value)} /></Field></div>}
          {w.mode === '直送签收' && <Callout tone="amber" icon={<Camera className="size-4" />} title="到厂后请上传签收单">司机送达后用手机端「发货」拍照上传代工厂签收单，强盛采购核验后在 ERP 代工逻辑仓确认入库。</Callout>}
          <div className="mt-4 grid max-w-xl grid-cols-2 gap-3">
            <Field label="车牌号" required={w.mode === '月台预约'}><Input value={plate} onChange={(e) => setPlate(e.target.value)} /></Field>
            <Field label="司机 / 联系人"><Input value={driver} onChange={(e) => setDriver(e.target.value)} /></Field>
          </div>
          <div className="mt-4 flex gap-2"><Btn onClick={() => setStep(1)}>上一步</Btn><Btn kind="primary" disabled={!step2ok} onClick={() => setStep(3)}>下一步</Btn></div>
        </Section>
      )}

      {step === 3 && (
        <div className="grid grid-cols-[1fr_360px] gap-3">
          <Section title="核对发货信息">
            <KV cols={2} items={[
              ['发货单', <span className="num">{no}</span>], ['采购订单', <span className="num">{po.no}</span>],
              ['送货地', `${w.name}（${w.mode}）`], ['到达', w.mode === '月台预约' ? `${md(date)} ${weekday(date)} ${slot}（待审核）` : w.mode === 'ETA报备' ? eta.replace('T', ' ') : '到厂后上传签收单'],
              ['发货数量', <b className="num">{qty(total)}</b>], ['箱数', `${cartons.length} 箱`],
              ['车辆', `${plate} · ${driver}`], ['批号', asnDraft.lines.map((l) => l.batch).join(' / ')],
            ]} />
            <div className="mt-4 text-xs leading-relaxed text-tx3">提交后：强盛 ERP 校验可发数量并生成收货通知单，箱码明细随通知单下发仓库扫码收货。发货单只是发运预告，仓库实收以 ERP 回传为准。</div>
            <div className="mt-4 flex gap-2"><Btn onClick={() => setStep(2)}>上一步</Btn><Btn icon={<Printer className="size-3.5" />} onClick={() => setLabelOpen(true)}>打印 {cartons.length} 张标签</Btn><Btn kind="primary" className="ml-auto" onClick={submit}>提交发货单</Btn></div>
          </Section>
          <Label c={cartons[0]} po={po.no} dest={w.name} name={prod(cartons[0].sp).name} sup={getSup(sup).short} />
        </div>
      )}
      <Modal open={labelOpen} onOpenChange={setLabelOpen} title={`外箱码标签预览 · 100×70mm · 共 ${cartons.length} 张`} width={760} footer={<><Btn onClick={() => setLabelOpen(false)}>关闭</Btn><Btn kind="primary" icon={<Printer className="size-3.5" />} onClick={() => { toast.success('已发送到热敏打印机（演示）'); setLabelOpen(false) }}>打印</Btn></>}>
        <div className="grid grid-cols-2 gap-3">{cartons.slice(0, 4).map((c) => <Label key={c.no} c={c} po={po.no} dest={w.name} name={prod(c.sp).name} sup={getSup(sup).short} />)}</div>
        {cartons.length > 4 && <div className="mt-2 text-center text-xs text-tx3">… 共 {cartons.length} 张</div>}
      </Modal>
    </div>
  )
}

function Label({ c, po, dest, name, sup }: { c: ReturnType<typeof makeCartons>[number]; po: string; dest: string; name: string; sup: string }) {
  return (
    <div className="rounded-md border-2 border-tx bg-white p-3 font-mono text-[11px] leading-snug text-tx">
      <div className="flex items-center justify-between border-b border-tx pb-1"><b className="font-sans text-[13px]">强盛科技 · 通用外箱码</b><span>{c.seq}</span></div>
      <div className="my-2 h-12 w-full" style={{ background: 'repeating-linear-gradient(90deg,#1f2329 0 2px,transparent 2px 3px,#1f2329 3px 4px,transparent 4px 7px,#1f2329 7px 10px,transparent 10px 11px)' }} aria-label="条码" />
      <div className="text-center text-[12px] font-bold tracking-wider">{c.no}</div>
      <div className="mt-1.5 grid grid-cols-2 gap-x-2 border-t border-tx pt-1.5">
        <span>PO：{po}</span><span>行：{c.line}</span>
        <span>SKU：{c.sp}</span><span>数量：{c.qty}</span>
        <span>批号：{c.batch}</span><span>毛重：{c.kg}kg</span>
      </div>
      <div className="mt-1 truncate font-sans">{name}</div>
      <div className="truncate font-sans text-tx2">{sup} → {dest}</div>
    </div>
  )
}

/* ================= 发货单 ================= */
export function PortalAsnPage() {
  const { db, wh, act, prod } = useStore()
  const { sup } = usePortalSup()
  const [view, setView] = useState('all')
  const mine = db.asns.filter((a) => a.sup === sup)
  const list = mine.filter((a) => view === 'all' || (view === 'active' ? ['待转通知', '已生成通知', '在途'].includes(a.status) : view === 'sign' ? a.signoff === '待上传' : ['部分收货', '零收取消', '已收货'].includes(a.status)))
  return (
    <div className="p-4">
      <Panel>
        <div className="flex items-center gap-3 px-4 pt-3"><h1 className="text-[16px] font-semibold">发货单</h1><span className="text-xs text-tx3">发出后不能自行删除；在强盛生成收货通知前可申请撤回</span><Link to="/portal/ship" className="ml-auto"><Btn kind="primary">＋ 去发货</Btn></Link></div>
        <ViewTabs className="mt-1" value={view} onChange={setView} items={[{ key: 'all', label: '全部', count: mine.length }, { key: 'active', label: '在途', count: mine.filter((a) => ['待转通知', '已生成通知', '在途'].includes(a.status)).length }, { key: 'sign', label: '待上传签收单', count: mine.filter((a) => a.signoff === '待上传').length, hot: true }, { key: 'done', label: '已收货 / 差异', count: mine.filter((a) => ['部分收货', '零收取消', '已收货'].includes(a.status)).length }]} />
        <table className="grid-table">
          <thead><tr><th>发货单</th><th>订单</th><th>商品</th><th className="rt">数量</th><th>批号</th><th>送货地</th><th>到达 / 预约</th><th>状态</th><th>强盛收货结果</th><th>操作</th></tr></thead>
          <tbody>{list.map((a) => {
            const ap = db.appointments.find((x) => x.asn === a.no)
            const q = a.lines.reduce((n, l) => n + l.qty, 0)
            const rec = a.lines.reduce((n, l) => n + (l.received ?? 0), 0)
            return (
              <tr key={a.no}>
                <td className="num font-medium">{a.no}</td><td className="num text-brand"><Link to={`/portal/orders/${a.po}`}>{a.po}</Link></td>
                <td className="max-w-48 truncate">{prod(a.lines[0].sp).name}</td><td className="rt num">{qty(q)}</td><td className="num">{a.lines.map((l) => l.batch).join('/')}</td>
                <td>{wh(a.dest).name.replace('（代工逻辑仓）', '')}</td>
                <td className="num text-[12.5px]">{ap && ap.wh === 'WH-SZ01' ? <>{md(ap.date)} {ap.slot}<div><Status v={ap.status} />{ap.dock && <span className="ml-1 text-xs">月台 {ap.dock}</span>}</div></> : mdhm(a.eta)}</td>
                <td><Status v={a.status} /></td>
                <td className="text-[12.5px]">{a.status === '部分收货' ? <span className="text-warn">实收 {qty(rec)}，缺 {qty(q - rec)}（额度已回补，可补发）</span> : a.status === '零收取消' ? <span className="text-danger">零收取消，额度已释放</span> : a.status === '已收货' ? <span className="text-ok">实收 {qty(rec)}</span> : '—'}</td>
                <td className="whitespace-nowrap">
                  <Btn kind="link" onClick={() => toast.success('已重新打印标签（演示）')}>打印标签</Btn>
                  {a.signoff === '待上传' && <Btn kind="link" className="ml-3" onClick={() => { act.uploadSignoff(a.no); toast.success('签收单已上传，等待强盛核验') }}>上传签收单</Btn>}
                  {['待转通知'].includes(a.status) && <Btn kind="link" className="ml-3" onClick={() => { act.withdrawASN(a.no); toast.success('已申请撤回') }}>申请撤回</Btn>}
                </td>
              </tr>
            )
          })}</tbody>
        </table>
        {list.length === 0 && <Empty />}
      </Panel>
    </div>
  )
}

/* ================= 采购退货 ================= */
export function PortalReturnsPage() {
  const { db, prod, wh, act } = useStore()
  const { sup } = usePortalSup()
  const [cur, setCur] = useState<string | null>(null)
  const [lg, setLg] = useState('自提')
  const mine = db.returns.filter((r) => r.sup === sup)
  return (
    <div className="p-4">
      <Panel>
        <div className="flex items-center gap-3 px-4 py-3"><h1 className="text-[16px] font-semibold">采购退货</h1><span className="text-xs text-tx3">强盛发起的退货，请确认知悉并安排取回；退货金额会在当期对账中冲减</span></div>
        <table className="grid-table">
          <thead><tr><th>退货单</th><th>原订单</th><th>商品</th><th className="rt">数量</th><th>原因</th><th>取货地点</th><th>退货物流</th><th>状态</th><th /></tr></thead>
          <tbody>{mine.map((r) => (
            <tr key={r.no}>
              <td className="num">{r.no}</td><td className="num">{r.po}</td><td className="max-w-48 truncate">{prod(r.sp).name}</td><td className="rt num">{qty(r.qty)}</td><td className="max-w-60 truncate text-tx2">{r.reason}</td>
              <td>{wh(r.wh).name.replace('（代工逻辑仓）', '')}</td><td className="num">{r.logistics ?? '—'}</td><td><Status v={r.status} /></td>
              <td>{r.status === '待供应商确认' && <Btn size="sm" kind="primary" onClick={() => setCur(r.no)}>确认退货</Btn>}</td>
            </tr>
          ))}</tbody>
        </table>
        {mine.length === 0 && <Empty text="没有退货单" />}
      </Panel>
      <Modal open={!!cur} onOpenChange={(v) => !v && setCur(null)} title="确认退货" footer={<><Btn onClick={() => setCur(null)}>取消</Btn><Btn kind="primary" onClick={() => { act.confirmReturn(cur!, lg); toast.success('已确认，强盛仓库将按约定出库'); setCur(null) }}>确认</Btn></>}>
        <Field label="取回方式 / 物流单号" required hint="自提请填写车牌，快递请填写单号"><Input value={lg} onChange={(e) => setLg(e.target.value)} /></Field>
      </Modal>
    </div>
  )
}

import { Camera, ChevronLeft, ChevronRight, ClipboardList, Inbox, MessageCircle, Truck, Wallet } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { Link, NavLink, Outlet, useLocation, useNavigate, useParams } from 'react-router'
import { toast } from 'sonner'
import { Btn, Chip, Input, Modal, Select, Tag, Textarea } from '@/components/kit'
import { EndSwitcher, usePortalSup } from '@/layouts/shell'
import { md, mdhm, money, qty } from '@/lib/format'
import { cn } from '@/lib/utils'
import { TODAY } from '@/store/seed'
import { type LineResponse, daysBetween, poAmount, schedDate, schedRemaining, schedTarget, statementTotals, supplierTasks, timeoutInfo, useStore } from '@/store/store'
import { RiskModal, supStatus } from '../portal/orders'

const toH5 = (link: string) => link.replace('/portal/orders/', '/h5/orders/').replace(/^\/portal\/(ship|asn|returns)$/, '/h5/ship').replace(/^\/portal\/statements.*/, '/h5/pay').replace(/^\/portal\/company$/, '/h5')

export function H5Layout() {
  const { db, sup: getSup } = useStore()
  const { sup, setSup } = usePortalSup()
  const loc = useLocation()
  const s = getSup(sup)
  const pending = db.pos.find((p) => p.sup === sup && supStatus(p) === '待接单')
  const chg = db.pos.find((p) => p.sup === sup && p.status === '变更待确认')
  return (
    <div className="flex h-full items-center justify-center gap-10 bg-[#e9ecf1] p-6">
      <div className="w-[320px]">
        <div className="text-[20px] font-semibold">供应商手机端</div>
        <div className="mt-2 text-[13px] leading-relaxed text-tx2">给不在电脑旁的业务员、仓管和司机用：接单、回交期、确认变更、拍签收单、看对账和回款。不需要装 App，从微信服务号消息点开即可，权限与电脑端完全一致。</div>
        <div className="mt-4 flex items-center gap-2"><span className="text-xs text-tx3">当前企业</span><Select value={sup} onChange={(e) => setSup(e.target.value)} className="w-48" options={db.suppliers.filter((x) => x.portal === '已开通').map((x) => ({ v: x.code, l: `${x.code} ${x.short}` }))} /></div>
        <div className="mt-5 text-xs font-medium text-tx3">微信服务号「强盛供应商」</div>
        <div className="mt-2 space-y-2">
          {pending && <WxMsg title="新订单待确认" lines={[`订单号：${pending.no}`, `金额：${money(poAmount(pending), 0)}`, '请在 24 小时内回复']} to={`/h5/orders/${pending.no}`} />}
          {chg && <WxMsg title="订单变更待确认" lines={[`订单号：${chg.no}`, `${chg.change?.field}：${chg.change?.from} → ${chg.change?.to}`]} to={`/h5/orders/${chg.no}`} />}
          <WxMsg title="对账单待确认" lines={['账期：2026-11', '请核对后确认或提出异议']} to="/h5/pay" />
        </div>
        <div className="mt-6"><EndSwitcher end="h5" /></div>
      </div>
      <div className="relative flex h-[820px] w-[390px] flex-col overflow-hidden rounded-[36px] border-[10px] border-[#1f2329] bg-[#f4f5f7] shadow-2xl">
        <div className="flex h-11 shrink-0 items-center justify-center bg-white text-[15px] font-semibold">
          {loc.pathname.split('/').length > 3 && <button onClick={() => history.back()} className="absolute left-3 text-tx2"><ChevronLeft className="size-5" /></button>}
          强盛供应商 · {s.short}
        </div>
        <div className="scroll-thin flex-1 overflow-y-auto"><Outlet /></div>
        <nav className="grid h-14 shrink-0 grid-cols-4 border-t border-line bg-white">
          {[{ to: '/h5', l: '待办', i: Inbox, end: true }, { to: '/h5/orders', l: '订单', i: ClipboardList }, { to: '/h5/ship', l: '发货', i: Truck }, { to: '/h5/pay', l: '回款', i: Wallet }].map((t) => (
            <NavLink key={t.to} to={t.to} end={t.end} className={({ isActive }) => cn('flex flex-col items-center justify-center gap-0.5 text-[11px]', isActive ? 'text-[#0f7a6c]' : 'text-tx3')}>
              <t.i className="size-5" />{t.l}
            </NavLink>
          ))}
        </nav>
      </div>
    </div>
  )
}

function WxMsg({ title, lines, to }: { title: string; lines: string[]; to: string }) {
  return (
    <Link to={to} className="block rounded-lg bg-white p-3 shadow-sm hover:ring-2 hover:ring-[#0f7a6c]/30">
      <div className="flex items-center gap-1.5 text-[13px] font-semibold"><MessageCircle className="size-4 text-[#07c160]" />{title}</div>
      {lines.map((l) => <div key={l} className="mt-0.5 text-xs text-tx2">{l}</div>)}
      <div className="mt-1.5 flex items-center border-t border-line2 pt-1.5 text-xs text-tx3">点击查看详情<ChevronRight className="ml-auto size-3.5" /></div>
    </Link>
  )
}

const Card = ({ children, className, onClick }: { children: ReactNode; className?: string; onClick?: () => void }) => <div onClick={onClick} className={cn('mx-3 mb-2.5 rounded-xl bg-white p-3.5', onClick && 'cursor-pointer active:bg-gray-bg', className)}>{children}</div>

export function H5TodoPage() {
  const { db, sup: getSup } = useStore()
  const { sup } = usePortalSup()
  const nav = useNavigate()
  const tasks = supplierTasks(db, sup)
  const c = getSup(sup).contacts[0]
  return (
    <div className="pb-3 pt-3">
      <div className="px-4 pb-3"><div className="text-[17px] font-semibold">您好，{c.name}</div><div className="text-xs text-tx3">{md(TODAY)} · {tasks.filter((t) => t.level === '紧急').length} 件紧急 · 共 {tasks.length} 件待办</div></div>
      {tasks.map((t) => (
        <Card key={t.id} onClick={() => nav(toH5(t.link))}>
          <div className="flex items-center gap-2"><Tag tone={t.level === '紧急' ? 'red' : t.level === '今天' ? 'blue' : 'gray'}>{t.kind}</Tag><span className="num ml-auto text-[11px] text-tx3">{t.at.length > 10 ? mdhm(t.at) : md(t.at)}</span></div>
          <div className="mt-1.5 text-[14px] font-medium">{t.title}</div>
          <div className="num mt-0.5 text-xs text-tx3">{t.desc}</div>
        </Card>
      ))}
      {tasks.length === 0 && <div className="py-20 text-center text-tx3">没有待办</div>}
    </div>
  )
}

export function H5OrdersPage() {
  const { db, prod } = useStore()
  const { sup } = usePortalSup()
  const nav = useNavigate()
  const [f, setF] = useState<'todo' | 'doing' | 'all'>('todo')
  const mine = db.pos.filter((p) => p.sup === sup && !['草稿', '待审核', '待发布'].includes(p.status)).filter((p) => f === 'all' || (f === 'todo' ? ['待接单', '变更待确认'].includes(supStatus(p)) : ['已确认', '待强盛确认'].includes(supStatus(p))))
  return (
    <div className="pb-3">
      <div className="sticky top-0 z-10 flex gap-2 bg-[#f4f5f7] px-3 py-2.5">{([['todo', '待我处理'], ['doing', '进行中'], ['all', '全部']] as const).map(([k, l]) => <Chip key={k} label={l} active={f === k} onClick={() => setF(k)} />)}</div>
      {mine.map((p) => {
        const st = supStatus(p)
        const to = timeoutInfo(p)
        return (
          <Card key={p.no} onClick={() => nav(`/h5/orders/${p.no}`)}>
            <div className="flex items-center"><span className="num font-semibold">{p.no}</span><Tag tone={st === '待接单' ? 'red' : st === '变更待确认' ? 'purple' : st === '已确认' ? 'green' : 'amber'} className="ml-auto">{st}</Tag></div>
            {p.lines.slice(0, 2).map((l) => <div key={l.no} className="mt-1.5 flex text-[12.5px] text-tx2"><span className="truncate">{prod(l.sp).name}</span><span className="num ml-auto pl-2">{qty(l.qty)}</span></div>)}
            {p.lines.length > 2 && <div className="text-xs text-tx3">等 {p.lines.length} 行</div>}
            <div className="mt-2 flex items-center border-t border-line2 pt-2 text-xs"><span className="num">{money(poAmount(p), 0)}</span>{to && <span className={cn('ml-auto', to.overdue ? 'text-danger' : 'text-warn')}>{to.overdue ? `已超时 ${to.over}h` : `剩 ${24 - to.hours}h`}</span>}</div>
          </Card>
        )
      })}
      {mine.length === 0 && <div className="py-20 text-center text-tx3">没有订单</div>}
    </div>
  )
}

type Choice = { mode?: 'ok' | 'delay' | 'no'; date?: string; reason?: string }

export function H5OrderPage() {
  const { no } = useParams()
  const { po: getPo, prod, wh, act } = useStore()
  const { sup } = usePortalSup()
  const nav = useNavigate()
  const po = getPo(no!)
  const [ch, setCh] = useState<Record<string, Choice>>({})
  const [risk, setRisk] = useState<{ line: number; sched: string } | null>(null)
  const [rej, setRej] = useState(false)
  const [rr, setRr] = useState('')
  if (!po || po.sup !== sup) return <div className="py-20 text-center text-tx3">订单不存在</div>
  const st = supStatus(po)
  const all = po.lines.flatMap((l) => l.schedules.map((s) => ({ l, s })))
  const done = all.every(({ s }) => { const c = ch[s.no]; return c?.mode === 'ok' || (c?.mode === 'delay' && c.date && c.date > s.needDate) || (c?.mode === 'no' && c.reason) })
  const submit = () => {
    const rs: LineResponse[] = all.map(({ l, s }) => { const c = ch[s.no]; return c.mode === 'ok' ? { line: l.no, sched: s.no, accept: s.needQty } : c.mode === 'delay' ? { line: l.no, sched: s.no, accept: 0, delay: { qty: s.needQty, date: c.date!, reason: c.reason || '产能安排' } } : { line: l.no, sched: s.no, accept: 0, reject: { qty: s.needQty, reason: c.reason! } } })
    act.supplierRespond(po.no, rs, '黄志明', '供应商H5')
    toast.success('已提交')
    nav('/h5/orders')
  }
  return (
    <div className="pb-24 pt-3">
      <Card>
        <div className="flex items-center"><span className="num text-[15px] font-semibold">{po.no}</span><Tag className="ml-auto" tone={st === '待接单' ? 'red' : st === '变更待确认' ? 'purple' : 'green'}>{st}</Tag></div>
        <div className="mt-1 text-xs text-tx3">送 {wh(po.dest).name} · {money(poAmount(po), 0)} · 跟单 {po.buyer}</div>
        {timeoutInfo(po) && <div className={cn('mt-2 rounded-md px-2 py-1.5 text-xs', timeoutInfo(po)!.overdue ? 'bg-danger-bg text-danger' : 'bg-warn-bg text-warn')}>{timeoutInfo(po)!.overdue ? `已超过回复时限 ${timeoutInfo(po)!.over} 小时` : `请在 ${24 - timeoutInfo(po)!.hours} 小时内回复`}</div>}
      </Card>
      {st === '变更待确认' && po.change && (
        <Card className="border border-purple/30">
          <div className="text-[14px] font-semibold text-purple">强盛修改了订单</div>
          <div className="mt-1.5 text-[13px]">{po.change.field}：<span className="text-tx3 line-through">{po.change.field === '目的仓' ? wh(po.change.from).name : po.change.from}</span> → <b>{po.change.field === '目的仓' ? wh(po.change.to).name : po.change.to}</b></div>
          <div className="mt-1 text-xs text-tx3">原因：{po.change.reason}</div>
          <div className="mt-3 grid grid-cols-2 gap-2"><Btn onClick={() => setRej(true)}>不接受</Btn><Btn kind="primary" onClick={() => { act.supplierConfirmChange(po.no, '供应商', '供应商H5'); toast.success('已确认变更') }}>确认变更</Btn></div>
        </Card>
      )}
      {all.map(({ l, s }) => {
        const c = ch[s.no] ?? {}
        return (
          <Card key={s.no}>
            <div className="flex items-start gap-2"><div className="min-w-0 flex-1"><div className="text-[13.5px] font-medium">{prod(l.sp).name}</div><div className="num mt-0.5 text-xs text-tx3">{s.no} · {money(l.price)}/{prod(l.sp).unit}</div></div><div className="text-right"><div className="num text-[15px] font-semibold">{qty(schedTarget(s))}</div><div className="num text-xs text-tx3">交期 {md(schedDate(s))}</div></div></div>
            {st === '待接单' && (
              <>
                <div className="mt-3 grid grid-cols-3 gap-2">{([['ok', '按期交'], ['delay', '需改期'], ['no', '不能做']] as const).map(([k, lb]) => (
                  <button key={k} onClick={() => setCh((x) => ({ ...x, [s.no]: { mode: k } }))} className={cn('h-9 rounded-lg border text-[13px]', c.mode === k ? (k === 'ok' ? 'border-ok bg-ok-bg text-ok' : k === 'delay' ? 'border-purple bg-purple-bg text-purple' : 'border-danger bg-danger-bg text-danger') : 'border-line text-tx2')}>{lb}</button>
                ))}</div>
                {c.mode === 'delay' && <div className="mt-2 space-y-2"><Input type="date" min={s.needDate} value={c.date ?? ''} onChange={(e) => setCh((x) => ({ ...x, [s.no]: { ...c, date: e.target.value } }))} /><div className="flex flex-wrap gap-1.5">{['电芯到料晚', '产能排满', '模具维修'].map((r) => <Chip key={r} label={r} active={c.reason === r} onClick={() => setCh((x) => ({ ...x, [s.no]: { ...c, reason: r } }))} />)}</div></div>}
                {c.mode === 'no' && <div className="mt-2 flex flex-wrap gap-1.5">{['产能不足', '物料短缺', '价格不一致', '工艺无法实现'].map((r) => <Chip key={r} label={r} active={c.reason === r} onClick={() => setCh((x) => ({ ...x, [s.no]: { ...c, reason: r } }))} />)}</div>}
              </>
            )}
            {st === '已确认' && (
              <div className="mt-2.5 flex items-center border-t border-line2 pt-2 text-xs text-tx3">
                已发 {qty(s.shipped)} · 剩余 {qty(schedRemaining(s))}
                {s.risk ? <Tag tone="amber" className="ml-auto">已报风险 · 待强盛确认</Tag> : schedRemaining(s) > 0 && <button onClick={() => setRisk({ line: l.no, sched: s.no })} className="ml-auto text-warn">报告交期风险</button>}
              </div>
            )}
            {st === '待强盛确认' && (s.proposal || l.response === '已接受') && <div className="mt-2 text-xs text-tx3">{s.proposal ? `已建议 ${md(s.proposal.date)}，等待强盛确认` : '已接受'}</div>}
          </Card>
        )
      })}
      {st === '待接单' && (
        <div className="absolute bottom-14 left-0 right-0 border-t border-line bg-white p-3">
          <div className="mb-1.5 flex text-xs text-tx3"><span>已回复 {all.filter(({ s }) => ch[s.no]?.mode).length}/{all.length} 行</span><button className="ml-auto text-[#0f7a6c]" onClick={() => setCh(Object.fromEntries(all.map(({ s }) => [s.no, { mode: 'ok' as const }])))}>全部按期</button></div>
          <Btn kind="primary" className="h-10 w-full" disabled={!done} onClick={submit}>提交回复</Btn>
        </div>
      )}
      <RiskModal po={po} target={risk} onClose={() => setRisk(null)} end="供应商H5" />
      <Modal open={rej} onOpenChange={setRej} title="不接受变更" width={360} footer={<><Btn onClick={() => setRej(false)}>取消</Btn><Btn kind="danger" disabled={!rr} onClick={() => { act.supplierRejectChange(po.no, rr, '供应商', '供应商H5'); setRej(false); toast.success('已反馈') }}>提交</Btn></>}>
        <Textarea value={rr} onChange={(e) => setRr(e.target.value)} placeholder="说明原因" />
      </Modal>
    </div>
  )
}

export function H5ShipPage() {
  const { db, prod, wh, act } = useStore()
  const { sup } = usePortalSup()
  const asns = db.asns.filter((a) => a.sup === sup).sort((a, b) => b.created.localeCompare(a.created))
  const due = db.pos.filter((p) => p.sup === sup && p.status === '履约中' && p.erp === '已同步').flatMap((p) => p.lines.flatMap((l) => l.schedules.filter((s) => schedRemaining(s) > 0 && daysBetween(TODAY, schedDate(s)) <= 7).map((s) => ({ p, l, s }))))
  return (
    <div className="pb-3 pt-3">
      {due.length > 0 && <Card className="bg-warn-bg"><div className="text-[13.5px] font-semibold text-warn">7 天内需交货 {due.length} 个计划行</div><div className="mt-1 text-xs text-[#7a4a00]">建发货单和打印箱码请在电脑端「待发货」操作</div></Card>}
      <div className="px-4 pb-2 text-xs text-tx3">我的发货单</div>
      {asns.map((a) => {
        const ap = db.appointments.find((x) => x.asn === a.no)
        const q = a.lines.reduce((n, l) => n + l.qty, 0)
        return (
          <Card key={a.no}>
            <div className="flex items-center"><span className="num font-semibold">{a.no}</span><Tag className="ml-auto" tone={a.status === '已收货' ? 'green' : a.status === '零收取消' ? 'red' : a.status === '部分收货' ? 'amber' : 'blue'}>{a.status}</Tag></div>
            <div className="mt-1 truncate text-[12.5px] text-tx2">{prod(a.lines[0].sp).name} · {qty(q)}</div>
            <div className="mt-0.5 text-xs text-tx3">送 {wh(a.dest).name.replace('（代工逻辑仓）', '')} · {ap && ap.wh === 'WH-SZ01' ? `${md(ap.date)} ${ap.slot} · 预约${ap.status}${ap.dock ? ` · 月台 ${ap.dock}` : ''}` : mdhm(a.eta)}</div>
            {a.signoff === '待上传' && <Btn kind="primary" className="mt-2.5 h-9 w-full" icon={<Camera className="size-4" />} onClick={() => { act.uploadSignoff(a.no); toast.success('签收单已上传') }}>到厂后拍照上传签收单</Btn>}
            {a.signoff === '待核验' && <div className="mt-2 rounded-md bg-brand-bg px-2 py-1.5 text-xs text-brand">签收单已上传，等待强盛核验</div>}
            {a.status === '部分收货' && <div className="mt-2 rounded-md bg-warn-bg px-2 py-1.5 text-xs text-warn">仓库实收 {qty(a.lines[0].received ?? 0)}，缺 {qty(q - (a.lines[0].received ?? 0))}，额度已回补可补发</div>}
          </Card>
        )
      })}
    </div>
  )
}

export function H5PayPage() {
  const { db, act } = useStore()
  const { sup } = usePortalSup()
  const [dis, setDis] = useState<string | null>(null)
  const [why, setWhy] = useState('')
  const sts = db.statements.filter((s) => s.sup === sup && s.status !== '待发送')
  const pays = db.payments.filter((p) => p.sup === sup)
  return (
    <div className="pb-3 pt-3">
      <div className="px-4 pb-2 text-xs text-tx3">对账单</div>
      {sts.map((s) => {
        const t = statementTotals(s)
        return (
          <Card key={s.no}>
            <div className="flex items-center"><span className="num font-semibold">{s.no}</span><span className="ml-2 text-xs text-tx3">{s.period}</span><Tag className="ml-auto" tone={s.status === '待供应商确认' ? 'red' : s.status === '已付款' ? 'green' : 'blue'}>{s.status === '待供应商确认' ? '待我确认' : s.status === '已确认' ? '待开票' : s.status}</Tag></div>
            <div className="mt-2 space-y-1 text-[12.5px]">
              <div className="flex"><span className="text-tx3">入库</span><span className="num ml-auto">{money(t.inAmt)}</span></div>
              {t.retAmt > 0 && <div className="flex"><span className="text-tx3">退货</span><span className="num ml-auto">−{money(t.retAmt)}</span></div>}
              {t.adj !== 0 && <div className="flex"><span className="text-tx3">扣款调整</span><span className="num ml-auto text-danger">{money(t.adj)}</span></div>}
              {t.prepay > 0 && <div className="flex"><span className="text-tx3">冲抵预付</span><span className="num ml-auto">−{money(t.prepay)}</span></div>}
              <div className="flex border-t border-line2 pt-1 font-semibold"><span>应结金额</span><span className="num ml-auto text-[15px] text-[#0f7a6c]">{money(t.total)}</span></div>
            </div>
            {s.status === '待供应商确认' && <div className="mt-3 grid grid-cols-2 gap-2"><Btn onClick={() => { setDis(s.no); setWhy('') }}>有异议</Btn><Btn kind="primary" onClick={() => { act.supplierConfirmStatement(s.no); toast.success('已确认，请在电脑端登记发票') }}>确认无误</Btn></div>}
            {s.status === '已确认' && <div className="mt-2 text-xs text-tx3">请在电脑端登记发票（需上传 XML / PDF）</div>}
          </Card>
        )
      })}
      <div className="px-4 pb-2 pt-1 text-xs text-tx3">回款进度</div>
      {pays.map((p) => (
        <Card key={p.no}>
          <div className="flex items-center"><span className="text-[13px]">{p.type} · <span className="num">{p.ref}</span></span><span className="num ml-auto font-semibold">{money(p.amount, 0)}</span></div>
          <div className="mt-1 flex items-center text-xs"><Tag tone={p.paidAt ? 'green' : p.status === '待打款' ? 'blue' : 'amber'}>{p.paidAt ? '已打款' : p.status === '待打款' ? '待打款' : '审批中'}</Tag>{p.paidAt && <span className="num ml-auto text-tx3">{mdhm(p.paidAt)} · {p.bankRef}</span>}</div>
        </Card>
      ))}
      <Modal open={!!dis} onOpenChange={(v) => !v && setDis(null)} title="提出异议" width={360} footer={<><Btn onClick={() => setDis(null)}>取消</Btn><Btn kind="danger" disabled={!why} onClick={() => { const st = db.statements.find((x) => x.no === dis)!; if (st.adjustments[0]) { act.supplierDisputeStatement(dis!, {}, { [st.adjustments[0].no]: why }); toast.success('异议已提交') } else { act.supplierDisputeStatement(dis!, { [st.lines[0].doc]: why }, {}); toast.success('异议已提交，可在电脑端补充到具体行') } setDis(null) }}>提交</Btn></>}>
        <Textarea value={why} onChange={(e) => setWhy(e.target.value)} placeholder="说明哪里不一致，逐行标记请在电脑端操作" />
      </Modal>
    </div>
  )
}

import { AlertTriangle, Download, Upload } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { toast } from 'sonner'
import { Btn, Callout, Chip, Empty, Field, Input, KV, Modal, Panel, Section, Seg, Select, Status, Tag, Textarea, Timeline, ViewTabs } from '@/components/kit'
import { usePortalSup } from '@/layouts/shell'
import { md, mdhm, money, qty } from '@/lib/format'
import { cn } from '@/lib/utils'
import { NOW, TODAY } from '@/store/seed'
import { type LineResponse, poAmount, schedDate, schedRemaining, schedTarget, timeoutInfo, useStore } from '@/store/store'
import type { PO, Risk } from '@/store/types'

/** 供应商视角的订单状态 */
export const supStatus = (p: PO) => (p.status === '待确认' ? (p.lines.some((l) => l.response === '待回复') ? '待接单' : '待强盛确认') : p.status === '履约中' ? '已确认' : p.status)
const supTone = (v: string) => (v === '待接单' ? 'red' : v === '变更待确认' ? 'purple' : v === '待强盛确认' ? 'amber' : v === '已确认' ? 'green' : 'gray') as 'red'

export function PortalOrdersPage() {
  const { db, wh, prod, act } = useStore()
  const { sup } = usePortalSup()
  const nav = useNavigate()
  const [mode, setMode] = useState<'head' | 'line'>('head')
  const [view, setView] = useState('all')
  const [checked, setChecked] = useState<Set<string>>(new Set())
  const [fastOpen, setFastOpen] = useState(false)
  const mine = db.pos.filter((p) => p.sup === sup && !['草稿', '待审核', '待发布'].includes(p.status))
  const list = mine.filter((p) => view === 'all' || supStatus(p) === view)
  const pendingChecked = list.filter((p) => checked.has(p.no) && supStatus(p) === '待接单')
  const views = ['待接单', '变更待确认', '待强盛确认', '已确认', '已完成', '已关闭']
  return (
    <div className="p-4">
      <Panel>
        <div className="flex items-center gap-3 px-4 pt-3">
          <h1 className="shrink-0 whitespace-nowrap text-[16px] font-semibold">采购订单</h1>
          <span className="min-w-0 truncate text-xs text-tx3">请在发布后 24 小时内逐行回复；超时不会被视为同意</span>
          <div className="ml-auto flex items-center gap-2">
            <Seg value={mode} onChange={setMode} items={[{ k: 'head', label: '按订单' }, { k: 'line', label: '按交货计划行' }]} />
            <Btn icon={<Download className="size-3.5" />} onClick={() => toast.success('已下载确认模板：包含所有待接单的计划行（演示）')}>下载确认模板</Btn>
            <Btn icon={<Upload className="size-3.5" />} onClick={() => toast.info('上传填好的 Excel 确认模板，系统逐行校验后提交（演示）')}>上传确认</Btn>
          </div>
        </div>
        <ViewTabs className="mt-1" value={view} onChange={(k) => { setView(k); setChecked(new Set()) }} items={[{ key: 'all', label: '全部', count: mine.length }, ...views.map((v) => ({ key: v, label: v, count: mine.filter((p) => supStatus(p) === v).length, hot: v === '待接单' || v === '变更待确认' }))]} />
        {mode === 'head' ? (
          <table className="grid-table">
            <thead><tr><th style={{ width: 36 }} /><th>订单号</th><th>下单时间</th><th>送货地</th><th className="rt">行数</th><th className="rt">金额（含税）</th><th>最早交期</th><th>状态</th><th>回复时限</th><th /></tr></thead>
            <tbody>{list.map((p) => {
              const st = supStatus(p)
              const to = timeoutInfo(p)
              return (
                <tr key={p.no} className="cursor-pointer" onClick={() => nav(`/portal/orders/${p.no}`)}>
                  <td onClick={(e) => e.stopPropagation()}>{st === '待接单' && <input type="checkbox" checked={checked.has(p.no)} onChange={() => setChecked((s) => { const n = new Set(s); if (n.has(p.no)) n.delete(p.no); else n.add(p.no); return n })} />}</td>
                  <td><span className="flex items-center gap-1.5">{!p.viewedAt && st === '待接单' && <span className="size-1.5 rounded-full bg-danger" title="未读" />}<span className={cn('num text-brand', !p.viewedAt && 'font-semibold')}>{p.no}</span></span>{p.version > 1 && <span className="text-xs text-tx3">第 {p.version} 版</span>}</td>
                  <td className="num text-[12.5px]">{mdhm(p.publishedAt)}</td>
                  <td>{wh(p.dest).name.replace('（代工逻辑仓）', '')}</td>
                  <td className="rt num">{p.lines.length}</td>
                  <td className="rt num">{money(poAmount(p))}</td>
                  <td className="num">{md(p.lines.map((l) => l.schedules[0].needDate).sort()[0])}</td>
                  <td><Tag tone={supTone(st)}>{st}</Tag></td>
                  <td>{to ? <span className={cn('num text-[12.5px]', to.overdue ? 'font-semibold text-danger' : 'text-warn')}>{to.overdue ? `已超时 ${to.over} 小时` : `剩余 ${24 - to.hours} 小时`}</span> : '—'}</td>
                  <td><Btn size="sm" kind={st === '待接单' || st === '变更待确认' ? 'primary' : 'default'}>{st === '待接单' ? '逐行确认' : st === '变更待确认' ? '确认变更' : '查看'}</Btn></td>
                </tr>
              )
            })}</tbody>
          </table>
        ) : (
          <table className="grid-table">
            <thead><tr><th>订单 · 计划行</th><th>商品（贵司料号）</th><th className="rt">数量</th><th>要求交期</th><th>承诺交期</th><th className="rt">已发</th><th className="rt">剩余可发</th><th>状态</th></tr></thead>
            <tbody>{list.flatMap((p) => p.lines.flatMap((l) => l.schedules.map((s) => {
              const r = db.supply.find((x) => x.sup === sup && x.sp === l.sp)
              return (
                <tr key={p.no + s.no} className="cursor-pointer" onClick={() => nav(`/portal/orders/${p.no}`)}>
                  <td className="num text-brand">{p.no} · {s.no}</td>
                  <td><div className="max-w-64 truncate">{prod(l.sp).name}</div><div className="num text-xs text-tx3">{l.sp} · {r?.supPart}</div></td>
                  <td className="rt num">{qty(schedTarget(s))}</td><td className="num">{md(s.needDate)}</td>
                  <td className="num">{s.risk ? <span className="new-val">{md(s.risk.newDate)} 待强盛确认</span> : s.proposal ? <span className="new-val">{md(s.proposal.date)} 建议中</span> : md(s.promiseDate)}</td>
                  <td className="rt num">{qty(s.shipped)}</td><td className="rt num font-medium">{p.status === '履约中' ? qty(schedRemaining(s)) : '—'}</td>
                  <td><Status v={l.response} /></td>
                </tr>
              )
            })))}</tbody>
          </table>
        )}
        {list.length === 0 && <Empty />}
        {pendingChecked.length > 0 && (
          <div className="sticky bottom-3 mx-4 my-3 flex h-12 items-center gap-2 rounded-lg border border-brand-line bg-white px-4 shadow-[0_8px_24px_rgba(31,95,214,.12)]">
            <span>已选 <b className="text-brand">{pendingChecked.length}</b> 张待接单订单</span>
            <span className="text-xs text-tx3">快速确认 = 所有行按强盛要求的数量和交期全部接受</span>
            <Btn kind="primary" className="ml-auto" onClick={() => setFastOpen(true)}>快速确认</Btn>
          </div>
        )}
      </Panel>
      <Modal open={fastOpen} onOpenChange={setFastOpen} title={`快速确认 ${pendingChecked.length} 张订单`} footer={<><Btn onClick={() => setFastOpen(false)}>取消</Btn><Btn kind="primary" onClick={() => {
        pendingChecked.forEach((p) => act.supplierRespond(p.no, p.lines.flatMap((l) => l.schedules.map((s) => ({ line: l.no, sched: s.no, accept: s.needQty }))), '黄志明', '供应商PC'))
        toast.success('已确认，强盛将推送 ERP 生成正式订单')
        setFastOpen(false)
        setChecked(new Set())
      }}>全部接受</Btn></>}>
        {pendingChecked.map((p) => (
          <div key={p.no} className="mb-2 rounded-md border border-line p-3">
            <div className="flex"><b className="num">{p.no}</b><span className="num ml-auto">{money(poAmount(p))}</span></div>
            {p.lines.map((l) => <div key={l.no} className="mt-1 flex text-xs text-tx2"><span className="truncate">{l.no} · {prod(l.sp).name}</span><span className="num ml-auto pl-2">{qty(l.qty)} · {md(l.schedules[0].needDate)}</span></div>)}
          </div>
        ))}
        <div className="text-xs text-tx3">如需调整交期或数量，请进入订单逐行回复。</div>
      </Modal>
    </div>
  )
}

/* ================= 订单详情（供应商） ================= */
export function PortalOrderDetailPage() {
  const { no } = useParams()
  const { po: getPo, prod, wh, act, db } = useStore()
  const { sup } = usePortalSup()
  const po = getPo(no!)
  const [riskFor, setRiskFor] = useState<{ line: number; sched: string } | null>(null)
  const [rejectChg, setRejectChg] = useState(false)
  const [chgReason, setChgReason] = useState('')
  useEffect(() => { if (po && po.sup === sup) act.markViewed(po.no) }, [po?.no]) // eslint-disable-line react-hooks/exhaustive-deps
  if (!po || po.sup !== sup) return <Empty text="订单不存在或不属于当前企业" sub="供应商只能查看本企业的订单" />
  const st = supStatus(po)
  const to = timeoutInfo(po)
  const rel = (sp: string) => db.supply.find((x) => x.sup === sup && x.sp === sp)
  return (
    <div className="mx-auto max-w-[1280px] p-4">
      <Panel className="mb-3 p-4">
        <div className="flex items-start gap-3">
          <div>
            <div className="flex items-center gap-2"><h1 className="num text-[20px] font-semibold">{po.no}</h1><Tag tone={supTone(st)}>{st}</Tag>{po.version > 1 && <Tag>第 {po.version} 版</Tag>}</div>
            <div className="mt-1 text-[13px] text-tx2">深圳市强盛科技有限公司 · 跟单 {po.buyer}（138****2026）· 送 {wh(po.dest).name} · {wh(po.dest).address}</div>
          </div>
          <div className="ml-auto flex gap-2"><Btn onClick={() => toast.success('已下载订单 PDF（演示）')}>下载 PDF</Btn>{st === '已确认' && <Link to="/portal/ship"><Btn kind="primary">去发货</Btn></Link>}</div>
        </div>
        <div className="mt-3"><KV cols={4} items={[['订单金额', <b className="num">{money(poAmount(po))}</b>], ['发布时间', <span className="num">{po.publishedAt}</span>], ['关联合同', po.contract], ['ERP 订单', po.erpNo ?? '确认后生成']]} /></div>
      </Panel>
      {to && <div className="mb-3"><Callout tone={to.overdue ? 'red' : 'amber'} title={to.overdue ? `已超过 24 小时回复时限 ${to.over} 小时` : `请在 ${24 - to.hours} 小时内回复`}>请逐行回复：能按要求交货的填「按期」，需要延后的填「延期」数量和日期，不能做的填「拒绝」并说明原因。超时不会被视为同意。</Callout></div>}
      {st === '变更待确认' && po.change && (
        <div className="mb-3">
          <Callout tone="blue" title="强盛修改了订单，请确认" action={<div className="flex gap-2"><Btn onClick={() => setRejectChg(true)}>不接受</Btn><Btn kind="primary" onClick={() => { act.supplierConfirmChange(po.no, '供应商', '供应商PC'); toast.success('已确认变更，新内容已生效') }}>确认变更</Btn></div>}>
            行 {po.change.line}{po.change.sched ? ` · 计划行 ${po.change.sched}` : ''} · {prod(po.lines.find((l) => l.no === po.change!.line)!.sp).name}<br />
            {po.change.field}：<span className="line-through opacity-70">{po.change.field === '目的仓' ? wh(po.change.from).name : po.change.from}</span> → <b className="text-purple">{po.change.field === '目的仓' ? wh(po.change.to).name : po.change.to}</b> · 原因：{po.change.reason}
          </Callout>
        </div>
      )}
      {st === '待接单' ? <ConfirmForm po={po} /> : (
        <Panel>
          <div className="flex h-11 items-center border-b border-line2 px-4 text-[13.5px] font-semibold">订单行与交货计划</div>
          <table className="grid-table">
            <thead><tr><th>行</th><th>商品 / 贵司料号</th><th className="rt">含税单价</th><th>计划行</th><th className="rt">数量</th><th>要求交期</th><th>承诺交期</th><th className="rt">已发 / 已收</th><th>回复</th><th /></tr></thead>
            <tbody>{po.lines.flatMap((l) => l.schedules.map((s, i) => (
              <tr key={l.no + s.no}>
                {i === 0 && <><td rowSpan={l.schedules.length} className="num align-top">{l.no}</td><td rowSpan={l.schedules.length} className="align-top"><div>{prod(l.sp).name}</div><div className="num text-xs text-tx3">{l.sp} · {rel(l.sp)?.supPart}</div></td><td rowSpan={l.schedules.length} className="rt num align-top">{money(l.price)}</td></>}
                <td className="num">{s.no}</td><td className="rt num">{qty(schedTarget(s))}</td><td className="num">{md(s.needDate)}</td>
                <td className="num">{s.risk ? <span className="new-val">{md(s.risk.newDate)} 待强盛确认</span> : s.proposal ? <span className="new-val">{md(s.proposal.date)} 待强盛确认</span> : md(s.promiseDate)}</td>
                <td className="rt num">{qty(s.shipped)} / {qty(s.received)}</td>
                {i === 0 && <td rowSpan={l.schedules.length} className="align-top"><Status v={l.response} /></td>}
                <td className="whitespace-nowrap">
                  {st === '已确认' && schedRemaining(s) > 0 && !s.risk && <Btn kind="link" onClick={() => setRiskFor({ line: l.no, sched: s.no })}>报告交期风险</Btn>}
                  {s.inquiry === '待回复' && <Btn kind="link" className="ml-2" onClick={() => toast.success('已回复：能按期')}>回复问询</Btn>}
                </td>
              </tr>
            )))}</tbody>
          </table>
          <div className="px-4 py-2.5 text-xs text-tx3">价格为确认时固化的协议价，后续调价不影响本单。如预计不能按期交货，请尽早「报告交期风险」，不要等到交期前一周。</div>
        </Panel>
      )}
      <Section title="订单记录" className="mt-3">
        <Timeline items={[...po.log].reverse().filter((l) => l.end !== 'ERP').slice(0, 8).map((l) => ({ title: <><b className="font-medium">{l.action}</b>{l.detail && <span className="text-tx2"> · {l.detail}</span>}</>, meta: `${l.at} · ${l.end === '采购端' ? '强盛' : l.end}`, tone: l.end === '采购端' ? 'blue' : 'gray' }))} />
      </Section>
      <RiskModal po={po} target={riskFor} onClose={() => setRiskFor(null)} />
      <Modal open={rejectChg} onOpenChange={setRejectChg} title="不接受变更" footer={<><Btn onClick={() => setRejectChg(false)}>取消</Btn><Btn kind="danger" disabled={!chgReason} onClick={() => { act.supplierRejectChange(po.no, chgReason, '供应商', '供应商PC'); toast.success('已反馈，订单保持原确认内容'); setRejectChg(false) }}>提交</Btn></>}>
        <Field label="原因" required><Textarea value={chgReason} onChange={(e) => setChgReason(e.target.value)} placeholder="例：物料已按原数量备齐，减量会产生呆料，请协商" /></Field>
        <div className="mt-2 text-xs text-tx3">不接受后订单保持原确认内容，强盛采购会与您联系。</div>
      </Modal>
    </div>
  )
}

function ConfirmForm({ po }: { po: PO }) {
  const { prod, act, db } = useStore()
  const nav = useNavigate()
  const init = useMemo(() => Object.fromEntries(po.lines.flatMap((l) => l.schedules.map((s) => [s.no, { accept: '', delay: '', date: '', reason: '', reject: '', rreason: '' }]))), [po])
  const [v, setV] = useState<Record<string, { accept: string; delay: string; date: string; reason: string; reject: string; rreason: string }>>(init)
  const set = (k: string, f: string, val: string) => setV((x) => ({ ...x, [k]: { ...x[k], [f]: val } }))
  const rows = po.lines.flatMap((l) => l.schedules.map((s) => {
    const x = v[s.no]
    const a = Number(x.accept || 0), d = Number(x.delay || 0), r = Number(x.reject || 0)
    const sum = a + d + r
    let err = ''
    if (sum !== s.needQty) err = sum === 0 ? '未填写' : `合计 ${qty(sum)}，需等于 ${qty(s.needQty)}`
    else if (d > 0 && !x.date) err = '请填写延期日期'
    else if (d > 0 && x.date <= s.needDate) err = '延期日期需晚于要求交期'
    else if (r > 0 && !x.rreason) err = '请填写拒绝原因'
    return { l, s, x, a, d, r, err }
  }))
  const ok = rows.every((r) => !r.err)
  const fillAll = () => setV(Object.fromEntries(rows.map(({ s }) => [s.no, { accept: String(s.needQty), delay: '', date: '', reason: '', reject: '', rreason: '' }])))
  const submit = () => {
    const rs: LineResponse[] = rows.map(({ l, s, a, d, r, x }) => ({ line: l.no, sched: s.no, accept: a, delay: d ? { qty: d, date: x.date, reason: x.reason || '产能安排' } : undefined, reject: r ? { qty: r, reason: x.rreason } : undefined }))
    act.supplierRespond(po.no, rs, '黄志明', '供应商PC')
    toast.success(rows.every((r) => r.a === r.s.needQty) ? '已全部接受，订单生效并推送强盛 ERP' : '已提交回复，等待强盛确认调整')
    nav('/portal/orders')
  }
  return (
    <Panel>
      <div className="flex h-11 items-center gap-3 border-b border-line2 px-4">
        <b className="text-[13.5px]">逐行回复</b>
        <span className="text-xs text-tx3">每个计划行的「按期 + 延期 + 拒绝」数量之和必须等于要求数量，全部行填完才能提交</span>
        <Btn size="sm" className="ml-auto" onClick={fillAll}>全部按期接受</Btn>
      </div>
      <table className="grid-table">
        <thead><tr><th>计划行</th><th>商品</th><th className="rt">要求数量</th><th>要求交期</th><th style={{ width: 110 }}>按期交</th><th style={{ width: 270 }}>延期交（数量 · 日期 · 原因）</th><th style={{ width: 220 }}>拒绝（数量 · 原因）</th><th>校验</th></tr></thead>
        <tbody>{rows.map(({ l, s, x, err }) => (
          <tr key={s.no} className="align-top">
            <td className="num font-medium">{s.no}</td>
            <td><div className="max-w-52 truncate">{prod(l.sp).name}</div><div className="num text-xs text-tx3">{money(l.price)} · {db.supply.find((r) => r.sup === po.sup && r.sp === l.sp)?.supPart}</div></td>
            <td className="rt num">{qty(s.needQty)}</td>
            <td className="num">{md(s.needDate)}</td>
            <td><Input type="number" className="h-7" value={x.accept} onChange={(e) => set(s.no, 'accept', e.target.value)} placeholder="0" /></td>
            <td>
              <div className="flex gap-1"><Input type="number" className="h-7 w-20" value={x.delay} onChange={(e) => set(s.no, 'delay', e.target.value)} placeholder="0" /><Input type="date" className="h-7 w-[132px]" min={TODAY} value={x.date} onChange={(e) => set(s.no, 'date', e.target.value)} /></div>
              {Number(x.delay) > 0 && <Input className="mt-1 h-7" value={x.reason} onChange={(e) => set(s.no, 'reason', e.target.value)} placeholder="延期原因，如：电芯到料晚 3 天" />}
            </td>
            <td>
              <Input type="number" className="h-7 w-20" value={x.reject} onChange={(e) => set(s.no, 'reject', e.target.value)} placeholder="0" />
              {Number(x.reject) > 0 && <Select className="mt-1 h-7" value={x.rreason} onChange={(e) => set(s.no, 'rreason', e.target.value)} options={[{ v: '', l: '选择原因' }, ...['产能不足', '物料短缺', '价格不一致', '工艺无法实现', '其他'].map((o) => ({ v: o, l: o }))]} />}
            </td>
            <td className="text-xs">{err ? <span className="text-danger">{err}</span> : <span className="text-ok">✓</span>}</td>
          </tr>
        ))}</tbody>
      </table>
      <div className="flex items-center gap-3 border-t border-line2 px-4 py-3">
        <span className="text-xs text-tx3">全部按期接受后订单立即生效并推送强盛 ERP；有延期或拒绝时，需强盛采购确认。</span>
        <Btn kind="primary" className="ml-auto" disabled={!ok} onClick={submit}>提交回复</Btn>
      </div>
    </Panel>
  )
}

export function RiskModal({ po, target, onClose, end = '供应商PC' }: { po: PO; target: { line: number; sched: string } | null; onClose: () => void; end?: '供应商PC' | '供应商H5' }) {
  const { act } = useStore()
  const [reason, setReason] = useState<Risk['reason']>('缺料')
  const [date, setDate] = useState('')
  const [part, setPart] = useState('')
  const [detail, setDetail] = useState('')
  const s = target ? po.lines.find((l) => l.no === target.line)!.schedules.find((x) => x.no === target.sched)! : undefined
  return (
    <Modal open={!!target} onOpenChange={(v) => !v && onClose()} title="报告交期风险" footer={<><Btn onClick={onClose}>取消</Btn><Btn kind="warn" disabled={!date || !detail} onClick={() => {
      act.reportRisk(po.no, target!.line, target!.sched, { reason, newDate: date, partialQty: part ? Number(part) : undefined, detail, at: NOW, by: '黄志明' })
      toast.success('已报告，强盛采购会尽快裁决')
      onClose()
    }}>提交</Btn></>}>
      {s && <div className="space-y-3">
        <Callout tone="amber" icon={<AlertTriangle className="size-4" />} title={`计划行 ${s.no} · ${qty(schedTarget(s))} · 当前承诺 ${md(schedDate(s))}`}>越早报告，强盛越有时间调整船期和备货。报告后在强盛确认前，原交期仍然有效。</Callout>
        <Field label="原因" required><div className="flex flex-wrap gap-1.5">{(['缺料', '产能', '品质', '物流', '其他'] as const).map((r) => <Chip key={r} label={r} active={reason === r} onClick={() => setReason(r)} />)}</div></Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="预计新交期" required><Input type="date" min={schedDate(s)} value={date} onChange={(e) => setDate(e.target.value)} /></Field>
          <Field label="原交期可先交数量" hint="可选，便于强盛拆分接受"><Input type="number" value={part} onChange={(e) => setPart(e.target.value)} placeholder="0" /></Field>
        </div>
        <Field label="具体情况" required><Textarea value={detail} onChange={(e) => setDetail(e.target.value)} placeholder="例：主控芯片 12/6 才到厂，SMT 排到 12/9" /></Field>
        <div className="text-xs text-tx3">提交端：{end === '供应商H5' ? '手机端' : '电脑端'}</div>
      </div>}
    </Modal>
  )
}


import { AlertTriangle, ExternalLink, Ship } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { toast } from 'sonner'
import { Btn, Callout, Chip, Drawer, Empty, Field, Input, KV, Modal, Panel, Select, Status, SubTitle, Tag, Textarea, Timeline, ViewTabs } from '@/components/kit'
import { WorkArea } from '@/layouts/shell'
import { addDays, codeName, md, mdhm, money, qty } from '@/lib/format'
import { cn } from '@/lib/utils'
import { NOW, TODAY } from '@/store/seed'
import { daysBetween, schedDate, schedRemaining, schedTarget, timeoutInfo, useStore } from '@/store/store'
import type { PO, POLine, Schedule } from '@/store/types'

export interface Row { po: PO; line: POLine; s: Schedule; key: string }

/** 跨境 B2C 头程截关日（演示：计划部为 12 月第 3 周美西订舱） */
export const CUTOFF = { date: '2026-12-20', label: '12/20 盐田截关 · 美西' }

export function rowState(r: Row) {
  if (r.s.risk) return 'risk'
  if (r.s.proposal) return 'proposal'
  if (r.po.status === '变更待确认' && r.po.change?.line === r.line.no) return 'change'
  if (timeoutInfo(r.po)?.overdue && r.line.response === '待回复') return 'timeout'
  if (r.po.status === '待确认' && r.line.response === '待回复') return 'pending'
  if (r.po.erp === '同步失败') return 'erp'
  return 'normal'
}

export function useRows() {
  const { db } = useStore()
  return useMemo(() => {
    const rows: Row[] = []
    for (const po of db.pos.filter((p) => ['待确认', '履约中', '变更待确认'].includes(p.status)))
      for (const line of po.lines) for (const s of line.schedules) rows.push({ po, line, s, key: `${po.no}:${s.no}` })
    return rows
  }, [db])
}

export function StateTag({ r }: { r: Row }) {
  const st = rowState(r)
  const to = timeoutInfo(r.po)
  if (st === 'risk') return <Tag tone="amber">报风险 · {r.s.risk!.reason}</Tag>
  if (st === 'proposal') return <Tag tone="purple">交期建议</Tag>
  if (st === 'change') return <Tag tone="blue">变更待供应商确认</Tag>
  if (st === 'timeout') return <Tag tone="red">超时 {to?.over}h · {to?.viewed ? '已查看' : '未查看'}</Tag>
  if (st === 'pending') return <Tag tone="blue">待供应商确认 · {24 - (to?.hours ?? 0)}h</Tag>
  if (st === 'erp') return <Tag tone="red">推送 ERP 失败</Tag>
  if (r.s.received >= schedTarget(r.s)) return <Tag tone="gray">已收货</Tag>
  if (r.s.received > 0 && r.s.shipped >= schedTarget(r.s)) return <Tag tone="amber">已收 · 缺 {qty(schedTarget(r.s) - r.s.received)}</Tag>
  if (r.s.shipped > 0) return <Tag tone="blue">在途 {qty(r.s.shipped - r.s.received)}</Tag>
  const d = daysBetween(TODAY, schedDate(r.s))
  if (d < 0) return <Tag tone="red">逾期 {-d} 天</Tag>
  if (d <= 7) return <Tag tone="amber">{d} 天内交货</Tag>
  return <Tag tone="green">生产中</Tag>
}

function DateCell({ r }: { r: Row }) {
  const s = r.s
  const nd = s.risk?.newDate ?? s.proposal?.date
  const chg = r.po.change?.field === '交期' && r.po.change.sched === s.no ? r.po.change.to : undefined
  const target = nd ?? chg
  if (target) {
    const diff = daysBetween(schedDate(s), target)
    return (
      <span className="num whitespace-nowrap">
        <span className="old-val">{md(schedDate(s))}</span>
        <span className="new-val">{md(target)}</span>
        <span className={cn('ml-1 text-[11.5px] font-semibold', diff > 0 ? 'text-danger' : 'text-ok')}>{diff > 0 ? `+${diff}天` : `${diff}天`}</span>
      </span>
    )
  }
  return <span className="num">{md(s.needDate)}{s.promiseDate && s.promiseDate !== s.needDate && <span className="text-tx3"> → {md(s.promiseDate)}</span>}</span>
}

function QtyCell({ r }: { r: Row }) {
  const c = r.po.change
  if (c?.field === '数量' && c.line === r.line.no && (!c.sched || c.sched === r.s.no))
    return <span className="num whitespace-nowrap"><span className="old-val">{c.from}</span><span className="new-val">{c.to}</span></span>
  return <span className="num">{qty(schedTarget(r.s))}</span>
}

export function OrderLinesPage() {
  const { db, sup, supName, prod, wh, act } = useStore()
  const rows = useRows()
  const [sp, setSp] = useSearchParams()
  const [view, setView] = useState('mine')
  const [supF, setSupF] = useState('')
  const [bizF, setBizF] = useState('')
  const [kw, setKw] = useState('')
  const [selKey, setSelKey] = useState<string | null>(null)
  const [checked, setChecked] = useState<Set<string>>(new Set())
  const [rejectFor, setRejectFor] = useState<Row[] | null>(null)

  useEffect(() => {
    const f = sp.get('focus')
    if (f) {
      setSelKey(f)
      setView('all')
      setSp({}, { replace: true })
    }
  }, [sp, setSp])

  const counts = {
    mine: rows.filter((r) => ['risk', 'proposal', 'timeout', 'change', 'erp'].includes(rowState(r))).length,
    timeout: rows.filter((r) => rowState(r) === 'timeout').length,
    change: rows.filter((r) => rowState(r) === 'change').length,
    risk: rows.filter((r) => ['risk', 'proposal'].includes(rowState(r))).length,
    week: rows.filter((r) => r.po.status === '履约中' && schedRemaining(r.s) > 0 && daysBetween(TODAY, schedDate(r.s)) <= 7).length,
    all: rows.length,
  }
  const filtered = rows.filter((r) => {
    const st = rowState(r)
    if (view === 'mine' && !['risk', 'proposal', 'timeout', 'change', 'erp'].includes(st)) return false
    if (view === 'timeout' && st !== 'timeout') return false
    if (view === 'change' && st !== 'change') return false
    if (view === 'risk' && !['risk', 'proposal'].includes(st)) return false
    if (view === 'week' && !(r.po.status === '履约中' && schedRemaining(r.s) > 0 && daysBetween(TODAY, schedDate(r.s)) <= 7)) return false
    if (supF && r.po.sup !== supF) return false
    if (bizF && r.po.bizLine !== bizF) return false
    if (kw && !`${r.po.no}${r.line.sp}${prod(r.line.sp).name}${supName(r.po.sup)}`.includes(kw.trim())) return false
    return true
  })
  const groupsDef: { k: string; title: string; hint: string; match: (st: string) => boolean }[] =
    view === 'all' || view === 'week'
      ? [{ k: 'all', title: view === 'week' ? '7 天内需交货' : '全部在途计划行', hint: '按交期排序', match: () => true }]
      : [
          { k: 'chg', title: '交期变化待裁决', hint: '供应商提出新交期，你接受或驳回后生效', match: (s) => s === 'risk' || s === 'proposal' },
          { k: 'to', title: '超时未确认', hint: '发布超过 24 小时，系统不会默认同意', match: (s) => s === 'timeout' },
          { k: 'cf', title: '变更待供应商确认', hint: '你已改单，供应商确认后才同步 ERP', match: (s) => s === 'change' },
          { k: 'erp', title: '推送 ERP 失败', hint: '同一幂等键重推，不会重复建单', match: (s) => s === 'erp' },
        ]
  const sel = rows.find((r) => r.key === selKey)
  const checkedRows = rows.filter((r) => checked.has(r.key))
  const bulkProp = checkedRows.filter((r) => rowState(r) === 'proposal')
  const toggle = (k: string) => setChecked((s) => { const n = new Set(s); if (n.has(k)) n.delete(k); else n.add(k); return n })

  const bulkAccept = () => {
    bulkProp.forEach((r) => act.acceptProposal(r.po.no, r.line.no, r.s.no))
    toast.success(`已接受 ${bulkProp.length} 条交期建议，全部行达成一致的订单已推送 ERP`)
    setChecked(new Set())
  }

  return (
    <WorkArea drawer={sel && <LineDrawer r={sel} onClose={() => setSelKey(null)} onReject={() => setRejectFor([sel])} />}>
      <Panel className="flex min-h-[calc(100vh-84px)] flex-col">
        <div className="flex items-center gap-3 px-4 pt-3">
          <h1 className="shrink-0 whitespace-nowrap text-[16px] font-semibold">订单行工作台</h1>
          <span className="min-w-0 truncate text-xs text-tx3">按交货计划行跟单 · 在途 {rows.length} 行 · 分管 {new Set(rows.map((r) => r.po.sup)).size} 家供应商</span>
          <div className="ml-auto flex gap-2">
            <Btn onClick={() => toast.success('已导出当前视图 Excel（演示）')}>导出 Excel</Btn>
            <Link to="/buyer/orders/new"><Btn kind="primary">＋ 新建订单</Btn></Link>
          </div>
        </div>
        <ViewTabs className="mt-1" value={view} onChange={(k) => { setView(k); setChecked(new Set()) }} items={[
          { key: 'mine', label: '需要我处理', count: counts.mine, hot: true },
          { key: 'timeout', label: '超时未确认', count: counts.timeout, hot: true },
          { key: 'change', label: '变更待供应商确认', count: counts.change },
          { key: 'risk', label: '交期变化', count: counts.risk },
          { key: 'week', label: '7 天内交货', count: counts.week },
          { key: 'all', label: '全部在途', count: counts.all },
        ]} />
        <div className="flex flex-wrap items-center gap-2 border-b border-line2 px-4 py-2.5">
          <Select value={supF} onChange={(e) => setSupF(e.target.value)} className="h-7 w-40 text-[12.5px]" options={[{ v: '', l: '供应商：全部' }, ...db.suppliers.map((s) => ({ v: s.code, l: s.short }))]} />
          <Select value={bizF} onChange={(e) => setBizF(e.target.value)} className="h-7 w-36 text-[12.5px]" options={[{ v: '', l: '业务线：全部' }, ...['跨境B2C', '国内电商', '独立站', 'B2B批发', '物料直送'].map((b) => ({ v: b, l: b }))]} />
          <Input value={kw} onChange={(e) => setKw(e.target.value)} placeholder="订单号 / 商品 / 供应商" className="h-7 w-52 text-[12.5px]" />
          {(supF || bizF || kw) && <Btn kind="link" size="sm" onClick={() => { setSupF(''); setBizF(''); setKw('') }}>清空</Btn>}
          <div className="ml-auto text-xs text-tx3">排序：影响程度 ↓</div>
        </div>
        <div className="relative flex-1">
          <table className="grid-table" style={{ tableLayout: 'fixed' }}>
            <thead>
              <tr>
                <th style={{ width: 36 }}><input type="checkbox" checked={filtered.length > 0 && filtered.every((r) => checked.has(r.key))} onChange={(e) => setChecked(e.target.checked ? new Set(filtered.map((r) => r.key)) : new Set())} /></th>
                <th style={{ width: 168 }}>订单 · 计划行</th>
                <th style={{ minWidth: 160 }}>供应商 / 商品</th>
                <th className="rt" style={{ width: 96 }}>数量</th>
                <th style={{ width: 142 }}>交期 要求 → 承诺</th>
                {!sel && <th style={{ width: 110 }}>已发 / 已收</th>}
                <th style={{ width: 142 }}>状态</th>
                <th style={{ width: 96 }}>操作</th>
              </tr>
            </thead>
            <tbody>
              {groupsDef.map((g) => {
                const gr = filtered.filter((r) => g.match(rowState(r))).sort((a, b) => schedDate(a.s).localeCompare(schedDate(b.s)))
                if (!gr.length) return null
                return [
                  <tr key={g.k} className="is-group"><td colSpan={sel ? 7 : 8}>▾ {g.title} · {gr.length}<span className="ml-2 font-normal text-tx3">{g.hint}</span></td></tr>,
                  ...gr.map((r) => {
                    const st = rowState(r)
                    const s = sup(r.po.sup)
                    return (
                      <tr key={r.key} onClick={() => setSelKey(r.key)} className={cn('cursor-pointer', selKey === r.key && 'is-sel')}>
                        <td onClick={(e) => e.stopPropagation()}><input type="checkbox" checked={checked.has(r.key)} onChange={() => toggle(r.key)} /></td>
                        <td className="truncate">
                          <div className="num whitespace-nowrap font-medium text-brand">{r.po.no} · {r.s.no}</div>
                          <div className="truncate text-xs text-tx3">{r.po.bizLine} · {wh(r.po.dest).name.replace('（代工逻辑仓）', '')}</div>
                        </td>
                        <td className="truncate">
                          <div className="truncate">{s.short}{s.portal === '未开通' && <Tag className="ml-1.5" tone="gray">未上线</Tag>}</div>
                          <div className="truncate text-xs text-tx3">{codeName(r.line.sp, prod(r.line.sp).name)}</div>
                        </td>
                        <td className="rt"><QtyCell r={r} /></td>
                        <td><DateCell r={r} /></td>
                        {!sel && <td className="num text-[12.5px] text-tx2">{qty(r.s.shipped)} / {qty(r.s.received)}</td>}
                        <td><StateTag r={r} /></td>
                        <td onClick={(e) => e.stopPropagation()} className="whitespace-nowrap">
                          {(st === 'risk' || st === 'proposal') && (
                            <>
                              <Btn kind="link" onClick={() => setSelKey(r.key)}>处理</Btn>
                              <Btn kind="link" className="ml-3" onClick={() => setRejectFor([r])}>驳回</Btn>
                            </>
                          )}
                          {st === 'timeout' && (s.portal === '未开通'
                            ? <Link className="text-brand hover:underline" to={`/buyer/orders/${r.po.no}?proxy=1`}>代录确认</Link>
                            : <Btn kind="link" onClick={() => { act.remind(r.po.no); toast.success(`已催办 ${s.short}：站内信 + 微信服务号`) }}>催办</Btn>)}
                          {st === 'change' && <Btn kind="link" onClick={() => { act.withdrawChange(r.po.no); toast.success('已撤回变更，订单恢复原确认内容') }}>撤回变更</Btn>}
                          {st === 'erp' && <Link className="text-brand hover:underline" to="/buyer/integration">去重推</Link>}
                          {['normal', 'pending'].includes(st) && <Link className="text-brand hover:underline" to={`/buyer/orders/${r.po.no}`}>查看</Link>}
                        </td>
                      </tr>
                    )
                  }),
                ]
              })}
            </tbody>
          </table>
          {filtered.length === 0 && <Empty text="这个视图下没有需要处理的计划行" sub="处理完的行会自动离开这里" />}
          {checked.size > 0 && (
            <div className="sticky bottom-3 mx-4 mt-3 flex h-12 items-center gap-2 rounded-lg border border-brand-line bg-white px-4 shadow-[0_8px_24px_rgba(31,95,214,.12)]">
              <span>已选 <b className="text-brand">{checked.size}</b> 行</span>
              {bulkProp.length < checked.size && bulkProp.length > 0 && <span className="text-xs text-tx3">其中 {bulkProp.length} 条交期建议可批量处理</span>}
              <div className="flex-1" />
              <Btn onClick={() => { checkedRows.forEach((r) => act.remind(r.po.no)); toast.success('已发送提醒'); setChecked(new Set()) }}>发消息提醒</Btn>
              <Btn kind="danger" disabled={!bulkProp.length} onClick={() => setRejectFor(bulkProp)}>批量驳回</Btn>
              <Btn kind="primary" disabled={!bulkProp.length} onClick={bulkAccept}>批量接受新交期（{bulkProp.length}）</Btn>
            </div>
          )}
        </div>
      </Panel>
      <RejectModal rows={rejectFor} onClose={() => setRejectFor(null)} onDone={() => setChecked(new Set())} />
    </WorkArea>
  )
}

function RejectModal({ rows, onClose, onDone }: { rows: Row[] | null; onClose: () => void; onDone: () => void }) {
  const { act } = useStore()
  const [reason, setReason] = useState('')
  const presets = ['交期影响头程船期，请按原期交付', '请先按原期交付可交部分，剩余再议', '已与计划部确认无法接受延期']
  return (
    <Modal open={!!rows} onOpenChange={(v) => !v && onClose()} title={`驳回${rows && rows.length > 1 ? ` ${rows.length} 条` : ''}交期变化`}
      footer={<><Btn onClick={onClose}>取消</Btn><Btn kind="danger" disabled={!reason.trim()} onClick={() => {
        rows!.forEach((r) => (r.s.risk ? act.rejectRisk(r.po.no, r.line.no, r.s.no, reason) : act.rejectProposal(r.po.no, r.line.no, r.s.no, reason)))
        toast.success('已驳回，供应商会收到原因并重新回复')
        setReason('')
        onClose()
        onDone()
      }}>确认驳回</Btn></>}>
      <div className="mb-3 text-[12.5px] text-tx2">驳回后订单行退回供应商重新回复，原因会同步到供应商门户和手机端。</div>
      <Field label="驳回原因" required>
        <Textarea value={reason} onChange={(e) => setReason(e.target.value)} placeholder="说明为什么不能接受，以及希望供应商怎么做" />
      </Field>
      <div className="mt-2 flex flex-wrap gap-1.5">{presets.map((p) => <Chip key={p} label={p} onClick={() => setReason(p)} />)}</div>
    </Modal>
  )
}

export function LineDrawer({ r, onClose, onReject }: { r: Row; onClose: () => void; onReject: () => void }) {
  const { sup, prod, wh, act, rel } = useStore()
  const st = rowState(r)
  const s = r.s
  const supplier = sup(r.po.sup)
  const newDate = s.risk?.newDate ?? s.proposal?.date
  const missCutoff = r.po.bizLine === '跨境B2C' && newDate && addDays(newDate, 2) > CUTOFF.date && schedDate(s) <= CUTOFF.date
  const relx = rel(r.po.sup, r.line.sp)
  const supLogs = r.po.log.filter((l) => l.end !== '采购端').slice(-4).reverse()
  const head = (
    <div>
      <div className="flex items-center gap-2 text-xs text-tx3">
        <StateTag r={r} />
        <span className="num">{r.po.no} · 计划行 {s.no}</span>
        <Link to={`/buyer/orders/${r.po.no}`} className="ml-auto flex items-center gap-1 text-brand hover:underline">完整订单 <ExternalLink className="size-3" /></Link>
      </div>
      <div className="mt-2 text-[16px] font-semibold leading-snug">
        {prod(r.line.sp).name}
        {st === 'risk' && ` 延后 ${daysBetween(schedDate(s), newDate!)} 天`}
        {st === 'proposal' && (daysBetween(s.needDate, newDate!) > 0 ? ` 建议延后 ${daysBetween(s.needDate, newDate!)} 天` : ` 建议提前 ${-daysBetween(s.needDate, newDate!)} 天`)}
      </div>
      <div className="mt-1 text-xs text-tx2">{supplier.name}（{supplier.code}{supplier.strategic ? '，参股核心厂' : ''}）· {r.po.bizLine} · 送 {wh(r.po.dest).name}</div>
    </div>
  )
  const footer = (
    <>
      {st === 'risk' && (
        <>
          <span className="mr-auto text-xs text-tx3">接受后新交期同步 ERP</span>
          <Btn kind="danger" onClick={onReject}>驳回</Btn>
          {s.risk!.partialQty && <Btn onClick={() => { act.acceptRisk(r.po.no, r.line.no, s.no, true); toast.success(`已拆分：${qty(s.risk!.partialQty!)} 按原期，其余改至 ${md(newDate)}`); onClose() }}>拆分接受</Btn>}
          <Btn kind="primary" onClick={() => { act.acceptRisk(r.po.no, r.line.no, s.no, false); toast.success(`已接受新交期 ${md(newDate)}，已同步 ERP`); onClose() }}>接受 {md(newDate)}</Btn>
        </>
      )}
      {st === 'proposal' && (
        <>
          <span className="mr-auto text-xs text-tx3">全部行达成一致后推送 ERP</span>
          <Btn kind="danger" onClick={onReject}>驳回</Btn>
          <Btn kind="primary" onClick={() => { act.acceptProposal(r.po.no, r.line.no, s.no); toast.success('已接受交期建议'); onClose() }}>接受 {md(newDate)}</Btn>
        </>
      )}
      {st === 'timeout' && (
        <>
          <span className="mr-auto text-xs text-tx3">超时不会默认同意</span>
          {supplier.portal === '未开通'
            ? <Link to={`/buyer/orders/${r.po.no}?proxy=1`}><Btn kind="primary">代供应商确认</Btn></Link>
            : <Btn kind="primary" onClick={() => { act.remind(r.po.no); toast.success('已催办') }}>催办</Btn>}
        </>
      )}
      {st === 'change' && <><span className="mr-auto text-xs text-tx3">供应商确认后才同步 ERP</span><Btn onClick={() => { act.withdrawChange(r.po.no); toast.success('已撤回变更'); onClose() }}>撤回变更</Btn></>}
      {(st === 'normal' || st === 'pending' || st === 'erp') && <Link to={`/buyer/orders/${r.po.no}`} className="ml-auto"><Btn kind="primary">打开订单</Btn></Link>}
    </>
  )
  return (
    <Drawer open onClose={onClose} head={head} footer={footer} width={400}>
      {missCutoff && (
        <Callout tone="amber" icon={<Ship className="size-4" />} title={`接受后赶不上 ${CUTOFF.label}`}>
          新交期 {md(newDate)}，加宝安集货 2 天，最早只能上 12/27 的下一班。{s.risk?.partialQty ? `供应商表示可先交 ${qty(s.risk.partialQty)}，建议拆分接受。` : ''}
        </Callout>
      )}
      {st === 'risk' && !missCutoff && <Callout tone="amber" icon={<AlertTriangle className="size-4" />} title={`供应商报告交期风险：${s.risk!.reason}`}>{s.risk!.detail}</Callout>}
      {st === 'change' && r.po.change && (
        <Callout tone="blue" title={`你在 ${mdhm(r.po.change.at)} 发起了变更`}>
          {r.po.change.field}：<span className="line-through opacity-70">{r.po.change.field === '目的仓' ? wh(r.po.change.from).name : r.po.change.from}</span> → <b>{r.po.change.field === '目的仓' ? wh(r.po.change.to).name : r.po.change.to}</b>。原因：{r.po.change.reason}。等待供应商在门户或手机端确认。
        </Callout>
      )}
      {st === 'timeout' && (
        <Callout tone="red" title={`已发布 ${timeoutInfo(r.po)!.hours} 小时，${timeoutInfo(r.po)!.viewed ? '供应商已查看但未回复' : '供应商尚未查看'}`}>
          {supplier.portal === '未开通' ? '该供应商未开通门户，可凭微信或邮件回复截图代为确认，代录必须上传依据并留痕。' : `业务接单人：${supplier.contacts.find((c) => c.role === '业务接单')?.name ?? '—'}（${supplier.contacts.find((c) => c.role === '业务接单')?.phone ?? ''}）`}
        </Callout>
      )}

      <SubTitle extra={`行 ${r.line.no} · 合计 ${qty(r.line.qty)} ${prod(r.line.sp).unit}`}>交货计划</SubTitle>
      <table className="grid-table compact">
        <thead><tr><th>计划行</th><th>要求</th><th>承诺</th><th className="rt">数量</th><th>进度</th></tr></thead>
        <tbody>
          {r.line.schedules.map((x) => (
            <tr key={x.no} className={x.no === s.no ? 'is-sel' : ''}>
              <td className="num font-medium">{x.no}</td>
              <td className="num">{md(x.needDate)}</td>
              <td className="num">{x.risk || x.proposal ? <span className="new-val">{md(x.risk?.newDate ?? x.proposal?.date)}</span> : md(x.promiseDate)}</td>
              <td className="rt num">{qty(schedTarget(x))}</td>
              <td>{x.received > 0 ? <Tag tone={x.received < schedTarget(x) ? 'amber' : 'green'}>已收 {qty(x.received)}{x.received < x.shipped ? ` · 缺 ${qty(x.shipped - x.received)}` : ''}</Tag> : x.risk || x.proposal ? <Tag tone="amber">待你裁决</Tag> : x.shipped > 0 ? <Tag tone="blue">在途</Tag> : <Tag>未发</Tag>}</td>
            </tr>
          ))}
        </tbody>
      </table>

      {(s.risk || s.proposal) && (
        <>
          <SubTitle>供应商说明</SubTitle>
          <div className="rounded-md bg-head px-3 py-2.5 text-[12.5px] leading-relaxed text-tx2">
            {s.risk?.detail ?? s.proposal?.reason}
            <div className="mt-1 text-[11.5px] text-tx3">{mdhm(s.risk?.at ?? s.proposal?.at)} · {s.risk?.by ?? s.proposal?.by}</div>
          </div>
        </>
      )}

      <SubTitle>供应商动态</SubTitle>
      {supLogs.length ? <Timeline items={supLogs.map((l, i) => ({ title: <><b className="font-medium">{l.action}</b>{l.detail && <span className="text-tx2"> · {l.detail}</span>}</>, meta: `${mdhm(l.at)} · ${l.end} · ${l.who}`, tone: i === 0 ? 'amber' : 'gray' }))} /> : <div className="text-xs text-tx3">暂无</div>}

      <SubTitle>关联信息</SubTitle>
      <KV cols={1} labelWidth={72} items={[
        ['ERP 订单', r.po.erpNo ? <span className="num">{r.po.erpNo} · <Status v={r.po.erp} /></span> : <Status v={r.po.erp} />],
        ['协议价', relx ? <span className="num">{money(r.line.price)} / {prod(r.line.sp).unit}（含税 {r.line.tax}%）· 已固化快照</span> : '—'],
        ['合同', r.po.contract],
        ['备注', r.po.remark ?? '—'],
      ]} />
    </Drawer>
  )
}

/* ================= 交期风险 ================= */
export function RiskPage() {
  const rows = useRows()
  const { supName, prod } = useStore()
  const [biz, setBiz] = useState('')
  const start = '2026-12-01'
  const span = 35
  const pct = (d: string) => Math.min(100, Math.max(0, (daysBetween(start, d) / span) * 100))
  const lanes = useMemo(() => {
    const m = new Map<string, Row[]>()
    rows.filter((r) => r.po.status !== '待确认' || r.s.proposal).filter((r) => !biz || r.po.bizLine === biz).forEach((r) => {
      const k = `${r.po.no}:${r.line.no}`
      m.set(k, [...(m.get(k) ?? []), r])
    })
    return [...m.values()].sort((a, b) => Number(!!b.find((x) => x.s.risk || x.s.proposal)) - Number(!!a.find((x) => x.s.risk || x.s.proposal)))
  }, [rows, biz])
  const risky = rows.filter((r) => r.s.risk || r.s.proposal || (daysBetween(TODAY, schedDate(r.s)) < 0 && schedRemaining(r.s) > 0))
  const weeks = [0, 7, 14, 21, 28].map((o) => addDays(start, o))
  const heat = weeks.map((w) => rows.filter((r) => schedDate(r.s) >= w && schedDate(r.s) < addDays(w, 7) && (r.s.risk || r.s.proposal)).length)
  return (
    <div className="p-4">
      <div className="mb-3 flex items-end gap-3">
        <div>
          <h1 className="text-[18px] font-semibold">交期风险</h1>
          <div className="mt-1 text-xs text-tx3">未来 5 周按交货计划行展示，虚线框为供应商提出的新交期 · 数据截至 {NOW}</div>
        </div>
        <div className="ml-auto flex gap-1.5">
          {['', '跨境B2C', '国内电商', '独立站', '物料直送'].map((b) => <Chip key={b} label={b || '全部业务线'} active={biz === b} onClick={() => setBiz(b)} />)}
        </div>
      </div>
      <div className="mb-3 grid grid-cols-5 gap-2">
        {weeks.map((w, i) => (
          <div key={w} className={cn('rounded-lg border px-3 py-2', heat[i] ? 'border-[#f6d9a6] bg-warn-bg' : 'border-line bg-white')}>
            <div className="text-xs text-tx3">W{i === 4 ? 1 : 49 + i} · {md(w)} 起</div>
            <div className={cn('num mt-0.5 text-[18px] font-semibold', heat[i] ? 'text-warn' : 'text-tx3')}>{heat[i]} <span className="text-xs font-normal">条交期变化</span></div>
          </div>
        ))}
      </div>
      <Panel className="p-4">
        <div className="mb-2 flex items-center gap-4 text-xs text-tx2">
          <span className="flex items-center gap-1.5"><i className="h-2 w-3.5 rounded-sm bg-[#d9efe9]" />按期</span>
          <span className="flex items-center gap-1.5"><i className="h-2 w-3.5 rounded-sm border border-dashed border-[#d6b14a] bg-warn-bg" />供应商报风险 / 建议</span>
          <span className="flex items-center gap-1.5"><i className="h-2 w-3.5 rounded-sm border border-[#f4b48f] bg-danger-bg" />逾期未交</span>
          <span className="flex items-center gap-1.5"><i className="h-2 w-3.5 rounded-sm bg-[#e8e4dc]" />已收货</span>
          <span className="ml-auto flex items-center gap-1.5 text-brand"><i className="h-3 border-l-2 border-dashed border-brand" />{CUTOFF.label}</span>
        </div>
        <div className="relative grid grid-cols-[220px_1fr]">
          <div />
          <div className="grid grid-cols-5 border-b border-line2 text-[11px] text-tx3">
            {weeks.map((w, i) => <div key={w} className="border-l border-line2 pb-1.5 pl-2"><b className="mr-1 text-tx">W{i === 4 ? 1 : 49 + i}</b>{md(w)}</div>)}
          </div>
          {lanes.map((lane) => {
            const r0 = lane[0]
            return [
              <div key={`l-${r0.key}`} className="flex h-11 flex-col justify-center truncate border-b border-line2 pr-3">
                <Link to={`/buyer/order-lines?focus=${r0.key}`} className="truncate text-[12.5px] font-medium hover:text-brand">{supName(r0.po.sup)} · {r0.po.no.slice(3)}</Link>
                <span className="truncate text-[11px] text-tx3">{prod(r0.line.sp).name}</span>
              </div>,
              <div key={`b-${r0.key}`} className="relative h-11 border-b border-line2" style={{ background: 'repeating-linear-gradient(90deg,transparent 0,transparent calc(20% - 1px),var(--line2) calc(20% - 1px),var(--line2) 20%)' }}>
                {lane.map((r) => {
                  const d = schedDate(r.s)
                  const nd = r.s.risk?.newDate ?? r.s.proposal?.date
                  const done = r.s.received >= schedTarget(r.s) || (r.s.received > 0 && r.s.shipped >= schedTarget(r.s))
                  const late = !done && daysBetween(TODAY, d) < 0
                  return (
                    <div key={r.key}>
                      <Link to={`/buyer/order-lines?focus=${r.key}`} className={cn('absolute top-2.5 flex h-6 items-center overflow-hidden whitespace-nowrap rounded px-1.5 text-[11px] font-medium',
                        done ? 'bg-[#e8e4dc] text-tx3' : late ? 'border border-[#f4b48f] bg-danger-bg text-danger' : nd ? 'border border-dashed border-[#d6b14a] bg-warn-bg text-warn' : 'bg-[#d9efe9] text-[#115e56]')}
                        style={{ left: `${pct(addDays(d, -3))}%`, width: `${Math.max(7, (6 / span) * 100)}%` }}>
                        {r.s.no} · {qty(schedTarget(r.s))}{done ? ' 已收' : late ? ' 逾期' : ''}
                      </Link>
                      {nd && (
                        <>
                          <div className="absolute top-[22px] h-0.5" style={{ left: `${pct(addDays(d, 3))}%`, width: `${Math.max(0, pct(nd) - pct(addDays(d, 3)))}%`, background: 'repeating-linear-gradient(90deg,var(--danger) 0 4px,transparent 4px 7px)' }} />
                          <div className="absolute top-2.5 flex h-6 items-center rounded border border-dashed border-danger bg-white px-1.5 text-[11px] font-semibold text-danger" style={{ left: `${pct(nd)}%` }}>{md(nd)}</div>
                        </>
                      )}
                    </div>
                  )
                })}
              </div>,
            ]
          })}
          <div className="pointer-events-none absolute bottom-0 top-6 w-0 border-l-2 border-dashed border-brand" style={{ left: `calc(220px + (100% - 220px) * ${pct(CUTOFF.date) / 100})` }} />
          <div className="pointer-events-none absolute bottom-0 top-6 w-0.5 bg-tx" style={{ left: `calc(220px + (100% - 220px) * ${pct(TODAY) / 100})` }}>
            <span className="absolute -bottom-0.5 left-1 whitespace-nowrap rounded bg-tx px-1 text-[10px] text-white">今天</span>
          </div>
        </div>
      </Panel>
      <Panel className="mt-3">
        <div className="flex h-11 items-center border-b border-line2 px-4 text-[13.5px] font-semibold">需要关注的计划行 · {risky.length}</div>
        <table className="grid-table">
          <thead><tr><th>订单 · 计划行</th><th>供应商</th><th>商品</th><th>业务线</th><th>原交期</th><th>新交期</th><th>原因</th><th /></tr></thead>
          <tbody>
            {risky.map((r) => (
              <tr key={r.key}>
                <td className="num font-medium text-brand">{r.po.no} · {r.s.no}</td>
                <td>{supName(r.po.sup)}</td>
                <td className="max-w-60 truncate">{prod(r.line.sp).name}</td>
                <td>{r.po.bizLine}</td>
                <td className="num">{md(schedDate(r.s))}</td>
                <td className="num">{r.s.risk || r.s.proposal ? <span className="new-val">{md(r.s.risk?.newDate ?? r.s.proposal?.date)}</span> : <Tag tone="red">逾期未交</Tag>}</td>
                <td className="max-w-72 truncate text-tx2">{r.s.risk ? `${r.s.risk.reason}：${r.s.risk.detail}` : r.s.proposal?.reason ?? '超过交期仍未发货'}</td>
                <td><Link to={`/buyer/order-lines?focus=${r.key}`} className="text-brand hover:underline">处理</Link></td>
              </tr>
            ))}
          </tbody>
        </table>
      </Panel>
    </div>
  )
}

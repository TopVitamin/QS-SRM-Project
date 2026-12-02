import { CheckCircle2, CircleAlert, CircleX, FileUp, Paperclip, Plus, Trash2 } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router'
import { toast } from 'sonner'
import { Btn, Callout, Empty, Field, Flow, Input, KV, Modal, Panel, Section, Select, Status, Tag, Textarea, Timeline, ViewTabs } from '@/components/kit'
import { addDays, codeName, md, mdhm, money, qty } from '@/lib/format'
import { cn } from '@/lib/utils'
import { NOW, TODAY } from '@/store/seed'
import { daysBetween, poAmount, poQty, schedDate, schedTarget, timeoutInfo, useStore } from '@/store/store'
import type { PO, POLine } from '@/store/types'

export function respSummary(po: PO) {
  const c = { 待回复: 0, 已接受: 0, 建议交期: 0, 已拒绝: 0 }
  po.lines.forEach((l) => c[l.response]++)
  if (['草稿', '待审核', '待发布'].includes(po.status)) return <span className="text-tx3">未发布</span>
  if (c.已接受 === po.lines.length) return <Tag tone="green">{po.proxy ? '代录 · ' : ''}全部接受</Tag>
  return (
    <span className="flex flex-wrap gap-1">
      {c.已接受 > 0 && <Tag tone="green">接受 {c.已接受}</Tag>}
      {c.建议交期 > 0 && <Tag tone="purple">建议 {c.建议交期}</Tag>}
      {c.已拒绝 > 0 && <Tag tone="red">拒绝 {c.已拒绝}</Tag>}
      {c.待回复 > 0 && <Tag tone="blue">待回复 {c.待回复}</Tag>}
    </span>
  )
}

/* ================= 采购订单列表 ================= */
export function OrdersPage() {
  const { db, supName, wh } = useStore()
  const nav = useNavigate()
  const [view, setView] = useState('all')
  const [kw, setKw] = useState('')
  const statuses = ['草稿', '待审核', '待发布', '待确认', '履约中', '变更待确认', '已完成', '已关闭'] as const
  const list = db.pos.filter((p) => (view === 'all' || p.status === view) && (!kw || `${p.no}${p.erpNo ?? ''}${supName(p.sup)}`.includes(kw.trim())))
  return (
    <div className="p-4">
      <Panel>
        <div className="flex items-center gap-3 px-4 pt-3">
          <h1 className="shrink-0 whitespace-nowrap text-[16px] font-semibold">采购订单</h1>
          <span className="min-w-0 truncate text-xs text-tx3">一期由 SRM 建单，供应商确认后一对一推送 ERP 生成 CGDD</span>
          <div className="ml-auto flex gap-2">
            <Input value={kw} onChange={(e) => setKw(e.target.value)} placeholder="订单号 / CGDD / 供应商" className="h-8 w-56" />
            <Link to="/buyer/orders/import"><Btn icon={<FileUp className="size-3.5" />}>批量建单</Btn></Link>
            <Link to="/buyer/orders/new"><Btn kind="primary">＋ 新建订单</Btn></Link>
          </div>
        </div>
        <ViewTabs className="mt-1" value={view} onChange={setView} items={[{ key: 'all', label: '全部', count: db.pos.length }, ...statuses.map((s) => ({ key: s, label: s, count: db.pos.filter((p) => p.status === s).length, hot: s === '待审核' }))]} />
        <table className="grid-table">
          <thead>
            <tr><th>订单号</th><th>供应商</th><th>业务线</th><th>送货地</th><th className="rt">行数</th><th className="rt">数量</th><th className="rt">金额（含税）</th><th>业务状态</th><th>供应商回复</th><th>ERP</th><th>发布时间</th><th>跟单</th></tr>
          </thead>
          <tbody>
            {list.map((p) => {
              const to = timeoutInfo(p)
              return (
                <tr key={p.no} className="cursor-pointer" onClick={() => nav(`/buyer/orders/${p.no}`)}>
                  <td><div className="num font-medium text-brand">{p.no}</div><div className="num text-xs text-tx3">{p.erpNo ?? '—'}</div></td>
                  <td>{supName(p.sup)}</td>
                  <td>{p.bizLine}</td>
                  <td className="max-w-40 truncate">{wh(p.dest).name.replace('（代工逻辑仓）', '')}</td>
                  <td className="rt num">{p.lines.length}</td>
                  <td className="rt num">{qty(poQty(p))}</td>
                  <td className="rt num">{money(poAmount(p))}</td>
                  <td><Status v={p.status} />{to?.overdue && <Tag tone="red" className="ml-1">超时 {to.over}h</Tag>}</td>
                  <td>{respSummary(p)}</td>
                  <td><Status v={p.erp} /></td>
                  <td className="num text-xs text-tx2">{mdhm(p.publishedAt)}</td>
                  <td className="text-tx2">{p.buyer}</td>
                </tr>
              )
            })}
          </tbody>
        </table>
        {list.length === 0 && <Empty />}
      </Panel>
    </div>
  )
}

/* ================= 订单详情 ================= */
export function OrderDetailPage() {
  const { no } = useParams()
  const [sp, setSp] = useSearchParams()
  const { po: getPo, sup, wh, act, db } = useStore()
  const po = getPo(no!)
  const [tab, setTab] = useState('lines')
  const [changeOpen, setChangeOpen] = useState(false)
  const [proxyOpen, setProxyOpen] = useState(false)
  useEffect(() => {
    if (sp.get('proxy')) {
      setProxyOpen(true)
      setSp({}, { replace: true })
    }
  }, [sp, setSp])
  if (!po) return <Empty text="订单不存在" />
  const s = sup(po.sup)
  const to = timeoutInfo(po)
  const asns = db.asns.filter((a) => a.po === po.no)
  const shipped = po.lines.reduce((n, l) => n + l.schedules.reduce((m, x) => m + x.shipped, 0), 0)
  const received = po.lines.reduce((n, l) => n + l.schedules.reduce((m, x) => m + x.received, 0), 0)
  const st = po.status
  const flow: { label: string; sub?: string; state: 'done' | 'doing' | 'todo' | 'warn' }[] = [
    { label: '创建', sub: md(po.created), state: 'done' },
    { label: '内部审核', sub: po.approval === '已通过' ? '已通过' : po.approval, state: po.approval === '已通过' ? 'done' : st === '待审核' ? 'doing' : 'todo' },
    { label: '发布供应商', sub: po.publishedAt ? md(po.publishedAt) : undefined, state: po.publishedAt ? 'done' : st === '待发布' ? 'doing' : 'todo' },
    { label: '供应商确认', sub: po.respondedAt ? `${md(po.respondedAt)}${po.proxy ? ' 代录' : ''}` : to ? `已 ${to.hours}h` : undefined, state: ['履约中', '变更待确认', '已完成', '已关闭'].includes(st) ? 'done' : st === '待确认' ? 'doing' : 'todo' },
    { label: '推送 ERP', sub: po.erpNo?.slice(5) ?? (po.erp === '同步失败' ? '失败' : undefined), state: po.erp === '已同步' || po.erp === '待同步变更' ? 'done' : po.erp === '同步失败' ? 'warn' : 'todo' },
    { label: '发货', sub: shipped ? `${qty(shipped)}` : undefined, state: shipped >= poQty(po) ? 'done' : shipped > 0 ? 'doing' : 'todo' },
    { label: '收货入库', sub: received ? `${qty(received)}` : undefined, state: received >= poQty(po) ? 'done' : received > 0 ? 'doing' : 'todo' },
  ]
  const actions = (
    <>
      {st === '草稿' && <><Btn onClick={() => toast.info('编辑草稿（演示）')}>编辑</Btn><Btn kind="primary" onClick={() => { act.submitPO(po.no); toast.success('已提交审核，单级审核人：采购主管 陈刚') }}>提交审核</Btn></>}
      {st === '待审核' && <><Btn kind="danger" onClick={() => toast.info('驳回需填写原因（演示）')}>驳回</Btn><Btn kind="primary" onClick={() => { act.approvePO(po.no); toast.success('审核通过') }}>审核通过</Btn></>}
      {st === '待发布' && <Btn kind="primary" onClick={() => { act.publishPO(po.no); toast.success('已发布：供应商将在门户、手机端和微信服务号收到通知，24 小时内需回复') }}>发布给供应商</Btn>}
      {st === '待确认' && <><Btn onClick={() => { act.remind(po.no); toast.success('已催办') }}>催办</Btn><Btn kind={s.portal === '未开通' ? 'primary' : 'default'} onClick={() => setProxyOpen(true)}>代供应商确认</Btn></>}
      {st === '履约中' && <><Btn onClick={() => toast.info('关闭未发余额：需填写原因，关闭后不可反关闭（演示）')}>关闭未发余额</Btn><Btn kind="primary" onClick={() => setChangeOpen(true)}>发起变更</Btn></>}
      {st === '变更待确认' && <Btn onClick={() => { act.withdrawChange(po.no); toast.success('已撤回变更') }}>撤回变更</Btn>}
      <Btn kind="ghost" onClick={() => toast.success('已生成订单 PDF（演示）')}>打印 PDF</Btn>
    </>
  )
  return (
    <div className="mx-auto max-w-[1360px] p-4">
      <Panel className="mb-3 p-4">
        <div className="flex items-start gap-3">
          <div>
            <div className="flex items-center gap-2">
              <h1 className="num text-[20px] font-semibold">{po.no}</h1>
              <Status v={po.status} />
              {to?.overdue && <Tag tone="red">超时 {to.over} 小时 · {to.viewed ? '已查看未回复' : '未查看'}</Tag>}
              {po.proxy && <Tag tone="amber">采购代录</Tag>}
              {po.version > 1 && <Tag>第 {po.version} 版</Tag>}
            </div>
            <div className="mt-1 text-[13px] text-tx2">
              <Link to={`/buyer/suppliers/${s.code}`} className="hover:text-brand">{s.name}</Link>（{s.code}）· {po.bizLine} · 送 {wh(po.dest).name}（{wh(po.dest).mode}）
            </div>
          </div>
          <div className="ml-auto flex gap-2">{actions}</div>
        </div>
        <div className="mt-5 px-2"><Flow items={flow} /></div>
      </Panel>

      {st === '变更待确认' && po.change && (
        <div className="mb-3"><Callout tone="blue" title="变更待供应商确认" action={<Btn size="sm" onClick={() => { act.withdrawChange(po.no); toast.success('已撤回') }}>撤回变更</Btn>}>
          行 {po.change.line}{po.change.sched ? ` · 计划行 ${po.change.sched}` : ''} {po.change.field}：<span className="line-through">{po.change.field === '目的仓' ? wh(po.change.from).name : po.change.from}</span> → <b className="text-purple">{po.change.field === '目的仓' ? wh(po.change.to).name : po.change.to}</b>，原因：{po.change.reason}。供应商确认后新值生效并同步 ERP；供应商拒绝则保持原确认内容。
        </Callout></div>
      )}
      {po.erp === '同步失败' && <div className="mb-3"><Callout tone="red" title="推送 ERP 失败" action={<Link to="/buyer/integration"><Btn size="sm">去重推</Btn></Link>}>供应商已于 {mdhm(po.respondedAt)} 确认接单，推送 ERP 时接口超时，已自动重试 3 次。重推使用同一幂等键，不会重复建单；在 ERP 生成订单前供应商无法建发货单。</Callout></div>}

      <div className="grid grid-cols-[1fr_320px] gap-3">
        <Panel>
          <ViewTabs value={tab} onChange={setTab} items={[{ key: 'lines', label: '订单行与交货计划', count: po.lines.length }, { key: 'ship', label: '发运与收货', count: asns.length }, { key: 'log', label: '回复、变更与日志', count: po.log.length }]} />
          {tab === 'lines' && <LinesTable po={po} />}
          {tab === 'ship' && (
            <div className="p-4">
              {asns.length === 0 ? <Empty text="还没有发货单" sub="供应商在门户「待发货」中按可发数量创建发货单" /> : (
                <table className="grid-table">
                  <thead><tr><th>发货单</th><th>计划行</th><th className="rt">发货</th><th className="rt">实收</th><th>批号</th><th>通知单 / 入库单</th><th>预计到达</th><th>状态</th></tr></thead>
                  <tbody>{asns.map((a) => a.lines.map((l) => (
                    <tr key={a.no + l.sched}>
                      <td><Link className="num text-brand" to={`/buyer/asn?focus=${a.no}`}>{a.no}</Link></td>
                      <td className="num">{l.sched}</td>
                      <td className="rt num">{qty(l.qty)}</td>
                      <td className="rt num">{l.received !== undefined ? qty(l.received) : '—'}</td>
                      <td className="num">{l.batch}</td>
                      <td className="num text-xs">{a.noticeNo ?? '待 ERP 校验'}<br />{a.cgrk ?? ''}</td>
                      <td className="num">{mdhm(a.eta)}</td>
                      <td><Status v={a.status} /></td>
                    </tr>
                  )))}</tbody>
                </table>
              )}
            </div>
          )}
          {tab === 'log' && (
            <div className="p-4">
              <Timeline items={[...po.log].reverse().map((l) => ({
                title: <><b className="font-medium">{l.action}</b>{l.detail && <span className="text-tx2"> · {l.detail}</span>}</>,
                meta: `${l.at} · ${l.end} · ${l.who}`,
                tone: l.end === '采购端' ? 'blue' : l.end === '系统' || l.end === 'ERP' ? 'gray' : 'amber',
              }))} />
              <div className="mt-2 text-xs text-tx3">操作日志不可删除，记录操作人、时间、端来源、动作和变更前后值。</div>
            </div>
          )}
        </Panel>
        <div className="space-y-3">
          <Section title="订单信息">
            <KV cols={1} labelWidth={76} items={[
              ['订单金额', <b className="num">{money(poAmount(po))}</b>],
              ['关联合同', <span className="num">{po.contract}</span>],
              ['ERP 订单', po.erpNo ? <span className="num">{po.erpNo}</span> : <Status v={po.erp} />],
              ['审核', <Status v={po.approval === '—' ? '未提交' : po.approval} />],
              ['来源', po.source],
              ['跟单', po.buyer],
              ['创建', <span className="num">{po.created}</span>],
              ['发布', <span className="num">{po.publishedAt ?? '—'}</span>],
              ['供应商查看', <span className="num">{po.viewedAt ?? '未查看'}</span>],
              ['供应商回复', <span className="num">{po.respondedAt ?? '—'}</span>],
              ['备注', po.remark ?? '—'],
            ]} />
          </Section>
          <Section title="供应商联系人">
            {s.contacts.map((c) => (
              <div key={c.name} className="flex items-center gap-2 py-1 text-[12.5px]">
                <span className="w-16 text-tx3">{c.role}</span>
                <span>{c.name}</span>
                <span className="num text-tx3">{c.phone}</span>
                {c.wechat && <Tag tone="green" className="ml-auto">已绑微信</Tag>}
              </div>
            ))}
          </Section>
        </div>
      </div>
      <ChangeModal po={po} open={changeOpen} onClose={() => setChangeOpen(false)} />
      <ProxyModal po={po} open={proxyOpen} onClose={() => setProxyOpen(false)} />
    </div>
  )
}

function LinesTable({ po }: { po: PO }) {
  const { prod } = useStore()
  return (
    <table className="grid-table">
      <thead><tr><th style={{ width: 54 }}>行号</th><th>商品</th><th className="rt">数量</th><th className="rt">含税单价</th><th className="rt">金额</th><th>计划行</th><th className="rt">计划数量</th><th>要求交期</th><th>承诺交期</th><th className="rt">已发 / 已收</th><th>供应商回复</th></tr></thead>
      <tbody>
        {po.lines.map((l) => l.schedules.map((s, i) => (
          <tr key={l.no + s.no} className={cn(i > 0 && '[&>td]:border-t-0')}>
            {i === 0 && <>
              <td rowSpan={l.schedules.length} className="num align-top font-medium">{l.no}</td>
              <td rowSpan={l.schedules.length} className="align-top"><div className="font-medium">{prod(l.sp).name}</div><div className="num text-xs text-tx3">{l.sp} · {prod(l.sp).spec}</div></td>
              <td rowSpan={l.schedules.length} className="rt num align-top">{qty(l.qty)}</td>
              <td rowSpan={l.schedules.length} className="rt num align-top">{money(l.price)}</td>
              <td rowSpan={l.schedules.length} className="rt num align-top">{money(l.qty * l.price)}</td>
            </>}
            <td className="num whitespace-nowrap">{s.no}</td>
            <td className="rt num">{qty(schedTarget(s))}</td>
            <td className="num">{md(s.needDate)}</td>
            <td className="num">{s.risk ? <><span className="old-val">{md(schedDate(s))}</span><span className="new-val">{md(s.risk.newDate)}</span></> : s.proposal ? <span className="new-val">{md(s.proposal.date)} 建议</span> : md(s.promiseDate)}</td>
            <td className="rt num whitespace-nowrap text-tx2">{qty(s.shipped)} / {qty(s.received)}</td>
            {i === 0 && <td rowSpan={l.schedules.length} className="align-top"><Status v={l.response} />{l.rejectReason && <div className="mt-1 text-xs text-danger">{l.rejectReason}</div>}</td>}
          </tr>
        )))}
        <tr><td colSpan={4} className="text-right text-tx3">合计</td><td className="rt num font-semibold">{money(poAmount(po))}</td><td colSpan={6} className="text-xs text-tx3">价格为供应商确认时固化的协议价快照，后续调价不回改本单</td></tr>
      </tbody>
    </table>
  )
}

function ChangeModal({ po, open, onClose }: { po: PO; open: boolean; onClose: () => void }) {
  const { act, prod, db, wh } = useStore()
  const [field, setField] = useState<'交期' | '数量' | '目的仓'>('交期')
  const [key, setKey] = useState(`${po.lines[0].no}:${po.lines[0].schedules.at(-1)!.no}`)
  const [val, setVal] = useState('')
  const [reason, setReason] = useState('')
  const [ln, sn] = key.split(':')
  const line = po.lines.find((l) => String(l.no) === ln)!
  const s = line.schedules.find((x) => x.no === sn)!
  const err = field === '数量' && val && Number(val) < s.shipped ? `不能小于已发数量 ${qty(s.shipped)}` : ''
  const from = field === '交期' ? schedDate(s) : field === '数量' ? qty(schedTarget(s)) : po.dest
  return (
    <Modal open={open} onOpenChange={(v) => !v && onClose()} title="发起订单变更" width={560}
      footer={<><Btn onClick={onClose}>取消</Btn><Btn kind="primary" disabled={!val || !reason || !!err} onClick={() => {
        act.startChange(po.no, { line: line.no, sched: field === '目的仓' ? undefined : s.no, field, from, to: field === '数量' ? qty(Number(val)) : val, reason, at: NOW })
        toast.success('已发起变更，等待供应商确认后同步 ERP')
        onClose()
      }}>提交给供应商确认</Btn></>}>
      <Callout tone="blue" title="变更需要供应商重新确认">供应商确认前，ERP 仍按原内容执行；供应商拒绝则保持原确认内容。只关闭未发余额请用「关闭未发余额」。</Callout>
      <div className="mt-4 grid grid-cols-2 gap-3">
        <Field label="变更类型" required><Select value={field} onChange={(e) => { setField(e.target.value as typeof field); setVal('') }} options={[{ v: '交期', l: '调整交期' }, { v: '数量', l: '调整数量' }, { v: '目的仓', l: '变更目的仓' }]} /></Field>
        {field !== '目的仓' && (
          <Field label="计划行" required>
            <Select value={key} onChange={(e) => setKey(e.target.value)} options={po.lines.flatMap((l) => l.schedules.filter((x) => x.shipped < schedTarget(x)).map((x) => ({ v: `${l.no}:${x.no}`, l: `${x.no} · ${prod(l.sp).name.slice(0, 12)} · ${md(schedDate(x))}` })))} />
          </Field>
        )}
        <Field label="原值"><Input disabled value={field === '目的仓' ? wh(from).name : from} /></Field>
        <Field label="新值" required hint={err && <span className="text-danger">{err}</span>}>
          {field === '交期' && <Input type="date" value={val} min={TODAY} onChange={(e) => setVal(e.target.value)} />}
          {field === '数量' && <Input type="number" value={val} onChange={(e) => setVal(e.target.value)} placeholder={`已发 ${qty(s.shipped)}`} />}
          {field === '目的仓' && <Select value={val} onChange={(e) => setVal(e.target.value)} options={[{ v: '', l: '请选择' }, ...db.warehouses.filter((w) => w.code !== po.dest).map((w) => ({ v: w.code, l: `${w.name}（${w.mode}）` }))]} />}
        </Field>
        <Field label="变更原因" required className="col-span-2"><Textarea value={reason} onChange={(e) => setReason(e.target.value)} placeholder="例：亚马逊美西补货计划下调" /></Field>
      </div>
    </Modal>
  )
}

function ProxyModal({ po, open, onClose }: { po: PO; open: boolean; onClose: () => void }) {
  const { act, sup } = useStore()
  const [kind, setKind] = useState('微信聊天记录截图')
  const [note, setNote] = useState('')
  const [file, setFile] = useState(false)
  const s = sup(po.sup)
  return (
    <Modal open={open} onOpenChange={(v) => !v && onClose()} title="代供应商确认接单" width={540}
      footer={<><Btn onClick={onClose}>取消</Btn><Btn kind="primary" disabled={!file || !note} onClick={() => { act.proxyConfirm(po.no, `${kind}：${note}`); toast.success('代录完成，订单已推送 ERP'); onClose() }}>确认代录</Btn></>}>
      {s.portal === '已开通' && <div className="mb-3"><Callout tone="amber" title="该供应商已开通门户">已上线供应商原则上应自行确认；仅在突发离线等特殊情况下代录，并需上传依据。</Callout></div>}
      <div className="space-y-3">
        <KV cols={1} items={[['供应商', `${s.name}（${s.portal}）`], ['订单', `${po.no} · ${po.lines.length} 行 · 全部按要求交期接受`]]} />
        <Field label="代录依据类型" required><Select value={kind} onChange={(e) => setKind(e.target.value)} options={['微信聊天记录截图', '邮件回复', '电话录音', '盖章回传件'].map((x) => ({ v: x, l: x }))} /></Field>
        <Field label="依据附件" required>
          {file ? <div className="flex items-center gap-2 rounded-md border border-line px-3 py-2 text-[12.5px]"><Paperclip className="size-3.5 text-tx3" />微信截图_谢老板_1202.png<Btn kind="link" size="sm" className="ml-auto" onClick={() => setFile(false)}>移除</Btn></div>
            : <button onClick={() => setFile(true)} className="flex h-16 w-full items-center justify-center rounded-md border border-dashed border-line text-[12.5px] text-tx3 hover:border-brand hover:text-brand">点击上传截图 / 文件</button>}
        </Field>
        <Field label="说明" required><Textarea value={note} onChange={(e) => setNote(e.target.value)} placeholder="例：谢老板 12/2 09:20 微信回复「可以做，12/20 送到」" /></Field>
        <div className="text-xs text-tx3">代录同样受合同、供货准入、协议价和可发数量全部规则约束，操作记录为「张伟（代录）」并保留依据。</div>
      </div>
    </Modal>
  )
}

/* ================= 新建订单 ================= */
interface DraftLine { sp: string; schedules: { date: string; qty: number }[] }

function useGates(supCode: string, lines: DraftLine[]) {
  const { db, sup, rel, prod } = useStore()
  return useMemo(() => {
    if (!supCode) return []
    const s = sup(supCode)
    const exp = s.licenses.filter((l) => l.expire !== '长期' && l.expire < TODAY)
    const con = db.contracts.find((c) => c.sup === supCode && c.review === '审查通过' && c.start <= TODAY && c.end >= TODAY)
    const g: { ok: 'pass' | 'warn' | 'block'; title: string; desc: string }[] = []
    g.push(s.status === '暂停合作' || s.status === '已淘汰'
      ? { ok: 'block', title: `供应商状态：${s.status}`, desc: '暂停合作或已淘汰的供应商不能新建订单，在途订单不受影响' }
      : exp.length ? { ok: 'block', title: '核心证照已过期', desc: exp.map((e) => e.name).join('、') }
        : { ok: s.status === '观察' ? 'warn' : 'pass', title: `供应商状态：${s.status}`, desc: s.status === '观察' ? '观察期供应商可下单，建议关注交付' : '证照均在有效期内' })
    g.push(con ? { ok: daysBetween(TODAY, con.end) <= 30 ? 'warn' : 'pass', title: `有效合同 ${con.no}`, desc: `${con.title}，有效至 ${con.end}${daysBetween(TODAY, con.end) <= 30 ? `（${daysBetween(TODAY, con.end)} 天后到期，请推动续签）` : ''}` }
      : { ok: 'block', title: '没有有效期内的已审查合同', desc: '请先在合同中完成审查归档' })
    for (const l of lines.filter((x) => x.sp)) {
      const r = rel(supCode, l.sp)
      const p = prod(l.sp)
      const total = l.schedules.reduce((a, x) => a + (x.qty || 0), 0)
      if (!r || r.status !== '有效') g.push({ ok: 'block', title: `${l.sp} 未完成供货准入`, desc: r ? '供货关系审批中，暂不能下单' : '该供应商未准入此商品' })
      else {
        if (r.priceValidTo < TODAY) g.push({ ok: 'block', title: `${l.sp} 协议价已过期`, desc: `协议价有效至 ${r.priceValidTo}` })
        if (p.lithium) {
          const bad = ['UN38.3', 'MSDS', '运输鉴定'].filter((t) => { const c = r.certs.find((x) => x.type === t); return !c || (c.expire !== '长期' && c.expire < TODAY) })
          if (bad.length) g.push({ ok: 'block', title: `${l.sp} 锂电合规文件缺失或过期`, desc: `${bad.join('、')}，海运与亚马逊入仓必需（OPEN-10 建议默认阻断）` })
        }
        if (total > 0 && total < r.moq) g.push({ ok: 'warn', title: `${l.sp} 低于 MOQ`, desc: `下单 ${qty(total)}，MOQ ${qty(r.moq)}，需填写原因后放行（OPEN-02 默认方案）` })
      }
    }
    return g
  }, [supCode, lines, db, sup, rel, prod])
}

export function OrderNewPage() {
  const { db, rel, prod, act } = useStore()
  const nav = useNavigate()
  const [supCode, setSupCode] = useState('SUP-003')
  const [biz, setBiz] = useState<PO['bizLine']>('跨境B2C')
  const [dest, setDest] = useState('WH-SZ01')
  const [lines, setLines] = useState<DraftLine[]>([{ sp: 'SP-10088', schedules: [{ date: '2027-01-12', qty: 2000 }, { date: '2027-01-26', qty: 1000 }] }])
  const gates = useGates(supCode, lines)
  const blocked = gates.some((g) => g.ok === 'block')
  const catalog = db.supply.filter((r) => r.sup === supCode)
  const amount = lines.reduce((a, l) => a + (rel(supCode, l.sp)?.price ?? 0) * l.schedules.reduce((m, x) => m + (x.qty || 0), 0), 0)
  const setLine = (i: number, f: (l: DraftLine) => DraftLine) => setLines((ls) => ls.map((l, j) => (j === i ? f(l) : l)))
  const create = (submit: boolean) => {
    const no = `PO-2412-${String(100 + db.pos.length).padStart(4, '0')}`
    const pol: POLine[] = lines.filter((l) => l.sp).map((l, i) => ({
      no: (i + 1) * 10, sp: l.sp, price: rel(supCode, l.sp)!.price, tax: 13, response: '待回复',
      qty: l.schedules.reduce((a, x) => a + x.qty, 0),
      schedules: l.schedules.map((x, k) => ({ no: `${(i + 1) * 10}-${k + 1}`, needDate: x.date, needQty: x.qty, shipped: 0, received: 0 })),
    }))
    const con = db.contracts.find((c) => c.sup === supCode && c.review === '审查通过' && c.end >= TODAY)!
    act.addPOs([{ no, sup: supCode, bizLine: biz, dest, status: submit ? '待审核' : '草稿', approval: submit ? '审核中' : '—', erp: '未推送', buyer: '张伟', created: NOW, contract: con.no, source: '手工', version: 1, lines: pol,
      log: [{ at: NOW, who: '张伟', end: '采购端', action: submit ? '创建并提交审核' : '保存草稿' }] }])
    toast.success(submit ? `${no} 已提交审核` : `${no} 已保存草稿`)
    nav(`/buyer/orders/${no}`)
  }
  return (
    <div className="mx-auto max-w-[1360px] p-4">
      <div className="mb-3 flex items-end">
        <div><h1 className="text-[18px] font-semibold">新建采购订单</h1><div className="mt-1 text-xs text-tx3">选择供应商后，系统实时校验三项前置条件，协议价自动带出且不可修改</div></div>
        <div className="ml-auto flex gap-2"><Btn onClick={() => nav(-1)}>取消</Btn><Btn disabled={blocked} onClick={() => create(false)}>保存草稿</Btn><Btn kind="primary" disabled={blocked} onClick={() => create(true)}>提交审核</Btn></div>
      </div>
      <div className="grid grid-cols-[1fr_340px] gap-3">
        <div className="space-y-3">
          <Section title="基本信息">
            <div className="grid grid-cols-3 gap-3">
              <Field label="供应商" required><Select value={supCode} onChange={(e) => { setSupCode(e.target.value); setLines([{ sp: '', schedules: [{ date: addDays(TODAY, 35), qty: 0 }] }]) }} options={db.suppliers.map((s) => ({ v: s.code, l: `${s.code} ${s.short}（${s.status}）` }))} /></Field>
              <Field label="业务线" required><Select value={biz} onChange={(e) => setBiz(e.target.value as PO['bizLine'])} options={['跨境B2C', '国内电商', '独立站', 'B2B批发', '物料直送'].map((x) => ({ v: x, l: x }))} /></Field>
              <Field label="送货地" required hint={db.warehouses.find((w) => w.code === dest)?.mode}><Select value={dest} onChange={(e) => setDest(e.target.value)} options={db.warehouses.map((w) => ({ v: w.code, l: w.name }))} /></Field>
            </div>
          </Section>
          <Section title="订单行与交货计划" extra={<Btn size="sm" icon={<Plus className="size-3.5" />} onClick={() => setLines((l) => [...l, { sp: '', schedules: [{ date: addDays(TODAY, 35), qty: 0 }] }])}>添加商品</Btn>} bodyClass="p-0">
            <table className="grid-table">
              <thead><tr><th style={{ width: 50 }}>行号</th><th>商品（仅显示该供应商已准入的商品）</th><th className="rt">协议价</th><th>交货计划（日期 · 数量）</th><th className="rt">小计</th><th style={{ width: 40 }} /></tr></thead>
              <tbody>
                {lines.map((l, i) => {
                  const r = l.sp ? rel(supCode, l.sp) : undefined
                  const total = l.schedules.reduce((a, x) => a + (x.qty || 0), 0)
                  return (
                    <tr key={i}>
                      <td className="num align-top">{(i + 1) * 10}</td>
                      <td className="align-top">
                        <Select value={l.sp} onChange={(e) => setLine(i, (x) => ({ ...x, sp: e.target.value }))} options={[{ v: '', l: '选择商品' }, ...catalog.map((c) => ({ v: c.sp, l: `${codeName(c.sp, prod(c.sp).name)}${c.status !== '有效' ? '（准入审批中）' : ''}` }))]} />
                        {r && <div className="mt-1 text-xs text-tx3">MOQ {qty(r.moq)} · 标准交期 {r.leadDays} 天 · 箱规 {r.boxQty}/箱 · 供方料号 {r.supPart}{prod(l.sp).lithium && ' · 锂电'}</div>}
                      </td>
                      <td className="rt num align-top">{r ? money(r.price) : '—'}</td>
                      <td className="align-top">
                        {l.schedules.map((s, k) => (
                          <div key={k} className="mb-1 flex items-center gap-1.5">
                            <span className="num w-9 text-xs text-tx3">{(i + 1) * 10}-{k + 1}</span>
                            <Input type="date" className="h-7 w-[136px]" value={s.date} onChange={(e) => setLine(i, (x) => ({ ...x, schedules: x.schedules.map((y, j) => (j === k ? { ...y, date: e.target.value } : y)) }))} />
                            <Input type="number" className="h-7 w-24" value={s.qty || ''} placeholder="数量" onChange={(e) => setLine(i, (x) => ({ ...x, schedules: x.schedules.map((y, j) => (j === k ? { ...y, qty: Number(e.target.value) } : y)) }))} />
                            {l.schedules.length > 1 && <button className="text-tx3 hover:text-danger" onClick={() => setLine(i, (x) => ({ ...x, schedules: x.schedules.filter((_, j) => j !== k) }))}><Trash2 className="size-3.5" /></button>}
                          </div>
                        ))}
                        <Btn kind="link" size="sm" onClick={() => setLine(i, (x) => ({ ...x, schedules: [...x.schedules, { date: addDays(x.schedules.at(-1)!.date, 14), qty: 0 }] }))}>＋ 分批交货</Btn>
                      </td>
                      <td className="rt num align-top">{r ? money(r.price * total) : '—'}<div className="text-xs text-tx3">{qty(total)} {prod(l.sp).unit}</div></td>
                      <td className="align-top"><button className="text-tx3 hover:text-danger" onClick={() => setLines((ls) => ls.filter((_, j) => j !== i))}><Trash2 className="size-4" /></button></td>
                    </tr>
                  )
                })}
                <tr><td colSpan={4} className="text-right text-tx3">订单金额（含税）</td><td className="rt num text-[15px] font-semibold">{money(amount)}</td><td /></tr>
              </tbody>
            </table>
          </Section>
        </div>
        <div className="space-y-3">
          <Section title="下单前置校验" extra={blocked ? <Tag tone="red">不可提交</Tag> : <Tag tone="green">可提交</Tag>}>
            <div className="space-y-2.5">
              {gates.map((g, i) => (
                <div key={i} className="flex gap-2">
                  {g.ok === 'pass' ? <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-ok" /> : g.ok === 'warn' ? <CircleAlert className="mt-0.5 size-4 shrink-0 text-warn" /> : <CircleX className="mt-0.5 size-4 shrink-0 text-danger" />}
                  <div><div className={cn('text-[13px] font-medium', g.ok === 'block' && 'text-danger')}>{g.title}</div><div className="text-xs leading-relaxed text-tx3">{g.desc}</div></div>
                </div>
              ))}
            </div>
            <div className="mt-3 border-t border-line2 pt-3 text-xs leading-relaxed text-tx3">规则：供应商状态正常且证照有效、存在有效期内已审查合同、商品已准入且协议价有效，任一不满足硬性阻断。可以试试：添加商品「SP-10090 磁吸移动电源」（MSDS 已过期，锂电类阻断），或切换供应商为「铭达五金」（暂停合作）。</div>
          </Section>
          <Section title="提交后会发生什么">
            <Timeline items={[
              { title: '采购主管单级审核', meta: '审核人：陈刚', tone: 'blue' },
              { title: '发布给供应商', meta: '门户 + 手机端 + 微信服务号，24 小时内回复' },
              { title: '供应商逐行确认', meta: '接受 / 建议交期 / 拒绝（必填原因）' },
              { title: '全部行一致后推送 ERP', meta: '生成 CGDD 并固化价格快照' },
            ]} />
          </Section>
        </div>
      </div>
    </div>
  )
}

/* ================= 批量建单 ================= */
const SAMPLE = `SKU\t数量\t要求交期\t业务线\t目的仓
SP-10023\t8000\t2027-01-20\t跨境B2C\tWH-SZ01
SP-10024\t5000\t2027-01-20\t跨境B2C\tWH-SZ01
SP-10031\t1500\t2027-01-25\t跨境B2C\tWH-SZ01
SP-10088\t3000\t2027-01-18\t跨境B2C\tWH-SZ01
SP-10090\t2000\t2027-01-18\t跨境B2C\tWH-SZ01
SP-20117\t20000\t2027-01-08\t国内电商\tWH-DG01
SP-20120\t3000\t2027-01-08\t国内电商\tWH-DG01
SP-60002\t2000\t2027-01-15\t独立站\tWH-SZ01`

export function OrderImportPage() {
  const { db, prod, supName, act } = useStore()
  const nav = useNavigate()
  const [text, setText] = useState(SAMPLE)
  const [parsed, setParsed] = useState(false)
  const rows = useMemo(() => text.trim().split('\n').slice(1).map((ln, i) => {
    const [sp, q, date, biz, dest] = ln.split(/\t|,/).map((x) => x.trim())
    const r = db.supply.find((x) => x.sp === sp && x.primary && x.status === '有效')
    const s = r && db.suppliers.find((x) => x.code === r.sup)
    const con = r && db.contracts.find((c) => c.sup === r.sup && c.review === '审查通过' && c.end >= TODAY)
    let issue: { lv: 'block' | 'warn'; msg: string } | undefined
    if (!r) issue = { lv: 'block', msg: '没有已准入的默认供应商' }
    else if (s!.status === '暂停合作' || s!.status === '已淘汰') issue = { lv: 'block', msg: `默认供应商${s!.short}已${s!.status}，请改选二供` }
    else if (!con) issue = { lv: 'block', msg: '默认供应商无有效合同' }
    else if (prod(sp).lithium && r.certs.some((c) => c.expire !== '长期' && c.expire < TODAY)) issue = { lv: 'block', msg: `${r.certs.find((c) => c.expire < TODAY)!.type} 已过期` }
    else if (Number(q) < r.moq) issue = { lv: 'warn', msg: `低于 MOQ ${qty(r.moq)}` }
    return { i, sp, qty: Number(q), date, biz: biz as PO['bizLine'], dest, rel: r, issue }
  }), [text, db, prod])
  const ok = rows.filter((r) => r.issue?.lv !== 'block')
  const groups = useMemo(() => {
    const m = new Map<string, typeof rows>()
    ok.forEach((r) => { const k = `${r.rel!.sup}|${r.biz}|${r.dest}`; m.set(k, [...(m.get(k) ?? []), r]) })
    return [...m.entries()]
  }, [ok])
  const gen = () => {
    const base = 100 + db.pos.length
    const list: PO[] = groups.map(([k, rs], gi) => {
      const [sup, biz, dest] = k.split('|')
      const con = db.contracts.find((c) => c.sup === sup && c.review === '审查通过' && c.end >= TODAY)!
      return { no: `PO-2412-${String(base + gi).padStart(4, '0')}`, sup, bizLine: biz as PO['bizLine'], dest, status: '草稿', approval: '—', erp: '未推送', buyer: '张伟', created: NOW, contract: con.no, source: '需求导入', version: 1,
        lines: rs.map((r, i) => ({ no: (i + 1) * 10, sp: r.sp, qty: r.qty, price: r.rel!.price, tax: 13, response: '待回复' as const, schedules: [{ no: `${(i + 1) * 10}-1`, needDate: r.date, needQty: r.qty, shipped: 0, received: 0 }] })),
        log: [{ at: NOW, who: '张伟', end: '采购端', action: '导入补货需求生成草稿', detail: '需求批次 IMP-20261202-01' }] }
    })
    act.addPOs(list)
    toast.success(`已生成 ${list.length} 张草稿订单，请逐张核对后提交审核`)
    nav('/buyer/orders')
  }
  return (
    <div className="mx-auto max-w-[1360px] p-4">
      <div className="mb-3"><h1 className="text-[18px] font-semibold">批量建单</h1><div className="mt-1 text-xs text-tx3">把计划部的补货需求表粘贴进来，系统按默认供应商、业务线和目的仓自动拆成多张草稿订单，并逐行跑前置校验</div></div>
      <div className="grid grid-cols-[420px_1fr] gap-3">
        <Section title="① 粘贴补货需求" extra={<Btn size="sm" kind="link" onClick={() => setText(SAMPLE)}>恢复示例</Btn>}>
          <Textarea value={text} onChange={(e) => { setText(e.target.value); setParsed(false) }} className="num h-[300px] text-xs" />
          <div className="mt-2 text-xs text-tx3">列：SKU、数量、要求交期、业务线、目的仓；可直接从 Excel 复制。</div>
          <Btn kind="primary" className="mt-3 w-full" onClick={() => setParsed(true)}>解析并校验 {rows.length} 行</Btn>
        </Section>
        <div className="space-y-3">
          {!parsed ? <Panel><Empty text="解析后在这里预览拆单结果" /></Panel> : (
            <>
              <Section title={`② 校验结果 · ${rows.length} 行`} extra={<span className="text-xs"><b className="text-ok">{rows.filter((r) => !r.issue).length}</b> 通过 · <b className="text-warn">{rows.filter((r) => r.issue?.lv === 'warn').length}</b> 提醒 · <b className="text-danger">{rows.filter((r) => r.issue?.lv === 'block').length}</b> 阻断</span>} bodyClass="p-0">
                <table className="grid-table compact">
                  <thead><tr><th>SKU</th><th>商品</th><th className="rt">数量</th><th>交期</th><th>默认供应商</th><th>校验</th></tr></thead>
                  <tbody>{rows.map((r) => (
                    <tr key={r.i}>
                      <td className="num">{r.sp}</td><td className="max-w-56 truncate">{prod(r.sp).name}</td><td className="rt num">{qty(r.qty)}</td><td className="num">{md(r.date)}</td>
                      <td>{r.rel ? supName(r.rel.sup) : '—'}</td>
                      <td>{!r.issue ? <Tag tone="green">通过</Tag> : <Tag tone={r.issue.lv === 'block' ? 'red' : 'amber'}>{r.issue.msg}</Tag>}</td>
                    </tr>
                  ))}</tbody>
                </table>
              </Section>
              <Section title={`③ 将生成 ${groups.length} 张草稿订单`} extra={<Btn kind="primary" disabled={!groups.length} onClick={gen}>生成草稿</Btn>}>
                <div className="grid grid-cols-2 gap-2">
                  {groups.map(([k, rs]) => {
                    const [sup, biz, dest] = k.split('|')
                    return (
                      <div key={k} className="rounded-md border border-line p-3">
                        <div className="flex items-center gap-2"><b>{supName(sup)}</b><Tag>{biz}</Tag><span className="ml-auto text-xs text-tx3">{db.warehouses.find((w) => w.code === dest)?.name}</span></div>
                        {rs.map((r) => <div key={r.i} className="mt-1 flex text-xs text-tx2"><span className="truncate">{r.sp} {prod(r.sp).name}</span><span className="num ml-auto pl-2">{qty(r.qty)} · {md(r.date)}</span></div>)}
                        <div className="num mt-2 border-t border-line2 pt-1.5 text-right text-[12.5px] font-semibold">{money(rs.reduce((a, r) => a + r.qty * r.rel!.price, 0))}</div>
                      </div>
                    )
                  })}
                </div>
                {rows.some((r) => r.issue?.lv === 'block') && <div className="mt-3 text-xs text-danger">被阻断的行不会生成订单，请处理后重新导入。</div>}
              </Section>
            </>
          )}
        </div>
      </div>
    </div>
  )
}

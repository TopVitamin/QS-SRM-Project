import { Lock, RefreshCw } from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { toast } from 'sonner'
import { Btn, Callout, Empty, Field, Input, KV, Modal, Panel, Section, Status, Tag, ViewTabs } from '@/components/kit'
import { md, mdhm, money, qty } from '@/lib/format'
import { cn } from '@/lib/utils'
import { statementTotals, useStore } from '@/store/store'
import type { Statement } from '@/store/types'

export function Formula({ st }: { st: Statement }) {
  const t = statementTotals(st)
  const cell = (label: string, v: number, sign?: string, tone?: string) => (
    <div className="flex items-center gap-3">
      {sign && <span className="text-[18px] text-tx3">{sign}</span>}
      <div>
        <div className="text-xs text-tx3">{label}</div>
        <div className={cn('num text-[17px] font-semibold', tone)}>{money(Math.abs(v))}</div>
      </div>
    </div>
  )
  return (
    <div className="flex flex-wrap items-center gap-4 rounded-lg bg-head px-4 py-3">
      {cell('已审核入库（CGRK）', t.inAmt)}
      {cell('已审核采退（CTCK）', t.retAmt, '−')}
      {cell('扣款 / 费用调整', t.adj, t.adj < 0 ? '−' : '+', t.adj < 0 ? 'text-danger' : undefined)}
      {cell('本期冲抵预付', t.prepay, '−')}
      <span className="text-[18px] text-tx3">=</span>
      <div><div className="text-xs text-tx3">本期应结金额</div><div className="num text-[22px] font-bold text-brand">{money(t.total)}</div></div>
    </div>
  )
}

/* ================= 对账列表 ================= */
export function StatementsPage() {
  const { db, supName, act } = useStore()
  const nav = useNavigate()
  const [view, setView] = useState('all')
  const statuses = ['待发送', '待供应商确认', '供应商有异议', '已确认', '已开票', '已付款'] as const
  const list = db.statements.filter((s) => view === 'all' || s.status === view).sort((a, b) => statementTotals(b).disputes - statementTotals(a).disputes || (a.status === '待发送' ? -1 : 1))
  const toSend = db.statements.filter((s) => s.status === '待发送')
  return (
    <div className="p-4">
      <Panel>
        <div className="flex items-center gap-3 px-4 pt-3">
          <h1 className="shrink-0 whitespace-nowrap text-[16px] font-semibold">对账</h1>
          <span className="min-w-0 truncate text-xs text-tx3">每月 1 日 02:00 按供应商自动归集上月 ERP 已审核入库单与采退单；同一张入库单只能进入一张有效对账单</span>
          <Btn kind="primary" className="ml-auto" disabled={!toSend.length} onClick={() => { toSend.forEach((s) => act.sendStatement(s.no)); toast.success(`已发送 ${toSend.length} 张对账单给供应商`) }}>批量发送待发送（{toSend.length}）</Btn>
        </div>
        <ViewTabs className="mt-1" value={view} onChange={setView} items={[{ key: 'all', label: '全部', count: db.statements.length }, ...statuses.map((s) => ({ key: s, label: s === '已确认' ? '已确认待开票' : s, count: db.statements.filter((x) => x.status === s).length, hot: s === '供应商有异议' }))]} />
        <table className="grid-table">
          <thead><tr><th>对账单</th><th>供应商</th><th>期间</th><th className="rt">入库</th><th className="rt">采退</th><th className="rt">扣款调整</th><th className="rt">预付冲抵</th><th className="rt">应结金额</th><th>差异</th><th>状态</th><th>金蝶</th></tr></thead>
          <tbody>{list.map((s) => {
            const t = statementTotals(s)
            return (
              <tr key={s.no} className="cursor-pointer" onClick={() => nav(`/buyer/statements/${s.no}`)}>
                <td className="num font-medium text-brand">{s.no}</td><td>{supName(s.sup)}</td><td className="num">{s.period}</td>
                <td className="rt num">{money(t.inAmt)}</td><td className="rt num">{t.retAmt ? `−${money(t.retAmt)}` : '—'}</td>
                <td className={cn('rt num', t.adj < 0 && 'text-danger')}>{t.adj ? money(t.adj) : '—'}</td><td className="rt num">{t.prepay ? `−${money(t.prepay)}` : '—'}</td>
                <td className="rt num font-semibold">{money(t.total)}</td>
                <td>{t.disputes ? <Tag tone="red">{t.disputes} 条异议</Tag> : <span className="text-tx3">—</span>}</td>
                <td><Status v={s.status} /></td><td><Status v={s.kingdee === '—' ? '未推送' : s.kingdee} /></td>
              </tr>
            )
          })}</tbody>
        </table>
      </Panel>
    </div>
  )
}

/* ================= 对账详情 ================= */
export function StatementDetailPage() {
  const { no } = useParams()
  const { db, sup, prod, act } = useStore()
  const st = db.statements.find((s) => s.no === no)
  const [tab, setTab] = useState('lines')
  if (!st) return <Empty text="对账单不存在" />
  const t = statementTotals(st)
  const s = sup(st.sup)
  const inv = db.invoices.filter((i) => i.statement === st.no)
  const pays = db.payments.filter((p) => p.ref === st.no)
  const lines = [...st.lines].sort((a, b) => Number(!!b.dispute) - Number(!!a.dispute))
  return (
    <div className="mx-auto max-w-[1360px] p-4">
      <Panel className="mb-3 p-4">
        <div className="flex items-start gap-3">
          <div>
            <div className="flex items-center gap-2"><h1 className="num text-[20px] font-semibold">{st.no}</h1><Status v={st.status} />{t.disputes > 0 && <Tag tone="red">{t.disputes} 条异议</Tag>}</div>
            <div className="mt-1 text-[13px] text-tx2">{s.name}（{s.code}）· 账期 {st.period} · {s.settlement} · 生成 {mdhm(st.generated)}{st.sentAt && ` · 发送 ${mdhm(st.sentAt)}`}</div>
          </div>
          <div className="ml-auto flex gap-2">
            {st.status === '待发送' && <Btn kind="primary" onClick={() => { act.sendStatement(st.no); toast.success('已发送，供应商可在门户或手机端确认') }}>发送给供应商</Btn>}
            {st.status === '供应商有异议' && <>
              <Btn onClick={() => { act.resolveDispute(st.no, false); toast.success('已维持扣款并附说明，重新发送') }}>维持扣款并说明</Btn>
              <Btn kind="primary" onClick={() => { act.resolveDispute(st.no, true); toast.success('已撤回有异议的扣款单，对账单重新发送') }}>撤回该扣款并重发</Btn>
            </>}
            <Btn kind="ghost" onClick={() => toast.success('已导出对账明细 Excel（演示）')}>导出明细</Btn>
          </div>
        </div>
        <div className="mt-4"><Formula st={st} /></div>
      </Panel>
      {st.status === '供应商有异议' && (
        <div className="mb-3"><Callout tone="red" title="供应商提出异议">
          {st.adjustments.filter((a) => a.dispute).map((a) => <div key={a.no}>扣款 {a.no}（{money(a.amount)}）：{a.dispute}</div>)}
          {st.lines.filter((l) => l.dispute).map((l) => <div key={l.doc}>{l.doc}：{l.dispute}</div>)}
          <div className="mt-1 opacity-80">对账界面不能直接改数量和单价；数量或价格有误需在 ERP 源头单据修正后重新取数，扣款有误则撤回扣款单。</div>
        </Callout></div>
      )}
      <div className="grid grid-cols-[1fr_300px] gap-3">
        <Panel>
          <ViewTabs value={tab} onChange={setTab} items={[{ key: 'lines', label: '入库与采退明细', count: st.lines.length }, { key: 'adj', label: '扣款与费用调整', count: st.adjustments.length }, { key: 'pre', label: '预付冲抵', count: st.prepay ? 1 : 0 }, { key: 'inv', label: '发票与付款', count: inv.length + pays.length }]} />
          {tab === 'lines' && (
            <>
              <table className="grid-table">
                <thead><tr><th>ERP 单据</th><th>类型</th><th>日期</th><th>采购订单</th><th>商品</th><th className="rt">数量</th><th className="rt">含税单价</th><th className="rt">金额</th><th>供应商意见</th></tr></thead>
                <tbody>{lines.map((l) => (
                  <tr key={l.doc} className={cn(l.dispute && '[&>td]:bg-danger-bg/60')}>
                    <td className="num">{l.doc}</td><td>{l.type === '采退' ? <Tag tone="amber">采退</Tag> : <Tag>入库</Tag>}</td><td className="num">{md(l.date)}</td><td className="num text-tx2">{l.po}</td>
                    <td className="max-w-52 truncate">{prod(l.sp).name}</td>
                    <td className="rt num">{l.type === '采退' ? '−' : ''}{qty(l.qty)}</td><td className="rt num">{money(l.price)}</td><td className="rt num">{l.type === '采退' ? '−' : ''}{money(l.qty * l.price)}</td>
                    <td className="text-danger">{l.dispute ?? <span className="text-tx3">—</span>}</td>
                  </tr>
                ))}</tbody>
              </table>
              <div className="flex items-center gap-1.5 px-4 py-2.5 text-xs text-tx3"><Lock className="size-3.5" />数量和单价来自 ERP 已审核单据，采供双方都不能在对账单上修改；这些单据已被本对账单锁定，不会被重复归集。</div>
            </>
          )}
          {tab === 'adj' && (st.adjustments.length ? (
            <table className="grid-table">
              <thead><tr><th>调整单</th><th>类型</th><th>原因</th><th>依据单号</th><th className="rt">金额</th><th>审核</th><th>供应商意见</th></tr></thead>
              <tbody>{st.adjustments.map((a) => (
                <tr key={a.no} className={cn(a.dispute && '[&>td]:bg-danger-bg/60')}>
                  <td className="num">{a.no}</td><td>{a.type}</td><td className="max-w-64">{a.reason}</td><td className="num">{a.ref}</td><td className="rt num text-danger">{money(a.amount)}</td><td><Tag tone="green">已审核</Tag></td><td className="text-danger">{a.dispute ?? '—'}</td>
                </tr>
              ))}</tbody>
            </table>
          ) : <Empty text="本期没有扣款或费用调整" />)}
          {tab === 'pre' && (st.prepay ? (
            <div className="p-4"><KV cols={2} items={[['预付来源', 'PAY-2611-009 · CON-2026-018 · 合同约定预付 30%'], ['已实际打款', money(119340)], ['本期冲抵', money(st.prepay)], ['冲抵后余额', money(119340 - st.prepay)]]} />
              <div className="mt-3 text-xs text-tx3">预付冲抵累计不得超过已实际打款的待冲抵余额。</div></div>
          ) : <Empty text="本期没有预付冲抵" />)}
          {tab === 'inv' && (
            <div className="p-4">
              {inv.length === 0 && pays.length === 0 && <Empty text="供应商确认对账后登记发票" />}
              {inv.map((i) => <div key={i.no} className="mb-2 flex items-center gap-3 rounded-md border border-line p-3 text-[13px]"><Tag tone="blue">{i.kind}</Tag><span className="num">{i.no}</span><span className="num ml-auto">{money(i.amount)}</span><Status v={i.check} /></div>)}
              {pays.map((p) => <div key={p.no} className="mb-2 flex items-center gap-3 rounded-md border border-line p-3 text-[13px]"><Tag>{p.type}</Tag><span className="num">{p.no}</span>{p.payOrder && <span className="num text-tx3">付款单 {p.payOrder}</span>}<span className="num ml-auto">{money(p.amount)}</span><Status v={p.status} /></div>)}
            </div>
          )}
        </Panel>
        <div className="space-y-3">
          <Section title="结算进度">
            {(['待发送', '待供应商确认', '已确认', '已开票', '已付款'] as const).map((x, i, arr) => {
              const cur = arr.indexOf(st.status === '供应商有异议' ? '待供应商确认' : (st.status as typeof x))
              return <div key={x} className="flex items-center gap-2 py-1.5 text-[13px]"><span className={cn('grid size-5 place-items-center rounded-full text-[11px]', i < cur ? 'bg-ok text-white' : i === cur ? 'bg-brand text-white' : 'bg-gray-bg text-tx3')}>{i < cur ? '✓' : i + 1}</span><span className={i === cur ? 'font-semibold' : i > cur ? 'text-tx3' : ''}>{x === '已确认' ? '双方确认' : x === '已开票' ? '发票预校验' : x === '已付款' ? '打款并推金蝶' : x}</span>{i === cur && st.status === '供应商有异议' && <Tag tone="red" className="ml-auto">有异议</Tag>}</div>
            })}
          </Section>
          <Section title="规则">
            <div className="space-y-1.5 text-xs leading-relaxed text-tx2">
              <p>先对账后开票：双方确认后供应商才能登记发票。</p>
              <p>发票金额必须等于应结金额，号码查重，数电票 20 位。</p>
              <p>财务线下网银打款后登记回单，系统生成付款单，连同对账单、发票和入库单号推送金蝶核销。</p>
            </div>
          </Section>
        </div>
      </div>
    </div>
  )
}

/* ================= 发票与付款 ================= */
export function PaymentsPage() {
  const { db, supName, act } = useStore()
  const [tab, setTab] = useState('pay')
  const [reg, setReg] = useState<string | null>(null)
  const [bank, setBank] = useState('招行回单 ')
  const p = db.payments.find((x) => x.no === reg)
  return (
    <div className="p-4">
      <Panel>
        <div className="flex items-center gap-3 px-4 pt-3">
          <h1 className="shrink-0 whitespace-nowrap text-[16px] font-semibold">发票与付款</h1>
          <span className="min-w-0 truncate text-xs text-tx3">一期线下网银打款，在 SRM 登记回单生成付款单并推送金蝶；二期接银企直联</span>
        </div>
        <ViewTabs className="mt-1" value={tab} onChange={setTab} items={[
          { key: 'pay', label: '付款申请', count: db.payments.filter((x) => x.status === '待审批' || x.status === '待打款').length, hot: true },
          { key: 'inv', label: '发票预校验', count: db.invoices.length },
          { key: 'pre', label: '预付余额', count: db.payments.filter((x) => x.type === '预付款').length },
        ]} />
        {tab === 'pay' && (
          <table className="grid-table">
            <thead><tr><th>申请单</th><th>类型</th><th>供应商</th><th>依据</th><th className="rt">金额</th><th>状态</th><th>付款单</th><th>打款回单</th><th>操作</th></tr></thead>
            <tbody>{db.payments.map((x) => (
              <tr key={x.no}>
                <td className="num font-medium">{x.no}</td><td>{x.type === '预付款' ? <Tag tone="purple">预付款</Tag> : <Tag>结算款</Tag>}</td><td>{supName(x.sup)}</td>
                <td className="num text-[12.5px]">{x.ref.startsWith('REC') ? <Link to={`/buyer/statements/${x.ref}`} className="text-brand">{x.ref}</Link> : x.ref}</td>
                <td className="rt num">{money(x.amount)}</td><td><Status v={x.status} /></td><td className="num text-xs">{x.payOrder ?? '—'}</td><td className="text-xs text-tx2">{x.bankRef ? `${x.bankRef} · ${mdhm(x.paidAt)}` : '—'}</td>
                <td>
                  {x.status === '待审批' && <Btn size="sm" kind="primary" onClick={() => { act.approvePayment(x.no); toast.success('审批通过，等待财务线下打款') }}>审批通过</Btn>}
                  {x.status === '待打款' && <Btn size="sm" kind="primary" onClick={() => setReg(x.no)}>登记打款</Btn>}
                </td>
              </tr>
            ))}</tbody>
          </table>
        )}
        {tab === 'inv' && (
          <table className="grid-table">
            <thead><tr><th>发票号码</th><th>类型</th><th>供应商</th><th>对账单</th><th className="rt">价税合计</th><th className="rt">税额</th><th>开票日期</th><th>预校验</th></tr></thead>
            <tbody>{db.invoices.map((i) => (
              <tr key={i.no}><td className="num">{i.no}</td><td>{i.kind}</td><td>{supName(i.sup)}</td><td className="num text-brand"><Link to={`/buyer/statements/${i.statement}`}>{i.statement}</Link></td><td className="rt num">{money(i.amount)}</td><td className="rt num">{money(i.taxAmount)}</td><td className="num">{i.date}</td><td><Status v={i.check} /></td></tr>
            ))}</tbody>
          </table>
        )}
        {tab === 'pre' && (
          <table className="grid-table">
            <thead><tr><th>供应商</th><th>合同 / 订单</th><th className="rt">预付申请</th><th className="rt">已实际打款</th><th className="rt">已冲抵</th><th className="rt">待冲抵余额</th><th>状态</th></tr></thead>
            <tbody>{db.payments.filter((x) => x.type === '预付款').map((x) => {
              const paid = x.status === '已推金蝶' || x.status === '已打款' ? x.amount : 0
              return <tr key={x.no}><td>{supName(x.sup)}</td><td className="num text-[12.5px]">{x.ref}</td><td className="rt num">{money(x.amount)}</td><td className="rt num">{money(paid)}</td><td className="rt num">{money(0)}</td><td className="rt num font-semibold">{money(paid)}</td><td><Status v={x.status} /></td></tr>
            })}</tbody>
          </table>
        )}
      </Panel>
      <Modal open={!!p} onOpenChange={(v) => !v && setReg(null)} title="登记线下打款" footer={<><Btn onClick={() => setReg(null)}>取消</Btn><Btn kind="primary" disabled={bank.trim().length < 6} onClick={() => { act.registerPayment(p!.no, bank.trim()); toast.success('已生成付款单并推送金蝶，供应商可在回款进度中看到回单'); setReg(null) }}>生成付款单并推送金蝶</Btn></>}>
        {p && <div className="space-y-3">
          <KV cols={1} items={[['供应商', supName(p.sup)], ['付款依据', p.ref], ['付款金额', <b className="num">{money(p.amount)}</b>]]} />
          <Field label="网银回单号" required><Input value={bank} onChange={(e) => setBank(e.target.value)} /></Field>
          <Field label="回单附件" required><div className="rounded-md border border-line px-3 py-2 text-[12.5px] text-tx2">招行电子回单_{p.no}.pdf</div></Field>
          <Callout tone="blue" title="推送内容">付款单 + 已确认对账单 + 发票号码 + 关联入库/采退单号，金蝶据此完成应付核销与凭证。推送失败会进入重推队列，幂等防重。</Callout>
        </div>}
      </Modal>
    </div>
  )
}

/* ================= 集成监控 ================= */
export function IntegrationPage() {
  const { db, act } = useStore()
  const [view, setView] = useState('all')
  const list = db.integration.filter((i) => view === 'all' || i.status === view || i.target === view)
  return (
    <div className="p-4">
      <Panel>
        <div className="flex items-center gap-3 px-4 pt-3">
          <h1 className="shrink-0 whitespace-nowrap text-[16px] font-semibold">集成监控</h1>
          <span className="min-w-0 truncate text-xs text-tx3">SRM ↔ ERP / 金蝶的推送与回传队列。重推使用同一业务幂等键，超时不会在 ERP 重复建单</span>
        </div>
        <ViewTabs className="mt-1" value={view} onChange={setView} items={[
          { key: 'all', label: '全部', count: db.integration.length },
          { key: '失败', label: '失败', count: db.integration.filter((i) => i.status === '失败').length, hot: true },
          { key: '重试中', label: '处理中', count: db.integration.filter((i) => i.status === '重试中').length },
          { key: 'ERP', label: 'ERP', count: db.integration.filter((i) => i.target === 'ERP').length },
          { key: '金蝶', label: '金蝶', count: db.integration.filter((i) => i.target === '金蝶').length },
        ]} />
        <table className="grid-table">
          <thead><tr><th>编号</th><th>系统</th><th>方向</th><th>对象</th><th>单据</th><th>结果</th><th className="rt">次数</th><th>时间</th><th>说明</th><th /></tr></thead>
          <tbody>{list.map((i) => (
            <tr key={i.id}>
              <td className="num text-tx3">{i.id}</td><td>{i.target}</td><td>{i.direction}</td><td>{i.object}</td>
              <td className="num">{i.doc.startsWith('PO-') ? <Link className="text-brand" to={`/buyer/orders/${i.doc}`}>{i.doc}</Link> : i.doc}</td>
              <td><Status v={i.status} /></td><td className="rt num">{i.tries}</td><td className="num text-xs">{mdhm(i.at)}</td>
              <td className="max-w-80 text-[12.5px] text-tx2">{i.msg}</td>
              <td>{(i.status === '失败' || (i.status === '重试中' && !i.msg.includes('挂起'))) && <Btn size="sm" icon={<RefreshCw className="size-3" />} onClick={() => { act.retryIntegration(i.id); toast.success('重推成功') }}>重推</Btn>}</td>
            </tr>
          ))}</tbody>
        </table>
      </Panel>
    </div>
  )
}

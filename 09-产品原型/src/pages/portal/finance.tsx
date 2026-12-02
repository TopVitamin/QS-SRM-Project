import { CheckCircle2, CircleX, Lock, QrCode, Upload } from 'lucide-react'
import { useState } from 'react'
import { useNavigate, useParams } from 'react-router'
import { toast } from 'sonner'
import { Btn, Callout, Empty, Field, Input, KV, Modal, Panel, Section, Select, Stat, Status, Tag, Textarea, ViewTabs } from '@/components/kit'
import { usePortalSup } from '@/layouts/shell'
import { md, mdhm, money, qty } from '@/lib/format'
import { cn } from '@/lib/utils'
import { TODAY } from '@/store/seed'
import { daysBetween, statementTotals, useStore } from '@/store/store'
import { Formula } from '../buyer/finance'

const supSt = (s: string) => (s === '已确认' ? '待开票' : s === '已开票' ? '待付款' : s === '供应商有异议' ? '已提异议' : s)

export function PortalStatementsPage() {
  const { db } = useStore()
  const { sup } = usePortalSup()
  const nav = useNavigate()
  const mine = db.statements.filter((s) => s.sup === sup && s.status !== '待发送')
  return (
    <div className="p-4">
      <Panel>
        <div className="flex items-center gap-3 px-4 py-3"><h1 className="text-[16px] font-semibold">对账与开票</h1><span className="text-xs text-tx3">强盛每月 1 日按上月已审核入库单和退货单生成对账单；先确认对账，再登记发票</span></div>
        <table className="grid-table">
          <thead><tr><th>对账单</th><th>账期</th><th className="rt">入库</th><th className="rt">退货</th><th className="rt">扣款调整</th><th className="rt">预付冲抵</th><th className="rt">应结金额</th><th>状态</th><th /></tr></thead>
          <tbody>{mine.map((s) => {
            const t = statementTotals(s)
            const st = supSt(s.status)
            return (
              <tr key={s.no} className="cursor-pointer" onClick={() => nav(`/portal/statements/${s.no}`)}>
                <td className="num font-medium text-brand">{s.no}</td><td className="num">{s.period}</td><td className="rt num">{money(t.inAmt)}</td><td className="rt num">{t.retAmt ? `−${money(t.retAmt)}` : '—'}</td>
                <td className={cn('rt num', t.adj < 0 && 'text-danger')}>{t.adj ? money(t.adj) : '—'}</td><td className="rt num">{t.prepay ? `−${money(t.prepay)}` : '—'}</td><td className="rt num font-semibold">{money(t.total)}</td>
                <td><Tag tone={st === '待供应商确认' ? 'red' : st === '待开票' ? 'amber' : st === '已付款' ? 'green' : 'blue'}>{st === '待供应商确认' ? '待我确认' : st}</Tag></td>
                <td><Btn size="sm" kind={st === '待供应商确认' || st === '待开票' ? 'primary' : 'default'}>{st === '待供应商确认' ? '核对确认' : st === '待开票' ? '登记发票' : '查看'}</Btn></td>
              </tr>
            )
          })}</tbody>
        </table>
        {mine.length === 0 && <Empty text="暂无对账单" />}
      </Panel>
    </div>
  )
}

export function PortalStatementDetailPage() {
  const { no } = useParams()
  const { db, prod, act } = useStore()
  const { sup } = usePortalSup()
  const nav = useNavigate()
  const st = db.statements.find((s) => s.no === no)
  const [disp, setDisp] = useState<Record<string, string>>({})
  const [mark, setMark] = useState<string | null>(null)
  const [txt, setTxt] = useState('')
  const [invOpen, setInvOpen] = useState(false)
  if (!st || st.sup !== sup) return <Empty text="对账单不存在或不属于当前企业" />
  const t = statementTotals(st)
  const canAct = st.status === '待供应商确认'
  const inv = db.invoices.find((i) => i.statement === st.no)
  return (
    <div className="mx-auto max-w-[1280px] p-4">
      <Panel className="mb-3 p-4">
        <div className="flex items-start gap-3">
          <div><div className="flex items-center gap-2"><h1 className="num text-[20px] font-semibold">{st.no}</h1><Tag tone="blue">{supSt(st.status)}</Tag></div><div className="mt-1 text-[13px] text-tx2">账期 {st.period} · 强盛科技应付贵司 · 发送于 {mdhm(st.sentAt)}</div></div>
          <div className="ml-auto flex gap-2">
            <Btn onClick={() => toast.success('已导出明细 Excel（演示）')}>导出明细</Btn>
            {canAct && <><Btn kind="danger" disabled={!Object.keys(disp).length} onClick={() => {
              act.supplierDisputeStatement(st.no, Object.fromEntries(Object.entries(disp).filter(([k]) => k.startsWith('C'))), Object.fromEntries(Object.entries(disp).filter(([k]) => k.startsWith('ADJ'))))
              toast.success('异议已提交，强盛核实后重新发送'); nav('/portal/statements')
            }}>提交异议（{Object.keys(disp).length}）</Btn>
              <Btn kind="primary" disabled={!!Object.keys(disp).length} onClick={() => { act.supplierConfirmStatement(st.no); toast.success('已确认对账，请登记发票') }}>确认无误</Btn></>}
            {st.status === '已确认' && <Btn kind="primary" onClick={() => setInvOpen(true)}>登记发票</Btn>}
          </div>
        </div>
        <div className="mt-4"><Formula st={st} /></div>
      </Panel>
      {canAct && <div className="mb-3"><Callout tone="blue" title="请逐行核对">数量和单价来自强盛 ERP 已审核单据，不能直接修改。有不一致的行点「有异议」说明原因，全部提交后强盛会在源头核实并重新取数。</Callout></div>}
      {st.status === '供应商有异议' && <div className="mb-3"><Callout tone="amber" title="异议已提交，等待强盛核实" /></div>}
      <Panel className="mb-3">
        <div className="flex h-11 items-center border-b border-line2 px-4 text-[13.5px] font-semibold">入库与退货明细 · {st.lines.length}</div>
        <table className="grid-table">
          <thead><tr><th>单据</th><th>类型</th><th>日期</th><th>订单</th><th>商品</th><th className="rt">数量</th><th className="rt">单价</th><th className="rt">金额</th><th>意见</th></tr></thead>
          <tbody>{st.lines.map((l) => {
            const d = disp[l.doc] ?? l.dispute
            return (
              <tr key={l.doc} className={cn(d && '[&>td]:bg-danger-bg/60')}>
                <td className="num">{l.doc}</td><td>{l.type === '采退' ? <Tag tone="amber">退货</Tag> : <Tag>入库</Tag>}</td><td className="num">{md(l.date)}</td><td className="num">{l.po}</td><td className="max-w-52 truncate">{prod(l.sp).name}</td>
                <td className="rt num">{l.type === '采退' ? '−' : ''}{qty(l.qty)}</td><td className="rt num">{money(l.price)}</td><td className="rt num">{l.type === '采退' ? '−' : ''}{money(l.qty * l.price)}</td>
                <td>{d ? <span className="text-xs text-danger">{d}{canAct && <Btn kind="link" size="sm" className="ml-2" onClick={() => setDisp((x) => { const n = { ...x }; delete n[l.doc]; return n })}>撤销</Btn>}</span> : canAct ? <Btn kind="link" size="sm" onClick={() => { setMark(l.doc); setTxt('') }}>有异议</Btn> : <CheckCircle2 className="size-4 text-ok" />}</td>
              </tr>
            )
          })}</tbody>
        </table>
        <div className="flex items-center gap-1.5 px-4 py-2 text-xs text-tx3"><Lock className="size-3.5" />数量单价以强盛 ERP 已审核单据为准</div>
      </Panel>
      {st.adjustments.length > 0 && (
        <Panel className="mb-3">
          <div className="flex h-11 items-center border-b border-line2 px-4 text-[13.5px] font-semibold">扣款与费用调整</div>
          <table className="grid-table">
            <thead><tr><th>调整单</th><th>类型</th><th>原因</th><th>依据</th><th className="rt">金额</th><th>意见</th></tr></thead>
            <tbody>{st.adjustments.map((a) => {
              const d = disp[a.no] ?? a.dispute
              return (
                <tr key={a.no} className={cn(d && '[&>td]:bg-danger-bg/60')}>
                  <td className="num">{a.no}</td><td>{a.type}</td><td>{a.reason}</td><td className="num">{a.ref}</td><td className="rt num text-danger">{money(a.amount)}</td>
                  <td>{d ? <span className="text-xs text-danger">{d}</span> : canAct ? <Btn kind="link" size="sm" onClick={() => { setMark(a.no); setTxt('') }}>有异议</Btn> : '—'}</td>
                </tr>
              )
            })}</tbody>
          </table>
        </Panel>
      )}
      {inv && <Section title="已登记发票"><KV cols={4} items={[['发票号码', <span className="num">{inv.no}</span>], ['类型', inv.kind], ['价税合计', money(inv.amount)], ['预校验', <Status v={inv.check} />]]} /></Section>}
      <Modal open={!!mark} onOpenChange={(v) => !v && setMark(null)} title={`对 ${mark} 提出异议`} footer={<><Btn onClick={() => setMark(null)}>取消</Btn><Btn kind="primary" disabled={!txt} onClick={() => { setDisp((x) => ({ ...x, [mark!]: txt })); setMark(null) }}>标记</Btn></>}>
        <Field label="异议说明" required><Textarea value={txt} onChange={(e) => setTxt(e.target.value)} placeholder="例：实际送货 4,000，签收单显示实收 4,000，请核实" /></Field>
      </Modal>
      <InvoiceModal open={invOpen} onClose={() => setInvOpen(false)} stNo={st.no} total={t.total} />
    </div>
  )
}

function InvoiceModal({ open, onClose, stNo, total }: { open: boolean; onClose: () => void; stNo: string; total: number }) {
  const { db, act } = useStore()
  const { sup } = usePortalSup()
  const [kind, setKind] = useState<'数电专票' | '数电普票' | '纸质专票'>('数电专票')
  const [no, setNo] = useState('')
  const [amt, setAmt] = useState(total.toFixed(2))
  const [file, setFile] = useState(false)
  const checks = [
    { ok: kind === '纸质专票' ? /^\d{8}$/.test(no) : /^\d{20}$/.test(no), label: kind === '纸质专票' ? '发票号码为 8 位数字' : '数电发票号码为 20 位数字' },
    { ok: !!no && !db.invoices.some((i) => i.no === no), label: '号码未被登记过（查重）' },
    { ok: Math.abs(Number(amt) - total) < 0.01, label: `价税合计等于对账应结金额 ${money(total)}` },
    { ok: file, label: '已上传 XML / PDF 版式文件' },
  ]
  const ok = checks.every((c) => c.ok)
  return (
    <Modal open={open} onOpenChange={(v) => !v && onClose()} title="登记发票" width={560} footer={<><Btn onClick={onClose}>取消</Btn><Btn kind="primary" disabled={!ok} onClick={() => {
      act.registerInvoice({ no, statement: stNo, sup, kind, amount: Number(amt), taxAmount: Math.round((Number(amt) / 1.13) * 0.13 * 100) / 100, date: TODAY, check: '通过' })
      toast.success('发票预校验通过，已提交强盛财务'); onClose()
    }}>提交</Btn></>}>
      <div className="space-y-3">
        <div className="grid grid-cols-2 gap-3">
          <Field label="发票类型" required><Select value={kind} onChange={(e) => setKind(e.target.value as typeof kind)} options={['数电专票', '数电普票', '纸质专票'].map((x) => ({ v: x, l: x }))} /></Field>
          <Field label="价税合计" required><Input className="num" value={amt} onChange={(e) => setAmt(e.target.value)} /></Field>
        </div>
        <Field label="发票号码" required hint="可直接粘贴，系统会去掉空格"><Input className="num" value={no} onChange={(e) => setNo(e.target.value.replace(/\s/g, ''))} placeholder="26442000000..." /></Field>
        <Field label="版式文件" required>
          <button onClick={() => setFile(true)} className={cn('flex h-14 w-full items-center justify-center gap-2 rounded-md border border-dashed text-[12.5px]', file ? 'border-ok bg-ok-bg text-ok' : 'border-line text-tx3 hover:border-brand')}><Upload className="size-4" />{file ? `dzfp_${no || 'xxxx'}.xml 已上传` : '上传 XML / PDF（数电票优先 XML）'}</button>
        </Field>
        <div className="rounded-md bg-head p-3">
          <div className="mb-1.5 text-xs font-medium text-tx2">预校验</div>
          {checks.map((c) => <div key={c.label} className="flex items-center gap-1.5 py-0.5 text-[12.5px]">{c.ok ? <CheckCircle2 className="size-3.5 text-ok" /> : <CircleX className="size-3.5 text-tx3" />}<span className={c.ok ? '' : 'text-tx3'}>{c.label}</span></div>)}
          <div className="mt-1.5 text-xs text-tx3">发票真伪查验在二期接入税控接口；需要红字发票时请联系强盛财务协同处理。</div>
        </div>
      </div>
    </Modal>
  )
}

export function PortalPaymentsPage() {
  const { db } = useStore()
  const { sup } = usePortalSup()
  const pays = db.payments.filter((p) => p.sup === sup)
  const sts = db.statements.filter((s) => s.sup === sup)
  const unpaid = sts.filter((s) => ['已确认', '已开票', '付款中'].includes(s.status)).reduce((a, s) => a + statementTotals(s).total, 0)
  const paid = pays.filter((p) => p.status === '已推金蝶' || p.status === '已打款').reduce((a, p) => a + p.amount, 0)
  return (
    <div className="p-4">
      <div className="mb-3 flex gap-2">
        <Stat label="已对账未回款" value={money(unpaid, 0)} tone="amber" sub="确认对账、登记发票后进入付款审批" />
        <Stat label="近 90 天已回款" value={money(paid, 0)} tone="green" sub={`${pays.filter((p) => p.paidAt).length} 笔`} />
        <Stat label="待对账" value={sts.filter((s) => s.status === '待供应商确认').length} sub="请尽快确认，避免影响付款" />
      </div>
      <Panel>
        <div className="flex h-11 items-center border-b border-line2 px-4 text-[13.5px] font-semibold">回款进度</div>
        <table className="grid-table">
          <thead><tr><th>付款申请</th><th>类型</th><th>依据</th><th className="rt">金额</th><th>进度</th><th>付款单</th><th>打款时间</th><th>回单</th></tr></thead>
          <tbody>{pays.map((p) => (
            <tr key={p.no}>
              <td className="num">{p.no}</td><td>{p.type}</td><td className="num">{p.ref}</td><td className="rt num">{money(p.amount)}</td>
              <td>{p.status === '待审批' ? <Tag tone="amber">强盛审批中</Tag> : p.status === '待打款' ? <Tag tone="blue">已审批，待打款</Tag> : <Tag tone="green">已打款</Tag>}</td>
              <td className="num text-xs">{p.payOrder ?? '—'}</td><td className="num text-xs">{p.paidAt ?? '—'}</td>
              <td>{p.bankRef ? <Btn kind="link" onClick={() => toast.info(`查看网银回单：${p.bankRef}（演示）`)}>查看回单</Btn> : '—'}</td>
            </tr>
          ))}</tbody>
        </table>
        {pays.length === 0 && <Empty text="暂无付款记录" />}
      </Panel>
    </div>
  )
}

export function PortalCompanyPage() {
  const { db, sup: getSup, prod } = useStore()
  const { sup } = usePortalSup()
  const s = getSup(sup)
  const [tab, setTab] = useState('lic')
  const [qr, setQr] = useState(false)
  const rels = db.supply.filter((r) => r.sup === sup)
  return (
    <div className="mx-auto max-w-[1280px] p-4">
      <Panel className="mb-3 p-4">
        <div className="flex items-center gap-3">
          <div className="grid size-12 place-items-center rounded-lg bg-[#e6f4f1] text-[15px] font-bold text-[#0f7a6c]">{s.short.slice(0, 2)}</div>
          <div><div className="flex items-center gap-2"><h1 className="text-[18px] font-semibold">{s.name}</h1><Status v={s.status} /></div><div className="mt-1 text-[13px] text-tx2">强盛供应商编码 <span className="num">{s.code}</span> · {s.category} · {s.settlement}</div></div>
        </div>
      </Panel>
      <Panel>
        <ViewTabs value={tab} onChange={setTab} items={[{ key: 'lic', label: '资质证照', count: s.licenses.length }, { key: 'con', label: '合同', count: db.contracts.filter((c) => c.sup === sup).length }, { key: 'contact', label: '联系人与通知', count: s.contacts.length }, { key: 'acct', label: '子账号', count: s.subAccounts }, { key: 'cat', label: '供货目录', count: rels.length }]} />
        <div className="p-4">
          {tab === 'lic' && (
            <table className="grid-table">
              <thead><tr><th>证照</th><th>有效期</th><th>状态</th><th /></tr></thead>
              <tbody>{s.licenses.map((l) => { const d = l.expire === '长期' ? 999 : daysBetween(TODAY, l.expire); return (
                <tr key={l.name}><td>{l.name}</td><td className="num">{l.expire}</td><td>{d < 0 ? <Tag tone="red">已过期</Tag> : d <= 30 ? <Tag tone="amber">{d} 天后到期</Tag> : <Tag tone="green">有效</Tag>}</td><td><Btn size="sm" kind={d <= 30 ? 'primary' : 'default'} onClick={() => toast.success('已上传新证照，等待强盛复核（演示）')}>上传新证照</Btn></td></tr>
              ) })}</tbody>
            </table>
          )}
          {tab === 'con' && (
            <table className="grid-table">
              <thead><tr><th>合同号</th><th>名称</th><th>有效期</th><th>状态</th><th /></tr></thead>
              <tbody>{db.contracts.filter((c) => c.sup === sup).map((c) => <tr key={c.no}><td className="num">{c.no}</td><td>{c.title}</td><td className="num">{c.start} – {c.end}</td><td><Status v={c.review} /></td><td><Btn kind="link" onClick={() => toast.info('下载合同 PDF（演示）')}>下载</Btn>{c.review === '审查中' && <Btn kind="link" className="ml-3" onClick={() => toast.success('盖章件已上传（演示）')}>回传盖章件</Btn>}</td></tr>)}</tbody>
            </table>
          )}
          {tab === 'contact' && (
            <>
              <table className="grid-table">
                <thead><tr><th>职责</th><th>姓名</th><th>手机</th><th>接收的消息</th><th>微信服务号</th></tr></thead>
                <tbody>{s.contacts.map((c) => (
                  <tr key={c.name}><td>{c.role}</td><td>{c.name}</td><td className="num">{c.phone}</td><td className="text-xs text-tx2">{{ 业务接单: '新订单、订单变更、交期问询', 发货: '预约审核结果、退货通知', 财务对账: '对账单、开票提醒、回款通知', 负责人: '超时升级提醒' }[c.role]}</td>
                    <td>{c.wechat ? <Tag tone="green">已绑定</Tag> : <Btn size="sm" onClick={() => setQr(true)}>扫码绑定</Btn>}</td></tr>
                ))}</tbody>
              </table>
              <div className="mt-2 text-xs text-tx3">绑定微信服务号「强盛供应商」后，消息点开直接进入手机端对应单据，无需下载 App。</div>
            </>
          )}
          {tab === 'acct' && (
            <>
              <Callout tone="blue" title="子账号与主账号权限相同">一期不拆分厂内岗位权限，子账号用于分人登录和操作留痕（谁确认了订单、谁建了发货单）。</Callout>
              <table className="mt-3 grid-table">
                <thead><tr><th>账号</th><th>姓名</th><th>手机</th><th>最近登录</th><th>状态</th></tr></thead>
                <tbody>{s.contacts.slice(0, Math.max(1, s.subAccounts)).map((c, i) => <tr key={c.name}><td>{i === 0 ? '主账号' : `子账号 ${i}`}</td><td>{c.name}</td><td className="num">{c.phone}</td><td className="num text-xs">12/0{2 - (i % 2)} 0{8 + i}:12 · {i % 2 ? '手机端' : '电脑端'}</td><td><Tag tone="green">启用</Tag></td></tr>)}</tbody>
              </table>
              <Btn className="mt-3" kind="primary" onClick={() => toast.info('新增子账号：填写姓名和手机号，对方短信验证后启用（演示）')}>＋ 新增子账号</Btn>
            </>
          )}
          {tab === 'cat' && (
            <table className="grid-table">
              <thead><tr><th>强盛商品</th><th>贵司料号</th><th className="rt">含税协议价</th><th className="rt">MOQ</th><th className="rt">标准交期</th><th>箱规</th><th>有效期</th><th>状态</th></tr></thead>
              <tbody>{rels.map((r) => <tr key={r.sp}><td><span className="num">{r.sp}</span> {prod(r.sp).name}</td><td className="num">{r.supPart}</td><td className="rt num">{money(r.price)}</td><td className="rt num">{qty(r.moq)}</td><td className="rt num">{r.leadDays} 天</td><td className="num text-[12.5px]">{r.boxQty}/箱 · {r.boxSize}</td><td className="num">{r.priceValidTo}</td><td><Status v={r.status === '有效' ? '有效' : '审批中'} /></td></tr>)}</tbody>
            </table>
          )}
        </div>
      </Panel>
      <Modal open={qr} onOpenChange={setQr} title="绑定微信服务号" width={380}>
        <div className="flex flex-col items-center py-4 text-center"><div className="grid size-40 place-items-center rounded-md border border-line bg-head"><QrCode className="size-20 text-tx2" /></div><div className="mt-3 text-[13px]">用微信扫码关注「强盛供应商」并绑定</div><div className="mt-1 text-xs text-tx3">二维码 5 分钟内有效（演示）</div></div>
      </Modal>
    </div>
  )
}

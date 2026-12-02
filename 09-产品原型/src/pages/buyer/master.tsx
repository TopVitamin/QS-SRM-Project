import { Battery, FileCheck2, Plus, ShieldAlert } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router'
import { toast } from 'sonner'
import { Btn, Callout, Drawer, Empty, Field, KV, Modal, Panel, Select, Stat, Status, SubTitle, Tag, Textarea, ViewTabs } from '@/components/kit'
import { WorkArea } from '@/layouts/shell'
import { md, money, moneyShort, qty } from '@/lib/format'
import { cn } from '@/lib/utils'
import { TODAY } from '@/store/seed'
import { daysBetween, poAmount, statementTotals, useStore } from '@/store/store'
import type { Supplier } from '@/store/types'
import { respSummary } from './orders'

const expTag = (d: string) => {
  if (d === '长期' || d === '—') return <span className="text-tx3">{d}</span>
  const n = daysBetween(TODAY, d)
  if (n < 0) return <Tag tone="red">已过期 {md(d)}</Tag>
  if (n <= 30) return <Tag tone="amber">{n} 天后 · {md(d)}</Tag>
  return <span className="num">{d}</span>
}

function supFacts(db: ReturnType<typeof useStore>['db'], s: Supplier) {
  const pos = db.pos.filter((p) => p.sup === s.code && ['待确认', '履约中', '变更待确认'].includes(p.status))
  const lic = s.licenses.filter((l) => l.expire !== '长期').sort((a, b) => a.expire.localeCompare(b.expire))[0]
  const con = db.contracts.filter((c) => c.sup === s.code && c.review === '审查通过').sort((a, b) => b.end.localeCompare(a.end))[0]
  return { pos, amount: pos.reduce((a, p) => a + poAmount(p), 0), lic, con }
}

/* ================= 供应商列表 ================= */
export function SuppliersPage() {
  const { db } = useStore()
  const nav = useNavigate()
  const [view, setView] = useState('all')
  const soon = (s: Supplier) => { const f = supFacts(db, s); return (f.lic && daysBetween(TODAY, f.lic.expire) <= 30) || (f.con && daysBetween(TODAY, f.con.end) <= 30) }
  const list = db.suppliers.filter((s) => view === 'all' || (view === 'core' ? s.strategic : view === 'soon' ? soon(s) : view === 'offline' ? s.portal === '未开通' : s.status === view))
  return (
    <div className="p-4">
      <Panel>
        <div className="flex items-center gap-3 px-4 pt-3">
          <h1 className="shrink-0 whitespace-nowrap text-[16px] font-semibold">供应商</h1>
          <span className="min-w-0 truncate text-xs text-tx3">与 ERP 共用 SUP 编码 · 合作 200 余家，当前展示张伟分管的 {db.suppliers.length} 家</span>
          <div className="ml-auto flex gap-2"><Btn onClick={() => toast.info('邀请供应商自助注册：生成注册链接发送给对方（演示）')}>邀请注册</Btn><Btn kind="primary" onClick={() => toast.info('发起供应商引入申请（演示）')}>＋ 引入供应商</Btn></div>
        </div>
        <ViewTabs className="mt-1" value={view} onChange={setView} items={[
          { key: 'all', label: '全部', count: db.suppliers.length },
          { key: 'core', label: '参股核心厂', count: db.suppliers.filter((s) => s.strategic).length },
          { key: '合格', label: '合格', count: db.suppliers.filter((s) => s.status === '合格').length },
          { key: '观察', label: '观察', count: db.suppliers.filter((s) => s.status === '观察').length },
          { key: '暂停合作', label: '暂停合作', count: db.suppliers.filter((s) => s.status === '暂停合作').length },
          { key: 'soon', label: '证照 / 合同临期', count: db.suppliers.filter(soon).length, hot: true },
          { key: 'offline', label: '未上线门户', count: db.suppliers.filter((s) => s.portal === '未开通').length },
        ]} />
        <table className="grid-table">
          <thead><tr><th>编码</th><th>供应商</th><th>合作状态</th><th>门户</th><th>最近到期证照</th><th>合同到期</th><th className="rt">在途订单</th><th className="rt">在途金额</th><th className="rt">24h 响应率</th><th className="rt">准时交付率</th><th>结算方式</th></tr></thead>
          <tbody>
            {list.map((s) => {
              const f = supFacts(db, s)
              return (
                <tr key={s.code} className="cursor-pointer" onClick={() => nav(`/buyer/suppliers/${s.code}`)}>
                  <td className="num">{s.code}</td>
                  <td><div className="font-medium">{s.short}{s.strategic && <Tag tone="blue" className="ml-1.5">参股</Tag>}</div><div className="text-xs text-tx3">{s.category} · {s.city}</div></td>
                  <td><Status v={s.status} /></td>
                  <td><Status v={s.portal} />{s.subAccounts > 0 && <span className="ml-1 text-xs text-tx3">{s.subAccounts} 个子账号</span>}</td>
                  <td>{f.lic ? <div className="text-[12.5px]">{f.lic.name}<div>{expTag(f.lic.expire)}</div></div> : <span className="text-tx3">长期</span>}</td>
                  <td>{f.con ? expTag(f.con.end) : <Tag tone="red">无有效合同</Tag>}</td>
                  <td className="rt num">{f.pos.length}</td>
                  <td className="rt num">{moneyShort(f.amount)}</td>
                  <td className={cn('rt num', s.responseRate < 80 && 'text-danger')}>{s.responseRate}%</td>
                  <td className={cn('rt num', s.onTimeRate < 85 && 'text-danger')}>{s.onTimeRate}%</td>
                  <td className="text-tx2">{s.settlement}</td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </Panel>
    </div>
  )
}

/* ================= 供应商 360 ================= */
export function SupplierDetailPage() {
  const { code } = useParams()
  const { db, sup, prod, wh } = useStore()
  const [tab, setTab] = useState('overview')
  const [statusOpen, setStatusOpen] = useState(false)
  const s = sup(code!)
  if (!s) return <Empty text="供应商不存在" />
  const f = supFacts(db, s)
  const cons = db.contracts.filter((c) => c.sup === s.code)
  const rels = db.supply.filter((r) => r.sup === s.code)
  const pos = db.pos.filter((p) => p.sup === s.code)
  const sts = db.statements.filter((x) => x.sup === s.code)
  return (
    <div className="mx-auto max-w-[1360px] p-4">
      <Panel className="mb-3 p-4">
        <div className="flex items-start gap-3">
          <div className="grid size-12 place-items-center rounded-lg bg-brand-bg text-[15px] font-bold text-brand">{s.short.slice(0, 2)}</div>
          <div>
            <div className="flex items-center gap-2"><h1 className="text-[20px] font-semibold">{s.name}</h1><Status v={s.status} />{s.strategic && <Tag tone="blue">战略参股核心代工厂</Tag>}</div>
            <div className="mt-1 text-[13px] text-tx2"><span className="num">{s.code}</span> · {s.category} · {s.city} · {s.settlement} · 跟单 {s.buyer}</div>
          </div>
          <div className="ml-auto flex gap-2">
            <Btn onClick={() => setStatusOpen(true)}>调整合作状态</Btn>
            <Link to="/buyer/orders/new"><Btn kind="primary" disabled={s.status === '暂停合作'}>新建订单</Btn></Link>
          </div>
        </div>
        {s.status === '暂停合作' && <div className="mt-3"><Callout tone="red" title="暂停合作：只断新单，不断在途">已阻断新签合同、新增供货准入和新建订单；在途订单的收货、退货、对账开票与尾款结算照常进行。</Callout></div>}
        <div className="mt-4 flex gap-2">
          <Stat label="在途订单" value={f.pos.length} sub={moneyShort(f.amount)} />
          <Stat label="已准入商品" value={rels.filter((r) => r.status === '有效').length} sub={`${rels.filter((r) => r.status !== '有效').length} 个审批中`} />
          <Stat label="近 90 天 24h 响应率" value={`${s.responseRate}%`} tone={s.responseRate < 80 ? 'red' : undefined} sub="只读统计，不做评分" />
          <Stat label="近 90 天准时交付率" value={`${s.onTimeRate}%`} tone={s.onTimeRate < 85 ? 'red' : undefined} sub="按承诺交期计" />
          <Stat label="本期应结" value={sts[0] ? moneyShort(statementTotals(sts[0]).total) : '—'} sub={sts[0] ? `${sts[0].no} · ${sts[0].status}` : '—'} />
        </div>
      </Panel>
      <Panel>
        <ViewTabs value={tab} onChange={setTab} items={[{ key: 'overview', label: '概览' }, { key: 'lic', label: '资质与合同', count: s.licenses.length + cons.length }, { key: 'goods', label: '供货商品', count: rels.length }, { key: 'po', label: '订单', count: pos.length }, { key: 'fin', label: '结算', count: sts.length }]} />
        <div className="p-4">
          {tab === 'overview' && (
            <div className="grid grid-cols-2 gap-6">
              <div>
                <SubTitle>联系人与通知</SubTitle>
                <table className="grid-table compact">
                  <thead><tr><th>职责</th><th>姓名</th><th>手机</th><th>微信服务号</th><th>接收</th></tr></thead>
                  <tbody>{s.contacts.map((c) => (
                    <tr key={c.name}><td>{c.role}</td><td>{c.name}</td><td className="num">{c.phone}</td><td>{c.wechat ? <Tag tone="green">已绑定</Tag> : <Tag>未绑定</Tag>}</td>
                      <td className="text-xs text-tx3">{{ 业务接单: '新订单、变更、交期问询', 发货: '预约结果、退货', 财务对账: '对账单、开票、回款', 负责人: '超时升级、合作状态' }[c.role]}</td></tr>
                  ))}</tbody>
                </table>
                <div className="mt-2 text-xs text-tx3">消息按职责推送：订单类发给业务接单人，超时 24 小时升级到负责人。</div>
              </div>
              <div>
                <SubTitle>门户账号</SubTitle>
                <KV cols={1} items={[['门户状态', <Status v={s.portal} />], ['主账号', s.portal === '已开通' ? `${s.contacts[0].name} · ${s.contacts[0].phone}` : '—'], ['子账号', `${s.subAccounts} 个（同厂子账号权限相同，操作留痕到人）`], ['代录', s.portal === '未开通' ? <Tag tone="amber">可代录，需上传依据</Tag> : '已上线，原则上不再代录']]} />
                {s.portal === '未开通' && <Btn className="mt-3" kind="primary" onClick={() => toast.success('已向谢老板发送开通邀请短信（演示）')}>邀请开通门户</Btn>}
              </div>
            </div>
          )}
          {tab === 'lic' && (
            <div className="grid grid-cols-2 gap-6">
              <div>
                <SubTitle>资质证照</SubTitle>
                <table className="grid-table compact"><thead><tr><th>证照</th><th>有效期</th></tr></thead>
                  <tbody>{s.licenses.map((l) => <tr key={l.name}><td>{l.name}</td><td>{expTag(l.expire)}</td></tr>)}</tbody></table>
                <div className="mt-2 text-xs text-tx3">核心证照过期将阻断新建订单；供应商可在门户续传，变更后需内部复核。</div>
              </div>
              <div>
                <SubTitle>合同</SubTitle>
                <table className="grid-table compact"><thead><tr><th>合同号</th><th>名称</th><th>有效期</th><th>审查</th></tr></thead>
                  <tbody>{cons.map((c) => <tr key={c.no}><td className="num">{c.no}</td><td className="max-w-52 truncate">{c.title}</td><td>{md(c.start)} – {expTag(c.end)}</td><td><Status v={c.review} /></td></tr>)}</tbody></table>
              </div>
            </div>
          )}
          {tab === 'goods' && (
            <table className="grid-table">
              <thead><tr><th>商品</th><th>状态</th><th className="rt">含税协议价</th><th className="rt">MOQ</th><th className="rt">标准交期</th><th>箱规</th><th>价格有效期</th><th>合规文件</th></tr></thead>
              <tbody>{rels.map((r) => (
                <tr key={r.sp}>
                  <td><Link to={`/buyer/products?focus=${r.sp}`} className="hover:text-brand"><span className="num">{r.sp}</span> {prod(r.sp).name}</Link><div className="text-xs text-tx3">供方料号 {r.supPart}</div></td>
                  <td><Status v={r.status === '有效' ? '有效' : '审批中'} /></td>
                  <td className="rt num">{money(r.price)}</td><td className="rt num">{qty(r.moq)}</td><td className="rt num">{r.leadDays} 天</td>
                  <td className="num text-[12.5px]">{r.boxQty}/箱 · {r.boxKg}kg · {r.boxSize}</td>
                  <td>{expTag(r.priceValidTo)}</td>
                  <td>{r.certs.length ? r.certs.map((c) => <div key={c.type} className="text-[12px]">{c.type} {expTag(c.expire)}</div>) : <span className="text-tx3">—</span>}</td>
                </tr>
              ))}</tbody>
            </table>
          )}
          {tab === 'po' && (
            <table className="grid-table">
              <thead><tr><th>订单号</th><th>业务线</th><th>送货地</th><th className="rt">金额</th><th>业务状态</th><th>供应商回复</th><th>ERP</th></tr></thead>
              <tbody>{pos.map((p) => <tr key={p.no}><td><Link to={`/buyer/orders/${p.no}`} className="num text-brand">{p.no}</Link></td><td>{p.bizLine}</td><td>{wh(p.dest).name}</td><td className="rt num">{money(poAmount(p))}</td><td><Status v={p.status} /></td><td>{respSummary(p)}</td><td><Status v={p.erp} /></td></tr>)}</tbody>
            </table>
          )}
          {tab === 'fin' && (sts.length ? (
            <table className="grid-table">
              <thead><tr><th>对账单</th><th>期间</th><th className="rt">应结金额</th><th>状态</th></tr></thead>
              <tbody>{sts.map((x) => <tr key={x.no}><td><Link to={`/buyer/statements/${x.no}`} className="num text-brand">{x.no}</Link></td><td>{x.period}</td><td className="rt num">{money(statementTotals(x).total)}</td><td><Status v={x.status} /></td></tr>)}</tbody>
            </table>
          ) : <Empty />)}
        </div>
      </Panel>
      <Modal open={statusOpen} onOpenChange={setStatusOpen} title="调整合作状态" footer={<><Btn onClick={() => setStatusOpen(false)}>取消</Btn><Btn kind="primary" onClick={() => { toast.success('已提交单级审核'); setStatusOpen(false) }}>提交审核</Btn></>}>
        <div className="space-y-3">
          <Field label="新状态" required><Select defaultValue={s.status} options={['合格', '观察', '暂停合作', '已淘汰'].map((x) => ({ v: x, l: x }))} /></Field>
          <Field label="原因与依据" required><Textarea placeholder="例：连续 3 个月准时交付率低于 80%，附会议纪要" /></Field>
          <Callout tone="blue" title="暂停合作 / 已淘汰只断新单">阻断新签合同、新增供货准入和新建订单；在途订单的收货、退货、对账和尾款结算不受影响。</Callout>
        </div>
      </Modal>
    </div>
  )
}

/* ================= 商品与供货 ================= */
export function ProductsPage() {
  const { db, prod, supName } = useStore()
  const [sp, setSp] = useSearchParams()
  const [view, setView] = useState('all')
  const [sel, setSel] = useState<string | null>(null)
  useEffect(() => { const f = sp.get('focus'); if (f) { setSel(f); setSp({}, { replace: true }) } }, [sp, setSp])
  const certIssue = (code: string) => db.supply.filter((r) => r.sp === code).some((r) => r.certs.some((c) => c.expire !== '长期' && c.expire !== '—' && daysBetween(TODAY, c.expire) <= 30))
  const list = db.products.filter((p) => view === 'all' || (view === 'lithium' ? p.lithium : view === 'cert' ? certIssue(p.code) : view === 'multi' ? db.supply.filter((r) => r.sp === p.code).length > 1 : p.cat === view))
  const cur = sel ? prod(sel) : undefined
  return (
    <WorkArea drawer={cur && <ProductDrawer code={cur.code} onClose={() => setSel(null)} />}>
      <Panel>
        <div className="flex items-center gap-3 px-4 pt-3">
          <h1 className="shrink-0 whitespace-nowrap text-[16px] font-semibold">商品与供货</h1>
          <span className="min-w-0 truncate text-xs text-tx3">与 ERP 共用 SP 编码；新品准入后同步 ERP 建档，老品增加二供直接引用已有 SP 编码，不重复编码</span>
          <div className="ml-auto flex gap-2"><Btn onClick={() => toast.info('新品准入：填写规格、上传规格书与样品确认结论，审批通过后同步 ERP 生成 SP 编码（演示）')}>新品准入</Btn><Btn kind="primary" icon={<Plus className="size-3.5" />} onClick={() => toast.info('为已有商品增加供应商：选择 SP 与供应商，填写协议价、MOQ、交期、箱规并上传合规文件（演示）')}>增加供货关系</Btn></div>
        </div>
        <ViewTabs className="mt-1" value={view} onChange={setView} items={[
          { key: 'all', label: '全部', count: db.products.length },
          ...(['成品', '半成品', '核心主料', '包材'] as const).map((c) => ({ key: c, label: c, count: db.products.filter((p) => p.cat === c).length })),
          { key: 'lithium', label: '锂电类', count: db.products.filter((p) => p.lithium).length },
          { key: 'multi', label: '一品多供', count: db.products.filter((p) => db.supply.filter((r) => r.sp === p.code).length > 1).length },
          { key: 'cert', label: '合规文件临期', count: db.products.filter((p) => certIssue(p.code)).length, hot: true },
        ]} />
        <table className="grid-table">
          <thead><tr><th>商品（Code-Name）</th><th>品类</th>{!cur && <th>规格</th>}<th>供货关系</th><th className="rt">主供协议价</th><th>合规文件</th></tr></thead>
          <tbody>
            {list.map((p) => {
              const rels = db.supply.filter((r) => r.sp === p.code)
              const primary = rels.find((r) => r.primary)
              return (
                <tr key={p.code} className={cn('cursor-pointer', sel === p.code && 'is-sel')} onClick={() => setSel(p.code)}>
                  <td className="whitespace-nowrap"><span className="num">{p.code}</span> <span className="font-medium">{p.name}</span>{p.lithium && <Tag tone="amber" className="ml-1.5"><Battery className="size-3" />锂电</Tag>}</td>
                  <td className="whitespace-nowrap">{p.cat}</td>
                  {!cur && <td className="max-w-64 truncate text-tx2">{p.spec}</td>}
                  <td className="whitespace-nowrap">{rels.map((r) => <span key={r.sup} className="mr-1.5 text-[12.5px]">{supName(r.sup)}{r.status !== '有效' && <span className="text-warn">（审批中）</span>}</span>)}</td>
                  <td className="rt num">{primary ? money(primary.price) : '—'}</td>
                  <td>{certIssue(p.code) ? <Tag tone="red">有文件临期 / 过期</Tag> : rels.some((r) => r.certs.length) ? <Tag tone="green">齐全</Tag> : <span className="text-tx3">不适用</span>}</td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </Panel>
    </WorkArea>
  )
}

function ProductDrawer({ code, onClose }: { code: string; onClose: () => void }) {
  const { db, prod, supName } = useStore()
  const p = prod(code)
  const rels = db.supply.filter((r) => r.sp === code)
  return (
    <Drawer open onClose={onClose} width={440} head={<div><div className="text-[16px] font-semibold">{p.name}</div><div className="num mt-1 text-xs text-tx2">{p.code} · {p.cat} · {p.unit} · {p.spec}</div></div>}>
      {p.lithium && <Callout tone="amber" icon={<ShieldAlert className="size-4" />} title="锂电类商品：合规文件按“商品 × 供应商”管理">UN38.3、MSDS、运输鉴定必须与该供应商实际使用的电芯型号一致；换供应商或换电芯需重新提交。缺失或过期将阻断下单（OPEN-10 建议默认方案）。</Callout>}
      <SubTitle extra={`${rels.length} 家`}>供货关系（一品多供）</SubTitle>
      <table className="grid-table compact">
        <thead><tr><th>供应商</th><th className="rt">协议价</th><th className="rt">MOQ</th><th className="rt">交期</th><th>状态</th></tr></thead>
        <tbody>{rels.map((r) => <tr key={r.sup}><td>{supName(r.sup)}{r.primary && <Tag tone="blue" className="ml-1">主供</Tag>}</td><td className="rt num">{money(r.price)}</td><td className="rt num">{qty(r.moq)}</td><td className="rt num">{r.leadDays}天</td><td><Status v={r.status === '有效' ? '有效' : '审批中'} /></td></tr>)}</tbody>
      </table>
      <SubTitle>包装箱规</SubTitle>
      <table className="grid-table compact">
        <thead><tr><th>供应商</th><th className="rt">每箱</th><th className="rt">毛重</th><th>外箱尺寸(cm)</th></tr></thead>
        <tbody>{rels.map((r) => <tr key={r.sup}><td>{supName(r.sup)}</td><td className="rt num">{r.boxQty}</td><td className="rt num">{r.boxKg}kg</td><td className="num">{r.boxSize}</td></tr>)}</tbody>
      </table>
      <div className="mt-1.5 text-xs text-tx3">供应商建发货单时按箱规自动拆整箱和尾箱，箱规随外箱码透传各仓，仓库不用再量。</div>
      <SubTitle>合规文件</SubTitle>
      {rels.every((r) => !r.certs.length) ? <div className="text-xs text-tx3">该商品无需产品认证或运输文件</div> : rels.filter((r) => r.certs.length).map((r) => (
        <div key={r.sup} className="mb-2 rounded-md border border-line p-2.5">
          <div className="mb-1.5 flex items-center gap-2 text-[12.5px] font-medium"><FileCheck2 className="size-3.5 text-tx3" />{supName(r.sup)}</div>
          {r.certs.map((c) => (
            <div key={c.type} className="flex items-center gap-2 py-0.5 text-[12.5px]">
              <span className="w-16 font-medium">{c.type}</span><span className="num flex-1 truncate text-tx3">{c.ref}</span>{expTag(c.expire)}
            </div>
          ))}
        </div>
      ))}
    </Drawer>
  )
}

/* ================= 合同 ================= */
export function ContractsPage() {
  const { db, supName } = useStore()
  const [view, setView] = useState('all')
  const list = db.contracts.filter((c) => view === 'all' || (view === 'soon' ? daysBetween(TODAY, c.end) <= 30 && daysBetween(TODAY, c.end) >= 0 : view === 'expired' ? c.end < TODAY : c.review === view)).sort((a, b) => a.end.localeCompare(b.end))
  return (
    <div className="p-4">
      <Panel>
        <div className="flex items-center gap-3 px-4 pt-3">
          <h1 className="shrink-0 whitespace-nowrap text-[16px] font-semibold">合同</h1>
          <span className="min-w-0 truncate text-xs text-tx3">模板导出 → 线下双签 → 上传盖章件 → 在线审查归档；只有审查通过且在有效期内的合同可支撑下单</span>
          <Btn kind="primary" className="ml-auto" onClick={() => toast.info('新建合同：选择模板、填写条款、导出盖章（演示）')}>＋ 新建合同</Btn>
        </div>
        <ViewTabs className="mt-1" value={view} onChange={setView} items={[
          { key: 'all', label: '全部', count: db.contracts.length },
          { key: 'soon', label: '30 天内到期', count: db.contracts.filter((c) => daysBetween(TODAY, c.end) <= 30 && daysBetween(TODAY, c.end) >= 0).length, hot: true },
          { key: 'expired', label: '已过期', count: db.contracts.filter((c) => c.end < TODAY).length },
          { key: '审查中', label: '审查中', count: db.contracts.filter((c) => c.review === '审查中').length },
        ]} />
        <table className="grid-table">
          <thead><tr><th>合同号</th><th>供应商</th><th>类型</th><th>名称</th><th>开始</th><th>到期</th><th>预付约定</th><th>审查</th><th>盖章件</th></tr></thead>
          <tbody>{list.map((c) => (
            <tr key={c.no}>
              <td className="num font-medium">{c.no}</td><td><Link to={`/buyer/suppliers/${c.sup}`} className="hover:text-brand">{supName(c.sup)}</Link></td><td>{c.type}</td><td>{c.title}</td>
              <td className="num">{c.start}</td><td>{expTag(c.end)}</td><td>{c.prepayRatio ? `${c.prepayRatio}%` : '—'}</td><td><Status v={c.review} /></td>
              <td><Btn kind="link" onClick={() => toast.info('预览盖章扫描件（演示）')}>查看 PDF</Btn></td>
            </tr>
          ))}</tbody>
        </table>
      </Panel>
    </div>
  )
}


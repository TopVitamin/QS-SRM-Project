import { Megaphone } from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { Btn, Panel, Seg, Stat, Tag } from '@/components/kit'
import { usePortalSup } from '@/layouts/shell'
import { md, mdhm, money, qty, weekday } from '@/lib/format'
import { cn } from '@/lib/utils'
import { TODAY } from '@/store/seed'
import { daysBetween, schedDate, schedRemaining, statementTotals, supplierTasks, useStore } from '@/store/store'

export function PortalTodoPage() {
  const { db, sup: getSup, prod, wh } = useStore()
  const { sup } = usePortalSup()
  const nav = useNavigate()
  const s = getSup(sup)
  const tasks = supplierTasks(db, sup)
  const [view, setView] = useState<'open' | 'overdue' | 'today'>('open')
  const list = tasks.filter((t) => view === 'open' || (view === 'overdue' ? t.level === '紧急' : t.level !== '关注'))
  const pos = db.pos.filter((p) => p.sup === sup)
  const upcoming = pos.filter((p) => p.status === '履约中' && p.erp === '已同步').flatMap((p) => p.lines.flatMap((l) => l.schedules.filter((x) => schedRemaining(x) > 0).map((x) => ({ p, l, x })))).sort((a, b) => schedDate(a.x).localeCompare(schedDate(b.x))).slice(0, 6)
  const unpaid = db.statements.filter((x) => x.sup === sup && ['已确认', '已开票', '付款中'].includes(x.status)).reduce((a, x) => a + statementTotals(x).total, 0)
  const contact = s.contacts.find((c) => c.role === '业务接单') ?? s.contacts[0]
  return (
    <div className="mx-auto max-w-[1360px] p-4">
      <div className="mb-3 flex items-end gap-3">
        <div>
          <h1 className="text-[20px] font-semibold">您好，{contact.name}</h1>
          <div className="mt-1 text-[13px] text-tx2">{s.name} · {md(TODAY)} {weekday(TODAY)} · 只显示贵司与强盛的业务数据</div>
        </div>
      </div>
      <div className="mb-3 flex gap-2">
        <Stat label="待接单" value={pos.filter((p) => p.status === '待确认' && p.lines.some((l) => l.response === '待回复')).length} tone="red" sub="24 小时内需回复" onClick={() => nav('/portal/orders')} />
        <Stat label="变更待确认" value={pos.filter((p) => p.status === '变更待确认').length} tone="amber" sub="强盛修改了订单" onClick={() => nav('/portal/orders')} />
        <Stat label="7 天内需交货" value={upcoming.filter((u) => daysBetween(TODAY, schedDate(u.x)) <= 7).length} tone="blue" sub="计划行" onClick={() => nav('/portal/ship')} />
        <Stat label="待确认对账" value={db.statements.filter((x) => x.sup === sup && x.status === '待供应商确认').length} sub="上月对账单" onClick={() => nav('/portal/statements')} />
        <Stat label="已对账未回款" value={money(unpaid, 0)} tone="green" sub={s.settlement} onClick={() => nav('/portal/payments')} />
      </div>
      <div className="grid grid-cols-[1fr_360px] gap-3">
        <Panel>
          <div className="flex items-center gap-3 border-b border-line2 px-4 py-2.5">
            <b className="text-[14px]">我的待办</b>
            <Seg value={view} onChange={setView} items={[{ k: 'open', label: `未完成 ${tasks.length}` }, { k: 'overdue', label: `紧急 ${tasks.filter((t) => t.level === '紧急').length}` }, { k: 'today', label: `今日 ${tasks.filter((t) => t.level !== '关注').length}` }]} />
            <span className="ml-auto text-xs text-tx3">待办同步推送到微信服务号「强盛供应商」</span>
          </div>
          {list.map((t) => (
            <div key={t.id} className="group flex items-center gap-3 border-b border-line2 px-4 py-3 hover:bg-[#fafbfd]">
              <span className={cn('size-2 shrink-0 rounded-full', t.level === '紧急' ? 'bg-danger' : t.level === '今天' ? 'bg-brand' : 'bg-[#c3c8d0]')} />
              <Tag tone={t.level === '紧急' ? 'red' : t.level === '今天' ? 'blue' : 'gray'} className="w-[88px] justify-center">{t.kind}</Tag>
              <Link to={t.link} className="min-w-0 flex-1">
                <div className="truncate font-medium group-hover:text-brand">{t.title}</div>
                <div className="num truncate text-xs text-tx3">{t.desc}</div>
              </Link>
              <span className="num w-20 text-right text-xs text-tx3">{t.at.length > 10 ? mdhm(t.at) : md(t.at)}</span>
              <Btn size="sm" kind={t.level === '紧急' ? 'primary' : 'default'} onClick={() => nav(t.link)}>去处理</Btn>
            </div>
          ))}
          {list.length === 0 && <div className="py-16 text-center text-tx3">没有待办</div>}
        </Panel>
        <div className="space-y-3">
          <Panel>
            <div className="flex h-11 items-center border-b border-line2 px-4"><b className="text-[13.5px]">近期交货计划</b><Link to="/portal/ship" className="ml-auto text-xs text-brand hover:underline">去发货</Link></div>
            <div className="px-4 py-1">
              {upcoming.map(({ p, l, x }) => {
                const d = daysBetween(TODAY, schedDate(x))
                return (
                  <div key={p.no + x.no} className="border-b border-dashed border-line py-2 last:border-0">
                    <div className="flex items-center gap-2 text-[12.5px]"><span className="num font-medium">{md(schedDate(x))}</span><span className="truncate text-tx2">{prod(l.sp).name}</span><Tag tone={d < 0 ? 'red' : d <= 3 ? 'amber' : 'gray'} className="ml-auto">{d < 0 ? `逾期 ${-d} 天` : `${d} 天后`}</Tag></div>
                    <div className="num mt-0.5 text-xs text-tx3">{p.no} · {x.no} · 剩余 {qty(schedRemaining(x))} · 送 {wh(p.dest).name.replace('（代工逻辑仓）', '')}</div>
                  </div>
                )
              })}
              {upcoming.length === 0 && <div className="py-6 text-center text-xs text-tx3">暂无</div>}
            </div>
          </Panel>
          <Panel>
            <div className="flex h-11 items-center gap-2 border-b border-line2 px-4"><Megaphone className="size-4 text-tx3" /><b className="text-[13.5px]">强盛公告</b></div>
            <div className="space-y-2.5 px-4 py-3 text-[12.5px]">
              <div><div className="font-medium">宝安主仓 12/31 年终盘点，当天不收货</div><div className="text-xs text-tx3">12/01 · 仓储物流部</div></div>
              <div><div className="font-medium">外箱码标签统一使用 100×70mm 热敏纸，门户可直接打印</div><div className="text-xs text-tx3">11/20 · 仓储物流部</div></div>
              <div><div className="font-medium">锂电产品请在 12/31 前更新 2027 版运输鉴定报告</div><div className="text-xs text-tx3">11/15 · 产品与品质</div></div>
            </div>
          </Panel>
        </div>
      </div>
    </div>
  )
}

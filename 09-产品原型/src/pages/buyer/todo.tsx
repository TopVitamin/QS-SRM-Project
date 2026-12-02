import { ArrowRight, BellRing, CalendarClock, Info } from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { toast } from 'sonner'
import { Btn, Panel, Seg, Tag, Timeline } from '@/components/kit'
import { md, mdhm, weekday } from '@/lib/format'
import { cn } from '@/lib/utils'
import { NOW, TODAY } from '@/store/seed'
import { buyerTasks, type Task, useStore } from '@/store/store'

const levelTone = { 紧急: 'red', 今天: 'blue', 关注: 'gray' } as const

export default function TodoPage() {
  const { db, supName, act } = useStore()
  const nav = useNavigate()
  const tasks = buyerTasks(db, supName)
  const [grp, setGrp] = useState<'全部' | Task['group']>('全部')
  const [notice, setNotice] = useState(true)
  const list = tasks.filter((t) => grp === '全部' || t.group === grp)
  const urgent = tasks.filter((t) => t.level === '紧急').length
  const today = tasks.filter((t) => t.level === '今天').length
  const appts = db.appointments.filter((a) => a.wh === 'WH-SZ01' && (a.date === TODAY || a.date === '2026-12-03') && a.status !== '已退回').sort((a, b) => (a.date + a.slot).localeCompare(b.date + b.slot))
  const feed = db.pos.flatMap((p) => p.log.filter((l) => l.end === '供应商PC' || l.end === '供应商H5').map((l) => ({ ...l, po: p.no, sup: supName(p.sup) }))).sort((a, b) => b.at.localeCompare(a.at)).slice(0, 6)

  const quick = (t: Task) => {
    if (t.kind === '超时未确认' && t.ref?.po) {
      const po = db.pos.find((p) => p.no === t.ref!.po)!
      if (db.suppliers.find((s) => s.code === po.sup)?.portal === '未开通') return <Btn size="sm" onClick={() => nav(`/buyer/orders/${po.no}?proxy=1`)}>代录确认</Btn>
      return <Btn size="sm" onClick={() => { act.remind(po.no); toast.success('已催办：站内信 + 微信服务号') }}>催办</Btn>
    }
    if (t.kind === '交期建议' && t.ref?.po) return <Btn size="sm" kind="primary" onClick={() => { act.acceptProposal(t.ref!.po!, t.ref!.line!, t.ref!.sched!); toast.success('已接受交期建议') }}>接受</Btn>
    if (t.kind === '订单待审核' && t.ref?.po) return <Btn size="sm" kind="primary" onClick={() => { act.approvePO(t.ref!.po!); toast.success('审核通过，可发布给供应商') }}>审核通过</Btn>
    if (t.kind === '月台预约待审核') return <Btn size="sm" onClick={() => nav(t.link)}>去排月台</Btn>
    return <Btn size="sm" onClick={() => nav(t.link)}>处理</Btn>
  }

  return (
    <div className="mx-auto max-w-[1360px] p-4">
      <div className="mb-3 flex items-end gap-3">
        <div>
          <h1 className="text-[20px] font-semibold">上午好，张伟</h1>
          <div className="mt-1 text-[13px] text-tx2">
            {md(TODAY)} {weekday(TODAY)} · 你有 <b className="text-danger">{urgent} 件紧急</b>、<b className="text-brand">{today} 件今天要处理</b>的事，以及 {tasks.length - urgent - today} 件需要关注
          </div>
        </div>
        <div className="ml-auto">
          <Seg value={grp} onChange={setGrp} items={(['全部', '订单', '到货', '结算', '主数据', '系统'] as const).map((k) => ({ k, label: `${k} ${k === '全部' ? tasks.length : tasks.filter((t) => t.group === k).length}` }))} />
        </div>
      </div>

      {notice && (
        <div className="mb-3 flex items-center gap-2 rounded-md border border-brand-line bg-brand-bg px-3 py-2 text-[12.5px] text-[#1d4596]">
          <Info className="size-4 shrink-0" />
          待办只放需要你动手的事；单据审核通过、发票校验通过等结果类消息在右上角消息中心，同时推送到你的企业微信。
          <button className="ml-auto text-tx3 hover:text-tx" onClick={() => setNotice(false)}>知道了</button>
        </div>
      )}

      <div className="grid grid-cols-[1fr_340px] gap-3">
        <Panel>
          {(['紧急', '今天', '关注'] as const).map((lv) => {
            const g = list.filter((t) => t.level === lv)
            if (!g.length) return null
            return (
              <div key={lv}>
                <div className="flex items-center gap-2 border-b border-line2 bg-[#fafbfc] px-4 py-2 text-[12.5px] font-semibold text-tx2 first:rounded-t-lg">
                  <span className={cn('size-2 rounded-full', lv === '紧急' ? 'bg-danger' : lv === '今天' ? 'bg-brand' : 'bg-[#c3c8d0]')} />
                  {lv === '紧急' ? '紧急 · 影响交付或已超时' : lv === '今天' ? '今天内处理' : '需要关注'}
                  <span className="font-normal text-tx3">{g.length}</span>
                </div>
                {g.map((t) => (
                  <div key={t.id} className="group flex items-center gap-3 border-b border-line2 px-4 py-2.5 hover:bg-[#fafbfd]">
                    <Tag tone={levelTone[t.level]} className="w-[104px] justify-center">{t.kind}</Tag>
                    <Link to={t.link} className="min-w-0 flex-1">
                      <div className="truncate font-medium group-hover:text-brand">{t.title}</div>
                      <div className="num truncate text-xs text-tx3">{t.desc}</div>
                    </Link>
                    <span className="num w-20 shrink-0 text-right text-xs text-tx3">{t.at.length > 10 ? mdhm(t.at) : md(t.at)}</span>
                    <div className="w-[88px] shrink-0 text-right">{quick(t)}</div>
                  </div>
                ))}
              </div>
            )
          })}
          {list.length === 0 && <div className="py-16 text-center text-tx3">这一类没有待办了 🎉</div>}
        </Panel>

        <div className="space-y-3">
          <Panel>
            <div className="flex h-11 items-center gap-2 border-b border-line2 px-4">
              <CalendarClock className="size-4 text-tx3" />
              <b className="text-[13.5px]">宝安主仓 · 今明到货</b>
              <Link to="/buyer/dock" className="ml-auto flex items-center gap-0.5 text-xs text-brand hover:underline">月台日历 <ArrowRight className="size-3" /></Link>
            </div>
            <div className="px-4 py-1">
              {appts.map((a) => (
                <div key={a.id} className="flex items-center gap-2 border-b border-dashed border-line py-2 text-[12.5px] last:border-0">
                  <span className="num w-[86px] shrink-0 text-tx3">{a.date === TODAY ? '今天' : '明天'} {a.slot.slice(0, 5)}</span>
                  <span className="min-w-0 flex-1 truncate">{a.sup} · {a.boxes} 箱</span>
                  {a.status === '待审核' ? <Tag tone="amber">待审核</Tag> : a.status === '已签到' ? <Tag>已签到</Tag> : <Tag tone="green">月台 {a.dock}</Tag>}
                </div>
              ))}
            </div>
          </Panel>
          <Panel>
            <div className="flex h-11 items-center gap-2 border-b border-line2 px-4">
              <BellRing className="size-4 text-tx3" />
              <b className="text-[13.5px]">供应商动态</b>
              <span className="ml-auto text-xs text-tx3">截至 {NOW.slice(11)}</span>
            </div>
            <div className="px-4 pt-3">
              <Timeline items={feed.map((f, i) => ({
                title: <><b className="font-medium">{f.sup}</b> {f.action}</>,
                desc: f.detail,
                meta: <Link to={`/buyer/orders/${f.po}`} className="hover:text-brand">{mdhm(f.at)} · {f.end === '供应商H5' ? '手机端' : '电脑端'} · {f.po}</Link>,
                tone: i === 0 ? 'amber' : 'gray',
              }))} />
            </div>
          </Panel>
        </div>
      </div>
    </div>
  )
}

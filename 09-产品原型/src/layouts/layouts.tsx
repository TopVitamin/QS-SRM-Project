import {
  AlertTriangle, Boxes, Building2, CalendarClock, ClipboardList, FileSpreadsheet, FileText, Inbox, Landmark, Network, PackageCheck,
  Receipt, Rows3, ScrollText, Send, Truck, Undo2, Upload, UserCog, Wallet,
} from 'lucide-react'
import { NOW } from '@/store/seed'
import { buyerTasks, daysBetween, schedDate, schedRemaining, supplierTasks, timeoutInfo, useStore } from '@/store/store'
import { Shell, usePortalSup, type NavGroup } from './shell'
import { Select } from '@/components/kit'

export function BuyerLayout() {
  const { db, supName } = useStore()
  const tasks = buyerTasks(db, supName)
  const risk = db.pos.reduce((n, p) => n + p.lines.reduce((m, l) => m + l.schedules.filter((s) => s.risk).length, 0), 0)
  const timeout = db.pos.filter((p) => timeoutInfo(p)?.overdue).length
  const groups: NavGroup[] = [
    { items: [{ label: '我的待办', to: '/buyer/todo', icon: Inbox, count: tasks.filter((t) => t.level !== '关注').length, hot: true }] },
    {
      title: '订单',
      items: [
        { label: '订单行工作台', to: '/buyer/order-lines', icon: Rows3, count: timeout, hot: true },
        { label: '采购订单', to: '/buyer/orders', icon: FileText, end: true, count: db.pos.length },
        { label: '批量建单', to: '/buyer/orders/import', icon: Upload },
        { label: '交期风险', to: '/buyer/risk', icon: AlertTriangle, count: risk, hot: true },
      ],
    },
    {
      title: '到货',
      items: [
        { label: '发运在途', to: '/buyer/asn', icon: Truck },
        { label: '月台日历', to: '/buyer/dock', icon: CalendarClock, count: db.appointments.filter((a) => a.status === '待审核' && a.wh === 'WH-SZ01').length, hot: true },
        { label: '采购退货', to: '/buyer/returns', icon: Undo2 },
      ],
    },
    {
      title: '主数据',
      items: [
        { label: '供应商', to: '/buyer/suppliers', icon: Building2 },
        { label: '商品与供货', to: '/buyer/products', icon: Boxes },
        { label: '合同', to: '/buyer/contracts', icon: ScrollText },
      ],
    },
    {
      title: '结算',
      items: [
        { label: '对账', to: '/buyer/statements', icon: FileSpreadsheet, count: db.statements.filter((s) => s.status === '供应商有异议' || s.status === '待发送').length, hot: true },
        { label: '发票与付款', to: '/buyer/payments', icon: Wallet, count: db.payments.filter((p) => p.status === '待审批' || p.status === '待打款').length },
      ],
    },
    { title: '系统', items: [{ label: '集成监控', to: '/buyer/integration', icon: Network, count: db.integration.filter((i) => i.status === '失败').length, hot: true }] },
  ]
  return <Shell end="buyer" brand="强盛 SRM" sub="采购协同工作台" groups={groups} user={{ name: '张伟', role: '跟单采购 · 分管 25 家' }} />
}

export function PortalLayout() {
  const { db, sup: getSup } = useStore()
  const { sup, setSup } = usePortalSup()
  const s = getSup(sup)
  const tasks = supplierTasks(db, sup)
  const myPos = db.pos.filter((p) => p.sup === sup)
  const toShip = myPos.filter((p) => p.status === '履约中' && p.erp === '已同步').reduce((n, p) => n + p.lines.reduce((m, l) => m + l.schedules.filter((x) => schedRemaining(x) > 0 && daysBetween(NOW.slice(0, 10), schedDate(x)) <= 14).length, 0), 0)
  const groups: NavGroup[] = [
    { items: [{ label: '我的待办', to: '/portal', icon: Inbox, end: true, count: tasks.filter((t) => t.level !== '关注').length, hot: true }] },
    {
      title: '订单',
      items: [
        { label: '采购订单', to: '/portal/orders', icon: ClipboardList, count: myPos.filter((p) => p.status === '待确认' || p.status === '变更待确认').length, hot: true },
      ],
    },
    {
      title: '发货',
      items: [
        { label: '待发货', to: '/portal/ship', icon: PackageCheck, count: toShip },
        { label: '发货单', to: '/portal/asn', icon: Send },
        { label: '采购退货', to: '/portal/returns', icon: Undo2, count: db.returns.filter((r) => r.sup === sup && r.status === '待供应商确认').length, hot: true },
      ],
    },
    {
      title: '结算',
      items: [
        { label: '对账与开票', to: '/portal/statements', icon: Receipt, count: db.statements.filter((x) => x.sup === sup && (x.status === '待供应商确认' || x.status === '已确认')).length, hot: true },
        { label: '回款进度', to: '/portal/payments', icon: Landmark },
      ],
    },
    { title: '企业', items: [{ label: '企业资料', to: '/portal/company', icon: UserCog }] },
  ]
  const switcher = (
    <div className="flex items-center gap-1.5 text-[12px] text-tx3">
      <span>当前企业</span>
      <Select value={sup} onChange={(e) => setSup(e.target.value)} className="h-8 w-[170px]"
        options={db.suppliers.filter((x) => x.portal === '已开通').map((x) => ({ v: x.code, l: `${x.code} ${x.short}` }))} />
    </div>
  )
  const contact = s.contacts.find((c) => c.role === '业务接单') ?? s.contacts[0]
  void NOW
  return <Shell end="portal" brand="强盛供应商门户" sub={s.short} groups={groups} user={{ name: contact.name, role: `${s.short} · 主账号` }} headExtra={switcher} />
}

import { DropdownMenu as DM } from 'radix-ui'
import { Bell, ChevronDown, Monitor, RotateCcw, Search, Smartphone, Store, type LucideIcon } from 'lucide-react'
import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router'
import { toast } from 'sonner'
import { Modal } from '@/components/kit'
import { cn } from '@/lib/utils'
import { useStore } from '@/store/store'

export interface NavItem { label: string; to: string; icon: LucideIcon; count?: number; hot?: boolean; end?: boolean }
export interface NavGroup { title?: string; items: NavItem[] }

/* 当前演示的供应商（门户端），用于展示多租户隔离 */
const PortalCtx = createContext<{ sup: string; setSup: (s: string) => void }>({ sup: 'SUP-001', setSup: () => {} })
export const usePortalSup = () => useContext(PortalCtx)
export function PortalProvider({ children }: { children: ReactNode }) {
  const [sup, setSupState] = useState(() => localStorage.getItem('qs-srm-portal-sup') ?? 'SUP-001')
  const setSup = (s: string) => {
    localStorage.setItem('qs-srm-portal-sup', s)
    setSupState(s)
  }
  return <PortalCtx.Provider value={{ sup, setSup }}>{children}</PortalCtx.Provider>
}

export function EndSwitcher({ end }: { end: 'buyer' | 'portal' | 'h5' }) {
  const nav = useNavigate()
  const items = [
    { k: 'buyer', label: '采购协同工作台', sub: '强盛内部 · PC', icon: Monitor, to: '/buyer/todo' },
    { k: 'portal', label: '供应商门户', sub: '外部供应商 · PC', icon: Store, to: '/portal' },
    { k: 'h5', label: '供应商手机端', sub: '外部供应商 · H5', icon: Smartphone, to: '/h5' },
  ] as const
  const cur = items.find((i) => i.k === end)!
  return (
    <DM.Root>
      <DM.Trigger className="flex h-8 items-center gap-1.5 rounded-md border border-line bg-white px-2.5 text-[12.5px] text-tx2 hover:border-brand-line">
        <cur.icon className="size-3.5" />
        演示视角：<b className="font-medium text-tx">{cur.label}</b>
        <ChevronDown className="size-3.5" />
      </DM.Trigger>
      <DM.Portal>
        <DM.Content align="end" sideOffset={6} className="z-50 w-60 rounded-lg border border-line bg-white p-1 shadow-lg">
          {items.map((i) => (
            <DM.Item key={i.k} onSelect={() => nav(i.to)} className={cn('flex cursor-pointer items-center gap-2.5 rounded-md px-2.5 py-2 outline-none data-[highlighted]:bg-gray-bg', i.k === end && 'bg-brand-bg')}>
              <i.icon className="size-4 text-tx2" />
              <div>
                <div className="text-[13px] font-medium">{i.label}</div>
                <div className="text-[11.5px] text-tx3">{i.sub}</div>
              </div>
            </DM.Item>
          ))}
        </DM.Content>
      </DM.Portal>
    </DM.Root>
  )
}

function GlobalSearch({ end }: { end: 'buyer' | 'portal' }) {
  const [open, setOpen] = useState(false)
  const [q, setQ] = useState('')
  const { db, supName, prod } = useStore()
  const { sup } = usePortalSup()
  const nav = useNavigate()
  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setOpen((v) => !v)
      }
    }
    window.addEventListener('keydown', h)
    return () => window.removeEventListener('keydown', h)
  }, [])
  const results = useMemo(() => {
    const k = q.trim().toUpperCase()
    if (!k) return []
    const base = end === 'buyer' ? '/buyer' : '/portal'
    const pos = db.pos.filter((p) => end === 'buyer' || p.sup === sup)
    const r: { type: string; title: string; sub: string; to: string }[] = []
    pos.filter((p) => p.no.includes(k) || p.erpNo?.includes(k)).forEach((p) => r.push({ type: '采购订单', title: p.no, sub: `${supName(p.sup)} · ${p.erpNo ?? '未推送 ERP'} · ${p.status}`, to: `${base}/orders/${p.no}` }))
    db.asns.filter((a) => (end === 'buyer' || a.sup === sup) && (a.no.includes(k) || a.noticeNo?.includes(k) || a.cgrk?.includes(k) || a.lines.some((l) => l.batch.toUpperCase().includes(k))))
      .forEach((a) => r.push({ type: '发货单', title: a.no, sub: `${a.po} · 批号 ${a.lines.map((l) => l.batch).join('/')} · ${a.status}`, to: end === 'buyer' ? `/buyer/asn?focus=${a.no}` : '/portal/asn' }))
    if (end === 'buyer') {
      db.suppliers.filter((s) => s.code.includes(k) || s.name.includes(q.trim())).forEach((s) => r.push({ type: '供应商', title: `${s.code} ${s.short}`, sub: s.name, to: `/buyer/suppliers/${s.code}` }))
      db.products.filter((p) => p.code.includes(k) || p.name.includes(q.trim())).forEach((p) => r.push({ type: '商品', title: `${p.code} ${p.name}`, sub: p.cat, to: `/buyer/products?focus=${p.code}` }))
    }
    db.statements.filter((s) => (end === 'buyer' || s.sup === sup) && s.no.includes(k)).forEach((s) => r.push({ type: '对账单', title: s.no, sub: `${supName(s.sup)} · ${s.period} · ${s.status}`, to: `${base}/statements/${s.no}` }))
    db.invoices.filter((i) => (end === 'buyer' || i.sup === sup) && i.no.includes(k)).forEach((i) => r.push({ type: '发票', title: i.no, sub: `${i.statement} · ${i.kind}`, to: end === 'buyer' ? '/buyer/payments' : `/portal/statements/${i.statement}` }))
    void prod
    return r.slice(0, 12)
  }, [q, db, end, sup, supName, prod])
  return (
    <>
      <button onClick={() => setOpen(true)} className="flex h-8 w-[260px] items-center gap-2 whitespace-nowrap rounded-md border border-line bg-head px-2.5 text-[12.5px] text-tx3 hover:border-brand-line">
        <Search className="size-3.5" />
        搜索单号 / 箱号 / 批号 / 发票
        <kbd className="ml-auto rounded border border-line bg-white px-1 text-[11px]">Ctrl K</kbd>
      </button>
      <Modal open={open} onOpenChange={setOpen} title="全局搜索" width={620}>
        <input autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder="试试：0142、CGDD、QJ2611、REC-2611、强盛精工" className="h-10 w-full rounded-md border border-brand px-3 text-[14px] outline-none ring-2 ring-brand/15" />
        <div className="mt-3 min-h-40">
          {!q && <div className="py-6 text-center text-xs text-tx3">支持采购订单号、ERP 订单号（CGDD）、发货单号、通知单号（CGSHTZ）、入库单号（CGRK）、出厂批号、对账单号、数电发票号码</div>}
          {q && results.length === 0 && <div className="py-6 text-center text-xs text-tx3">没有找到匹配的单据</div>}
          {results.map((r, i) => (
            <button key={i} onClick={() => { setOpen(false); setQ(''); nav(r.to) }} className="flex w-full items-center gap-3 rounded-md px-2 py-2 text-left hover:bg-gray-bg">
              <span className="w-14 shrink-0 text-xs text-tx3">{r.type}</span>
              <span className="num shrink-0 font-medium text-brand">{r.title}</span>
              <span className="truncate text-xs text-tx3">{r.sub}</span>
            </button>
          ))}
        </div>
      </Modal>
    </>
  )
}

export function Shell({ end, brand, sub, groups, user, headExtra }: { end: 'buyer' | 'portal'; brand: string; sub: string; groups: NavGroup[]; user: { name: string; role: string }; headExtra?: ReactNode }) {
  const { act } = useStore()
  const loc = useLocation()
  const crumb = groups.flatMap((g) => g.items.map((i) => ({ ...i, g: g.title }))).filter((i) => loc.pathname === i.to || loc.pathname.startsWith(i.to + '/')).sort((a, b) => b.to.length - a.to.length)[0]
  return (
    <div className="flex h-full">
      <aside className="flex w-[196px] shrink-0 flex-col border-r border-line bg-white">
        <Link to={end === 'buyer' ? '/buyer/todo' : '/portal'} className="flex h-[52px] items-center gap-2.5 border-b border-line2 px-4">
          <span className={cn('grid size-7 place-items-center rounded-md text-xs font-bold text-white', end === 'buyer' ? 'bg-brand' : 'bg-[#0f7a6c]')}>QS</span>
          <div className="leading-tight">
            <div className="text-[14px] font-semibold">{brand}</div>
            <div className="text-[11px] text-tx3">{sub}</div>
          </div>
        </Link>
        <nav className="scroll-thin flex-1 overflow-y-auto p-2">
          {groups.map((g, gi) => (
            <div key={gi}>
              {g.title && <div className="px-2.5 pb-1 pt-3 text-xs text-tx3">{g.title}</div>}
              {g.items.map((i) => (
                <NavLink key={i.to} to={i.to} end={i.end}
                  className={({ isActive }) => cn('flex h-[34px] items-center gap-2.5 rounded-md px-2.5 text-[13px]', isActive ? 'bg-brand-bg font-semibold text-brand' : 'text-tx2 hover:bg-gray-bg hover:text-tx')}>
                  <i.icon className="size-4 shrink-0" />
                  <span className="truncate">{i.label}</span>
                  {!!i.count && (
                    <span className={cn('num ml-auto grid h-[18px] min-w-[18px] place-items-center rounded-full px-1.5 text-[11px] font-semibold', i.hot ? 'bg-danger text-white' : 'bg-gray-bg font-medium text-tx3')}>{i.count}</span>
                  )}
                </NavLink>
              ))}
            </div>
          ))}
        </nav>
        <div className="flex items-center gap-2.5 border-t border-line2 px-4 py-2.5">
          <span className="grid size-7 place-items-center rounded-full bg-brand-bg text-xs font-semibold text-brand">{user.name.slice(0, 1)}</span>
          <div className="min-w-0 leading-tight">
            <div className="text-[12.5px] font-medium">{user.name}</div>
            <div className="truncate text-[11px] text-tx3">{user.role}</div>
          </div>
        </div>
      </aside>
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-[52px] shrink-0 items-center gap-3 border-b border-line bg-white px-4">
          <div className="text-[13px] text-tx3">
            {crumb?.g && <>{crumb.g} / </>}
            <b className="font-semibold text-tx">{crumb?.label ?? ''}</b>
          </div>
          <div className="ml-auto flex items-center gap-3">
            {headExtra}
            <GlobalSearch end={end} />
            <button className="relative text-tx2" onClick={() => toast.info('消息中心：新订单、交期变化、预约结果等同步推送到微信服务号')}>
              <Bell className="size-[18px]" />
              <span className="absolute -right-1.5 -top-1.5 rounded-full bg-danger px-1 text-[10px] font-semibold text-white">5</span>
            </button>
            <EndSwitcher end={end} />
            <button title="重置演示数据" onClick={() => { act.reset(); toast.success('演示数据已重置') }} className="text-tx3 hover:text-tx"><RotateCcw className="size-4" /></button>
          </div>
        </header>
        <main className="scroll-thin min-h-0 flex-1 overflow-auto">
          <Outlet />
        </main>
      </div>
    </div>
  )
}

/** 带右侧抽屉的满高页面骨架 */
export function WorkArea({ children, drawer }: { children: ReactNode; drawer?: ReactNode }) {
  return (
    <div className="flex h-full min-h-0">
      <div className="scroll-thin min-w-0 flex-1 overflow-auto p-4">{children}</div>
      {drawer}
    </div>
  )
}

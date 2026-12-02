import { Dialog as D } from 'radix-ui'
import { X } from 'lucide-react'
import type { ButtonHTMLAttributes, ReactNode } from 'react'
import { cn } from '@/lib/utils'

/* ---------------- 按钮 ---------------- */
type BtnKind = 'primary' | 'default' | 'danger' | 'ghost' | 'link' | 'warn'
export function Btn({ kind = 'default', size = 'md', className, children, icon, ...p }: ButtonHTMLAttributes<HTMLButtonElement> & { kind?: BtnKind; size?: 'sm' | 'md'; icon?: ReactNode }) {
  return (
    <button
      {...p}
      className={cn(
        'inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-md border font-medium transition-colors disabled:opacity-45',
        size === 'sm' ? 'h-7 px-2.5 text-xs' : 'h-8 px-3 text-[13px]',
        kind === 'primary' && 'border-brand bg-brand text-white hover:bg-[#1a52bb]',
        kind === 'default' && 'border-line bg-white text-tx hover:border-brand-line hover:text-brand',
        kind === 'danger' && 'border-line bg-white text-danger hover:border-danger/40 hover:bg-danger-bg',
        kind === 'warn' && 'border-warn bg-warn text-white hover:opacity-90',
        kind === 'ghost' && 'border-transparent bg-transparent text-tx2 hover:bg-gray-bg',
        kind === 'link' && 'h-auto border-transparent bg-transparent px-0 text-brand hover:underline',
        className,
      )}
    >
      {icon}
      {children}
    </button>
  )
}

/* ---------------- 标签 ---------------- */
export type Tone = 'red' | 'amber' | 'green' | 'blue' | 'purple' | 'gray'
const toneCls: Record<Tone, string> = {
  red: 'text-danger bg-danger-bg',
  amber: 'text-warn bg-warn-bg',
  green: 'text-ok bg-ok-bg',
  blue: 'text-brand bg-brand-bg',
  purple: 'text-purple bg-purple-bg',
  gray: 'text-gray-tag bg-gray-bg',
}
export function Tag({ tone = 'gray', children, dot, className }: { tone?: Tone; children: ReactNode; dot?: boolean; className?: string }) {
  return (
    <span className={cn('inline-flex h-5 items-center gap-1 whitespace-nowrap rounded px-1.5 text-xs font-medium', toneCls[tone], className)}>
      {dot && <span className="size-1.5 rounded-full bg-current" />}
      {children}
    </span>
  )
}

const statusTone: Record<string, Tone> = {
  草稿: 'gray', 待审核: 'amber', 待发布: 'blue', 待确认: 'blue', 履约中: 'green', 变更待确认: 'purple', 已完成: 'gray', 已关闭: 'gray',
  已同步: 'green', 未推送: 'gray', 同步失败: 'red', 待同步变更: 'purple', 审核中: 'amber', 已通过: 'green', 已驳回: 'red',
  待回复: 'blue', 已接受: 'green', 建议交期: 'purple', 已拒绝: 'red',
  待转通知: 'amber', 已生成通知: 'blue', 在途: 'blue', 已收货: 'green', 部分收货: 'amber', 零收取消: 'red', 撤回申请中: 'gray',
  已批准: 'green', 已退回: 'red', 已签到: 'gray', 爽约: 'red',
  待供应商确认: 'blue', 已确认待出库: 'amber', 已出库: 'blue', 供应商已签收: 'green',
  待发送: 'gray', 供应商有异议: 'red', 已确认: 'green', 已开票: 'blue', 付款中: 'amber', 已付款: 'green',
  待审批: 'amber', 待打款: 'blue', 已打款: 'green', 已推金蝶: 'green',
  成功: 'green', 失败: 'red', 重试中: 'amber',
  合格: 'green', 观察: 'amber', 暂停合作: 'red', 已淘汰: 'gray', 已开通: 'green', 未开通: 'gray',
  有效: 'green', 待审批供货: 'amber', 审查通过: 'green', 审查中: 'amber',
  通过: 'green', 金额不符: 'red', 号码重复: 'red', 待校验: 'amber',
  待上传: 'amber', 待核验: 'blue', 已核验: 'green',
}
export function Status({ v, className }: { v: string; className?: string }) {
  return <Tag tone={statusTone[v] ?? 'gray'} className={className}>{v}</Tag>
}

/* ---------------- 容器 ---------------- */
export function Panel({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn('rounded-lg border border-line bg-white', className)}>{children}</div>
}
export function Section({ title, extra, children, className, bodyClass }: { title: ReactNode; extra?: ReactNode; children: ReactNode; className?: string; bodyClass?: string }) {
  return (
    <Panel className={className}>
      <div className="flex h-11 items-center gap-3 border-b border-line2 px-4">
        <div className="text-[13.5px] font-semibold">{title}</div>
        <div className="ml-auto flex items-center gap-2">{extra}</div>
      </div>
      <div className={cn('p-4', bodyClass)}>{children}</div>
    </Panel>
  )
}

export function PageHead({ title, sub, extra, children }: { title: ReactNode; sub?: ReactNode; extra?: ReactNode; children?: ReactNode }) {
  return (
    <div className="mb-3 flex flex-wrap items-end gap-3">
      <div>
        <h1 className="text-[18px] font-semibold leading-tight">{title}</h1>
        {sub && <div className="mt-1 text-xs text-tx3">{sub}</div>}
      </div>
      {children}
      <div className="ml-auto flex items-center gap-2">{extra}</div>
    </div>
  )
}

/* ---------------- 视图页签与筛选 ---------------- */
export interface ViewItem { key: string; label: string; count?: number; hot?: boolean }
export function ViewTabs({ items, value, onChange, className, right }: { items: ViewItem[]; value: string; onChange: (k: string) => void; className?: string; right?: ReactNode }) {
  return (
    <div className={cn('flex items-center gap-0.5 overflow-x-auto border-b border-line px-4', className)}>
      {items.map((v) => (
        <button
          key={v.key}
          onClick={() => onChange(v.key)}
          className={cn(
            'flex shrink-0 items-center gap-1.5 border-b-2 px-3 pb-2.5 pt-2 text-[13px]',
            value === v.key ? 'border-brand font-semibold text-brand' : 'border-transparent text-tx2 hover:text-tx',
          )}
        >
          {v.label}
          {v.count !== undefined && (
            <span className={cn('rounded-full px-1.5 text-[11px] font-medium', v.hot && v.count > 0 ? 'bg-danger-bg text-danger' : value === v.key ? 'bg-brand-bg text-brand' : 'bg-gray-bg text-tx3')}>{v.count}</span>
          )}
        </button>
      ))}
      {right && <div className="ml-auto flex shrink-0 items-center gap-2 pb-1.5">{right}</div>}
    </div>
  )
}

export function Chip({ label, value, active, onClick }: { label: string; value?: string; active?: boolean; onClick?: () => void }) {
  return (
    <button onClick={onClick} className={cn('inline-flex h-7 items-center gap-1.5 rounded-md border px-2.5 text-[12.5px]', active ? 'border-brand-line bg-brand-bg text-brand' : 'border-line bg-white text-tx2 hover:border-brand-line')}>
      {label}
      {value && <b className={cn('font-medium', active ? 'text-brand' : 'text-tx')}>{value}</b>}
    </button>
  )
}

export function Seg<T extends string>({ items, value, onChange }: { items: { k: T; label: string }[]; value: T; onChange: (k: T) => void }) {
  return (
    <div className="inline-flex rounded-md bg-gray-bg p-0.5">
      {items.map((i) => (
        <button key={i.k} onClick={() => onChange(i.k)} className={cn('h-7 rounded px-3 text-[12.5px]', value === i.k ? 'bg-white font-medium text-tx shadow-sm' : 'text-tx2')}>
          {i.label}
        </button>
      ))}
    </div>
  )
}

/* ---------------- 信息展示 ---------------- */
export function KV({ items, cols = 2, labelWidth = 84 }: { items: [ReactNode, ReactNode][]; cols?: number; labelWidth?: number }) {
  return (
    <dl className="grid gap-x-6 gap-y-2.5 text-[13px]" style={{ gridTemplateColumns: `repeat(${cols}, minmax(0,1fr))` }}>
      {items.map(([k, v], i) => (
        <div key={i} className="flex min-w-0 gap-2">
          <dt className="shrink-0 text-tx3" style={{ width: labelWidth }}>{k}</dt>
          <dd className="min-w-0 flex-1 break-words">{v}</dd>
        </div>
      ))}
    </dl>
  )
}

export function Timeline({ items }: { items: { title: ReactNode; desc?: ReactNode; meta?: ReactNode; tone?: 'amber' | 'blue' | 'green' | 'red' | 'gray' }[] }) {
  const c = { amber: 'bg-warn', blue: 'bg-brand', green: 'bg-ok', red: 'bg-danger', gray: 'bg-[#cfd4db]' }
  return (
    <div>
      {items.map((it, i) => (
        <div key={i} className="relative grid grid-cols-[14px_1fr] gap-2 pb-3">
          {i < items.length - 1 && <span className="absolute left-[3.5px] top-3 h-[calc(100%-6px)] w-px bg-line" />}
          <span className={cn('relative mt-1.5 size-2 rounded-full', c[it.tone ?? 'gray'])} />
          <div className="min-w-0">
            <div className="text-[13px]">{it.title}</div>
            {it.desc && <div className="mt-0.5 text-[12.5px] leading-relaxed text-tx2">{it.desc}</div>}
            {it.meta && <div className="mt-0.5 text-[11.5px] text-tx3">{it.meta}</div>}
          </div>
        </div>
      ))}
    </div>
  )
}

export function Callout({ tone = 'amber', title, children, icon, action }: { tone?: 'amber' | 'blue' | 'red' | 'green'; title: ReactNode; children?: ReactNode; icon?: ReactNode; action?: ReactNode }) {
  const c = {
    amber: 'border-[#f6d9a6] bg-warn-bg text-[#7a4a00]',
    blue: 'border-brand-line bg-brand-bg text-[#1d4596]',
    red: 'border-[#f3c3c0] bg-danger-bg text-[#8d211d]',
    green: 'border-[#bfe3cd] bg-ok-bg text-[#155c36]',
  }
  return (
    <div className={cn('flex gap-2.5 rounded-md border px-3 py-2.5', c[tone])}>
      {icon && <div className="mt-0.5 shrink-0">{icon}</div>}
      <div className="min-w-0 flex-1">
        <div className="font-semibold">{title}</div>
        {children && <div className="mt-0.5 text-[12.5px] leading-relaxed opacity-90">{children}</div>}
      </div>
      {action && <div className="shrink-0 self-center">{action}</div>}
    </div>
  )
}

export function Empty({ text = '暂无数据', sub }: { text?: string; sub?: string }) {
  return (
    <div className="py-12 text-center text-tx3">
      <div className="text-[13px]">{text}</div>
      {sub && <div className="mt-1 text-xs">{sub}</div>}
    </div>
  )
}

export function Steps({ items, current }: { items: string[]; current: number }) {
  return (
    <div className="flex items-center">
      {items.map((s, i) => (
        <div key={s} className="flex flex-1 items-center last:flex-none">
          <div className="flex items-center gap-2">
            <span className={cn('grid size-6 place-items-center rounded-full text-xs font-semibold', i < current ? 'bg-ok text-white' : i === current ? 'bg-brand text-white' : 'bg-gray-bg text-tx3')}>
              {i < current ? '✓' : i + 1}
            </span>
            <span className={cn('whitespace-nowrap text-[13px]', i === current ? 'font-semibold text-tx' : 'text-tx2')}>{s}</span>
          </div>
          {i < items.length - 1 && <div className={cn('mx-3 h-px flex-1', i < current ? 'bg-ok' : 'bg-line')} />}
        </div>
      ))}
    </div>
  )
}

/** 业务链路进度条：已完成 / 进行中 / 未开始 */
export function Flow({ items }: { items: { label: string; sub?: string; state: 'done' | 'doing' | 'todo' | 'warn' }[] }) {
  return (
    <div className="flex items-start">
      {items.map((s, i) => (
        <div key={i} className="flex flex-1 items-start last:flex-none">
          <div className="flex min-w-[96px] flex-col items-center text-center">
            <span className={cn('grid size-6 place-items-center rounded-full border-2 text-[11px] font-bold',
              s.state === 'done' && 'border-ok bg-ok text-white', s.state === 'doing' && 'border-brand bg-white text-brand', s.state === 'warn' && 'border-purple bg-purple-bg text-purple', s.state === 'todo' && 'border-line bg-white text-tx3')}>
              {s.state === 'done' ? '✓' : i + 1}
            </span>
            <span className={cn('mt-1.5 text-[12.5px]', s.state === 'todo' ? 'text-tx3' : 'font-medium text-tx')}>{s.label}</span>
            {s.sub && <span className="mt-0.5 text-[11.5px] text-tx3">{s.sub}</span>}
          </div>
          {i < items.length - 1 && <div className={cn('mt-3 h-0.5 flex-1', s.state === 'done' ? 'bg-ok' : 'bg-line')} />}
        </div>
      ))}
    </div>
  )
}

/* ---------------- 表单 ---------------- */
export function Field({ label, children, hint, required, className }: { label: string; children: ReactNode; hint?: ReactNode; required?: boolean; className?: string }) {
  return (
    <label className={cn('block', className)}>
      <div className="mb-1 text-[12.5px] text-tx2">{required && <span className="mr-0.5 text-danger">*</span>}{label}</div>
      {children}
      {hint && <div className="mt-1 text-xs text-tx3">{hint}</div>}
    </label>
  )
}
export const inputCls = 'h-8 w-full rounded-md border border-line bg-white px-2.5 text-[13px] outline-none focus:border-brand focus:ring-2 focus:ring-brand/15 disabled:bg-gray-bg disabled:text-tx3'
export function Input(p: React.InputHTMLAttributes<HTMLInputElement>) {
  return <input {...p} className={cn(inputCls, p.className)} />
}
export function Select({ options, ...p }: React.SelectHTMLAttributes<HTMLSelectElement> & { options: { v: string; l: string }[] }) {
  return (
    <select {...p} className={cn(inputCls, 'pr-7', p.className)}>
      {options.map((o) => <option key={o.v} value={o.v}>{o.l}</option>)}
    </select>
  )
}
export function Textarea(p: React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea {...p} className={cn(inputCls, 'h-auto min-h-16 py-2 leading-relaxed', p.className)} />
}

/* ---------------- 弹窗 / 抽屉 ---------------- */
export function Modal({ open, onOpenChange, title, children, footer, width = 520 }: { open: boolean; onOpenChange: (v: boolean) => void; title: ReactNode; children: ReactNode; footer?: ReactNode; width?: number }) {
  return (
    <D.Root open={open} onOpenChange={onOpenChange}>
      <D.Portal>
        <D.Overlay className="fixed inset-0 z-50 bg-black/30 data-[state=open]:animate-in data-[state=open]:fade-in-0" />
        <D.Content className="fixed left-1/2 top-[12vh] z-50 max-h-[76vh] -translate-x-1/2 overflow-hidden rounded-lg bg-white shadow-xl data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:zoom-in-95" style={{ width }}>
          <div className="flex h-12 items-center border-b border-line2 px-5">
            <D.Title className="text-[15px] font-semibold">{title}</D.Title>
            <D.Close className="ml-auto text-tx3 hover:text-tx"><X className="size-4" /></D.Close>
          </div>
          <D.Description className="sr-only">对话框</D.Description>
          <div className="scroll-thin max-h-[calc(76vh-108px)] overflow-y-auto px-5 py-4">{children}</div>
          {footer && <div className="flex justify-end gap-2 border-t border-line2 px-5 py-3">{footer}</div>}
        </D.Content>
      </D.Portal>
    </D.Root>
  )
}

export function Drawer({ open, onClose, title, head, children, footer, width = 440 }: { open: boolean; onClose: () => void; title?: ReactNode; head?: ReactNode; children: ReactNode; footer?: ReactNode; width?: number }) {
  if (!open) return null
  return (
    <aside className="anim-drawer flex h-full shrink-0 flex-col border-l border-line bg-white shadow-[-8px_0_24px_rgba(0,0,0,.04)]" style={{ width }}>
      <div className="border-b border-line2 px-5 pb-3 pt-3.5">
        <div className="flex items-start gap-2">
          <div className="min-w-0 flex-1">{head ?? <div className="text-[15px] font-semibold">{title}</div>}</div>
          <button onClick={onClose} className="mt-0.5 text-tx3 hover:text-tx" aria-label="关闭"><X className="size-4" /></button>
        </div>
      </div>
      <div className="scroll-thin flex-1 overflow-y-auto px-5 py-4">{children}</div>
      {footer && <div className="flex items-center gap-2 border-t border-line2 px-5 py-3">{footer}</div>}
    </aside>
  )
}

export function SubTitle({ children, extra }: { children: ReactNode; extra?: ReactNode }) {
  return (
    <div className="mb-2 mt-5 flex items-center justify-between first:mt-0">
      <div className="text-[13px] font-semibold">{children}</div>
      {extra && <div className="text-xs text-tx3">{extra}</div>}
    </div>
  )
}

export function Stat({ label, value, tone, sub, onClick, active }: { label: string; value: ReactNode; tone?: 'red' | 'amber' | 'blue' | 'green'; sub?: ReactNode; onClick?: () => void; active?: boolean }) {
  const c = { red: 'text-danger', amber: 'text-warn', blue: 'text-brand', green: 'text-ok' }
  return (
    <button onClick={onClick} className={cn('min-w-0 flex-1 rounded-lg border bg-white px-4 py-3 text-left transition-colors', active ? 'border-brand ring-2 ring-brand/10' : 'border-line hover:border-brand-line', !onClick && 'cursor-default')}>
      <div className="text-xs text-tx3">{label}</div>
      <div className={cn('num mt-1 text-[22px] font-semibold leading-none', tone && c[tone])}>{value}</div>
      {sub && <div className="mt-1.5 truncate text-xs text-tx3">{sub}</div>}
    </button>
  )
}

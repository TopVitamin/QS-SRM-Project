import { useState } from 'react'
import {
  AlertTriangle,
  Boxes,
  Building2,
  Check,
  ChevronsUpDown,
  LogIn,
  ShieldCheck,
  Smartphone,
  Store,
} from 'lucide-react'
import { useLocation, useNavigate } from 'react-router'
import { toast } from 'sonner'
import { StatusBadge } from '@/components/common/status-badge'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { getDefaultPath, inferPortalEndFromPath } from '@/config/menu'
import { useSrmState } from '@/data/srmWorkspace'
import { getSrmStatusTone } from '@/lib/dict'
import {
  BUYER_ROLES,
  type BuyerRole,
  setBuyerRole,
  setCurrentSupCode,
  setH5Open,
  setPortalEnd,
  useSrmPortalContext,
} from '@/lib/srm-context'
import { cn } from '@/lib/utils'

export type SwitchTargetMode = 'buyer' | 'supplier-pc' | 'supplier-h5'

interface PortalSwitcherProps {
  collapsed?: boolean
  compactRail?: boolean
}

export function PortalSwitcher({ collapsed = false, compactRail = false }: PortalSwitcherProps) {
  const { pathname } = useLocation()
  const navigate = useNavigate()
  const srm = useSrmState()
  const ctx = useSrmPortalContext()
  const currentEnd = inferPortalEndFromPath(pathname)

  const [confirmOpen, setConfirmOpen] = useState(false)
  const [targetMode, setTargetMode] = useState<SwitchTargetMode>('supplier-pc')
  const [nextRole, setNextRole] = useState<BuyerRole>(ctx.buyerRole)
  const [nextSupCode, setNextSupCode] = useState(ctx.currentSupCode)

  const activeSup = srm.suppliers.find((s) => s.supCode === ctx.currentSupCode) ?? srm.suppliers[0]
  const activeRole = BUYER_ROLES.find((r) => r.role === ctx.buyerRole) ?? BUYER_ROLES[0]
  const selectedSup = srm.suppliers.find((s) => s.supCode === nextSupCode) ?? srm.suppliers[0]

  const openSwitchConfirm = (mode: SwitchTargetMode) => {
    setTargetMode(mode)
    setNextRole(ctx.buyerRole)
    setNextSupCode(ctx.currentSupCode)
    setConfirmOpen(true)
  }

  const handleConfirmSwitch = () => {
    if (targetMode === 'buyer') {
      const roleInfo = BUYER_ROLES.find((r) => r.role === nextRole) ?? BUYER_ROLES[0]
      setBuyerRole(nextRole)
      setPortalEnd('buyer')
      setH5Open(false)
      navigate(getDefaultPath('buyer'))
      toast.success(`已退出外部会话，重新登录内部采购协同端：${roleInfo.user}（${roleInfo.role}）`)
    } else {
      const supInfo = srm.suppliers.find((s) => s.supCode === nextSupCode) ?? srm.suppliers[0]
      setCurrentSupCode(supInfo.supCode)
      setPortalEnd('supplier')
      navigate(getDefaultPath('supplier'))
      if (targetMode === 'supplier-h5') {
        setH5Open(true)
        toast.success(`已切换认证域，重新登录供应商移动H5端：${supInfo.supCode} ${supInfo.shortName}`)
      } else {
        setH5Open(false)
        toast.success(`已退出内部会话，重新登录供应商PC门户：${supInfo.supCode} ${supInfo.shortName}`)
      }
    }
    setConfirmOpen(false)
  }

  const triggerContent = compactRail ? (
    <button
      type="button"
      title="切换协同端（采购端 / 供应商门户）"
      aria-label="切换协同端"
      className="flex size-9 items-center justify-center rounded-md transition-opacity hover:opacity-90"
    >
      <span className="app-logo-mark flex size-8 items-center justify-center rounded-md">
        <Boxes className="size-5" />
      </span>
    </button>
  ) : (
    <button
      type="button"
      title={collapsed ? '切换协同端（采购端 / 供应商门户）' : undefined}
      className={cn(
        'app-logo flex h-(--header-h) w-full shrink-0 items-center gap-2.5 text-left outline-none',
        collapsed ? 'justify-center px-2' : 'px-3.5',
      )}
    >
      <span className="app-logo-mark flex size-8 shrink-0 items-center justify-center rounded-md">
        <Boxes className="size-[18px]" />
      </span>
      {!collapsed && (
        <>
          <div className="min-w-0 flex-1 leading-tight">
            <div className="truncate text-[14px] font-semibold tracking-wide">
              {currentEnd === 'supplier' ? '强盛供应商门户' : '强盛SRM系统'}
            </div>
            <div className="mt-0.5 truncate text-[11px] opacity-70">
              {currentEnd === 'supplier' ? `外部域 · ${activeSup?.supCode}` : `采购端 · ${activeRole.role}`}
            </div>
          </div>
          <ChevronsUpDown className="size-3.5 shrink-0 opacity-60" />
        </>
      )}
    </button>
  )

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>{triggerContent}</DropdownMenuTrigger>
        <DropdownMenuContent side="right" align="start" sideOffset={8} className="w-72 p-1.5">
          <DropdownMenuLabel className="px-2 py-1.5 text-xs font-normal text-muted-foreground">
            多端协同入口切换（需变更登录身份）
          </DropdownMenuLabel>
          <DropdownMenuSeparator />
          <DropdownMenuItem
            onSelect={() => openSwitchConfirm('buyer')}
            className="flex items-start gap-2.5 rounded-md px-2.5 py-2"
          >
            <Building2 className="mt-0.5 size-4 shrink-0 text-primary" />
            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between text-sm font-medium">
                <span>采购协同工作台（内部PC）</span>
                {currentEnd === 'buyer' && <Check className="size-3.5 text-primary" />}
              </div>
              <div className="mt-0.5 text-xs text-muted-foreground">企业SSO员工域 · 采购/SQE/财务协同</div>
            </div>
          </DropdownMenuItem>
          <DropdownMenuItem
            onSelect={() => openSwitchConfirm('supplier-pc')}
            className="flex items-start gap-2.5 rounded-md px-2.5 py-2"
          >
            <Store className="mt-0.5 size-4 shrink-0 text-primary" />
            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between text-sm font-medium">
                <span>供应商协同门户（外部PC）</span>
                {currentEnd === 'supplier' && !ctx.h5Open && <Check className="size-3.5 text-primary" />}
              </div>
              <div className="mt-0.5 text-xs text-muted-foreground">外部SUP租户隔离域 · 接单/打码/对账开票</div>
            </div>
          </DropdownMenuItem>
          <DropdownMenuItem
            onSelect={() => openSwitchConfirm('supplier-h5')}
            className="flex items-start gap-2.5 rounded-md px-2.5 py-2"
          >
            <Smartphone className="mt-0.5 size-4 shrink-0 text-primary" />
            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between text-sm font-medium">
                <span>供应商移动门户（独立H5）</span>
                {currentEnd === 'supplier' && ctx.h5Open && <Check className="size-3.5 text-primary" />}
              </div>
              <div className="mt-0.5 text-xs text-muted-foreground">移动端快反协同 · 扫码验箱/拍照签收</div>
            </div>
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <Dialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <DialogContent className="gap-0 p-0 sm:max-w-[520px]">
          <DialogHeader className="border-b px-5 py-4">
            <DialogTitle className="flex items-center gap-2">
              <ShieldCheck className="size-5 text-primary" />
              切换协同端与重新登录提醒
            </DialogTitle>
            <DialogDescription>
              目标工作端：{targetMode === 'buyer' ? '内部采购协同工作台（PC）' : targetMode === 'supplier-h5' ? '外部供应商移动门户（独立H5）' : '外部供应商协同门户（PC）'}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 px-5 py-4">
            {/* 身份变更与安全隔离提醒 */}
            <div className="flex items-start gap-2.5 rounded-lg border border-amber-200 bg-amber-50/90 p-3 text-xs leading-5 text-amber-900">
              <AlertTriangle className="mt-0.5 size-4 shrink-0 text-amber-600" />
              <div>
                <div className="font-semibold">身份认证域变更说明</div>
                <p className="mt-0.5">
                  采购端（强盛内部员工SSO）与供应商门户端（外部手机号主/子账号，SUP行级数据隔离）属于独立认证体系。切换端后将
                  <span className="font-semibold">注销当前登录会话，需重新验证并登录目标端账号</span>
                  ，未保存的表单草稿不会带入另一端。
                </p>
                <p className="mt-1 text-amber-700">当前为演示原型，确认后将直接为您模拟切换身份并重新登录。</p>
              </div>
            </div>

            {/* 当前登录身份 vs 目标登录身份 */}
            <div className="rounded-md bg-muted/60 px-3.5 py-2.5 text-xs text-muted-foreground">
              当前会话：
              <span className="font-medium text-foreground">
                {currentEnd === 'supplier'
                  ? `外部供应商门户 · ${activeSup?.supCode} ${activeSup?.shortName}（${activeSup?.contactName}）`
                  : `内部采购协同端 · ${activeRole.user}（${activeRole.role}）`}
              </span>
            </div>

            {targetMode === 'buyer' ? (
              <div className="space-y-2">
                <Label className="text-sm font-medium">选择要重新登录的内部采购岗位账号</Label>
                <Select value={nextRole} onValueChange={(v) => setNextRole(v as BuyerRole)}>
                  <SelectTrigger className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {BUYER_ROLES.map((r) => (
                      <SelectItem key={r.role} value={r.role}>
                        {r.user} · {r.role}（{r.dept} / {r.email}）
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            ) : (
              <div className="space-y-2">
                <Label className="text-sm font-medium">选择要重新登录的供应商租户（SUP行级隔离）</Label>
                <Select value={nextSupCode} onValueChange={setNextSupCode}>
                  <SelectTrigger className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {srm.suppliers.map((s) => (
                      <SelectItem key={s.supCode} value={s.supCode}>
                        {s.supCode} · {s.name}（{s.status}）
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {selectedSup && (
                  <div className="flex items-center justify-between rounded-md border px-3 py-2 text-xs">
                    <span className="text-muted-foreground">
                      主账号：{selectedSup.contactName}（{selectedSup.contactPhone}）
                    </span>
                    <StatusBadge tone={getSrmStatusTone(selectedSup.status)}>{selectedSup.status}</StatusBadge>
                  </div>
                )}
              </div>
            )}
          </div>

          <DialogFooter className="mx-0 mb-0 rounded-b-xl border-t bg-muted/50 px-5 py-3">
            <Button variant="outline" onClick={() => setConfirmOpen(false)}>
              保持当前身份
            </Button>
            <Button onClick={handleConfirmSwitch}>
              <LogIn className="size-4" />
              确认切换并模拟登录
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}

import { useSyncExternalStore } from 'react'
import type { PortalEnd } from '@/types'

export type BuyerRole = '采购管理员' | '采购主管' | 'SQE工程师' | '财务结算员'

export const BUYER_ROLES: { role: BuyerRole; dept: string; user: string; email: string }[] = [
  { role: '采购管理员', dept: '供应链中心', user: '张伟', email: 'zhangwei@qs-srm.demo' },
  { role: '采购主管', dept: '供应链中心', user: '王总', email: 'wangzong@qs-srm.demo' },
  { role: 'SQE工程师', dept: '品质保障部', user: '陈静', email: 'chenjing@qs-srm.demo' },
  { role: '财务结算员', dept: '财务共享中心', user: '李娜', email: 'lina@qs-srm.demo' },
]

export interface SrmPortalContext {
  portalEnd: PortalEnd
  currentSupCode: string
  buyerRole: BuyerRole
  h5Open: boolean
}

const STORAGE_KEY = 'qs-srm.portal-context'

function readInitial(): SrmPortalContext {
  try {
    const raw = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '{}') as Partial<SrmPortalContext>
    return {
      portalEnd: raw.portalEnd === 'supplier' ? 'supplier' : 'buyer',
      currentSupCode: raw.currentSupCode || 'SUP-001',
      buyerRole: BUYER_ROLES.some((r) => r.role === raw.buyerRole) ? raw.buyerRole! : '采购管理员',
      h5Open: false,
    }
  } catch {
    return { portalEnd: 'buyer', currentSupCode: 'SUP-001', buyerRole: '采购管理员', h5Open: false }
  }
}

let state: SrmPortalContext = readInitial()
const listeners = new Set<() => void>()

function update(patch: Partial<SrmPortalContext>) {
  state = { ...state, ...patch }
  listeners.forEach((l) => l())
  try {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        portalEnd: state.portalEnd,
        currentSupCode: state.currentSupCode,
        buyerRole: state.buyerRole,
      }),
    )
  } catch {
    // 忽略存储异常
  }
}

export function setPortalEnd(portalEnd: PortalEnd) {
  if (state.portalEnd !== portalEnd) update({ portalEnd })
}

export function setCurrentSupCode(currentSupCode: string) {
  update({ currentSupCode })
}

export function setBuyerRole(buyerRole: BuyerRole) {
  update({ buyerRole })
}

export function setH5Open(h5Open: boolean) {
  update({ h5Open })
}

export function getActiveBuyerActor() {
  const info = BUYER_ROLES.find((r) => r.role === state.buyerRole) ?? BUYER_ROLES[0]
  return `${info.user}（${info.role}）`
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export function useSrmPortalContext() {
  return useSyncExternalStore(subscribe, () => state)
}

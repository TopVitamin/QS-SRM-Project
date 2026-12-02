import {
  Building2,
  Database,
  LayoutDashboard,
  type LucideIcon,
  PackageSearch,
  Settings,
  ShoppingCart,
  Truck,
  Wallet,
} from 'lucide-react'
import type { PortalEnd } from '@/types'

export interface MenuItem {
  title: string
  path: string
}

export interface MenuGroup {
  key: string
  title: string
  icon: LucideIcon
  children: MenuItem[]
}

/** 内部采购协同工作台菜单 */
export const buyerMenuGroups: MenuGroup[] = [
  {
    key: 'workbench',
    title: '工作台',
    icon: LayoutDashboard,
    children: [{ title: '首页概览', path: '/dashboard' }],
  },
  {
    key: 'supplier',
    title: '供应商管理',
    icon: Building2,
    children: [
      { title: '供应商档案与准入', path: '/supplier/directory' },
      { title: '框架协议与合同', path: '/supplier/contracts' },
      { title: '门户账号与绩效', path: '/supplier/performance' },
    ],
  },
  {
    key: 'product',
    title: '商品与供货',
    icon: Database,
    children: [
      { title: '商品主数据镜像', path: '/product/catalog' },
      { title: '打样与新品开发', path: '/product/sampling' },
      { title: '供货关系与价格库', path: '/product/supply-relations' },
    ],
  },
  {
    key: 'purchase',
    title: '采购协同',
    icon: ShoppingCart,
    children: [
      { title: '采购订单管理', path: '/purchase/orders' },
      { title: '交期协商与跟单', path: '/purchase/followup' },
    ],
  },
  {
    key: 'fulfillment',
    title: '发运与收退货',
    icon: Truck,
    children: [
      { title: 'ASN发运与月台预约', path: '/fulfillment/asn' },
      { title: '收货实绩与直发核验', path: '/fulfillment/receipts' },
      { title: '采退协同与扣款', path: '/fulfillment/returns' },
    ],
  },
  {
    key: 'finance',
    title: '业财结算',
    icon: Wallet,
    children: [
      { title: '采购对账单', path: '/finance/reconciliation' },
      { title: '发票核验与付款', path: '/finance/invoices' },
    ],
  },
  {
    key: 'system',
    title: '系统与集成',
    icon: Settings,
    children: [{ title: '权限与ERP/金蝶监控', path: '/system/integration' }],
  },
]

/** 外部供应商协同门户菜单（所有页面强隔离当前SUP租户） */
export const supplierMenuGroups: MenuGroup[] = [
  {
    key: 'portal-workbench',
    title: '工作台',
    icon: LayoutDashboard,
    children: [{ title: '首页概览', path: '/portal/dashboard' }],
  },
  {
    key: 'portal-company',
    title: '企业与合规',
    icon: Building2,
    children: [
      { title: '企业资料与证照', path: '/portal/profile' },
      { title: '框架合同与子账号', path: '/portal/contracts' },
    ],
  },
  {
    key: 'portal-product',
    title: '商品与打样',
    icon: PackageSearch,
    children: [
      { title: '打样申请与报价', path: '/portal/sampling' },
      { title: '供货目录与协议价', path: '/portal/supply' },
    ],
  },
  {
    key: 'portal-orders',
    title: '订单与退货',
    icon: ShoppingCart,
    children: [
      { title: '待确认与履约订单', path: '/portal/orders' },
      { title: '采退确认与扣款申诉', path: '/portal/returns' },
    ],
  },
  {
    key: 'portal-shipping',
    title: '发运与打码',
    icon: Truck,
    children: [
      { title: 'ASN发货与通用箱码', path: '/portal/asn' },
      { title: '月台预约与ETA报备', path: '/portal/appointments' },
    ],
  },
  {
    key: 'portal-finance',
    title: '对账与收款',
    icon: Wallet,
    children: [{ title: '对账确认开票与收款', path: '/portal/reconciliation' }],
  },
]

export function getMenuGroups(portalEnd: PortalEnd): MenuGroup[] {
  return portalEnd === 'supplier' ? supplierMenuGroups : buyerMenuGroups
}

export function getDefaultPath(portalEnd: PortalEnd): string {
  return portalEnd === 'supplier' ? '/portal/dashboard' : '/dashboard'
}

export const DEFAULT_PATH = '/dashboard'

/** 根据路径判断当前属于采购端还是供应商门户端 */
export function inferPortalEndFromPath(pathname: string): PortalEnd {
  return pathname.startsWith('/portal') ? 'supplier' : 'buyer'
}

/** 根据路径查找所属菜单分组与菜单项（支持子路径，如 /purchase/orders/PO-...） */
export function findMenuTrail(pathname: string): { group: MenuGroup; item: MenuItem; portalEnd: PortalEnd } | undefined {
  const allGroups: { groups: MenuGroup[]; portalEnd: PortalEnd }[] = [
    { groups: supplierMenuGroups, portalEnd: 'supplier' },
    { groups: buyerMenuGroups, portalEnd: 'buyer' },
  ]
  for (const { groups, portalEnd } of allGroups) {
    for (const group of groups) {
      for (const item of group.children) {
        if (pathname === item.path || pathname.startsWith(`${item.path}/`)) {
          return { group, item, portalEnd }
        }
      }
    }
  }
  return undefined
}

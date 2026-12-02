import { type ComponentType, lazy, type LazyExoticComponent } from 'react'
import { createBrowserRouter, Navigate, type Params, type RouteObject } from 'react-router'
import { buyerMenuGroups, DEFAULT_PATH, supplierMenuGroups } from '@/config/menu'
import AdminLayout from '@/layouts/admin-layout'
import NotFoundPage from '@/pages/not-found'
import PlaceholderPage from '@/pages/placeholder'

export interface RouteHandle {
  title?: string
  tabTitle?: (params: Params) => string | undefined
}

type Page = LazyExoticComponent<ComponentType>

const pageRegistry: Record<string, Page> = {
  // 内部采购协同工作台
  '/dashboard': lazy(() => import('@/pages/dashboard')),
  '/supplier/directory': lazy(() => import('@/pages/supplier/directory')),
  '/supplier/contracts': lazy(() => import('@/pages/supplier/contracts')),
  '/supplier/performance': lazy(() => import('@/pages/supplier/performance')),
  '/product/catalog': lazy(() => import('@/pages/product/catalog')),
  '/product/sampling': lazy(() => import('@/pages/product/sampling')),
  '/product/supply-relations': lazy(() => import('@/pages/product/supply-relations')),
  '/purchase/orders': lazy(() => import('@/pages/purchase/order-list')),
  '/purchase/followup': lazy(() => import('@/pages/purchase/followup')),
  '/fulfillment/asn': lazy(() => import('@/pages/fulfillment/asn-list')),
  '/fulfillment/receipts': lazy(() => import('@/pages/fulfillment/receipt-list')),
  '/fulfillment/returns': lazy(() => import('@/pages/fulfillment/return-list')),
  '/finance/reconciliation': lazy(() => import('@/pages/finance/reconciliation-list')),
  '/finance/invoices': lazy(() => import('@/pages/finance/invoice-list')),
  '/system/integration': lazy(() => import('@/pages/system/integration')),

  // 外部供应商协同门户
  '/portal/dashboard': lazy(() => import('@/pages/portal/dashboard')),
  '/portal/profile': lazy(() => import('@/pages/portal/profile')),
  '/portal/contracts': lazy(() => import('@/pages/portal/contracts')),
  '/portal/sampling': lazy(() => import('@/pages/portal/sampling')),
  '/portal/supply': lazy(() => import('@/pages/portal/supply')),
  '/portal/orders': lazy(() => import('@/pages/portal/orders')),
  '/portal/returns': lazy(() => import('@/pages/portal/returns')),
  '/portal/asn': lazy(() => import('@/pages/portal/asn')),
  '/portal/appointments': lazy(() => import('@/pages/portal/appointments')),
  '/portal/reconciliation': lazy(() => import('@/pages/portal/reconciliation')),
}

const PurchaseOrderDetail = lazy(() => import('@/pages/purchase/order-detail'))
const PurchaseOrderCreate = lazy(() => import('@/pages/purchase/order-create'))
const ReconciliationDetail = lazy(() => import('@/pages/finance/reconciliation-detail'))

const allMenuGroups = [...buyerMenuGroups, ...supplierMenuGroups]

const menuRoutes: RouteObject[] = allMenuGroups.flatMap((group) =>
  group.children.map((item) => {
    const Page = pageRegistry[item.path]
    return {
      path: item.path,
      element: Page ? <Page /> : <PlaceholderPage />,
    }
  }),
)

const subRoutes: RouteObject[] = [
  {
    path: '/purchase/orders/new',
    element: <PurchaseOrderCreate />,
    handle: { title: '新建采购订单' } satisfies RouteHandle,
  },
  {
    path: '/purchase/orders/:poNo',
    element: <PurchaseOrderDetail />,
    handle: {
      title: '采购订单详情',
      tabTitle: ({ poNo }) => poNo,
    } satisfies RouteHandle,
  },
  {
    path: '/finance/reconciliation/:reconNo',
    element: <ReconciliationDetail />,
    handle: {
      title: '对账单详情',
      tabTitle: ({ reconNo }) => reconNo,
    } satisfies RouteHandle,
  },
]

export const router = createBrowserRouter([
  {
    path: '/',
    element: <AdminLayout />,
    children: [
      { index: true, element: <Navigate to={DEFAULT_PATH} replace /> },
      ...menuRoutes,
      ...subRoutes,
      { path: '*', element: <NotFoundPage /> },
    ],
  },
])

import { createHashRouter, Navigate } from 'react-router'
import { BuyerLayout, PortalLayout } from '@/layouts/layouts'
import TodoPage from '@/pages/buyer/todo'
import { OrderLinesPage, RiskPage } from '@/pages/buyer/lines'
import { OrderDetailPage, OrderImportPage, OrderNewPage, OrdersPage } from '@/pages/buyer/orders'
import { AsnPage, DockPage, ReturnsPage } from '@/pages/buyer/delivery'
import { ContractsPage, ProductsPage, SupplierDetailPage, SuppliersPage } from '@/pages/buyer/master'
import { IntegrationPage, PaymentsPage, StatementDetailPage, StatementsPage } from '@/pages/buyer/finance'
import { PortalTodoPage } from '@/pages/portal/todo'
import { PortalOrderDetailPage, PortalOrdersPage } from '@/pages/portal/orders'
import { PortalAsnPage, PortalReturnsPage, PortalShipNewPage, PortalShipPage } from '@/pages/portal/ship'
import { PortalCompanyPage, PortalPaymentsPage, PortalStatementDetailPage, PortalStatementsPage } from '@/pages/portal/finance'
import { H5Layout, H5OrderPage, H5OrdersPage, H5PayPage, H5ShipPage, H5TodoPage } from '@/pages/h5/h5'

/** 哈希路由：部署在子路径下刷新任意页面都不会 404 */
export const router = createHashRouter([
  { path: '/', element: <Navigate to="/buyer/todo" replace /> },
  {
    path: '/buyer',
    element: <BuyerLayout />,
    children: [
      { index: true, element: <Navigate to="/buyer/todo" replace /> },
      { path: 'todo', element: <TodoPage /> },
      { path: 'order-lines', element: <OrderLinesPage /> },
      { path: 'orders', element: <OrdersPage /> },
      { path: 'orders/new', element: <OrderNewPage /> },
      { path: 'orders/import', element: <OrderImportPage /> },
      { path: 'orders/:no', element: <OrderDetailPage /> },
      { path: 'risk', element: <RiskPage /> },
      { path: 'asn', element: <AsnPage /> },
      { path: 'dock', element: <DockPage /> },
      { path: 'returns', element: <ReturnsPage /> },
      { path: 'suppliers', element: <SuppliersPage /> },
      { path: 'suppliers/:code', element: <SupplierDetailPage /> },
      { path: 'products', element: <ProductsPage /> },
      { path: 'contracts', element: <ContractsPage /> },
      { path: 'statements', element: <StatementsPage /> },
      { path: 'statements/:no', element: <StatementDetailPage /> },
      { path: 'payments', element: <PaymentsPage /> },
      { path: 'integration', element: <IntegrationPage /> },
    ],
  },
  {
    path: '/portal',
    element: <PortalLayout />,
    children: [
      { index: true, element: <PortalTodoPage /> },
      { path: 'orders', element: <PortalOrdersPage /> },
      { path: 'orders/:no', element: <PortalOrderDetailPage /> },
      { path: 'ship', element: <PortalShipPage /> },
      { path: 'ship/new', element: <PortalShipNewPage /> },
      { path: 'asn', element: <PortalAsnPage /> },
      { path: 'returns', element: <PortalReturnsPage /> },
      { path: 'statements', element: <PortalStatementsPage /> },
      { path: 'statements/:no', element: <PortalStatementDetailPage /> },
      { path: 'payments', element: <PortalPaymentsPage /> },
      { path: 'company', element: <PortalCompanyPage /> },
    ],
  },
  {
    path: '/h5',
    element: <H5Layout />,
    children: [
      { index: true, element: <H5TodoPage /> },
      { path: 'orders', element: <H5OrdersPage /> },
      { path: 'orders/:no', element: <H5OrderPage /> },
      { path: 'ship', element: <H5ShipPage /> },
      { path: 'pay', element: <H5PayPage /> },
    ],
  },
  { path: '*', element: <Navigate to="/buyer/todo" replace /> },
])

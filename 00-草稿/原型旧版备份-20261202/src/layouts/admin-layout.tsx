import { Suspense, useEffect, useRef, useState } from 'react'
import { Outlet, useLocation } from 'react-router'
import { PageLoading } from '@/components/common/page-loading'
import { SupplierH5Drawer } from '@/components/srm/supplier-h5-drawer'
import { inferPortalEndFromPath } from '@/config/menu'
import { setH5Open, setPortalEnd, useSrmPortalContext } from '@/lib/srm-context'
import { isCompactTopbar, useAppearance } from '@/lib/theme'
import { Header } from './header'
import { Sidebar } from './sidebar'
import { TabsBar } from './tabs-bar'

const COLLAPSE_KEY = 'qs-srm.sidebar.collapsed'

function readCollapsed() {
  try {
    return localStorage.getItem(COLLAPSE_KEY) === '1'
  } catch {
    return false
  }
}

/** 后台通用布局：左侧菜单 + 顶部导航 + 多页签 + 内容区 + 供应商独立H5预览抽屉 */
export default function AdminLayout() {
  const [collapsed, setCollapsed] = useState(readCollapsed)
  const [refreshKey, setRefreshKey] = useState(0)
  const { pathname } = useLocation()
  const appearance = useAppearance()
  const { tabs, breadcrumb } = appearance
  const compact = isCompactTopbar(appearance)
  const toggleSidebar = () => setCollapsed((v) => !v)
  const mainRef = useRef<HTMLElement>(null)
  const ctx = useSrmPortalContext()

  useEffect(() => {
    setPortalEnd(inferPortalEndFromPath(pathname))
  }, [pathname])

  useEffect(() => {
    try {
      localStorage.setItem(COLLAPSE_KEY, collapsed ? '1' : '0')
    } catch {
      // 忽略存储异常
    }
  }, [collapsed])

  const refresh = () => setRefreshKey((k) => k + 1)

  useEffect(() => {
    mainRef.current?.scrollTo({ top: 0 })
  }, [pathname])

  return (
    <div className="flex h-screen min-w-[1280px] overflow-hidden bg-background">
      <Sidebar collapsed={collapsed} onToggle={compact ? toggleSidebar : undefined} />
      <div className="flex min-w-0 flex-1 flex-col">
        <Header
          collapsed={collapsed}
          onToggleSidebar={compact ? undefined : toggleSidebar}
          showBreadcrumb={breadcrumb}
          tabs={compact ? <TabsBar inline onRefresh={refresh} /> : undefined}
        />
        {tabs && breadcrumb && <TabsBar onRefresh={refresh} />}
        <main ref={mainRef} className="min-h-0 flex-1 overflow-y-auto">
          <Suspense fallback={<PageLoading />}>
            <div key={`${pathname}#${refreshKey}`} className="h-full">
              <Outlet />
            </div>
          </Suspense>
        </main>
      </div>

      <SupplierH5Drawer
        open={ctx.h5Open}
        onOpenChange={setH5Open}
        activeSupCode={ctx.currentSupCode}
      />
    </div>
  )
}

import { useMemo, useState } from 'react'
import { AlertTriangle, Building2, CheckCircle2, ClipboardCheck, Download, ShieldAlert } from 'lucide-react'
import { toast } from 'sonner'
import { type Column, DataTable, TableCard } from '@/components/common/data-table'
import { Descriptions, SectionCard } from '@/components/common/detail-layout'
import { FormDialog, FormField } from '@/components/common/form-dialog'
import { type MetricItem, MetricStrip } from '@/components/common/metric-strip'
import { OptionSelect } from '@/components/common/option-select'
import { PageContainer, PageHeader } from '@/components/common/page-header'
import { SearchField, SearchPanel } from '@/components/common/search-panel'
import { StatusBadge } from '@/components/common/status-badge'
import { TablePagination } from '@/components/common/table-pagination'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Textarea } from '@/components/ui/textarea'
import {
  auditOnboardingAction,
  type SupplierOnboardingRecord,
  type SupplierRecord,
  type SupplierTierStatus,
  updateSupplierStatusAction,
  useSrmState,
} from '@/data/srmWorkspace'
import { useLocalTable } from '@/hooks/use-local-table'
import { ALL, getSrmStatusTone, stringsToOptions } from '@/lib/dict'
import { formatMoney } from '@/lib/format'
import { getActiveBuyerActor } from '@/lib/srm-context'

interface SupQuery {
  keyword: string
  status: string
  licenseStatus: string
  category: string
  supplierLevel: string
}

const initialQuery: SupQuery = {
  keyword: '',
  status: ALL,
  licenseStatus: ALL,
  category: ALL,
  supplierLevel: ALL,
}

const statusOptions = stringsToOptions(['合格', '观察', '暂停合作', '已淘汰'])
const licenseOptions = stringsToOptions(['有效', '临期', '已过期'])
const categoryOptions = stringsToOptions(['成品', '半成品', '核心主料/包材'])
const levelOptions = stringsToOptions(['A级核心', 'B级主力', 'C级观察', 'D级整改'])

type QuickScope = 'all' | 'qualified' | 'licenseAlert' | 'blocked'

function filterSupplier(s: SupplierRecord, q: SupQuery) {
  const kw = q.keyword.trim().toLowerCase()
  return (
    (!kw ||
      s.supCode.toLowerCase().includes(kw) ||
      s.name.toLowerCase().includes(kw) ||
      s.shortName.toLowerCase().includes(kw) ||
      s.creditCode.toLowerCase().includes(kw) ||
      s.contactName.toLowerCase().includes(kw)) &&
    (q.status === ALL || s.status === q.status) &&
    (q.licenseStatus === ALL || s.licenseStatus === q.licenseStatus) &&
    (q.category === ALL || s.categoryScope.includes(q.category as SupplierRecord['categoryScope'][number])) &&
    (q.supplierLevel === ALL || (s.supplierLevel ?? '') === q.supplierLevel)
  )
}

function downloadSuppliersCsv(rows: SupplierRecord[]) {
  const headers = [
    'SUP编码',
    '企业名称',
    '统一社会信用代码',
    '供货品类',
    '供方等级',
    '结算账期',
    '税率',
    '联系人',
    '联系电话',
    '证照到期日',
    '证照状态',
    'ERP同步号',
    '合作状态',
  ]
  const lines = rows.map((s) =>
    [
      s.supCode,
      s.name,
      s.creditCode,
      s.categoryScope.join('/'),
      s.supplierLevel ?? '-',
      s.paymentTerm ?? '月结30天',
      `${s.taxRate ?? 13}%`,
      s.contactName,
      s.contactPhone,
      s.licenseExpiry,
      s.licenseStatus,
      s.erpSyncKey,
      s.status,
    ]
      .map((cell) => `"${String(cell).replaceAll('"', '""')}"`)
      .join(','),
  )
  const blob = new Blob([`\uFEFF${[headers.join(','), ...lines].join('\n')}`], {
    type: 'text/csv;charset=utf-8;',
  })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = `供应商档案台账_${new Date().toISOString().slice(0, 10)}.csv`
  link.click()
  URL.revokeObjectURL(url)
}

export default function SupplierDirectoryPage() {
  const srm = useSrmState()
  const actor = getActiveBuyerActor()

  const [activeTab, setActiveTab] = useState<'directory' | 'onboarding'>('directory')
  const [quickScope, setQuickScope] = useState<QuickScope>('all')

  const scopedSuppliers = useMemo(() => {
    if (quickScope === 'qualified') return srm.suppliers.filter((s) => s.status === '合格')
    if (quickScope === 'licenseAlert') return srm.suppliers.filter((s) => s.licenseStatus !== '有效')
    if (quickScope === 'blocked') return srm.suppliers.filter((s) => s.status === '暂停合作' || s.status === '已淘汰')
    return srm.suppliers
  }, [srm.suppliers, quickScope])

  const table = useLocalTable(scopedSuppliers, initialQuery, filterSupplier)
  const { draft, updateDraft } = table

  const [detailSup, setDetailSup] = useState<SupplierRecord>()
  const [verifySup, setVerifySup] = useState<SupplierRecord>()
  const [verifyNote, setVerifyNote] = useState('')
  const [statusTarget, setStatusTarget] = useState<SupplierRecord>()
  const [nextStatus, setNextStatus] = useState<SupplierTierStatus>('暂停合作')
  const [reason, setReason] = useState('')

  const [detailOb, setDetailOb] = useState<SupplierOnboardingRecord>()
  const [rejectOb, setRejectOb] = useState<SupplierOnboardingRecord>()
  const [rejectReason, setRejectReason] = useState('')

  const qualifiedCount = srm.suppliers.filter((s) => s.status === '合格').length
  const licenseAlertCount = srm.suppliers.filter((s) => s.licenseStatus !== '有效').length
  const blockedCount = srm.suppliers.filter((s) => s.status === '暂停合作' || s.status === '已淘汰').length
  const pendingObCount = srm.onboardings.filter((o) => o.auditStatus === '待审核').length

  const metrics: MetricItem[] = [
    {
      key: 'qualified',
      label: '合格供方总数',
      value: qualifiedCount,
      unit: `家 / 共${srm.suppliers.length}家`,
      hint: `A级核心 ${srm.suppliers.filter((s) => s.supplierLevel === 'A级核心').length} 家 · 正常可建新PO`,
      icon: CheckCircle2,
      tone: 'primary',
      active: activeTab === 'directory' && quickScope === 'qualified',
      onClick: () => {
        setActiveTab('directory')
        setQuickScope((prev) => (prev === 'qualified' ? 'all' : 'qualified'))
      },
    },
    {
      key: 'licenseAlert',
      label: '证照临期 / 过期预警',
      value: licenseAlertCount,
      unit: '家',
      hint: '证照过期将自动触发下单硬拦截',
      icon: AlertTriangle,
      tone: licenseAlertCount > 0 ? 'warning' : 'success',
      active: activeTab === 'directory' && quickScope === 'licenseAlert',
      onClick: () => {
        setActiveTab('directory')
        setQuickScope((prev) => (prev === 'licenseAlert' ? 'all' : 'licenseAlert'))
      },
    },
    {
      key: 'blocked',
      label: '暂停 / 淘汰断新单',
      value: blockedCount,
      unit: '家',
      hint: '断新单不断在途，保障历史收退货与结算',
      icon: ShieldAlert,
      tone: blockedCount > 0 ? 'danger' : 'default',
      active: activeTab === 'directory' && quickScope === 'blocked',
      onClick: () => {
        setActiveTab('directory')
        setQuickScope((prev) => (prev === 'blocked' ? 'all' : 'blocked'))
      },
    },
    {
      key: 'onboarding',
      label: '待审准入申请',
      value: pendingObCount,
      unit: `笔 / 池内${srm.onboardings.length}笔`,
      hint: '通过后幂等推ERP并开通门户主账号',
      icon: Building2,
      tone: pendingObCount > 0 ? 'warning' : 'default',
      active: activeTab === 'onboarding',
      onClick: () => setActiveTab('onboarding'),
    },
  ]

  const supColumns: Column<SupplierRecord>[] = [
    {
      key: 'supCode',
      title: 'SUP / ERP同步',
      width: 112,
      render: (s) => (
        <div className="space-y-0.5">
          <button
            type="button"
            onClick={() => setDetailSup(s)}
            className="block font-mono text-xs font-medium text-primary hover:underline"
          >
            {s.supCode}
          </button>
          <div className="font-mono text-[11px] text-muted-foreground">{s.erpSyncKey}</div>
        </div>
      ),
    },
    {
      key: 'name',
      title: '企业名称 / 信用代码',
      width: 210,
      render: (s) => (
        <div className="min-w-0 space-y-0.5">
          <button
            type="button"
            onClick={() => setDetailSup(s)}
            className="block max-w-[192px] truncate text-left text-[13px] font-medium text-foreground hover:text-primary"
            title={s.name}
          >
            {s.name}
          </button>
          <div className="font-mono text-[11px] text-muted-foreground">{s.creditCode}</div>
        </div>
      ),
    },
    {
      key: 'categoryScope',
      title: '供货品类 / 账期',
      width: 145,
      render: (s) => (
        <div className="min-w-0 space-y-0.5">
          <div className="max-w-[130px] truncate text-xs text-foreground" title={s.categoryScope.join('、')}>
            {s.categoryScope.join('、')}
          </div>
          <div className="text-[11px] text-muted-foreground">
            {s.paymentTerm ?? '月结30天'} · {s.taxRate ?? 13}%
          </div>
        </div>
      ),
    },
    {
      key: 'contactName',
      title: '联系人与电话',
      width: 120,
      render: (s) => (
        <div className="space-y-0.5">
          <div className="text-xs font-medium">{s.contactName}</div>
          <div className="font-mono text-[11px] text-muted-foreground">{s.contactPhone}</div>
        </div>
      ),
    },
    {
      key: 'licenseExpiry',
      title: '证照到期日',
      width: 112,
      render: (s) => (
        <div className="space-y-0.5">
          <div
            className={
              s.licenseStatus === '已过期'
                ? 'font-mono text-xs font-medium text-destructive'
                : s.licenseStatus === '临期'
                  ? 'font-mono text-xs font-medium text-amber-700'
                  : 'font-mono text-xs text-foreground'
            }
          >
            {s.licenseExpiry}
          </div>
          <div className="text-[11px] text-muted-foreground">{s.licenseStatus}</div>
        </div>
      ),
    },
    {
      key: 'status',
      title: '合作状态',
      width: 92,
      render: (s) => <StatusBadge tone={getSrmStatusTone(s.status)}>{s.status}</StatusBadge>,
    },
    {
      key: 'actions',
      title: '操作',
      width: 158,
      fixedRight: true,
      render: (s) => (
        <div className="flex items-center gap-2 whitespace-nowrap">
          <Button variant="link" size="xs" className="px-0" onClick={() => setDetailSup(s)}>
            360档案
          </Button>
          <Button
            variant="link"
            size="xs"
            className="px-0"
            onClick={() => {
              setStatusTarget(s)
              setNextStatus(s.status === '暂停合作' ? '合格' : '暂停合作')
              setReason('')
            }}
          >
            管控
          </Button>
          <Button
            variant="link"
            size="xs"
            className="px-0"
            onClick={() => {
              setVerifySup(s)
              setVerifyNote('')
            }}
          >
            核验
          </Button>
        </div>
      ),
    },
  ]

  const obColumns: Column<SupplierOnboardingRecord>[] = [
    {
      key: 'applyNo',
      title: '准入单号 / 来源',
      width: 165,
      render: (o) => (
        <div className="space-y-0.5">
          <button type="button" onClick={() => setDetailOb(o)} className="block font-mono text-xs text-primary hover:underline">
            {o.applyNo}
          </button>
          <div className="text-[11px] text-muted-foreground">{o.source}</div>
        </div>
      ),
    },
    {
      key: 'companyName',
      title: '申请企业 / 信用代码',
      width: 215,
      render: (o) => (
        <div className="min-w-0 space-y-0.5">
          <div className="max-w-[198px] truncate text-[13px] font-medium" title={o.companyName}>
            {o.companyName}
          </div>
          <div className="font-mono text-[11px] text-muted-foreground">{o.creditCode}</div>
        </div>
      ),
    },
    {
      key: 'categoryScope',
      title: '拟供品类 / 账期',
      width: 150,
      render: (o) => (
        <div className="space-y-0.5">
          <div className="max-w-[136px] truncate text-xs">{o.categoryScope.join('、')}</div>
          <div className="text-[11px] text-muted-foreground">
            {o.expectedPaymentTerm ?? '月结30天'} · {o.region ?? '华南'}
          </div>
        </div>
      ),
    },
    {
      key: 'attachments',
      title: '附件',
      width: 68,
      align: 'center',
      render: (o) => (
        <button type="button" onClick={() => setDetailOb(o)} className="text-xs text-primary hover:underline">
          {o.attachments.length}份
        </button>
      ),
    },
    {
      key: 'generatedSupCode',
      title: 'SUP号',
      width: 85,
      render: (o) => <span className="font-mono text-xs">{o.generatedSupCode ?? '-'}</span>,
    },
    {
      key: 'auditStatus',
      title: '审核状态',
      width: 92,
      render: (o) => <StatusBadge tone={getSrmStatusTone(o.auditStatus)}>{o.auditStatus}</StatusBadge>,
    },
    {
      key: 'actions',
      title: '操作',
      width: 155,
      fixedRight: true,
      render: (o) =>
        o.auditStatus === '待审核' ? (
          <div className="flex items-center gap-2 whitespace-nowrap">
            <Button
              variant="link"
              size="xs"
              className="px-0"
              onClick={() => {
                auditOnboardingAction(o.id, true, '', actor)
                toast.success('已准入建档并推ERP开通门户主账号')
              }}
            >
              准入通过
            </Button>
            <Button
              variant="link"
              size="xs"
              className="px-0 text-destructive"
              onClick={() => {
                setRejectOb(o)
                setRejectReason('')
              }}
            >
              驳回
            </Button>
            <Button variant="link" size="xs" className="px-0" onClick={() => setDetailOb(o)}>
              核查
            </Button>
          </div>
        ) : (
          <Button variant="link" size="xs" className="px-0 text-muted-foreground" onClick={() => setDetailOb(o)}>
            {o.rejectReason ? '查看原因' : '查看档案'}
          </Button>
        ),
    },
  ]

  const detailContracts = detailSup ? srm.contracts.filter((c) => c.supCode === detailSup.supCode) : []
  const detailCatalogs = detailSup ? srm.supplyCatalog.filter((c) => c.supCode === detailSup.supCode) : []
  const detailOrders = detailSup ? srm.purchaseOrders.filter((p) => p.supCode === detailSup.supCode) : []
  const detailLogs = detailSup
    ? srm.auditLogs.filter(
        (l) => l.target === detailSup.supCode || l.detail.includes(detailSup.supCode) || l.actor.includes(detailSup.shortName),
      )
    : []

  const quickButtons: { key: QuickScope; label: string; count: number }[] = [
    { key: 'all', label: '全部供方', count: srm.suppliers.length },
    { key: 'qualified', label: '合格供方', count: qualifiedCount },
    { key: 'licenseAlert', label: '证照预警', count: licenseAlertCount },
    { key: 'blocked', label: '暂停/淘汰', count: blockedCount },
  ]

  return (
    <PageContainer>
      <PageHeader
        title="供应商档案与准入"
        description="管理供应商建档、准入审批及合作状态管控（暂停合作或证照过期禁止新PO，不中断在途老单）"
        actions={
          <>
            <Button
              variant="outline"
              onClick={() => {
                downloadSuppliersCsv(scopedSuppliers.filter((s) => filterSupplier(s, table.draft)))
                toast.success('已导出供应商档案台账CSV')
              }}
            >
              <Download /> 导出台账
            </Button>
            <Button
              onClick={() => {
                setActiveTab('onboarding')
              }}
            >
              <ClipboardCheck /> 待审准入池（{pendingObCount}）
            </Button>
          </>
        }
      />

      <MetricStrip items={metrics} />

      <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as 'directory' | 'onboarding')} className="space-y-4">
        <TabsList variant="line">
          <TabsTrigger value="directory">合格供方名录（{srm.suppliers.length}）</TabsTrigger>
          <TabsTrigger value="onboarding">准入审批池（待审{pendingObCount} / 共{srm.onboardings.length}）</TabsTrigger>
        </TabsList>

        <TabsContent value="directory" className="space-y-4">
          <SearchPanel
            collapsible
            visibleCount={4}
            onSearch={table.search}
            onReset={() => {
              setQuickScope('all')
              table.reset()
            }}
          >
            <SearchField label="编码 / 名称 / 信用代码">
              <Input
                value={draft.keyword}
                onChange={(e) => updateDraft({ keyword: e.target.value })}
                placeholder="SUP编码、企业名称或税号"
              />
            </SearchField>
            <SearchField label="合作状态">
              <OptionSelect value={draft.status} onChange={(v) => updateDraft({ status: v })} options={statusOptions} withAll />
            </SearchField>
            <SearchField label="证照效期">
              <OptionSelect
                value={draft.licenseStatus}
                onChange={(v) => updateDraft({ licenseStatus: v })}
                options={licenseOptions}
                withAll
              />
            </SearchField>
            <SearchField label="供货品类">
              <OptionSelect
                value={draft.category}
                onChange={(v) => updateDraft({ category: v })}
                options={categoryOptions}
                withAll
              />
            </SearchField>
            <SearchField label="供方考评等级">
              <OptionSelect
                value={draft.supplierLevel}
                onChange={(v) => updateDraft({ supplierLevel: v })}
                options={levelOptions}
                withAll
              />
            </SearchField>
          </SearchPanel>

          <TableCard
            title={
              <div className="flex flex-wrap items-center gap-1.5">
                {quickButtons.map((btn) => (
                  <button
                    key={btn.key}
                    type="button"
                    onClick={() => setQuickScope(btn.key)}
                    className={
                      quickScope === btn.key
                        ? 'rounded-md bg-primary px-2.5 py-1 text-xs font-medium text-primary-foreground'
                        : 'rounded-md bg-muted/60 px-2.5 py-1 text-xs text-muted-foreground hover:bg-muted hover:text-foreground'
                    }
                  >
                    {btn.label} ({btn.count})
                  </button>
                ))}
              </div>
            }
            actions={<span className="text-xs text-muted-foreground">共 {table.pagination.total} 条供方档案</span>}
            footer={<TablePagination {...table.pagination} />}
          >
            <DataTable
              striped
              columns={supColumns}
              data={table.pageData}
              rowKey={(s) => s.supCode}
              indexOffset={table.indexOffset}
            />
          </TableCard>
        </TabsContent>

        <TabsContent value="onboarding">
          <TableCard
            title="准入申请池"
            actions={<span className="text-xs text-muted-foreground">审批通过后自动推ERP生成共用SUP编码</span>}
          >
            <DataTable striped columns={obColumns} data={srm.onboardings} rowKey={(o) => o.id} />
          </TableCard>
        </TabsContent>
      </Tabs>

      {/* 供应商360多页签档案弹窗 */}
      <Dialog open={Boolean(detailSup)} onOpenChange={(o) => !o && setDetailSup(undefined)}>
        <DialogContent className="gap-0 overflow-hidden p-0 sm:max-w-[880px]">
          <DialogHeader className="border-b border-border/80 bg-muted/20 px-5 py-4">
            <div className="flex flex-wrap items-center gap-2 pr-6">
              <DialogTitle className="text-base font-semibold">
                供应商360档案 · {detailSup?.supCode}
              </DialogTitle>
              {detailSup && <StatusBadge tone={getSrmStatusTone(detailSup.status)}>{detailSup.status}</StatusBadge>}
              {detailSup?.supplierLevel && (
                <span className="rounded bg-muted px-2 py-0.5 text-xs text-muted-foreground">{detailSup.supplierLevel}</span>
              )}
              {detailSup?.isStrategicEquity && (
                <span className="rounded bg-accent px-2 py-0.5 text-xs text-primary">战略参股厂</span>
              )}
            </div>
            <DialogDescription className="text-xs">
              {detailSup?.name} · 所在区域：{detailSup?.region ?? '-'} · 归属采购：{detailSup?.buyerOwner ?? '供应链中心'}
            </DialogDescription>
          </DialogHeader>

          {detailSup && (
            <div className="max-h-[72vh] overflow-y-auto px-5 py-4">
              <Tabs defaultValue="basic" className="space-y-4">
                <TabsList variant="line">
                  <TabsTrigger value="basic">基本信息与工商税务</TabsTrigger>
                  <TabsTrigger value="certs">
                    资质证照与有效期（{detailSup.certifications?.length ?? 1}）
                  </TabsTrigger>
                  <TabsTrigger value="catalog">
                    供货SP目录与合同（{detailCatalogs.length}/{detailContracts.length}）
                  </TabsTrigger>
                  <TabsTrigger value="logs">
                    合作履约记录与日志（{detailOrders.length}/{detailLogs.length}）
                  </TabsTrigger>
                </TabsList>

                <TabsContent value="basic" className="space-y-4">
                  <Descriptions
                    columns={2}
                    items={[
                      { label: 'SUP编码', value: <span className="font-mono font-medium">{detailSup.supCode}</span> },
                      { label: '企业简称', value: detailSup.shortName },
                      { label: '信用代码 / 税号', value: <span className="font-mono">{detailSup.taxNo ?? detailSup.creditCode}</span> },
                      { label: '供货品类范围', value: detailSup.categoryScope.join('、') },
                      { label: '结算账期 / 币种', value: `${detailSup.paymentTerm ?? '月结30天'} · ${detailSup.currency ?? 'CNY'}` },
                      { label: '默认增值税率', value: `${detailSup.taxRate ?? 13}%` },
                      { label: '开户银行', value: detailSup.bankName },
                      { label: '银行账号', value: <span className="font-mono">{detailSup.bankAccount}</span> },
                      { label: '银企联行号', value: <span className="font-mono">{detailSup.bankBranchCode ?? '-'}</span> },
                      { label: 'ERP同步状态', value: `${detailSup.erpSyncStatus}（${detailSup.erpSyncKey}）` },
                      { label: '商务联系人', value: `${detailSup.contactName} / ${detailSup.contactPhone}` },
                      { label: '门户协通权限', value: detailSup.portalEnabled ? '已开通PC与独立H5' : '未开通（采购代录模式）' },
                      { label: '生产 / 注册地址', value: detailSup.address ?? detailSup.region ?? '-', span: 2 },
                      { label: '合作管控说明', value: detailSup.statusReason ?? '正常合作履约中，符合建单前置校验', span: 2 },
                    ]}
                  />
                </TabsContent>

                <TabsContent value="certs" className="space-y-4">
                  <Descriptions
                    columns={2}
                    items={[
                      { label: '营业执照效期', value: <span className="font-mono">{detailSup.licenseExpiry}</span> },
                      {
                        label: '当前证照状态',
                        value: <StatusBadge tone={getSrmStatusTone(detailSup.licenseStatus)}>{detailSup.licenseStatus}</StatusBadge>,
                      },
                      { label: 'IQC来料合格率', value: `${detailSup.iqcPassRate ?? 98.5}%` },
                      { label: '准时交付率OTD', value: `${detailSup.onTimeDeliveryRate ?? 95.0}%` },
                    ]}
                  />
                  <SectionCard title="体系与行业认证清单" bodyClassName="p-0">
                    <DataTable
                      showIndex={false}
                      density="compact"
                      columns={[
                        { key: 'cert', title: '资质/体系认证名称', render: (r) => <span className="font-medium">{r.cert}</span> },
                        { key: 'scope', title: '适用范围', render: () => detailSup.categoryScope.join('、') },
                        { key: 'expiry', title: '复审/有效期至', render: () => <span className="font-mono text-xs">{detailSup.licenseExpiry}</span> },
                        {
                          key: 'state',
                          title: '核验结论',
                          width: 110,
                          render: () => (
                            <StatusBadge tone={getSrmStatusTone(detailSup.licenseStatus)}>
                              {detailSup.licenseStatus === '已过期' ? '需换证' : '已核验'}
                            </StatusBadge>
                          ),
                        },
                      ]}
                      data={(detailSup.certifications ?? ['营业执照副本', 'ISO9001质量管理体系']).map((cert) => ({ cert }))}
                      rowKey={(r) => r.cert}
                    />
                  </SectionCard>
                </TabsContent>

                <TabsContent value="catalog" className="space-y-4">
                  <SectionCard title={`供货SP目录（${detailCatalogs.length}）`} bodyClassName="p-0">
                    <DataTable
                      density="compact"
                      columns={[
                        { key: 'spCode', title: 'SP编码', width: 95, render: (c) => <span className="font-mono text-xs">{c.spCode}</span> },
                        { key: 'spName', title: '商品名称' },
                        { key: 'supplierSkuCode', title: '供方料号', width: 120, render: (c) => <span className="font-mono text-xs">{c.supplierSkuCode}</span> },
                        { key: 'moq', title: 'MOQ', align: 'right', width: 70 },
                        { key: 'leadTimeDays', title: 'L/T', align: 'right', width: 65, render: (c) => `${c.leadTimeDays}天` },
                        {
                          key: 'agreedPriceTaxIncl',
                          title: '含税协议价',
                          align: 'right',
                          width: 105,
                          render: (c) => formatMoney(c.agreedPriceTaxIncl),
                        },
                        { key: 'priceVersion', title: '版本', width: 85 },
                      ]}
                      data={detailCatalogs}
                      rowKey={(c) => c.id}
                      emptyText="暂无已准入供货SP记录"
                    />
                  </SectionCard>

                  <SectionCard title={`关联框架协议与合同（${detailContracts.length}）`} bodyClassName="p-0">
                    <DataTable
                      density="compact"
                      columns={[
                        { key: 'contractNo', title: '合同号', width: 130, render: (c) => <span className="font-mono text-xs">{c.contractNo}</span> },
                        { key: 'title', title: '协议名称' },
                        {
                          key: 'amountCap',
                          title: '金额上限 / 已用',
                          align: 'right',
                          width: 155,
                          render: (c) =>
                            c.amountCap ? `${formatMoney(c.usedAmount ?? 0)} / ${formatMoney(c.amountCap)}` : '-',
                        },
                        { key: 'endDate', title: '到期日', width: 105, render: (c) => <span className="font-mono text-xs">{c.endDate}</span> },
                        {
                          key: 'auditStatus',
                          title: '归档状态',
                          width: 105,
                          render: (c) => <StatusBadge tone={getSrmStatusTone(c.auditStatus)}>{c.auditStatus}</StatusBadge>,
                        },
                      ]}
                      data={detailContracts}
                      rowKey={(c) => c.contractNo}
                      emptyText="暂无关联合同记录"
                    />
                  </SectionCard>
                </TabsContent>

                <TabsContent value="logs" className="space-y-4">
                  <SectionCard title={`历史采购订单（${detailOrders.length}）`} bodyClassName="p-0">
                    <DataTable
                      density="compact"
                      columns={[
                        { key: 'poNo', title: 'PO单号', width: 130, render: (p) => <span className="font-mono text-xs">{p.poNo}</span> },
                        { key: 'publishedAt', title: '下单时间', width: 135 },
                        { key: 'destName', title: '交货仓库' },
                        {
                          key: 'totalAmountTaxIncl',
                          title: '价税合计',
                          align: 'right',
                          width: 115,
                          render: (p) => formatMoney(p.totalAmountTaxIncl),
                        },
                        {
                          key: 'businessStatus',
                          title: '订单状态',
                          width: 115,
                          render: (p) => <StatusBadge tone={getSrmStatusTone(p.businessStatus)}>{p.businessStatus}</StatusBadge>,
                        },
                      ]}
                      data={detailOrders}
                      rowKey={(p) => p.poNo}
                      emptyText="暂无历史采购订单"
                    />
                  </SectionCard>

                  <SectionCard title={`审计操作留痕（${detailLogs.length}）`} bodyClassName="p-0">
                    <DataTable
                      showIndex={false}
                      density="compact"
                      columns={[
                        { key: 'time', title: '时间', width: 135, render: (l) => <span className="font-mono text-xs">{l.time}</span> },
                        { key: 'actor', title: '操作人', width: 120 },
                        { key: 'action', title: '动作', width: 135 },
                        { key: 'detail', title: '留痕说明' },
                      ]}
                      data={detailLogs}
                      rowKey={(l) => l.id}
                      emptyText="暂无直接关联日志"
                    />
                  </SectionCard>
                </TabsContent>
              </Tabs>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* 证照核验弹窗 */}
      <FormDialog
        open={Boolean(verifySup)}
        onOpenChange={(o) => !o && setVerifySup(undefined)}
        title={`证照资质核验 · ${verifySup?.supCode ?? ''}`}
        description="核验营业执照效期、税务登记号及质量体系认证（证照过期将触发建单硬拦截）"
        submitText="确认完成核验"
        onSubmit={() => {
          if (!verifySup) return
          if (verifySup.licenseStatus === '已过期') {
            toast.warning(`${verifySup.shortName} 证照已过期(${verifySup.licenseExpiry})，已提醒供应商换证，期间维持建新单拦截`)
          } else {
            toast.success(`已完成 ${verifySup.shortName} 资质档案核验${verifyNote ? `（${verifyNote}）` : ''}`)
          }
          setVerifySup(undefined)
        }}
      >
        {verifySup && (
          <div className="space-y-4">
            <Descriptions
              columns={2}
              items={[
                { label: '企业名称', value: verifySup.name, span: 2 },
                { label: '信用代码', value: <span className="font-mono">{verifySup.creditCode}</span> },
                { label: '证照到期日', value: <span className="font-mono">{verifySup.licenseExpiry}</span> },
                {
                  label: '当前证照状态',
                  value: <StatusBadge tone={getSrmStatusTone(verifySup.licenseStatus)}>{verifySup.licenseStatus}</StatusBadge>,
                },
                { label: '认证体系', value: (verifySup.certifications ?? ['ISO9001:2015']).join('、') },
              ]}
            />
            <FormField label="核验复核备注">
              <Textarea
                value={verifyNote}
                onChange={(e) => setVerifyNote(e.target.value)}
                rows={3}
                placeholder="可记录国家企业信用信息公示系统比对结果或换证提醒记录"
              />
            </FormField>
          </div>
        )}
      </FormDialog>

      {/* 准入申请详情弹窗 */}
      <Dialog open={Boolean(detailOb)} onOpenChange={(o) => !o && setDetailOb(undefined)}>
        <DialogContent className="gap-0 overflow-hidden p-0 sm:max-w-[680px]">
          <DialogHeader className="border-b border-border/80 bg-muted/20 px-5 py-4">
            <DialogTitle className="text-base font-semibold">准入申请核查 · {detailOb?.applyNo}</DialogTitle>
            <DialogDescription className="text-xs">{detailOb?.companyName}</DialogDescription>
          </DialogHeader>
          {detailOb && (
            <div className="space-y-4 px-5 py-4">
              <Descriptions
                columns={2}
                items={[
                  { label: '来源渠道', value: detailOb.source },
                  {
                    label: '审核状态',
                    value: <StatusBadge tone={getSrmStatusTone(detailOb.auditStatus)}>{detailOb.auditStatus}</StatusBadge>,
                  },
                  { label: '信用代码', value: <span className="font-mono">{detailOb.creditCode}</span> },
                  { label: '拟供品类', value: detailOb.categoryScope.join('、') },
                  { label: '开户行', value: detailOb.bankName },
                  { label: '银行账号', value: <span className="font-mono">{detailOb.bankAccount}</span> },
                  { label: '联行号', value: <span className="font-mono">{detailOb.bankBranchCode ?? '-'}</span> },
                  { label: '拟定账期 / 税率', value: `${detailOb.expectedPaymentTerm ?? '月结30天'} · ${detailOb.taxRate ?? 13}%` },
                  { label: '联系人', value: `${detailOb.contactName} / ${detailOb.contactPhone}` },
                  { label: '生成SUP编码', value: <span className="font-mono">{detailOb.generatedSupCode ?? '待通过后生成'}</span> },
                  { label: '资质附件', value: detailOb.attachments.join('、'), span: 2 },
                  ...(detailOb.rejectReason ? [{ label: '驳回原因', value: detailOb.rejectReason, span: 2 }] : []),
                ]}
              />
            </div>
          )}
        </DialogContent>
      </Dialog>

      <FormDialog
        open={Boolean(statusTarget)}
        onOpenChange={(o) => !o && setStatusTarget(undefined)}
        title={`状态管控 · ${statusTarget?.supCode ?? ''}`}
        description="暂停合作或淘汰将立即生效「异常断新单拦截」（不影响在途老单收退货与结算）"
        onSubmit={() => {
          if (!statusTarget) return
          updateSupplierStatusAction(statusTarget.supCode, nextStatus, reason, actor)
          toast.success(`已将 ${statusTarget.shortName} 调整为「${nextStatus}」`)
          setStatusTarget(undefined)
        }}
      >
        <div className="space-y-4">
          <FormField label="目标状态" required>
            <OptionSelect value={nextStatus} onChange={(v) => setNextStatus(v as SupplierTierStatus)} options={statusOptions} />
          </FormField>
          <FormField label="调整依据 / 原因" required>
            <Textarea
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              rows={3}
              placeholder="如：来料连续抽检不良暂停下新单整改"
            />
          </FormField>
        </div>
      </FormDialog>

      <FormDialog
        open={Boolean(rejectOb)}
        onOpenChange={(o) => !o && setRejectOb(undefined)}
        title={`驳回准入申请 · ${rejectOb?.applyNo ?? ''}`}
        onSubmit={() => {
          if (!rejectOb) return
          if (!rejectReason.trim()) {
            toast.error('请填写驳回原因')
            return
          }
          auditOnboardingAction(rejectOb.id, false, rejectReason, actor)
          toast.info(`已驳回 ${rejectOb.companyName}`)
          setRejectOb(undefined)
        }}
      >
        <FormField label="驳回原因" required>
          <Textarea
            value={rejectReason}
            onChange={(e) => setRejectReason(e.target.value)}
            rows={3}
            placeholder="请说明缺失资料或资质问题"
          />
        </FormField>
      </FormDialog>
    </PageContainer>
  )
}

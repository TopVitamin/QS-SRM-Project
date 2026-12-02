import { AlertTriangle, Award, ShieldCheck } from 'lucide-react'
import { type Column, DataTable } from '@/components/common/data-table'
import { Descriptions, SectionCard } from '@/components/common/detail-layout'
import { MetricStrip, type MetricItem } from '@/components/common/metric-strip'
import { PageContainer, PageHeader } from '@/components/common/page-header'
import { StatusBadge } from '@/components/common/status-badge'
import { type PortalAccountRecord, useSrmState } from '@/data/srmWorkspace'
import { getSrmStatusTone } from '@/lib/dict'
import { useSrmPortalContext } from '@/lib/srm-context'

export default function PortalProfilePage() {
  const srm = useSrmState()
  const ctx = useSrmPortalContext()
  const sup = srm.suppliers.find((s) => s.supCode === ctx.currentSupCode) ?? srm.suppliers[0]
  const myAccounts = srm.portalAccounts.filter((a) => a.supCode === sup.supCode)

  const metrics: MetricItem[] = [
    {
      key: 'level',
      label: '强盛供方分级',
      value: sup.supplierLevel ?? 'B级主力',
      hint: sup.isStrategicEquity ? '参股战略核心协作厂' : '常规合格供应体系',
      icon: Award,
      tone: 'primary',
    },
    {
      key: 'overall',
      label: '综合绩效得分',
      value: (sup.overallScore ?? 92).toFixed(1),
      unit: '分',
      hint: `质量 ${sup.qualityScore ?? 94} · 成本 ${sup.costScore ?? 90} · 交付 ${sup.deliveryScore ?? 93}`,
      icon: ShieldCheck,
      tone: 'success',
    },
    {
      key: 'iqc',
      label: 'IQC 来料合格率',
      value: `${(sup.iqcPassRate ?? 98.5).toFixed(1)}%`,
      hint: '近90日入库批次统计',
      tone: (sup.iqcPassRate ?? 98.5) >= 98 ? 'success' : 'warning',
    },
    {
      key: 'otd',
      label: 'OTD 准时交货率',
      value: `${(sup.onTimeDeliveryRate ?? 96).toFixed(1)}%`,
      hint: `默认账期：${sup.paymentTerm ?? '月结30天'}`,
      tone: 'default',
    },
  ]

  const accountColumns: Column<PortalAccountRecord>[] = [
    { key: 'accountId', title: '账号ID', width: 105, render: (a) => <span className="font-mono">{a.accountId}</span> },
    { key: 'accountType', title: '账号级别', width: 90 },
    { key: 'loginIdentity', title: '登录身份', render: (a) => <span className="font-mono">{a.loginIdentity}</span> },
    { key: 'holderName', title: '使用人', width: 155 },
    { key: 'roleLabel', title: '职能角色', width: 120, render: (a) => a.roleLabel ?? a.accountType },
    { key: 'lastLoginAt', title: '最近登录', width: 145, className: 'text-muted-foreground' },
    { key: 'status', title: '状态', width: 90, render: (a) => <StatusBadge tone={getSrmStatusTone(a.status)}>{a.status}</StatusBadge> },
  ]

  return (
    <PageContainer>
      <PageHeader
        title="企业资料与证照"
        description={`行级隔离租户：${sup.supCode} ${sup.name}`}
        extra={<StatusBadge tone={getSrmStatusTone(sup.status)}>{sup.status}</StatusBadge>}
      />

      {sup.licenseStatus !== '有效' && (
        <div className="flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          <AlertTriangle className="size-4 shrink-0" />
          <span>
            营业执照/核心资质状态为「{sup.licenseStatus}」（有效期至 {sup.licenseExpiry}），继续逾期将触发新PO准入硬拦截，请在资质中心及时换证归档。
          </span>
        </div>
      )}

      <MetricStrip items={metrics} columns={4} />

      <SectionCard title="企业主数据档案（与强盛ERP实时同步）" description={`ERP同步幂等键：${sup.erpSyncKey} · 采购对接人：${sup.buyerOwner ?? '张伟'}`}>
        <Descriptions
          columns={3}
          items={[
            { label: '供应商编码', value: <span className="font-mono font-medium text-primary">{sup.supCode}</span> },
            { label: '企业全称', value: sup.name },
            { label: '合作简称', value: sup.shortName },
            { label: '信用代码/税号', value: <span className="font-mono">{sup.taxNo ?? sup.creditCode}</span> },
            { label: '合作状态', value: <StatusBadge tone={getSrmStatusTone(sup.status)}>{sup.status}</StatusBadge> },
            { label: '供货范围', value: sup.categoryScope.join('、') },
            { label: '营业执照效期', value: <StatusBadge tone={getSrmStatusTone(sup.licenseStatus)}>{sup.licenseStatus}（{sup.licenseExpiry}）</StatusBadge> },
            { label: '主联系人', value: `${sup.contactName} / ${sup.contactPhone}` },
            { label: '结算与税率', value: `${sup.paymentTerm ?? '月结30天'} · ${sup.currency ?? 'CNY'} ${sup.taxRate ?? 13}%` },
            { label: '收款开户行', value: sup.bankName },
            { label: '银行账号', value: <span className="font-mono">{sup.bankAccount}</span> },
            { label: '银行联行号', value: <span className="font-mono">{sup.bankBranchCode ?? '-'}</span> },
            { label: '所在地区', value: sup.region ?? '-' },
            { label: '工厂地址', value: sup.address ?? '-', span: 2 },
            { label: '体系认证资质', value: sup.certifications?.join(' / ') || 'ISO9001', span: 2 },
            { label: 'ERP同步状态', value: <StatusBadge tone={getSrmStatusTone(sup.erpSyncStatus)}>{sup.erpSyncStatus}</StatusBadge> },
            { label: '协同管控备注', value: sup.statusReason ?? '资质完备，正常协作中', span: 3 },
          ]}
        />
      </SectionCard>

      <SectionCard title="本司已开通门户账号清单" description="与主账号共享一致行级数据隔离边界，可在「框架合同与子账号」页面增停子账号" bodyClassName="p-0">
        <DataTable columns={accountColumns} data={myAccounts} rowKey={(a) => a.accountId} />
      </SectionCard>
    </PageContainer>
  )
}

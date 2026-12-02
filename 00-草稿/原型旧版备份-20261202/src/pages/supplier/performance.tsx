import { useMemo, useState } from 'react'
import { Award, ClipboardList, Download, Plus, ShieldCheck, TrendingUp, Users } from 'lucide-react'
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
  addSubAccountAction,
  type PortalAccountRecord,
  type SupplierRecord,
  toggleAccountStatusAction,
  useSrmState,
} from '@/data/srmWorkspace'
import { useLocalTable } from '@/hooks/use-local-table'
import { ALL, getSrmStatusTone, stringsToOptions } from '@/lib/dict'
import { getActiveBuyerActor } from '@/lib/srm-context'

interface KpiRow {
  supCode: string
  name: string
  shortName: string
  status: SupplierRecord['status']
  buyerOwner: string
  poCount: number
  returnCount: number
  iqcPassRate: number
  otdRate: number
  qScore: number
  cScore: number
  dScore: number
  sScore: number
  overallScore: number
  grade: 'A级核心' | 'B级主力' | 'C级观察' | 'D级整改'
  quarterAdvice: string
}

interface KpiQuery {
  keyword: string
  grade: string
  status: string
  buyerOwner: string
}

interface AccountQuery {
  keyword: string
  supCode: string
  accountType: string
  status: string
}

const initialKpiQuery: KpiQuery = { keyword: '', grade: ALL, status: ALL, buyerOwner: ALL }
const initialAccountQuery: AccountQuery = { keyword: '', supCode: ALL, accountType: ALL, status: ALL }

const gradeOptions = stringsToOptions(['A级核心', 'B级主力', 'C级观察', 'D级整改'])
const supStatusOptions = stringsToOptions(['合格', '观察', '暂停合作', '已淘汰'])
const buyerOwnerOptions = stringsToOptions(['林涛', '陈思宇', '周悦'])
const accountTypeOptions = stringsToOptions(['主账号', '子账号'])
const accountStatusOptions = stringsToOptions(['启用', '已停用'])

function calcGrade(score: number): KpiRow['grade'] {
  if (score >= 90) return 'A级核心'
  if (score >= 80) return 'B级主力'
  if (score >= 70) return 'C级观察'
  return 'D级整改'
}

function calcAdvice(grade: KpiRow['grade'], status: SupplierRecord['status'], iqcPassRate: number): string {
  if (status === '暂停合作' || status === '已淘汰' || grade === 'D级整改') {
    return '冻结新单·限期整改'
  }
  if (grade === 'A级核心') {
    return iqcPassRate >= 99.5 ? '维持A级·配额倾斜+10%' : '维持A级·优先授标'
  }
  if (grade === 'B级主力') {
    return '维持B级·正常履约'
  }
  return '降级观察·缩减配额约谈'
}

function filterKpi(r: KpiRow, q: KpiQuery) {
  const kw = q.keyword.trim().toLowerCase()
  return (
    (!kw ||
      r.supCode.toLowerCase().includes(kw) ||
      r.name.toLowerCase().includes(kw) ||
      r.shortName.toLowerCase().includes(kw)) &&
    (q.grade === ALL || r.grade === q.grade) &&
    (q.status === ALL || r.status === q.status) &&
    (q.buyerOwner === ALL || r.buyerOwner === q.buyerOwner)
  )
}

function filterAccount(a: PortalAccountRecord, q: AccountQuery) {
  const kw = q.keyword.trim().toLowerCase()
  return (
    (!kw ||
      a.accountId.toLowerCase().includes(kw) ||
      a.supName.toLowerCase().includes(kw) ||
      a.loginIdentity.toLowerCase().includes(kw) ||
      a.holderName.toLowerCase().includes(kw)) &&
    (q.supCode === ALL || a.supCode === q.supCode) &&
    (q.accountType === ALL || a.accountType === q.accountType) &&
    (q.status === ALL || a.status === q.status)
  )
}

function downloadKpiCsv(rows: KpiRow[]) {
  const headers = [
    'SUP编码',
    '供应商名称',
    'Q质量(40%)',
    'C成本(20%)',
    'D交期(30%)',
    'S服务(10%)',
    '综合得分',
    '考评定级',
    '季度调级建议',
    'IQC良率',
    '准交率OTD',
    '采退次数',
    '档案状态',
  ]
  const lines = rows.map((r) =>
    [
      r.supCode,
      r.name,
      r.qScore,
      r.cScore,
      r.dScore,
      r.sScore,
      r.overallScore.toFixed(1),
      r.grade,
      r.quarterAdvice,
      `${r.iqcPassRate}%`,
      `${r.otdRate}%`,
      r.returnCount,
      r.status,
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
  link.download = `供应商绩效考评台账_${new Date().toISOString().slice(0, 10)}.csv`
  link.click()
  URL.revokeObjectURL(url)
}

export default function SupplierPerformancePage() {
  const srm = useSrmState()
  const actor = getActiveBuyerActor()

  const [activeTab, setActiveTab] = useState<'kpi' | 'accounts'>('kpi')
  const [scoreOverrides, setScoreOverrides] = useState<
    Record<string, { q: number; c: number; d: number; s: number; month: string; comment: string }>
  >({})

  const [openAdd, setOpenAdd] = useState(false)
  const [supCode, setSupCode] = useState('SUP-001')
  const [loginIdentity, setLoginIdentity] = useState('')
  const [holderName, setHolderName] = useState('')

  const [detailKpi, setDetailKpi] = useState<KpiRow>()
  const [openEvaluate, setOpenEvaluate] = useState(false)
  const [evalSupCode, setEvalSupCode] = useState('SUP-001')
  const [evalMonth, setEvalMonth] = useState('2026-11')
  const [qInput, setQInput] = useState('95')
  const [cInput, setCInput] = useState('92')
  const [dInput, setDInput] = useState('94')
  const [sInput, setSInput] = useState('96')
  const [evalComment, setEvalComment] = useState('')

  const kpiRows: KpiRow[] = useMemo(() => {
    return srm.suppliers.map((s) => {
      const pos = srm.purchaseOrders.filter((p) => p.supCode === s.supCode)
      const ctcks = srm.erpInouts.filter((d) => d.supCode === s.supCode && d.docType === 'CTCK')
      const ov = scoreOverrides[s.supCode]
      const qScore = ov ? ov.q : (s.qualityScore ?? (s.status === '合格' ? 90 : 72))
      const cScore = ov ? ov.c : (s.costScore ?? 86)
      const dScore = ov ? ov.d : (s.deliveryScore ?? (s.status === '合格' ? 89 : 68))
      const sScore = ov ? ov.s : (s.serviceScore ?? 88)
      const overallScore = ov
        ? Number((qScore * 0.4 + cScore * 0.2 + dScore * 0.3 + sScore * 0.1).toFixed(1))
        : (s.overallScore ?? Number((qScore * 0.4 + cScore * 0.2 + dScore * 0.3 + sScore * 0.1).toFixed(1)))
      const grade = ov ? calcGrade(overallScore) : (s.supplierLevel ?? calcGrade(overallScore))
      const iqcPassRate = s.iqcPassRate ?? (s.status === '合格' ? 99.0 : 93.5)
      const otdRate = s.onTimeDeliveryRate ?? (s.status === '合格' ? 95.5 : 82.0)

      return {
        supCode: s.supCode,
        name: s.name,
        shortName: s.shortName,
        status: s.status,
        buyerOwner: s.buyerOwner ?? '林涛',
        poCount: pos.length,
        returnCount: ctcks.length,
        iqcPassRate,
        otdRate,
        qScore,
        cScore,
        dScore,
        sScore,
        overallScore,
        grade,
        quarterAdvice: calcAdvice(grade, s.status, iqcPassRate),
      }
    })
  }, [srm.suppliers, srm.purchaseOrders, srm.erpInouts, scoreOverrides])

  const kpiTable = useLocalTable(kpiRows, initialKpiQuery, filterKpi)
  const accountTable = useLocalTable(srm.portalAccounts, initialAccountQuery, filterAccount)

  const supOptions = srm.suppliers.map((s) => ({ label: `${s.supCode} ${s.shortName}`, value: s.supCode }))

  const aCount = kpiRows.filter((r) => r.grade === 'A级核心').length
  const cdCount = kpiRows.filter((r) => r.grade === 'C级观察' || r.grade === 'D级整改').length
  const avgScore = kpiRows.length
    ? (kpiRows.reduce((sum, r) => sum + r.overallScore, 0) / kpiRows.length).toFixed(1)
    : '0.0'
  const enabledAccCount = srm.portalAccounts.filter((a) => a.status === '启用').length

  const metrics: MetricItem[] = [
    {
      key: 'aLevel',
      label: 'A级核心供方',
      value: aCount,
      unit: `家 / 共${kpiRows.length}家`,
      hint: '综合得分≥90分，享受配额倾斜',
      icon: Award,
      tone: 'success',
      active: activeTab === 'kpi' && kpiTable.draft.grade === 'A级核心',
      onClick: () => {
        setActiveTab('kpi')
        kpiTable.updateDraft({ grade: 'A级核心' })
        kpiTable.search()
      },
    },
    {
      key: 'avgScore',
      label: '供方综合均分',
      value: avgScore,
      unit: '分',
      hint: '权重 Q40% / C20% / D30% / S10%',
      icon: TrendingUp,
      tone: 'primary',
    },
    {
      key: 'cdLevel',
      label: 'C / D级观察与整改',
      value: cdCount,
      unit: '家',
      hint: '需限额整改或触发异常断新单',
      icon: ShieldCheck,
      tone: cdCount > 0 ? 'warning' : 'default',
    },
    {
      key: 'accounts',
      label: '启用门户登录凭证',
      value: enabledAccCount,
      unit: `个 / 共${srm.portalAccounts.length}个`,
      hint: '支持PC门户与独立H5双端通行',
      icon: Users,
      tone: 'default',
      active: activeTab === 'accounts',
      onClick: () => setActiveTab('accounts'),
    },
  ]

  const kpiColumns: Column<KpiRow>[] = [
    {
      key: 'supCode',
      title: 'SUP / 供应商',
      width: 175,
      render: (r) => (
        <div className="min-w-0 space-y-0.5">
          <button
            type="button"
            onClick={() => setDetailKpi(r)}
            className="block max-w-[162px] truncate text-left text-[13px] font-medium hover:text-primary"
            title={r.name}
          >
            {r.name}
          </button>
          <div className="font-mono text-[11px] text-muted-foreground">
            {r.supCode} · {r.buyerOwner}
          </div>
        </div>
      ),
    },
    {
      key: 'qScore',
      title: '质量40%',
      align: 'right',
      width: 68,
      render: (r) => <span className="tabular-nums">{r.qScore}</span>,
    },
    {
      key: 'cScore',
      title: '成本20%',
      align: 'right',
      width: 68,
      render: (r) => <span className="tabular-nums">{r.cScore}</span>,
    },
    {
      key: 'dScore',
      title: '交期30%',
      align: 'right',
      width: 68,
      render: (r) => <span className="tabular-nums">{r.dScore}</span>,
    },
    {
      key: 'sScore',
      title: '服务10%',
      align: 'right',
      width: 68,
      render: (r) => <span className="tabular-nums">{r.sScore}</span>,
    },
    {
      key: 'overallScore',
      title: '综合分',
      align: 'right',
      width: 66,
      render: (r) => (
        <span
          className={
            r.overallScore >= 90
              ? 'font-semibold text-emerald-700 tabular-nums'
              : r.overallScore < 75
                ? 'font-semibold text-destructive tabular-nums'
                : 'font-semibold text-foreground tabular-nums'
          }
        >
          {r.overallScore.toFixed(1)}
        </span>
      ),
    },
    {
      key: 'grade',
      title: '定级',
      width: 78,
      render: (r) => <span className="text-xs font-medium">{r.grade}</span>,
    },
    {
      key: 'quarterAdvice',
      title: '季度调级建议',
      width: 138,
      render: (r) => (
        <span className="block max-w-[126px] truncate text-xs text-muted-foreground" title={r.quarterAdvice}>
          {r.quarterAdvice}
        </span>
      ),
    },
    {
      key: 'status',
      title: '状态',
      width: 88,
      render: (r) => <StatusBadge tone={getSrmStatusTone(r.status)}>{r.status}</StatusBadge>,
    },
    {
      key: 'actions',
      title: '操作',
      width: 112,
      fixedRight: true,
      render: (r) => (
        <div className="flex items-center gap-2 whitespace-nowrap">
          <Button variant="link" size="xs" className="px-0" onClick={() => setDetailKpi(r)}>
            细则
          </Button>
          <Button
            variant="link"
            size="xs"
            className="px-0"
            onClick={() => {
              setEvalSupCode(r.supCode)
              setQInput(String(r.qScore))
              setCInput(String(r.cScore))
              setDInput(String(r.dScore))
              setSInput(String(r.sScore))
              setEvalComment('')
              setOpenEvaluate(true)
            }}
          >
            考评
          </Button>
        </div>
      ),
    },
  ]

  const accountColumns: Column<PortalAccountRecord>[] = [
    { key: 'accountId', title: '账号ID', width: 95, render: (a) => <span className="font-mono text-xs">{a.accountId}</span> },
    {
      key: 'supName',
      title: '所属供应商租户',
      width: 185,
      render: (a) => (
        <div className="min-w-0 space-y-0.5">
          <div className="max-w-[172px] truncate text-xs font-medium" title={a.supName}>
            {a.supName}
          </div>
          <div className="font-mono text-[11px] text-muted-foreground">{a.supCode}</div>
        </div>
      ),
    },
    {
      key: 'accountType',
      title: '类型 / 角色',
      width: 108,
      render: (a) => (
        <div className="space-y-0.5">
          <div className="text-xs">{a.accountType}</div>
          <div className="text-[11px] text-muted-foreground">{a.roleLabel ?? '综合协同'}</div>
        </div>
      ),
    },
    {
      key: 'loginIdentity',
      title: '登录账号 / MFA',
      width: 155,
      render: (a) => (
        <div className="space-y-0.5">
          <div className="max-w-[142px] truncate font-mono text-xs" title={a.loginIdentity}>
            {a.loginIdentity}
          </div>
          <div className="text-[11px] text-muted-foreground">{a.mfaEnabled ? 'MFA已开启' : '短信验证'}</div>
        </div>
      ),
    },
    {
      key: 'holderName',
      title: '使用人',
      width: 138,
      render: (a) => (
        <span className="block max-w-[125px] truncate text-xs" title={a.holderName}>
          {a.holderName}
        </span>
      ),
    },
    {
      key: 'lastLoginAt',
      title: '最近端别 / 登录',
      width: 135,
      render: (a) => (
        <div className="space-y-0.5">
          <div className="text-xs">{a.lastChannel}</div>
          <div className="font-mono text-[11px] text-muted-foreground">{a.lastLoginAt}</div>
        </div>
      ),
    },
    {
      key: 'status',
      title: '凭证状态',
      width: 86,
      render: (a) => <StatusBadge tone={getSrmStatusTone(a.status)}>{a.status}</StatusBadge>,
    },
    {
      key: 'actions',
      title: '操作',
      width: 72,
      fixedRight: true,
      render: (a) => (
        <Button
          variant="link"
          size="xs"
          className={a.status === '启用' ? 'px-0 text-destructive' : 'px-0'}
          onClick={() => {
            toggleAccountStatusAction(a.accountId, actor, '采购PC工作台')
            toast.success(`已切换门户账号 ${a.accountId} 状态`)
          }}
        >
          {a.status === '启用' ? '停用' : '启用'}
        </Button>
      ),
    },
  ]

  const previewScore = Number(
    (
      (Number(qInput) || 0) * 0.4 +
      (Number(cInput) || 0) * 0.2 +
      (Number(dInput) || 0) * 0.3 +
      (Number(sInput) || 0) * 0.1
    ).toFixed(1),
  )

  return (
    <PageContainer>
      <PageHeader
        title="门户账号与绩效分级"
        description="管理供应商PC/H5登录凭证（独立于SUP合作状态），并基于Q(40%)/C(20%)/D(30%)/S(10%)实绩输出季度调级建议"
        actions={
          <>
            <Button
              variant="outline"
              onClick={() => {
                downloadKpiCsv(kpiRows)
                toast.success('已导出Q/C/D/S绩效考评台账CSV')
              }}
            >
              <Download /> 导出台账
            </Button>
            <Button
              variant="outline"
              onClick={() => {
                setOpenEvaluate(true)
              }}
            >
              <ClipboardList /> 发起月度考评
            </Button>
            <Button onClick={() => setOpenAdd(true)}>
              <Plus /> 新增子账号
            </Button>
          </>
        }
      />

      <MetricStrip items={metrics} />

      <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as 'kpi' | 'accounts')} className="space-y-4">
        <TabsList variant="line">
          <TabsTrigger value="kpi">Q/C/D/S绩效考评（{kpiRows.length}）</TabsTrigger>
          <TabsTrigger value="accounts">供应商门户账号（{srm.portalAccounts.length}）</TabsTrigger>
        </TabsList>

        <TabsContent value="kpi" className="space-y-4">
          <SearchPanel onSearch={kpiTable.search} onReset={kpiTable.reset}>
            <SearchField label="SUP编码 / 供应商名称">
              <Input
                value={kpiTable.draft.keyword}
                onChange={(e) => kpiTable.updateDraft({ keyword: e.target.value })}
                placeholder="输入SUP编码或供应商名称"
              />
            </SearchField>
            <SearchField label="考评定级">
              <OptionSelect
                value={kpiTable.draft.grade}
                onChange={(v) => kpiTable.updateDraft({ grade: v })}
                options={gradeOptions}
                withAll
              />
            </SearchField>
            <SearchField label="档案状态">
              <OptionSelect
                value={kpiTable.draft.status}
                onChange={(v) => kpiTable.updateDraft({ status: v })}
                options={supStatusOptions}
                withAll
              />
            </SearchField>
            <SearchField label="责任采购员">
              <OptionSelect
                value={kpiTable.draft.buyerOwner}
                onChange={(v) => kpiTable.updateDraft({ buyerOwner: v })}
                options={buyerOwnerOptions}
                withAll
              />
            </SearchField>
          </SearchPanel>

          <TableCard
            title="Q/C/D/S 供应商绩效总览"
            actions={<span className="text-xs text-muted-foreground">权重：质量40% · 交期30% · 成本20% · 服务10%</span>}
            footer={<TablePagination {...kpiTable.pagination} />}
          >
            <DataTable
              striped
              columns={kpiColumns}
              data={kpiTable.pageData}
              rowKey={(r) => r.supCode}
              indexOffset={kpiTable.indexOffset}
            />
          </TableCard>
        </TabsContent>

        <TabsContent value="accounts" className="space-y-4">
          <SearchPanel onSearch={accountTable.search} onReset={accountTable.reset}>
            <SearchField label="账号 / 手机号 / 使用人">
              <Input
                value={accountTable.draft.keyword}
                onChange={(e) => accountTable.updateDraft({ keyword: e.target.value })}
                placeholder="输入账号ID、手机号或姓名"
              />
            </SearchField>
            <SearchField label="所属供应商">
              <OptionSelect
                value={accountTable.draft.supCode}
                onChange={(v) => accountTable.updateDraft({ supCode: v })}
                options={supOptions}
                withAll
              />
            </SearchField>
            <SearchField label="账号类型">
              <OptionSelect
                value={accountTable.draft.accountType}
                onChange={(v) => accountTable.updateDraft({ accountType: v })}
                options={accountTypeOptions}
                withAll
              />
            </SearchField>
            <SearchField label="凭证状态">
              <OptionSelect
                value={accountTable.draft.status}
                onChange={(v) => accountTable.updateDraft({ status: v })}
                options={accountStatusOptions}
                withAll
              />
            </SearchField>
          </SearchPanel>

          <TableCard
            title="门户主/子账号管理"
            actions={<span className="text-xs text-muted-foreground">主账号与子账号同权协作，操作留痕到人</span>}
            footer={<TablePagination {...accountTable.pagination} />}
          >
            <DataTable
              striped
              columns={accountColumns}
              data={accountTable.pageData}
              rowKey={(a) => a.accountId}
              indexOffset={accountTable.indexOffset}
            />
          </TableCard>
        </TabsContent>
      </Tabs>

      {/* 考评细则弹窗 */}
      <Dialog open={Boolean(detailKpi)} onOpenChange={(o) => !o && setDetailKpi(undefined)}>
        <DialogContent className="gap-0 overflow-hidden p-0 sm:max-w-[740px]">
          <DialogHeader className="border-b border-border/80 bg-muted/20 px-5 py-4">
            <div className="flex flex-wrap items-center gap-2 pr-6">
              <DialogTitle className="text-base font-semibold">Q/C/D/S考评细则 · {detailKpi?.supCode}</DialogTitle>
              {detailKpi && <StatusBadge tone={getSrmStatusTone(detailKpi.status)}>{detailKpi.status}</StatusBadge>}
            </div>
            <DialogDescription className="text-xs">
              {detailKpi?.name} · 责任采购：{detailKpi?.buyerOwner}
            </DialogDescription>
          </DialogHeader>

          {detailKpi && (
            <div className="max-h-[70vh] space-y-4 overflow-y-auto px-5 py-4">
              <Descriptions
                columns={2}
                items={[
                  { label: '综合考评分', value: <span className="font-semibold text-primary tabular-nums">{detailKpi.overallScore.toFixed(1)} 分</span> },
                  { label: '季度定级', value: detailKpi.grade },
                  { label: '季度调级建议', value: detailKpi.quarterAdvice, span: 2 },
                  { label: '累计协作PO数', value: `${detailKpi.poCount} 笔` },
                  { label: '采退不良笔数', value: `${detailKpi.returnCount} 笔` },
                ]}
              />

              <SectionCard title="四维分项评分拆解" bodyClassName="p-0">
                <DataTable
                  showIndex={false}
                  density="compact"
                  columns={[
                    { key: 'dim', title: '考评维度', width: 130, render: (r) => <span className="font-medium">{r.dim}</span> },
                    { key: 'weight', title: '权重', width: 70, align: 'right' },
                    { key: 'metric', title: '实绩取数依据' },
                    { key: 'score', title: '单项得分', width: 85, align: 'right' },
                    { key: 'weighted', title: '加权贡献', width: 90, align: 'right' },
                  ]}
                  data={[
                    {
                      dim: 'Q 品质表现',
                      weight: '40%',
                      metric: `IQC批次合格率 ${detailKpi.iqcPassRate}% · 采退单 ${detailKpi.returnCount} 笔`,
                      score: detailKpi.qScore,
                      weighted: (detailKpi.qScore * 0.4).toFixed(1),
                    },
                    {
                      dim: 'D 交期履约',
                      weight: '30%',
                      metric: `准时交付率(OTD) ${detailKpi.otdRate}% · 24h接单响应`,
                      score: detailKpi.dScore,
                      weighted: (detailKpi.dScore * 0.3).toFixed(1),
                    },
                    {
                      dim: 'C 成本降本',
                      weight: '20%',
                      metric: '协议价年降达成与账期/阶梯报价配合度',
                      score: detailKpi.cScore,
                      weighted: (detailKpi.cScore * 0.2).toFixed(1),
                    },
                    {
                      dim: 'S 协同服务',
                      weight: '10%',
                      metric: '8D整改闭环时效、门户ASN与对账配合度',
                      score: detailKpi.sScore,
                      weighted: (detailKpi.sScore * 0.1).toFixed(1),
                    },
                  ]}
                  rowKey={(r) => r.dim}
                />
              </SectionCard>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* 发起月度考评弹窗 */}
      <FormDialog
        open={openEvaluate}
        onOpenChange={setOpenEvaluate}
        title="发起供应商月度Q/C/D/S考评"
        description="按品质40%、成本20%、交期30%、服务10%录入月度打分，实时输出定级建议"
        submitText="提交月度考评"
        onSubmit={() => {
          const q = Math.min(100, Math.max(0, Number(qInput) || 0))
          const c = Math.min(100, Math.max(0, Number(cInput) || 0))
          const d = Math.min(100, Math.max(0, Number(dInput) || 0))
          const s = Math.min(100, Math.max(0, Number(sInput) || 0))
          setScoreOverrides((prev) => ({
            ...prev,
            [evalSupCode]: { q, c, d, s, month: evalMonth, comment: evalComment },
          }))
          const score = Number((q * 0.4 + c * 0.2 + d * 0.3 + s * 0.1).toFixed(1))
          toast.success(`已记录 ${evalSupCode}（${evalMonth}）月度考评：综合 ${score} 分，定级 ${calcGrade(score)}`)
          setOpenEvaluate(false)
        }}
      >
        <div className="grid grid-cols-2 gap-4">
          <FormField label="参评供应商" required>
            <OptionSelect value={evalSupCode} onChange={setEvalSupCode} options={supOptions} />
          </FormField>
          <FormField label="考评周期" required>
            <Input type="month" value={evalMonth} onChange={(e) => setEvalMonth(e.target.value)} />
          </FormField>
          <FormField label="Q 质量得分 (40%)" required>
            <Input type="number" min={0} max={100} value={qInput} onChange={(e) => setQInput(e.target.value)} />
          </FormField>
          <FormField label="C 成本得分 (20%)" required>
            <Input type="number" min={0} max={100} value={cInput} onChange={(e) => setCInput(e.target.value)} />
          </FormField>
          <FormField label="D 交期得分 (30%)" required>
            <Input type="number" min={0} max={100} value={dInput} onChange={(e) => setDInput(e.target.value)} />
          </FormField>
          <FormField label="S 服务得分 (10%)" required>
            <Input type="number" min={0} max={100} value={sInput} onChange={(e) => setSInput(e.target.value)} />
          </FormField>
          <div className="col-span-2 flex items-center justify-between rounded-md border border-border/80 bg-muted/30 px-3.5 py-2.5 text-sm">
            <span className="text-muted-foreground">实时测算综合分与定级：</span>
            <span className="font-semibold text-primary tabular-nums">
              {previewScore.toFixed(1)} 分 · {calcGrade(previewScore)}
            </span>
          </div>
          <FormField label="考评意见与调级说明" className="col-span-2">
            <Textarea
              value={evalComment}
              onChange={(e) => setEvalComment(e.target.value)}
              rows={2}
              placeholder="如：本月交期准时率提升显著，建议下季度维持A级核心配额"
            />
          </FormField>
        </div>
      </FormDialog>

      {/* 开通供应商门户子账号 */}
      <FormDialog
        open={openAdd}
        onOpenChange={setOpenAdd}
        title="开通供应商门户子账号"
        onSubmit={() => {
          const targetSup = srm.suppliers.find((s) => s.supCode === supCode)
          const res = addSubAccountAction({
            supCode,
            supName: targetSup?.name ?? '',
            loginIdentity,
            holderName,
            actor,
          })
          if (res.ok) {
            toast.success(res.message)
            setOpenAdd(false)
            setLoginIdentity('')
            setHolderName('')
          } else toast.error(res.message)
        }}
      >
        <div className="space-y-4">
          <FormField label="所属供应商租户" required>
            <OptionSelect value={supCode} onChange={setSupCode} options={supOptions} />
          </FormField>
          <FormField label="登录手机号 / 邮箱" required>
            <Input value={loginIdentity} onChange={(e) => setLoginIdentity(e.target.value)} placeholder="如 13800138888" />
          </FormField>
          <FormField label="使用人姓名" required>
            <Input value={holderName} onChange={(e) => setHolderName(e.target.value)} placeholder="如 陈仓管" />
          </FormField>
        </div>
      </FormDialog>
    </PageContainer>
  )
}

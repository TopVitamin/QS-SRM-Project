import { useMemo, useState } from 'react'
import { AlertTriangle, FileSignature, Plus, Users, Wallet } from 'lucide-react'
import { toast } from 'sonner'
import { type Column, DataTable, TableCard } from '@/components/common/data-table'
import { Descriptions } from '@/components/common/detail-layout'
import { FormDialog, FormField } from '@/components/common/form-dialog'
import { MetricStrip, type MetricItem } from '@/components/common/metric-strip'
import { OptionSelect } from '@/components/common/option-select'
import { PageContainer, PageHeader } from '@/components/common/page-header'
import { SearchField, SearchPanel } from '@/components/common/search-panel'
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
import { Input } from '@/components/ui/input'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import {
  addSubAccountAction,
  type ContractRecord,
  type PortalAccountRecord,
  toggleAccountStatusAction,
  useSrmState,
} from '@/data/srmWorkspace'
import { ALL, getSrmStatusTone, stringsToOptions } from '@/lib/dict'
import { formatMoney } from '@/lib/format'
import { useSrmPortalContext } from '@/lib/srm-context'

const expiryOptions = stringsToOptions(['有效', '临期预警', '已过期'])

export default function PortalContractsPage() {
  const srm = useSrmState()
  const ctx = useSrmPortalContext()
  const sup = srm.suppliers.find((s) => s.supCode === ctx.currentSupCode) ?? srm.suppliers[0]
  const actor = `${sup.contactName}（供应商PC端）`

  const myContracts = useMemo(() => srm.contracts.filter((c) => c.supCode === sup.supCode), [srm.contracts, sup.supCode])
  const myAccounts = useMemo(() => srm.portalAccounts.filter((a) => a.supCode === sup.supCode), [srm.portalAccounts, sup.supCode])

  const [kw, setKw] = useState('')
  const [expiryFilter, setExpiryFilter] = useState(ALL)
  const [detailContract, setDetailContract] = useState<ContractRecord>()

  const [openAdd, setOpenAdd] = useState(false)
  const [loginIdentity, setLoginIdentity] = useState('')
  const [holderName, setHolderName] = useState('')

  const filteredContracts = useMemo(() => {
    const k = kw.trim().toLowerCase()
    return myContracts.filter(
      (c) =>
        (!k || c.contractNo.toLowerCase().includes(k) || c.title.toLowerCase().includes(k)) &&
        (expiryFilter === ALL || c.expiryStatus === expiryFilter),
    )
  }, [myContracts, kw, expiryFilter])

  const filteredAccounts = useMemo(() => {
    const k = kw.trim().toLowerCase()
    return myAccounts.filter(
      (a) => !k || a.accountId.toLowerCase().includes(k) || a.holderName.toLowerCase().includes(k) || a.loginIdentity.toLowerCase().includes(k),
    )
  }, [myAccounts, kw])

  const metrics: MetricItem[] = useMemo(() => {
    const valid = myContracts.filter((c) => c.auditStatus === '已审查生效' && c.expiryStatus !== '已过期')
    const warning = myContracts.filter((c) => c.expiryStatus === '临期预警')
    const totalCap = myContracts.reduce((s, c) => s + (c.amountCap ?? 0), 0)
    const usedCap = myContracts.reduce((s, c) => s + (c.usedAmount ?? 0), 0)
    const activeAccounts = myAccounts.filter((a) => a.status === '启用').length
    return [
      { key: 'valid', label: '有效合作协议', value: valid.length, unit: '份', hint: `共签署 ${myContracts.length} 份协议`, icon: FileSignature, tone: 'primary' },
      { key: 'warn', label: '临期预警协议', value: warning.length, unit: '份', hint: '请提前联系采购办理续签', icon: AlertTriangle, tone: warning.length > 0 ? 'warning' : 'default' },
      { key: 'cap', label: '协议已执行 / 上限额度', value: formatMoney(usedCap), hint: `协议总额度 ${formatMoney(totalCap)}`, icon: Wallet, tone: 'success' },
      { key: 'acc', label: '启用中协同账号', value: activeAccounts, unit: '个', hint: `主/子账号共 ${myAccounts.length} 个`, icon: Users, tone: 'default' },
    ]
  }, [myContracts, myAccounts])

  const contractColumns: Column<ContractRecord>[] = [
    { key: 'contractNo', title: '合同编号', width: 120, render: (c) => <span className="font-mono font-medium">{c.contractNo}</span> },
    {
      key: 'title',
      title: '合同名称与签署部门',
      render: (c) => (
        <div className="max-w-[180px]">
          <div className="truncate font-medium" title={c.title}>{c.title}</div>
          <div className="truncate text-[11px] text-muted-foreground">{c.contractType} · {c.buyerDept ?? '供应链中心'}</div>
        </div>
      ),
    },
    {
      key: 'paymentTerm',
      title: '账期 / 预付',
      width: 128,
      render: (c) => (
        <div className="max-w-[120px] truncate text-xs" title={`${c.paymentTerm} (${c.prepayRatio}%)`}>
          {c.paymentTerm} ({c.prepayRatio}%)
        </div>
      ),
    },
    {
      key: 'amountCap',
      title: '协议执行进度',
      width: 160,
      render: (c) => {
        const cap = c.amountCap ?? 0
        const used = c.usedAmount ?? 0
        const pct = cap > 0 ? Math.min(100, Math.round((used / cap) * 100)) : 0
        return cap > 0 ? (
          <div className="w-full space-y-1">
            <div className="flex items-center justify-between gap-2 text-[11px] whitespace-nowrap tabular-nums">
              <span className="font-medium">{formatMoney(used)}</span>
              <span className="text-muted-foreground">{pct}%</span>
            </div>
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
              <div className="h-full bg-primary" style={{ width: `${pct}%` }} />
            </div>
          </div>
        ) : '-'
      },
    },
    {
      key: 'period',
      title: '有效期',
      width: 106,
      render: (c) => (
        <div className="text-xs whitespace-nowrap">
          <div>{c.startDate}</div>
          <div className="text-[11px] text-muted-foreground">至 {c.endDate}</div>
        </div>
      ),
    },
    {
      key: 'auditStatus',
      title: '归档状态',
      width: 108,
      render: (c) => <StatusBadge tone={getSrmStatusTone(c.auditStatus)}>{c.auditStatus}</StatusBadge>,
    },
    {
      key: 'actions',
      title: '操作',
      width: 80,
      fixedRight: true,
      render: (c) => (
        <Button variant="link" size="xs" className="px-0" onClick={() => setDetailContract(c)}>
          条款详情
        </Button>
      ),
    },
  ]

  const accountColumns: Column<PortalAccountRecord>[] = [
    {
      key: 'accountId',
      title: '账号ID / 级别',
      width: 120,
      render: (a) => (
        <div>
          <div className="font-mono font-medium">{a.accountId}</div>
          <div className="text-[11px] text-muted-foreground">{a.accountType}</div>
        </div>
      ),
    },
    { key: 'loginIdentity', title: '登录手机号/邮箱', render: (a) => <span className="font-mono">{a.loginIdentity}</span> },
    { key: 'holderName', title: '协同员工', width: 155 },
    { key: 'roleLabel', title: '岗位职能', width: 110, render: (a) => a.roleLabel ?? a.accountType },
    {
      key: 'lastChannel',
      title: '最近登录端别 / 时间',
      width: 165,
      render: (a) => (
        <div className="text-xs">
          <div>{a.lastChannel}</div>
          <div className="text-[11px] text-muted-foreground">{a.lastLoginAt}</div>
        </div>
      ),
    },
    {
      key: 'status',
      title: '状态',
      width: 88,
      render: (a) => <StatusBadge tone={getSrmStatusTone(a.status)}>{a.status}</StatusBadge>,
    },
    {
      key: 'actions',
      title: '操作',
      width: 82,
      fixedRight: true,
      render: (a) => (
        <Button
          variant="link"
          size="xs"
          className={a.status === '启用' ? 'px-0 text-destructive' : 'px-0'}
          onClick={() => {
            toggleAccountStatusAction(a.accountId, actor, '供应商PC门户')
            toast.success(`已调整子账号 ${a.accountId} 状态`)
          }}
        >
          {a.status === '启用' ? '停用' : '启用'}
        </Button>
      ),
    },
  ]

  return (
    <PageContainer>
      <PageHeader
        title="框架合同与子账号"
        description={`仅展示 ${sup.supCode} ${sup.shortName} 的协议台账与协作员工账号`}
        actions={
          <Button onClick={() => setOpenAdd(true)}>
            <Plus /> 开通员工子账号
          </Button>
        }
      />

      <MetricStrip items={metrics} columns={4} />

      <SearchPanel
        onSearch={() => {}}
        onReset={() => {
          setKw('')
          setExpiryFilter(ALL)
        }}
      >
        <SearchField label="合同号 / 标题 / 账号 / 员工">
          <Input value={kw} onChange={(e) => setKw(e.target.value)} placeholder="输入合同编号、名称或员工姓名" />
        </SearchField>
        <SearchField label="合同效期状态">
          <OptionSelect value={expiryFilter} onChange={setExpiryFilter} options={expiryOptions} withAll />
        </SearchField>
      </SearchPanel>

      <Tabs defaultValue="contracts" className="space-y-4">
        <TabsList variant="line">
          <TabsTrigger value="contracts">框架合同（{filteredContracts.length}）</TabsTrigger>
          <TabsTrigger value="accounts">门户协同子账号（{filteredAccounts.length}）</TabsTrigger>
        </TabsList>

        <TabsContent value="contracts">
          <TableCard>
            <DataTable columns={contractColumns} data={filteredContracts} rowKey={(c) => c.contractNo} />
          </TableCard>
        </TabsContent>

        <TabsContent value="accounts">
          <TableCard>
            <DataTable columns={accountColumns} data={filteredAccounts} rowKey={(a) => a.accountId} />
          </TableCard>
        </TabsContent>
      </Tabs>

      <Dialog open={Boolean(detailContract)} onOpenChange={(o) => !o && setDetailContract(undefined)}>
        <DialogContent className="sm:max-w-[660px]">
          <DialogHeader>
            <DialogTitle>合同条款与执行详情 · {detailContract?.contractNo}</DialogTitle>
            <DialogDescription>{detailContract?.title}</DialogDescription>
          </DialogHeader>
          {detailContract && (
            <Descriptions
              columns={2}
              items={[
                { label: '合同编号', value: <span className="font-mono font-medium">{detailContract.contractNo}</span> },
                { label: '协议类型', value: detailContract.contractType },
                { label: '生效周期', value: `${detailContract.startDate} ~ ${detailContract.endDate}` },
                { label: '效期状态', value: <StatusBadge tone={getSrmStatusTone(detailContract.expiryStatus)}>{detailContract.expiryStatus}</StatusBadge> },
                { label: '结算与预付', value: `${detailContract.paymentTerm}（预付比例 ${detailContract.prepayRatio}%）` },
                { label: '币种/税率', value: `${detailContract.currency ?? 'CNY'} · ${detailContract.taxRate ?? 13}%` },
                { label: '额度上限', value: detailContract.amountCap ? formatMoney(detailContract.amountCap) : '-' },
                { label: '已执行额', value: detailContract.usedAmount ? formatMoney(detailContract.usedAmount) : '-' },
                { label: '双方签署人', value: `强盛：${detailContract.signerBuyer ?? '-'} / 供方：${detailContract.signerSupplier ?? '-'}` },
                { label: '归档扫描件', value: detailContract.sealedFile },
                { label: '核心条款摘要', value: detailContract.clauseSummary ?? '按强盛标准采购框架协议条款执行', span: 2 },
              ]}
            />
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setDetailContract(undefined)}>关闭</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <FormDialog
        open={openAdd}
        onOpenChange={setOpenAdd}
        title="开通本司协同子账号"
        onSubmit={() => {
          const res = addSubAccountAction({
            supCode: sup.supCode,
            supName: sup.name,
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
          <FormField label="员工手机号" required>
            <Input value={loginIdentity} onChange={(e) => setLoginIdentity(e.target.value)} placeholder="输入11位手机号" />
          </FormField>
          <FormField label="员工姓名/岗位" required>
            <Input value={holderName} onChange={(e) => setHolderName(e.target.value)} placeholder="如 张财务 / 王仓管" />
          </FormField>
        </div>
      </FormDialog>
    </PageContainer>
  )
}

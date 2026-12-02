import { useMemo, useState } from 'react'
import { Activity, AlertOctagon, CheckCircle2, Code2, Copy, ShieldCheck, Timer } from 'lucide-react'
import { toast } from 'sonner'
import { type Column, DataTable, TableCard } from '@/components/common/data-table'
import { Descriptions } from '@/components/common/detail-layout'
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
  type AuditLogRecord,
  type IntegrationTaskRecord,
  retryIntegrationTaskAction,
  useSrmState,
} from '@/data/srmWorkspace'
import { ALL, getSrmStatusTone, stringsToOptions } from '@/lib/dict'
import { getActiveBuyerActor } from '@/lib/srm-context'

const directionOptions = stringsToOptions(['SRM→ERP', 'ERP→SRM', 'SRM→金蝶', 'ERP→金蝶'])
const taskStatusOptions = stringsToOptions(['成功', '失败待重试'])
const channelOptions = stringsToOptions(['采购PC工作台', '供应商PC门户', '供应商独立H5', '系统集成'])

export default function SystemIntegrationPage() {
  const srm = useSrmState()
  const actor = getActiveBuyerActor()

  const [activeTab, setActiveTab] = useState('tasks')
  const [taskKw, setTaskKw] = useState('')
  const [dirFilter, setDirFilter] = useState(ALL)
  const [statusFilter, setStatusFilter] = useState(ALL)

  const [logKw, setLogKw] = useState('')
  const [channelFilter, setChannelFilter] = useState(ALL)
  const [moduleFilter, setModuleFilter] = useState(ALL)

  const [payloadTask, setPayloadTask] = useState<IntegrationTaskRecord>()

  const moduleOptions = useMemo(
    () => stringsToOptions(Array.from(new Set(srm.auditLogs.map((l) => l.module).filter(Boolean) as string[]))),
    [srm.auditLogs],
  )

  const filteredTasks = useMemo(() => {
    const kw = taskKw.trim().toLowerCase()
    return srm.integrationTasks.filter(
      (t) =>
        (!kw ||
          t.bizNo.toLowerCase().includes(kw) ||
          t.bizType.toLowerCase().includes(kw) ||
          t.idempotentKey.toLowerCase().includes(kw)) &&
        (dirFilter === ALL || t.direction === dirFilter) &&
        (statusFilter === ALL || t.status === statusFilter),
    )
  }, [srm.integrationTasks, taskKw, dirFilter, statusFilter])

  const filteredLogs = useMemo(() => {
    const kw = logKw.trim().toLowerCase()
    return srm.auditLogs.filter(
      (l) =>
        (!kw ||
          l.actor.toLowerCase().includes(kw) ||
          l.target.toLowerCase().includes(kw) ||
          l.action.toLowerCase().includes(kw) ||
          l.detail.toLowerCase().includes(kw)) &&
        (channelFilter === ALL || l.channel === channelFilter) &&
        (moduleFilter === ALL || (l.module ?? '') === moduleFilter),
    )
  }, [srm.auditLogs, logKw, channelFilter, moduleFilter])

  const metrics: MetricItem[] = useMemo(() => {
    const tasks = srm.integrationTasks
    const okCount = tasks.filter((t) => t.status === '成功').length
    const failCount = tasks.filter((t) => t.status === '失败待重试').length
    const successRate = tasks.length > 0 ? Math.round((okCount / tasks.length) * 100) : 100
    const latencies = tasks.map((t) => t.latencyMs ?? 180)
    const avgLatency = latencies.length > 0 ? Math.round(latencies.reduce((a, b) => a + b, 0) / latencies.length) : 0
    const idempBlocked = tasks.reduce((s, t) => s + (t.idempotentBlockedCount ?? 0), 0)
    return [
      {
        key: 'ok',
        label: '今日成功同步',
        value: okCount,
        unit: '次',
        hint: `链路可用率 ${successRate}% · 共 ${tasks.length} 个任务`,
        icon: CheckCircle2,
        tone: 'success',
        active: activeTab === 'tasks' && statusFilter === '成功',
        onClick: () => {
          setActiveTab('tasks')
          setStatusFilter((prev) => (prev === '成功' ? ALL : '成功'))
        },
      },
      {
        key: 'fail',
        label: '失败待重试',
        value: failCount,
        unit: '单',
        hint: '保留现场，支持同幂等键无损补偿',
        icon: AlertOctagon,
        tone: failCount > 0 ? 'danger' : 'default',
        active: activeTab === 'tasks' && statusFilter === '失败待重试',
        onClick: () => {
          setActiveTab('tasks')
          setStatusFilter((prev) => (prev === '失败待重试' ? ALL : '失败待重试'))
        },
      },
      {
        key: 'latency',
        label: '平均接口耗时',
        value: avgLatency,
        unit: 'ms',
        hint: '含ERP与金蝶云·星空异步回调',
        icon: Timer,
        tone: 'primary',
      },
      {
        key: 'idemp',
        label: '幂等拦截次数',
        value: idempBlocked,
        unit: '次',
        hint: '已自动拦截重复单据写入请求',
        icon: ShieldCheck,
        tone: 'warning',
      },
    ]
  }, [srm.integrationTasks, activeTab, statusFilter])

  const taskColumns: Column<IntegrationTaskRecord>[] = [
    {
      key: 'direction',
      title: '集成方向 / 类型',
      width: 155,
      render: (t) => (
        <div className="max-w-[145px]">
          <span className="inline-flex rounded bg-muted px-1.5 py-0.5 font-mono text-[11px]">{t.direction}</span>
          <div className="mt-0.5 truncate text-xs font-medium" title={t.bizType}>{t.bizType}</div>
        </div>
      ),
    },
    {
      key: 'bizNo',
      title: '业务单号 / 幂等Key',
      width: 155,
      render: (t) => (
        <div className="max-w-[145px]">
          <div className="truncate font-mono font-medium" title={t.bizNo}>{t.bizNo}</div>
          <div className="truncate font-mono text-[11px] text-muted-foreground" title={t.idempotentKey}>{t.idempotentKey}</div>
        </div>
      ),
    },
    {
      key: 'httpStatus',
      title: 'HTTP / 耗时',
      width: 96,
      align: 'right',
      render: (t) => (
        <span className="font-mono text-xs whitespace-nowrap">
          <span className={t.httpStatus && t.httpStatus >= 400 ? 'text-red-600' : 'text-emerald-700'}>{t.httpStatus ?? 200}</span>
          {' / '}
          {t.latencyMs ?? 150}ms
        </span>
      ),
    },
    { key: 'retryCount', title: '重试/拦截', align: 'right', width: 76, render: (t) => `${t.retryCount}/${t.idempotentBlockedCount ?? 0}` },
    {
      key: 'status',
      title: '传输状态',
      width: 104,
      render: (t) => <StatusBadge tone={getSrmStatusTone(t.status)}>{t.status}</StatusBadge>,
    },
    {
      key: 'errorMsg',
      title: '异常说明 / 更新时间',
      render: (t) =>
        t.errorMsg ? (
          <span className="block max-w-[155px] truncate text-xs text-red-600" title={t.errorMsg}>{t.errorMsg}</span>
        ) : (
          <span className="text-xs whitespace-nowrap text-muted-foreground">{t.updatedAt}</span>
        ),
    },
    {
      key: 'actions',
      title: '操作',
      width: 122,
      fixedRight: true,
      render: (t) => (
        <div className="flex items-center gap-2.5">
          <Button variant="link" size="xs" className="px-0" onClick={() => setPayloadTask(t)}>
            查看报文
          </Button>
          {t.status === '失败待重试' && (
            <Button
              variant="link"
              size="xs"
              className="px-0 text-amber-700"
              onClick={() => {
                retryIntegrationTaskAction(t.id, actor)
                toast.success(`已使用同一幂等Key重推 ${t.bizNo}，传输成功`)
              }}
            >
              幂等重推
            </Button>
          )}
        </div>
      ),
    },
  ]

  const logColumns: Column<AuditLogRecord>[] = [
    {
      key: 'time',
      title: '时间 / 终端',
      width: 145,
      render: (l) => (
        <div>
          <div className="text-xs">{l.time}</div>
          <div className="text-[11px] text-muted-foreground">{l.channel}</div>
        </div>
      ),
    },
    {
      key: 'actor',
      title: '操作人 / IP',
      width: 150,
      render: (l) => (
        <div>
          <div className="truncate text-xs font-medium">{l.actor}</div>
          <div className="font-mono text-[11px] text-muted-foreground">{l.ipAddress ?? '-'}</div>
        </div>
      ),
    },
    {
      key: 'action',
      title: '模块 / 业务动作',
      width: 145,
      render: (l) => (
        <div>
          <div className="text-xs font-medium">{l.action}</div>
          <div className="text-[11px] text-muted-foreground">{l.module ?? '协同中心'}</div>
        </div>
      ),
    },
    { key: 'target', title: '单据/对象', width: 135, render: (l) => <span className="font-mono text-xs">{l.target}</span> },
    {
      key: 'result',
      title: '结果',
      width: 78,
      render: (l) => <StatusBadge tone={l.result === '拦截' || l.result === '失败' ? 'red' : 'green'}>{l.result ?? '成功'}</StatusBadge>,
    },
    { key: 'detail', title: '留痕详情' },
  ]

  const copyText = (txt: string, label: string) => {
    navigator.clipboard?.writeText(txt).catch(() => {})
    toast.success(`已复制${label} JSON`)
  }

  return (
    <PageContainer>
      <PageHeader
        title="权限与ERP/金蝶监控"
        description="全链路幂等集成补偿中心、HTTP请求/响应报文审计及多端操作日志"
        extra={
          <span className="inline-flex items-center gap-1 rounded border bg-emerald-50 px-2 py-0.5 text-xs text-emerald-700">
            <Activity className="size-3.5" /> 网关运行正常
          </span>
        }
      />

      <MetricStrip items={metrics} columns={4} />

      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4">
        <TabsList variant="line">
          <TabsTrigger value="tasks">
            ERP / 金蝶接口补偿（{srm.integrationTasks.filter((t) => t.status === '失败待重试').length} 异常 / {srm.integrationTasks.length}）
          </TabsTrigger>
          <TabsTrigger value="logs">双端全链路审计日志（{srm.auditLogs.length}）</TabsTrigger>
        </TabsList>

        <TabsContent value="tasks" className="space-y-4">
          <SearchPanel
            onSearch={() => {}}
            onReset={() => {
              setTaskKw('')
              setDirFilter(ALL)
              setStatusFilter(ALL)
            }}
          >
            <SearchField label="业务单号 / 类型 / 幂等Key">
              <Input value={taskKw} onChange={(e) => setTaskKw(e.target.value)} placeholder="如 PO-20260505 或 IDEM-" />
            </SearchField>
            <SearchField label="集成方向">
              <OptionSelect value={dirFilter} onChange={setDirFilter} options={directionOptions} withAll />
            </SearchField>
            <SearchField label="传输状态">
              <OptionSelect value={statusFilter} onChange={setStatusFilter} options={taskStatusOptions} withAll />
            </SearchField>
          </SearchPanel>
          <TableCard>
            <DataTable columns={taskColumns} data={filteredTasks} rowKey={(t) => t.id} />
          </TableCard>
        </TabsContent>

        <TabsContent value="logs" className="space-y-4">
          <SearchPanel
            onSearch={() => {}}
            onReset={() => {
              setLogKw('')
              setChannelFilter(ALL)
              setModuleFilter(ALL)
            }}
          >
            <SearchField label="操作人 / 单据 / 详情">
              <Input value={logKw} onChange={(e) => setLogKw(e.target.value)} placeholder="输入操作人、单据号或关键字" />
            </SearchField>
            <SearchField label="协同终端">
              <OptionSelect value={channelFilter} onChange={setChannelFilter} options={channelOptions} withAll />
            </SearchField>
            <SearchField label="业务模块">
              <OptionSelect value={moduleFilter} onChange={setModuleFilter} options={moduleOptions} withAll />
            </SearchField>
          </SearchPanel>
          <TableCard>
            <DataTable columns={logColumns} data={filteredLogs} rowKey={(l) => l.id} />
          </TableCard>
        </TabsContent>
      </Tabs>

      <Dialog open={Boolean(payloadTask)} onOpenChange={(o) => !o && setPayloadTask(undefined)}>
        <DialogContent className="sm:max-w-[760px]">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Code2 className="size-4 text-primary" />
              接口原始 JSON 请求 / 响应报文 · {payloadTask?.bizNo}
            </DialogTitle>
            <DialogDescription>
              {payloadTask?.direction} · {payloadTask?.bizType} · 幂等键 {payloadTask?.idempotentKey}
            </DialogDescription>
          </DialogHeader>
          {payloadTask && (
            <div className="space-y-4">
              <Descriptions
                columns={3}
                items={[
                  { label: '传输方向', value: payloadTask.direction },
                  { label: 'HTTP 状态码', value: <span className="font-mono">{payloadTask.httpStatus ?? 200}</span> },
                  { label: '接口耗时', value: <span className="font-mono">{payloadTask.latencyMs ?? 150} ms</span> },
                  { label: '幂等Key', value: <span className="font-mono text-xs">{payloadTask.idempotentKey}</span>, span: 2 },
                  { label: '防重拦截次数', value: `${payloadTask.idempotentBlockedCount ?? 0} 次` },
                ]}
              />
              <div className="grid gap-3 md:grid-cols-2">
                <div className="overflow-hidden rounded-md border">
                  <div className="flex items-center justify-between border-b bg-muted/40 px-3 py-1.5 text-xs font-medium">
                    <span>Request Payload (请求报文)</span>
                    <Button
                      variant="ghost"
                      size="xs"
                      onClick={() => copyText(payloadTask.requestPayload ?? '{}', '请求报文')}
                    >
                      <Copy className="size-3" /> 复制
                    </Button>
                  </div>
                  <pre className="max-h-64 overflow-auto bg-slate-950 p-3 font-mono text-xs leading-5 text-slate-100">
                    {payloadTask.requestPayload ?? JSON.stringify({ bizNo: payloadTask.bizNo, idempotentKey: payloadTask.idempotentKey }, null, 2)}
                  </pre>
                </div>
                <div className="overflow-hidden rounded-md border">
                  <div className="flex items-center justify-between border-b bg-muted/40 px-3 py-1.5 text-xs font-medium">
                    <span>Response Payload (响应报文)</span>
                    <Button
                      variant="ghost"
                      size="xs"
                      onClick={() => copyText(payloadTask.responsePayload ?? '{}', '响应报文')}
                    >
                      <Copy className="size-3" /> 复制
                    </Button>
                  </div>
                  <pre className="max-h-64 overflow-auto bg-slate-950 p-3 font-mono text-xs leading-5 text-emerald-300">
                    {payloadTask.responsePayload ??
                      JSON.stringify(
                        payloadTask.status === '成功'
                          ? { code: 0, message: 'OK', bizNo: payloadTask.bizNo }
                          : { code: payloadTask.httpStatus ?? 500, error: payloadTask.errorMsg },
                        null,
                        2,
                      )}
                  </pre>
                </div>
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setPayloadTask(undefined)}>关闭</Button>
            {payloadTask?.status === '失败待重试' && (
              <Button
                onClick={() => {
                  retryIntegrationTaskAction(payloadTask.id, actor)
                  toast.success(`已使用同一幂等Key重推 ${payloadTask.bizNo}，传输成功`)
                  setPayloadTask(undefined)
                }}
              >
                立即同幂等键重推
              </Button>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </PageContainer>
  )
}

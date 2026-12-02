import { useMemo, useState } from 'react'
import { CheckCircle2, XCircle } from 'lucide-react'
import { useNavigate } from 'react-router'
import { toast } from 'sonner'
import { Descriptions, FooterBar, SectionCard } from '@/components/common/detail-layout'
import { FormField } from '@/components/common/form-dialog'
import { OptionSelect } from '@/components/common/option-select'
import { PageContainer, PageHeader } from '@/components/common/page-header'
import { StatusBadge } from '@/components/common/status-badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import {
  createPurchaseOrderAction,
  useSrmState,
  validatePoPrechecks,
  type WarehouseDestType,
} from '@/data/srmWorkspace'
import { stringsToOptions } from '@/lib/dict'
import { formatMoney, formatNumber } from '@/lib/format'
import { getActiveBuyerActor } from '@/lib/srm-context'
import { closeTab } from '@/lib/tabs'
import { cn } from '@/lib/utils'

const destTypeOptions = stringsToOptions(['自营仓', '三方仓', '直送代工厂'])
const deptOptions = stringsToOptions(['电源整机采购部', '核心主料采购组', '结构件采购部', '包材辅料采购组'])
const currencyOptions = [
  { label: 'CNY 人民币', value: 'CNY' },
  { label: 'USD 美元', value: 'USD' },
]

const destWarehouses: Record<WarehouseDestType, { name: string; address: string }[]> = {
  自营仓: [
    { name: '深圳宝安自营主仓', address: '深圳市宝安区福永街道物流园3号仓月台' },
    { name: '华东前置总仓（苏州昆山）', address: '江苏省苏州市昆山市经济开发区长江南路118号2号月台' },
  ],
  三方仓: [
    { name: '东莞菜鸟三方电商仓', address: '东莞市麻涌镇菜鸟华南电商集散仓7号库' },
    { name: '苏州昆山华东备货三方仓', address: '江苏省苏州市昆山市花桥物流大道98号三方仓2号库' },
  ],
  直送代工厂: [
    { name: '指定加工厂（华科代工逻辑仓）', address: '深圳市宝安区石岩街道塘头工业园B3栋（华科代工仓）' },
    { name: '指定加工厂（强盛SMT贴片代工仓）', address: '东莞市长安镇振安东路88号强盛SMT车间直发仓' },
  ],
}

export default function PurchaseOrderCreatePage() {
  const srm = useSrmState()
  const navigate = useNavigate()
  const actor = getActiveBuyerActor()

  const [supCode, setSupCode] = useState('SUP-001')
  const [spCode, setSpCode] = useState('SP-1001')
  const [qty, setQty] = useState('500')
  const [buyerDept, setBuyerDept] = useState('电源整机采购部')
  const [buyerName, setBuyerName] = useState(actor.split('（')[0] || actor)
  const [currency, setCurrency] = useState('CNY')
  const [destType, setDestType] = useState<WarehouseDestType>('自营仓')
  const [destName, setDestName] = useState(destWarehouses['自营仓'][0].name)
  const [deliveryAddress, setDeliveryAddress] = useState(destWarehouses['自营仓'][0].address)
  const [promisedDate, setPromisedDate] = useState('2026-12-18')
  const [belowMoqReason, setBelowMoqReason] = useState('')
  const [remark, setRemark] = useState('')

  const supOptions = useMemo(
    () => srm.suppliers.map((s) => ({ label: `${s.supCode} ${s.shortName}（${s.status}）`, value: s.supCode })),
    [srm.suppliers],
  )
  const spOptions = useMemo(
    () => srm.products.map((p) => ({ label: `${p.spCode} ${p.name}`, value: p.spCode })),
    [srm.products],
  )

  const precheck = useMemo(() => validatePoPrechecks(srm, supCode, spCode), [srm, supCode, spCode])
  const selectedProduct = useMemo(() => srm.products.find((p) => p.spCode === spCode), [srm.products, spCode])

  const numericQty = Math.max(0, Number(qty) || 0)
  const agreedPrice = precheck.catalog?.agreedPriceTaxIncl ?? 0
  const taxRate = precheck.catalog?.taxRate ?? selectedProduct?.taxRate ?? 13
  const moq = precheck.catalog?.moq ?? 0
  const belowMoq = precheck.ok && numericQty > 0 && numericQty < moq

  const totalTaxIncl = Number((numericQty * agreedPrice).toFixed(2))
  const totalExclTax = Number((totalTaxIncl / (1 + taxRate / 100)).toFixed(2))
  const taxAmount = Number((totalTaxIncl - totalExclTax).toFixed(2))
  const priceExclTax = agreedPrice > 0 ? Number((agreedPrice / (1 + taxRate / 100)).toFixed(2)) : 0

  const precheckItems = useMemo(() => {
    const sup = precheck.supplier
    const statusOk = Boolean(sup && sup.status !== '暂停合作' && sup.status !== '已淘汰')
    const licenseOk = Boolean(sup && sup.licenseStatus !== '已过期')
    const contractOk = Boolean(precheck.contract)
    const catalogOk = Boolean(precheck.catalog)

    return [
      {
        key: 'supplier-status',
        title: '1. 供应商准入资格状态',
        ok: statusOk,
        summary: sup
          ? statusOk
            ? `当前状态「${sup.status}」，允许正常下达采购订单`
            : `当前状态「${sup.status}」，触发异常断新单拦截`
          : '未找到对应供应商档案',
      },
      {
        key: 'license-expiry',
        title: '2. 营业执照与核心证照效期',
        ok: licenseOk,
        summary: sup
          ? licenseOk
            ? `证照状态「${sup.licenseStatus}」（有效期至 ${sup.licenseExpiry}）`
            : `证照已过期（${sup.licenseExpiry}），系统硬性阻断建单`
          : '待选择供应商',
      },
      {
        key: 'framework-contract',
        title: '3. 有效框架合同与结算条款',
        ok: contractOk,
        summary: precheck.contract
          ? `${precheck.contract.contractNo} · 有效期至 ${precheck.contract.endDate} · ${precheck.contract.paymentTerm}`
          : '缺少有效期内且已审查生效的合作框架协议',
      },
      {
        key: 'supply-catalog',
        title: '4. 供应商×商品生效协议价库',
        ok: catalogOk,
        summary: precheck.catalog
          ? `${precheck.catalog.priceVersion} · 含税 ${formatMoney(precheck.catalog.agreedPriceTaxIncl)} · MOQ ${formatNumber(precheck.catalog.moq)} · 有效期至 ${precheck.catalog.validTo}`
          : `商品 ${spCode} 尚未完成供货准入或协议价已失效`,
      },
    ]
  }, [precheck, spCode])

  const passedCount = precheckItems.filter((i) => i.ok).length

  const leave = () => closeTab(navigate, { path: '/purchase/orders/new', to: '/purchase/orders' })

  const handleDestTypeChange = (v: string) => {
    const t = v as WarehouseDestType
    setDestType(t)
    const first = destWarehouses[t][0]
    setDestName(first.name)
    setDeliveryAddress(first.address)
  }

  const handleDestNameChange = (name: string) => {
    setDestName(name)
    const found = destWarehouses[destType].find((w) => w.name === name)
    if (found) setDeliveryAddress(found.address)
  }

  const handleSubmit = () => {
    const res = createPurchaseOrderAction({
      supCode,
      spCode,
      qty: numericQty,
      destType,
      destName,
      promisedDate,
      belowMoqReason,
      actor: buyerName.trim() || actor,
      buyerDept,
      deliveryAddress,
      currency,
      remark: remark.trim() || undefined,
    })
    if (!res.ok) {
      toast.error(res.message)
      return
    }
    toast.success(res.message)
    leave()
  }

  const remainingContractCap =
    precheck.contract?.amountCap !== undefined
      ? Math.max(0, precheck.contract.amountCap - (precheck.contract.usedAmount ?? 0))
      : undefined

  return (
    <PageContainer className="flex min-h-full flex-col">
      <PageHeader
        title="新建采购订单"
        description="实时执行「供应商资格 + 证照效期 + 有效框架合同 + 协议价库」四项三前置硬拦截校验"
        onBack={leave}
      />

      <SectionCard
        title="下单三前置实时逐项核验清单"
        description="任一前置项不满足即禁止建单发布，确保源头合规与协议价精准落单"
        extra={
          <StatusBadge tone={precheck.ok ? 'green' : 'red'}>
            {precheck.ok ? `${passedCount}/4 项校验通过` : `阻断中（${passedCount}/4 通过）`}
          </StatusBadge>
        }
      >
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {precheckItems.map((item) => (
            <div
              key={item.key}
              className={cn(
                'flex items-start gap-2.5 rounded-md border px-3.5 py-2.5 text-sm',
                item.ok ? 'border-emerald-200/80 bg-emerald-50/40' : 'border-red-200/90 bg-red-50/50',
              )}
            >
              {item.ok ? (
                <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-emerald-600" />
              ) : (
                <XCircle className="mt-0.5 size-4 shrink-0 text-red-600" />
              )}
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <span className={cn('font-medium', item.ok ? 'text-foreground' : 'text-red-800')}>{item.title}</span>
                  <span className={cn('text-xs font-medium', item.ok ? 'text-emerald-700' : 'text-red-700')}>
                    {item.ok ? '通过' : '阻断'}
                  </span>
                </div>
                <p className={cn('mt-0.5 text-xs', item.ok ? 'text-muted-foreground' : 'text-red-700')}>{item.summary}</p>
              </div>
            </div>
          ))}
        </div>
      </SectionCard>

      <SectionCard title="采购组织与单据头信息">
        <div className="grid grid-cols-3 gap-x-6 gap-y-4">
          <FormField label="采购组织">
            <Input value="深圳强盛实业有限公司" disabled />
          </FormField>
          <FormField label="采购部门" required>
            <OptionSelect value={buyerDept} onChange={setBuyerDept} options={deptOptions} />
          </FormField>
          <FormField label="采购员" required>
            <Input value={buyerName} onChange={(e) => setBuyerName(e.target.value)} placeholder="输入负责采购员姓名" />
          </FormField>
          <FormField label="供应商" required>
            <OptionSelect value={supCode} onChange={setSupCode} options={supOptions} />
          </FormField>
          <FormField label="结算币种" required>
            <OptionSelect value={currency} onChange={setCurrency} options={currencyOptions} />
          </FormField>
          <FormField label="要求交货日期" required>
            <Input type="date" value={promisedDate} onChange={(e) => setPromisedDate(e.target.value)} />
          </FormField>
        </div>
      </SectionCard>

      <SectionCard title="关联合同与结算条款（自动带出）">
        <Descriptions
          items={[
            { label: '框架合同号', value: <span className="font-mono font-medium">{precheck.contract?.contractNo ?? '无有效合同'}</span> },
            { label: '合同类型', value: precheck.contract?.contractType ?? '-' },
            { label: '结算条款', value: precheck.contract?.paymentTerm ?? '-' },
            { label: '约定预付比例', value: precheck.contract ? `${precheck.contract.prepayRatio}%` : '-' },
            { label: '合同有效期', value: precheck.contract ? `${precheck.contract.startDate} ~ ${precheck.contract.endDate}` : '-' },
            {
              label: '合同剩余额度',
              value: remainingContractCap !== undefined ? formatMoney(remainingContractCap) : '框架年度不限额',
            },
          ]}
        />
      </SectionCard>

      <SectionCard title="履约流向与收货仓地址">
        <div className="grid grid-cols-3 gap-x-6 gap-y-4">
          <FormField label="履约流向类型" required>
            <OptionSelect value={destType} onChange={handleDestTypeChange} options={destTypeOptions} />
          </FormField>
          <FormField label="目标仓库 / 代工厂" required>
            <OptionSelect
              value={destName}
              onChange={handleDestNameChange}
              options={stringsToOptions(destWarehouses[destType].map((w) => w.name))}
            />
          </FormField>
          <FormField label="交货地址（可微调）" required>
            <Input value={deliveryAddress} onChange={(e) => setDeliveryAddress(e.target.value)} placeholder="详细月台或园区收货地址" />
          </FormField>
        </div>
      </SectionCard>

      <SectionCard title="采购商品明细与含税协议价试算">
        <div className="grid grid-cols-3 gap-x-6 gap-y-4">
          <FormField label="目标SP商品" required>
            <OptionSelect value={spCode} onChange={setSpCode} options={spOptions} />
          </FormField>
          <FormField
            label={`订购数量（MOQ ${formatNumber(moq)} · 交期 ${precheck.catalog?.leadTimeDays ?? '-'}天）`}
            required
          >
            <Input type="number" min={1} value={qty} onChange={(e) => setQty(e.target.value)} />
          </FormField>
          <FormField label="含税协议单价（自动锁定）">
            <Input value={precheck.catalog ? `${formatMoney(agreedPrice)}（${taxRate}%）` : '未匹配生效协议价'} disabled />
          </FormField>
          <FormField label="不含税单价（折算）">
            <Input value={precheck.catalog ? formatMoney(priceExclTax) : '-'} disabled />
          </FormField>
          <FormField label="不含税总额 / 税额">
            <Input value={precheck.catalog ? `${formatMoney(totalExclTax)} / 税 ${formatMoney(taxAmount)}` : '-'} disabled />
          </FormField>
          <FormField label="订单价税合计">
            <Input value={formatMoney(totalTaxIncl)} disabled className="font-semibold text-primary" />
          </FormField>

          {belowMoq && (
            <FormField label="低于MOQ放行原因说明（必填）" required className="col-span-3">
              <Textarea
                value={belowMoqReason}
                onChange={(e) => setBelowMoqReason(e.target.value)}
                rows={2}
                placeholder="当前数量低于最小起订量，请说明特批补货或试销原因"
              />
            </FormField>
          )}

          <FormField label="订单协同备注（选填）" className="col-span-3">
            <Textarea
              value={remark}
              onChange={(e) => setRemark(e.target.value)}
              rows={2}
              placeholder="如：包装防潮要求、送货月台预约时段或IQC抽检注意事项"
            />
          </FormField>
        </div>
      </SectionCard>

      <FooterBar extra={precheck.ok ? '提交后直接发布至供应商PC门户与独立H5' : '存在前置阻断项，请先切换合规供应商/商品'}>
        <Button variant="outline" onClick={leave}>
          取消
        </Button>
        <Button onClick={handleSubmit} disabled={!precheck.ok}>
          发布采购订单
        </Button>
      </FooterBar>
    </PageContainer>
  )
}

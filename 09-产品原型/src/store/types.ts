/** 强盛 SRM 原型数据模型。字段口径对齐 01-全局背景信息 与 04-调研审查与原型重构 */

export type SupplierStatus = '合格' | '观察' | '暂停合作' | '已淘汰'
export type ContactRole = '负责人' | '业务接单' | '发货' | '财务对账'

export interface Contact {
  name: string
  role: ContactRole
  phone: string
  wechat: boolean
}

export interface License {
  name: string
  expire: string
}

export interface Supplier {
  code: string
  name: string
  short: string
  category: string
  strategic?: boolean
  status: SupplierStatus
  portal: '已开通' | '未开通'
  city: string
  settlement: string
  buyer: string
  responseRate: number
  onTimeRate: number
  licenses: License[]
  contacts: Contact[]
  subAccounts: number
}

export interface Contract {
  no: string
  sup: string
  type: '框架协议' | '采购合同'
  title: string
  start: string
  end: string
  review: '审查通过' | '审查中' | '已驳回'
  prepayRatio?: number
}

export type ProductCat = '成品' | '半成品' | '核心主料' | '包材'

export interface Product {
  code: string
  name: string
  cat: ProductCat
  unit: string
  spec: string
  lithium?: boolean
  bizLine?: string
}

export interface Cert {
  type: 'UN38.3' | 'MSDS' | '运输鉴定' | 'FCC' | 'CE' | 'PSE' | 'CCC' | 'UKCA'
  ref: string
  expire: string
}

export interface SupplyRel {
  sup: string
  sp: string
  price: number
  tax: number
  moq: number
  leadDays: number
  supPart: string
  boxQty: number
  boxKg: number
  boxSize: string
  priceValidTo: string
  certs: Cert[]
  status: '有效' | '待审批'
  primary?: boolean
}

export type Response = '待回复' | '已接受' | '建议交期' | '已拒绝'

export interface Risk {
  reason: '缺料' | '产能' | '品质' | '物流' | '其他'
  detail: string
  newDate: string
  partialQty?: number
  at: string
  by: string
}

export interface Proposal {
  date: string
  qty: number
  reason: string
  at: string
  by: string
}

export interface Schedule {
  no: string
  needDate: string
  needQty: number
  promiseDate?: string
  promiseQty?: number
  shipped: number
  received: number
  risk?: Risk
  proposal?: Proposal
  inquiry?: '待回复' | '能按期'
}

export interface LineChange {
  field: '交期' | '数量' | '目的仓'
  sched?: string
  from: string
  to: string
  reason: string
  at: string
}

export interface POLine {
  no: number
  sp: string
  qty: number
  price: number
  tax: number
  response: Response
  rejectReason?: string
  schedules: Schedule[]
}

export type POStatus = '草稿' | '待审核' | '待发布' | '待确认' | '履约中' | '变更待确认' | '已完成' | '已关闭'
export type ERPSync = '未推送' | '已同步' | '同步失败' | '待同步变更'

export interface LogItem {
  at: string
  who: string
  end: '采购端' | '供应商PC' | '供应商H5' | '系统' | 'ERP'
  action: string
  detail?: string
}

export interface PO {
  no: string
  sup: string
  bizLine: '跨境B2C' | '国内电商' | '独立站' | 'B2B批发' | '物料直送'
  dest: string
  status: POStatus
  approval: '—' | '审核中' | '已通过' | '已驳回'
  erp: ERPSync
  erpNo?: string
  buyer: string
  created: string
  publishedAt?: string
  viewedAt?: string
  respondedAt?: string
  contract: string
  source: '手工' | '需求导入'
  proxy?: boolean
  version: number
  change?: LineChange & { line: number }
  remark?: string
  lines: POLine[]
  log: LogItem[]
}

export interface Warehouse {
  code: string
  name: string
  type: '自营仓' | '三方仓' | '代工厂'
  mode: '月台预约' | 'ETA报备' | '直送签收'
  address: string
}

export type ASNStatus = '待转通知' | '已生成通知' | '在途' | '已收货' | '部分收货' | '零收取消' | '撤回申请中'

export interface ASNLine {
  line: number
  sched: string
  sp: string
  qty: number
  batch: string
  received?: number
}

export interface ASN {
  no: string
  po: string
  sup: string
  dest: string
  status: ASNStatus
  created: string
  shipDate: string
  eta: string
  noticeNo?: string
  cgrk?: string
  plate?: string
  driver?: string
  lines: ASNLine[]
  signoff?: '待上传' | '待核验' | '已核验'
}

export interface Appointment {
  id: string
  asn?: string
  sup: string
  wh: string
  date: string
  slot: string
  dock?: number
  status: '待审核' | '已批准' | '已退回' | '已签到' | '爽约'
  plate: string
  boxes: number
  note?: string
}

export interface ReturnDoc {
  no: string
  ctfhtz: string
  ctck?: string
  po: string
  sup: string
  sp: string
  qty: number
  reason: string
  wh: string
  status: '待供应商确认' | '已确认待出库' | '已出库' | '供应商已签收'
  logistics?: string
  created: string
}

export interface StatementLine {
  doc: string
  type: '入库' | '采退'
  date: string
  po: string
  sp: string
  qty: number
  price: number
  dispute?: string
}

export interface Adjustment {
  no: string
  type: '品质扣款' | '延期扣款' | '费用调整'
  reason: string
  amount: number
  ref: string
  dispute?: string
}

export type StatementStatus = '待发送' | '待供应商确认' | '供应商有异议' | '已确认' | '已开票' | '付款中' | '已付款'

export interface Statement {
  no: string
  sup: string
  period: string
  status: StatementStatus
  generated: string
  sentAt?: string
  confirmedAt?: string
  lines: StatementLine[]
  adjustments: Adjustment[]
  prepay: number
  kingdee: '—' | '已推送' | '推送失败'
}

export interface Invoice {
  no: string
  statement: string
  sup: string
  kind: '数电专票' | '数电普票' | '纸质专票'
  amount: number
  taxAmount: number
  date: string
  check: '通过' | '金额不符' | '号码重复' | '待校验'
}

export interface PaymentApp {
  no: string
  type: '结算款' | '预付款'
  sup: string
  ref: string
  amount: number
  status: '待审批' | '待打款' | '已打款' | '已推金蝶'
  payOrder?: string
  paidAt?: string
  bankRef?: string
}

export interface IntegrationLog {
  id: string
  target: 'ERP' | '金蝶'
  direction: '推送' | '回传'
  object: string
  doc: string
  status: '成功' | '失败' | '重试中'
  at: string
  tries: number
  msg: string
}

export interface DB {
  suppliers: Supplier[]
  contracts: Contract[]
  products: Product[]
  supply: SupplyRel[]
  warehouses: Warehouse[]
  pos: PO[]
  asns: ASN[]
  appointments: Appointment[]
  returns: ReturnDoc[]
  statements: Statement[]
  invoices: Invoice[]
  payments: PaymentApp[]
  integration: IntegrationLog[]
}

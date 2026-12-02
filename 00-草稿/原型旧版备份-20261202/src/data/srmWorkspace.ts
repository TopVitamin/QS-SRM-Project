import { useEffect, useState } from "react";

export type Tone = "green" | "blue" | "orange" | "red" | "gray";

export type SupplierTierStatus = "合格" | "观察" | "暂停合作" | "已淘汰";
export type WarehouseDestType = "自营仓" | "三方仓" | "直送代工厂";
export type ProductCategory = "成品" | "半成品" | "核心主料/包材";

export interface SupplierRecord {
  supCode: string;
  name: string;
  shortName: string;
  creditCode: string;
  categoryScope: ProductCategory[];
  isStrategicEquity: boolean;
  status: SupplierTierStatus;
  statusReason?: string;
  licenseExpiry: string;
  licenseStatus: "有效" | "临期" | "已过期";
  bankName: string;
  bankAccount: string;
  contactName: string;
  contactPhone: string;
  portalEnabled: boolean;
  erpSyncStatus: "已同步ERP" | "待同步" | "同步异常";
  erpSyncKey: string;
  createdAt: string;
  // 生产级扩展可选字段
  taxNo?: string;
  bankBranchCode?: string;
  region?: string;
  address?: string;
  paymentTerm?: string;
  currency?: string;
  taxRate?: number;
  supplierLevel?: "A级核心" | "B级主力" | "C级观察" | "D级整改";
  qualityScore?: number;
  costScore?: number;
  deliveryScore?: number;
  serviceScore?: number;
  overallScore?: number;
  iqcPassRate?: number;
  onTimeDeliveryRate?: number;
  certifications?: string[];
  buyerOwner?: string;
}

export interface SupplierOnboardingRecord {
  id: string;
  applyNo: string;
  source: "采购引入" | "门户自注册";
  companyName: string;
  creditCode: string;
  categoryScope: ProductCategory[];
  bankName: string;
  bankAccount: string;
  contactName: string;
  contactPhone: string;
  attachments: string[];
  auditStatus: "待审核" | "已通过" | "已驳回";
  rejectReason?: string;
  generatedSupCode?: string;
  erpSyncStatus: "未触发" | "已同步" | "同步异常";
  createdAt: string;
  bankBranchCode?: string;
  region?: string;
  taxRate?: number;
  expectedPaymentTerm?: string;
  reviewer?: string;
}

export interface PortalAccountRecord {
  accountId: string;
  supCode: string;
  supName: string;
  accountType: "主账号" | "子账号";
  loginIdentity: string;
  holderName: string;
  status: "启用" | "已停用";
  lastLoginAt: string;
  lastChannel: "PC门户" | "独立H5" | "未登录";
  createdAt: string;
  roleLabel?: string;
  mfaEnabled?: boolean;
}

export interface ContractRecord {
  contractNo: string;
  supCode: string;
  supName: string;
  contractType: "合作框架协议" | "单笔采购合同";
  title: string;
  startDate: string;
  endDate: string;
  paymentTerm: string;
  prepayRatio: number;
  auditStatus: "待上传盖章件" | "待财务审查" | "已审查生效" | "已驳回";
  sealedFile: string;
  expiryStatus: "有效" | "临期预警" | "已过期";
  daysLeft: number;
  updatedAt: string;
  amountCap?: number;
  usedAmount?: number;
  currency?: string;
  taxRate?: number;
  signerBuyer?: string;
  signerSupplier?: string;
  buyerDept?: string;
  clauseSummary?: string;
}

export interface ProductSpRecord {
  spCode: string;
  name: string;
  spec: string;
  category: ProductCategory;
  unit: string;
  taxRate: number;
  sampleStatus: "样品已确认" | "待签样";
  erpSyncStatus: "已同步ERP" | "同步异常";
  updatedAt: string;
  brandOrSeries?: string;
  materialGroup?: string;
  grossWeightKg?: number;
  packQty?: number;
  hsCode?: string;
  iqcStandard?: string;
  erpMaterialNo?: string;
}

export interface ProductOnboardingRecord {
  id: string;
  applyNo: string;
  supCode: string;
  supName: string;
  name: string;
  spec: string;
  category: string;
  unit: string;
  taxRate: number;
  quotePrice: number;
  sampleNote: string;
  attachments: string[];
  auditStatus: "待品质审核" | "已通过建SP" | "已驳回";
  generatedSpCode?: string;
  createdAt: string;
  moq?: number;
  leadTimeDays?: number;
  iqcPassRate?: number;
  buyerDept?: string;
}

export interface SupplyCatalogRecord {
  id: string;
  supCode: string;
  supName: string;
  spCode: string;
  spName: string;
  category: ProductCategory;
  supplierSkuCode: string;
  moq: number;
  leadTimeDays: number;
  taxRate: number;
  agreedPriceTaxIncl: number;
  validFrom: string;
  validTo: string;
  effectiveStatus: "生效中" | "已失效";
  priceVersion: string;
  updatedAt: string;
  currency?: string;
  priceExclTax?: number;
  tierPriceNote?: string;
  prevPriceTaxIncl?: number;
  iqcPassRate?: number;
  quotaShare?: number;
}

export interface PurchaseOrderLine {
  lineNo: number;
  spCode: string;
  spName: string;
  spec: string;
  unit: string;
  moq: number;
  qty: number;
  priceTaxIncl: number;
  taxRate: number;
  promisedDate: string;
  erpPushableQty: number;
  srmInTransitAsnQty: number;
  erpReceivedQty: number;
  erpReturnedQty: number;
  supplierSkuCode?: string;
  priceExclTax?: number;
  amountTaxIncl?: number;
  iqcPassRate?: number;
  rejectQty?: number;
  warehouseLocation?: string;
  remark?: string;
}

export interface PurchaseOrderRecord {
  poNo: string;
  erpCgddNo?: string;
  supCode: string;
  supName: string;
  contractNo: string;
  destType: WarehouseDestType;
  destName: string;
  businessStatus: "待内部审核" | "待供应商确认" | "交期协商中" | "已确认履约中" | "部分收货" | "全部收货" | "已关闭" | "已拒绝" | "已作废";
  auditStatus: "待审核" | "已审核" | "驳回";
  erpSyncStatus: "未推送" | "已同步CGDD" | "待同步" | "同步异常";
  publishedAt: string;
  hoursWaiting: number;
  isOvertime24h: boolean;
  isProxyAction?: boolean;
  proxyBasis?: string;
  rejectReason?: string;
  closedLocked?: boolean;
  totalAmountTaxIncl: number;
  lines: PurchaseOrderLine[];
  remark?: string;
  buyerDept?: string;
  buyerName?: string;
  purchaseOrg?: string;
  currency?: string;
  taxRate?: number;
  paymentTerm?: string;
  deliveryAddress?: string;
  totalAmountExclTax?: number;
  confirmedAt?: string;
}

export interface DeliverySuggestionRecord {
  id: string;
  poNo: string;
  lineNo: number;
  supCode: string;
  supName: string;
  spCode: string;
  spName: string;
  originalDate: string;
  suggestedDate: string;
  reason: string;
  channel: "PC门户" | "独立H5" | "采购代录";
  status: "待采购裁决" | "已接受更新" | "已驳回";
  createdAt: string;
  qty?: number;
  buyerOwner?: string;
  impactNote?: string;
}

export interface CartonCodeRecord {
  cartonNo: string;
  asnNo: string;
  poNo: string;
  lineNo: number;
  supCode: string;
  spCode: string;
  spName: string;
  qty: number;
  batchNo: string;
  status: "有效" | "已作废";
  voidReason?: string;
  printedAt: string;
  grossWeightKg?: number;
  dimensionsCm?: string;
  warehouseLocation?: string;
  palletNo?: string;
}

export interface AsnRecord {
  asnNo: string;
  poNo: string;
  erpCgshtzNo?: string;
  supCode: string;
  supName: string;
  destType: WarehouseDestType;
  destName: string;
  spCode: string;
  spName: string;
  lineNo: number;
  shipQty: number;
  batchNo: string;
  carrierInfo: string;
  asnStatus: "草稿" | "已推ERP转通知" | "部分实收" | "全额实收" | "零收取消";
  erpSyncStatus: "未推送" | "已生成CGSHTZ" | "同步异常";
  isProxyAction?: boolean;
  proxyBasis?: string;
  erpReceivedQty: number;
  erpGoodQty: number;
  erpDefectQty: number;
  wmsBatchNo?: string;
  createdAt: string;
  trackingCompany?: string;
  trackingNo?: string;
  vehiclePlate?: string;
  driverName?: string;
  driverPhone?: string;
  cartonCount?: number;
  iqcSampleQty?: number;
  iqcPassQty?: number;
  rejectQty?: number;
  iqcPassRate?: number;
  warehouseLocation?: string;
  estimatedArrival?: string;
}

export interface DockAppointmentRecord {
  id: string;
  asnNo: string;
  poNo: string;
  supCode: string;
  supName: string;
  destType: WarehouseDestType;
  destName: string;
  slotWindow?: string;
  etaDate?: string;
  vehiclePlate?: string;
  driverPhone?: string;
  receiptAttachment?: string;
  status: "待仓管审核" | "已批准月台" | "已驳回重约" | "ETA已报备" | "待采购核验签收" | "已核验入代工仓";
  rejectReason?: string;
  updatedAt: string;
  trackingCompany?: string;
  driverName?: string;
  dockNo?: string;
  cartonCount?: number;
  warehouseLocation?: string;
}

export interface ErpInoutRecord {
  erpDocNo: string;
  docType: "CGRK" | "CTCK";
  supCode: string;
  supName: string;
  poNo: string;
  asnNo?: string;
  cgthNo?: string;
  ctfhtzNo?: string;
  spCode: string;
  spName: string;
  destName: string;
  qty: number;
  goodQty: number;
  defectQty: number;
  priceTaxIncl: number;
  amountTaxIncl: number;
  batchNo: string;
  wmsBatchNo: string;
  reconLocked: boolean;
  lockedReconNo?: string;
  returnConfirmStatus?: "待供应商确认" | "供应商已确认" | "退货已发运";
  returnTrackingNo?: string;
  kingdeeEstimateStatus: "已推暂估" | "待推送";
  auditedAt: string;
  taxRate?: number;
  amountExclTax?: number;
  currency?: string;
  warehouseLocation?: string;
  iqcSampleQty?: number;
  iqcPassQty?: number;
  rejectQty?: number;
  iqcPassRate?: number;
  kingdeeVoucherNo?: string;
  trackingCompany?: string;
  eightDReportNo?: string;
  defectReason?: string;
}

export interface DeductionRecord {
  adjNo: string;
  supCode: string;
  supName: string;
  direction: "扣款" | "费用加计";
  category: "品质不良扣款" | "逾期交货扣款" | "模具/返修费用";
  amount: number;
  basisDocNo: string;
  reason: string;
  auditStatus: "待审核" | "已审核生效" | "已驳回";
  reconLocked: boolean;
  lockedReconNo?: string;
  createdAt: string;
  currency?: string;
  eightDReportNo?: string;
  creator?: string;
  reviewer?: string;
}

export interface PrepaymentRecord {
  prepayNo: string;
  supCode: string;
  supName: string;
  contractNo: string;
  poNo: string;
  applyAmount: number;
  paidAmount: number;
  offsetUsedAmount: number;
  remainingOffsetAmount: number;
  status: "待财务审核" | "待线下打款" | "已打款可冲抵" | "已冲抵清零";
  bankReceiptNo?: string;
  createdAt: string;
  currency?: string;
  kingdeeVoucherNo?: string;
  applicant?: string;
}

export interface ReconStatementRecord {
  reconNo: string;
  supCode: string;
  supName: string;
  period: string;
  cgrkAmount: number;
  ctckAmount: number;
  deductionAmount: number;
  prepayOffsetAmount: number;
  netPayableAmount: number;
  docNos: string[];
  adjNos: string[];
  prepayNo?: string;
  status: "待供应商确认" | "已确认待开票" | "已开票待付款" | "异议退回" | "已结清";
  disputeChannel?: "PC门户" | "独立H5";
  disputeReason?: string;
  confirmChannel?: "PC门户" | "独立H5";
  createdAt: string;
  currency?: string;
  taxRate?: number;
  amountExclTax?: number;
  taxAmount?: number;
  cgrkCount?: number;
  ctckCount?: number;
  buyerDept?: string;
  ownerName?: string;
  kingdeeVoucherNo?: string;
  confirmedAt?: string;
}

export interface InvoiceRecord {
  id: string;
  invoiceNo: string;
  invoiceType: "数电专票" | "纸质专票" | "红字发票";
  supCode: string;
  supName: string;
  reconNo: string;
  amountTaxIncl: number;
  buyerTaxNoMatch: boolean;
  duplicateCheckPassed: boolean;
  precheckStatus: "预校验通过" | "校验异常";
  auditStatus: "待财务复核" | "已审通过" | "已驳回";
  attachmentName: string;
  createdAt: string;
  taxRate?: number;
  amountExclTax?: number;
  taxAmount?: number;
  currency?: string;
  invoiceDate?: string;
  buyerTaxNo?: string;
  sellerTaxNo?: string;
  threeWayMatchStatus?: "三单匹配通过" | "金额差异预警" | "待核验";
  kingdeeVoucherNo?: string;
}

export interface PaymentRecord {
  payAppNo: string;
  payOrderNo?: string;
  payType: "月结结算款" | "合同预付款";
  supCode: string;
  supName: string;
  reconNo?: string;
  prepayNo?: string;
  invoiceNo?: string;
  relatedInoutNos: string[];
  amount: number;
  auditStatus: "待财务审批" | "审批通过待打款" | "已线下打款标记";
  bankReceiptNo?: string;
  paidAt?: string;
  kingdeeSyncStatus: "未推送" | "金蝶已核销" | "推送异常";
  createdAt: string;
  currency?: string;
  bankName?: string;
  bankAccount?: string;
  kingdeeVoucherNo?: string;
  approver?: string;
}

export interface IntegrationTaskRecord {
  id: string;
  direction: "SRM→ERP" | "ERP→SRM" | "SRM→金蝶" | "ERP→金蝶";
  bizType: string;
  bizNo: string;
  idempotentKey: string;
  status: "成功" | "失败待重试";
  errorMsg?: string;
  retryCount: number;
  updatedAt: string;
  latencyMs?: number;
  httpStatus?: number;
  requestPayload?: string;
  responsePayload?: string;
  idempotentBlockedCount?: number;
}

export interface AuditLogRecord {
  id: string;
  time: string;
  actor: string;
  channel: "采购PC工作台" | "供应商PC门户" | "供应商独立H5" | "系统集成";
  action: string;
  target: string;
  detail: string;
  ipAddress?: string;
  module?: string;
  result?: "成功" | "拦截" | "失败";
}

export interface SrmState {
  suppliers: SupplierRecord[];
  onboardings: SupplierOnboardingRecord[];
  portalAccounts: PortalAccountRecord[];
  contracts: ContractRecord[];
  products: ProductSpRecord[];
  productOnboardings: ProductOnboardingRecord[];
  supplyCatalog: SupplyCatalogRecord[];
  purchaseOrders: PurchaseOrderRecord[];
  deliverySuggestions: DeliverySuggestionRecord[];
  asns: AsnRecord[];
  cartonCodes: CartonCodeRecord[];
  dockAppointments: DockAppointmentRecord[];
  erpInouts: ErpInoutRecord[];
  deductions: DeductionRecord[];
  prepayments: PrepaymentRecord[];
  reconStatements: ReconStatementRecord[];
  invoices: InvoiceRecord[];
  payments: PaymentRecord[];
  integrationTasks: IntegrationTaskRecord[];
  auditLogs: AuditLogRecord[];
}

const STORAGE_KEY = "qs-srm-workspace-state-v2";

function nowStr() {
  const d = new Date();
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`;
}

export function formatCodeName(code: string, name: string) {
  return `${code} ${name}`;
}

export function createInitialSrmState(): SrmState {
  return {
    suppliers: [
      {
        supCode: "SUP-001",
        name: "东莞强盛精工电子有限公司",
        shortName: "强盛精工（参股核心厂）",
        creditCode: "91441900MA52X8102A",
        taxNo: "91441900MA52X8102A",
        categoryScope: ["成品", "半成品"],
        isStrategicEquity: true,
        status: "合格",
        licenseExpiry: "2028-06-30",
        licenseStatus: "有效",
        bankName: "招商银行东莞长安支行",
        bankAccount: "7559 0182 3410 901",
        bankBranchCode: "308581001028",
        contactName: "李建国",
        contactPhone: "13800138001",
        portalEnabled: true,
        erpSyncStatus: "已同步ERP",
        erpSyncKey: "SYNC-SUP-001",
        createdAt: "2023-08-12 10:00",
        region: "华南·东莞长安",
        address: "广东省东莞市长安镇振安东路88号强盛智能制造园A栋",
        paymentTerm: "月结30天",
        currency: "CNY",
        taxRate: 13,
        supplierLevel: "A级核心",
        qualityScore: 96,
        costScore: 93,
        deliveryScore: 95,
        serviceScore: 98,
        overallScore: 95.4,
        iqcPassRate: 99.6,
        onTimeDeliveryRate: 97.8,
        certifications: ["ISO9001:2015", "ISO14001", "UL认证", "CCC工厂认证"],
        buyerOwner: "林涛",
      },
      {
        supCode: "SUP-002",
        name: "深圳华科氮化镓科技有限公司",
        shortName: "华科氮化镓（参股核心厂）",
        creditCode: "91440300MA56G2219B",
        taxNo: "91440300MA56G2219B",
        categoryScope: ["成品", "半成品"],
        isStrategicEquity: true,
        status: "合格",
        licenseExpiry: "2027-12-31",
        licenseStatus: "有效",
        bankName: "中国银行深圳宝安支行",
        bankAccount: "7445 6281 0093 118",
        bankBranchCode: "104584002016",
        contactName: "周文斌",
        contactPhone: "13923456002",
        portalEnabled: true,
        erpSyncStatus: "已同步ERP",
        erpSyncKey: "SYNC-SUP-002",
        createdAt: "2023-09-05 14:20",
        region: "华南·深圳宝安",
        address: "广东省深圳市宝安区石岩街道塘头工业园B3栋",
        paymentTerm: "月结45天",
        currency: "CNY",
        taxRate: 13,
        supplierLevel: "A级核心",
        qualityScore: 95,
        costScore: 91,
        deliveryScore: 94,
        serviceScore: 94,
        overallScore: 93.8,
        iqcPassRate: 99.2,
        onTimeDeliveryRate: 96.5,
        certifications: ["ISO9001:2015", "USB-IF认证", "CE/FCC测试实验室"],
        buyerOwner: "林涛",
      },
      {
        supCode: "SUP-003",
        name: "惠州新能源电芯制造有限公司",
        shortName: "惠州新能源电芯",
        creditCode: "91441300MA53L7781C",
        taxNo: "91441300MA53L7781C",
        categoryScope: ["核心主料/包材"],
        isStrategicEquity: false,
        status: "合格",
        licenseExpiry: "2027-08-15",
        licenseStatus: "有效",
        bankName: "工商银行惠州仲恺支行",
        bankAccount: "2008 0219 0920 014",
        bankBranchCode: "102595003105",
        contactName: "何志明",
        contactPhone: "13711223344",
        portalEnabled: true,
        erpSyncStatus: "已同步ERP",
        erpSyncKey: "SYNC-SUP-003",
        createdAt: "2024-01-18 09:30",
        region: "华南·惠州仲恺",
        address: "广东省惠州市仲恺高新区陈江街道东星路19号",
        paymentTerm: "月结30天",
        currency: "CNY",
        taxRate: 13,
        supplierLevel: "A级核心",
        qualityScore: 93,
        costScore: 89,
        deliveryScore: 90,
        serviceScore: 92,
        overallScore: 91.2,
        iqcPassRate: 99.4,
        onTimeDeliveryRate: 94.2,
        certifications: ["ISO9001:2015", "UN38.3", "IEC62133", "MSDS危化备案"],
        buyerOwner: "陈思宇",
      },
      {
        supCode: "SUP-004",
        name: "东莞创艺精密包材有限公司",
        shortName: "创艺包材",
        creditCode: "91441900MA51K9940D",
        taxNo: "91441900MA51K9940D",
        categoryScope: ["核心主料/包材"],
        isStrategicEquity: false,
        status: "观察",
        statusReason: "近两批次彩盒印刷色差波动，纳入重点观察",
        licenseExpiry: "2026-12-10",
        licenseStatus: "临期",
        bankName: "农业银行东莞松山湖支行",
        bankAccount: "4428 1900 1040 882",
        bankBranchCode: "103602004219",
        contactName: "林晓燕",
        contactPhone: "13688990011",
        portalEnabled: true,
        erpSyncStatus: "已同步ERP",
        erpSyncKey: "SYNC-SUP-004",
        createdAt: "2024-04-20 11:15",
        region: "华南·东莞松山湖",
        address: "广东省东莞市松山湖科技产业园区工业南路6号",
        paymentTerm: "月结30天",
        currency: "CNY",
        taxRate: 13,
        supplierLevel: "C级观察",
        qualityScore: 74,
        costScore: 84,
        deliveryScore: 76,
        serviceScore: 75,
        overallScore: 76.5,
        iqcPassRate: 94.8,
        onTimeDeliveryRate: 88.5,
        certifications: ["ISO9001:2015", "FSC森林认证"],
        buyerOwner: "周悦",
      },
      {
        supCode: "SUP-005",
        name: "顺德宏达电源配件厂",
        shortName: "顺德宏达",
        creditCode: "91440606MA50R3328E",
        taxNo: "91440606MA50R3328E",
        categoryScope: ["半成品"],
        isStrategicEquity: false,
        status: "暂停合作",
        statusReason: "连续两次未按约交付且未提前报备，暂停新单，放行在途收尾",
        licenseExpiry: "2025-11-30",
        licenseStatus: "已过期",
        bankName: "建设银行佛山顺德支行",
        bankAccount: "4400 1667 1010 530",
        bankBranchCode: "105588005112",
        contactName: "吴强",
        contactPhone: "13544556677",
        portalEnabled: true,
        erpSyncStatus: "已同步ERP",
        erpSyncKey: "SYNC-SUP-005",
        createdAt: "2023-11-02 16:40",
        region: "华南·佛山顺德",
        address: "广东省佛山市顺德区容桂街道高新科技园22号",
        paymentTerm: "月结30天",
        currency: "CNY",
        taxRate: 13,
        supplierLevel: "D级整改",
        qualityScore: 68,
        costScore: 76,
        deliveryScore: 52,
        serviceScore: 60,
        overallScore: 64.0,
        iqcPassRate: 91.2,
        onTimeDeliveryRate: 71.0,
        certifications: ["ISO9001:2015"],
        buyerOwner: "林涛",
      },
      {
        supCode: "SUP-006",
        name: "中山智联精密线材有限公司",
        shortName: "中山智联（未上线代录）",
        creditCode: "91442000MA54W6612F",
        taxNo: "91442000MA54W6612F",
        categoryScope: ["核心主料/包材"],
        isStrategicEquity: false,
        status: "合格",
        licenseExpiry: "2028-03-20",
        licenseStatus: "有效",
        bankName: "平安银行中山火炬支行",
        bankAccount: "1101 4920 8810 002",
        bankBranchCode: "307587006018",
        contactName: "郑勇",
        contactPhone: "13422334455",
        portalEnabled: false,
        erpSyncStatus: "已同步ERP",
        erpSyncKey: "SYNC-SUP-006",
        createdAt: "2025-02-14 15:00",
        region: "华南·中山火炬",
        address: "广东省中山市火炬开发区沿江东三路12号",
        paymentTerm: "月结30天",
        currency: "CNY",
        taxRate: 13,
        supplierLevel: "B级主力",
        qualityScore: 86,
        costScore: 88,
        deliveryScore: 83,
        serviceScore: 82,
        overallScore: 85.0,
        iqcPassRate: 98.1,
        onTimeDeliveryRate: 92.4,
        certifications: ["ISO9001:2015", "RoHS合规声明"],
        buyerOwner: "周悦",
      },
      {
        supCode: "SUP-007",
        name: "苏州立讯精密结构件股份有限公司",
        shortName: "苏州立讯结构件",
        creditCode: "91320583MA1N89201X",
        taxNo: "91320583MA1N89201X",
        categoryScope: ["半成品", "核心主料/包材"],
        isStrategicEquity: false,
        status: "合格",
        licenseExpiry: "2029-05-18",
        licenseStatus: "有效",
        bankName: "交通银行昆山开发区支行",
        bankAccount: "3256 0100 0018 0104 221",
        bankBranchCode: "301305007041",
        contactName: "沈志远",
        contactPhone: "13913250088",
        portalEnabled: true,
        erpSyncStatus: "已同步ERP",
        erpSyncKey: "SYNC-SUP-007",
        createdAt: "2024-06-10 09:00",
        region: "华东·苏州昆山",
        address: "江苏省苏州市昆山市锦溪镇百胜路399号",
        paymentTerm: "月结60天",
        currency: "CNY",
        taxRate: 13,
        supplierLevel: "A级核心",
        qualityScore: 96,
        costScore: 92,
        deliveryScore: 95,
        serviceScore: 94,
        overallScore: 94.6,
        iqcPassRate: 99.7,
        onTimeDeliveryRate: 98.1,
        certifications: ["ISO9001:2015", "IATF16949", "ISO14001"],
        buyerOwner: "陈思宇",
      },
      {
        supCode: "SUP-008",
        name: "宁波奥克斯精密注塑有限公司",
        shortName: "宁波奥克斯注塑",
        creditCode: "91330212MA2CH7743K",
        taxNo: "91330212MA2CH7743K",
        categoryScope: ["半成品", "核心主料/包材"],
        isStrategicEquity: false,
        status: "合格",
        licenseExpiry: "2028-09-30",
        licenseStatus: "有效",
        bankName: "浦发银行宁波鄞州支行",
        bankAccount: "9407 0078 8011 0000 419",
        bankBranchCode: "310332008027",
        contactName: "顾明杰",
        contactPhone: "13857410099",
        portalEnabled: true,
        erpSyncStatus: "已同步ERP",
        erpSyncKey: "SYNC-SUP-008",
        createdAt: "2024-08-22 14:15",
        region: "华东·宁波鄞州",
        address: "浙江省宁波市鄞州区姜山镇明光北路1166号",
        paymentTerm: "月结45天",
        currency: "CNY",
        taxRate: 13,
        supplierLevel: "B级主力",
        qualityScore: 89,
        costScore: 86,
        deliveryScore: 87,
        serviceScore: 86,
        overallScore: 87.4,
        iqcPassRate: 98.6,
        onTimeDeliveryRate: 94.8,
        certifications: ["ISO9001:2015", "UL94-V0防火认证"],
        buyerOwner: "周悦",
      },
      {
        supCode: "SUP-009",
        name: "无锡华润微电子封装有限公司",
        shortName: "无锡华润微封装",
        creditCode: "91320214MA1W03918M",
        taxNo: "91320214MA1W03918M",
        categoryScope: ["半成品"],
        isStrategicEquity: false,
        status: "合格",
        licenseExpiry: "2029-01-15",
        licenseStatus: "有效",
        bankName: "兴业银行无锡新吴支行",
        bankAccount: "4084 2010 0100 2918 45",
        bankBranchCode: "309302009015",
        contactName: "陆晓峰",
        contactPhone: "13961780066",
        portalEnabled: true,
        erpSyncStatus: "已同步ERP",
        erpSyncKey: "SYNC-SUP-009",
        createdAt: "2024-09-12 10:30",
        region: "华东·无锡新吴",
        address: "江苏省无锡市新吴区菱湖大道180号微电子产业园",
        paymentTerm: "月结45天",
        currency: "CNY",
        taxRate: 13,
        supplierLevel: "A级核心",
        qualityScore: 95,
        costScore: 88,
        deliveryScore: 93,
        serviceScore: 91,
        overallScore: 92.5,
        iqcPassRate: 99.8,
        onTimeDeliveryRate: 96.2,
        certifications: ["ISO9001:2015", "AEC-Q100", "ESD S20.20"],
        buyerOwner: "陈思宇",
      },
      {
        supCode: "SUP-010",
        name: "深圳安克瑞线缆科技有限公司",
        shortName: "安克瑞线缆",
        creditCode: "91440300MA57P4420N",
        taxNo: "91440300MA57P4420N",
        categoryScope: ["核心主料/包材"],
        isStrategicEquity: false,
        status: "合格",
        licenseExpiry: "2028-07-22",
        licenseStatus: "有效",
        bankName: "中信银行深圳龙华支行",
        bankAccount: "8110 3010 1320 0482 910",
        bankBranchCode: "302584010033",
        contactName: "谢文涛",
        contactPhone: "13728660055",
        portalEnabled: true,
        erpSyncStatus: "已同步ERP",
        erpSyncKey: "SYNC-SUP-010",
        createdAt: "2024-11-04 16:00",
        region: "华南·深圳龙华",
        address: "广东省深圳市龙华区观澜街道高新科技园E区4栋",
        paymentTerm: "月结30天",
        currency: "CNY",
        taxRate: 13,
        supplierLevel: "B级主力",
        qualityScore: 89,
        costScore: 90,
        deliveryScore: 86,
        serviceScore: 88,
        overallScore: 88.1,
        iqcPassRate: 98.9,
        onTimeDeliveryRate: 95.1,
        certifications: ["ISO9001:2015", "USB-IF TID", "MFi配套资格"],
        buyerOwner: "林涛",
      },
      {
        supCode: "SUP-011",
        name: "昆山彩美智能包装印刷有限公司",
        shortName: "昆山彩美包装",
        creditCode: "91320583MA20L5519P",
        taxNo: "91320583MA20L5519P",
        categoryScope: ["核心主料/包材"],
        isStrategicEquity: false,
        status: "合格",
        licenseExpiry: "2028-04-12",
        licenseStatus: "有效",
        bankName: "招商银行昆山支行",
        bankAccount: "5129 0488 2110 701",
        bankBranchCode: "308305011022",
        contactName: "唐晓玲",
        contactPhone: "13812640077",
        portalEnabled: true,
        erpSyncStatus: "已同步ERP",
        erpSyncKey: "SYNC-SUP-011",
        createdAt: "2025-03-19 11:20",
        region: "华东·苏州昆山",
        address: "江苏省苏州市昆山市张浦镇德望路288号",
        paymentTerm: "月结30天",
        currency: "CNY",
        taxRate: 9,
        supplierLevel: "B级主力",
        qualityScore: 87,
        costScore: 88,
        deliveryScore: 84,
        serviceScore: 87,
        overallScore: 86.3,
        iqcPassRate: 98.3,
        onTimeDeliveryRate: 93.6,
        certifications: ["ISO9001:2015", "FSC认证", "绿色印刷十环认证"],
        buyerOwner: "周悦",
      },
      {
        supCode: "SUP-012",
        name: "东莞铭科精密五金压铸有限公司",
        shortName: "东莞铭科五金",
        creditCode: "91441900MA54J8831R",
        taxNo: "91441900MA54J8831R",
        categoryScope: ["半成品", "核心主料/包材"],
        isStrategicEquity: false,
        status: "观察",
        statusReason: "CNC散热中框阳极氧化色差抽检不合格率偏高，限期15日整改",
        licenseExpiry: "2026-12-20",
        licenseStatus: "临期",
        bankName: "广发银行东莞厚街支行",
        bankAccount: "9550 8802 1044 0019 321",
        bankBranchCode: "306602012088",
        contactName: "黄伟强",
        contactPhone: "13631770044",
        portalEnabled: true,
        erpSyncStatus: "已同步ERP",
        erpSyncKey: "SYNC-SUP-012",
        createdAt: "2025-05-08 09:40",
        region: "华南·东莞厚街",
        address: "广东省东莞市厚街镇科技工业城南二路15号",
        paymentTerm: "月结30天",
        currency: "CNY",
        taxRate: 13,
        supplierLevel: "C级观察",
        qualityScore: 76,
        costScore: 83,
        deliveryScore: 79,
        serviceScore: 81,
        overallScore: 78.8,
        iqcPassRate: 95.4,
        onTimeDeliveryRate: 90.2,
        certifications: ["ISO9001:2015"],
        buyerOwner: "陈思宇",
      },
    ],
    onboardings: [
      {
        id: "ONB-1",
        applyNo: "SUP-APPLY-20260501",
        source: "门户自注册",
        companyName: "珠海芯创微电子有限公司",
        creditCode: "91440400MA58T1109G",
        categoryScope: ["核心主料/包材"],
        bankName: "招商银行珠海横琴支行",
        bankAccount: "7569 0012 8831 209",
        bankBranchCode: "308585001012",
        contactName: "赵敏",
        contactPhone: "13900112233",
        attachments: ["营业执照_2026.pdf", "开户许可证_珠海芯创.pdf", "ISO9001认证.pdf"],
        auditStatus: "待审核",
        erpSyncStatus: "未触发",
        createdAt: "2026-11-27 10:25",
        region: "华南·珠海横琴",
        taxRate: 13,
        expectedPaymentTerm: "月结45天",
      },
      {
        id: "ONB-2",
        applyNo: "SUP-APPLY-20260418",
        source: "采购引入",
        companyName: "东莞创艺精密包材有限公司",
        creditCode: "91441900MA51K9940D",
        categoryScope: ["核心主料/包材"],
        bankName: "农业银行东莞松山湖支行",
        bankAccount: "4428 1900 1040 882",
        bankBranchCode: "103602004219",
        contactName: "林晓燕",
        contactPhone: "13688990011",
        attachments: ["营业执照_创艺.pdf", "印刷资质备案.pdf"],
        auditStatus: "已通过",
        generatedSupCode: "SUP-004",
        erpSyncStatus: "已同步",
        createdAt: "2026-11-10 09:10",
        region: "华南·东莞松山湖",
        taxRate: 13,
        expectedPaymentTerm: "月结30天",
        reviewer: "林涛",
      },
      {
        id: "ONB-3",
        applyNo: "SUP-APPLY-20260405",
        source: "采购引入",
        companyName: "昆山彩美智能包装印刷有限公司",
        creditCode: "91320583MA20L5519P",
        categoryScope: ["核心主料/包材"],
        bankName: "招商银行昆山支行",
        bankAccount: "5129 0488 2110 701",
        bankBranchCode: "308305011022",
        contactName: "唐晓玲",
        contactPhone: "13812640077",
        attachments: ["营业执照_昆山彩美.pdf", "FSC认证证书.pdf", "开户许可证.pdf"],
        auditStatus: "已通过",
        generatedSupCode: "SUP-011",
        erpSyncStatus: "已同步",
        createdAt: "2026-10-28 14:30",
        region: "华东·苏州昆山",
        taxRate: 9,
        expectedPaymentTerm: "月结30天",
        reviewer: "周悦",
      },
      {
        id: "ONB-4",
        applyNo: "SUP-APPLY-20260412",
        source: "门户自注册",
        companyName: "佛山鑫利达贸易商行（个体）",
        creditCode: "92440604MA55X0012T",
        categoryScope: ["核心主料/包材"],
        bankName: "农商银行佛山南海支行",
        bankAccount: "8002 1190 4401 221",
        contactName: "刘强",
        contactPhone: "13312889900",
        attachments: ["个体营业执照.jpg"],
        auditStatus: "已驳回",
        rejectReason: "不具备一般纳税人13%专票开具资质，且无自有工厂生产能力",
        erpSyncStatus: "未触发",
        createdAt: "2026-11-05 16:20",
        region: "华南·佛山南海",
        taxRate: 3,
        reviewer: "林涛",
      },
    ],
    portalAccounts: [
      {
        accountId: "ACC-1001",
        supCode: "SUP-001",
        supName: "东莞强盛精工电子有限公司",
        accountType: "主账号",
        loginIdentity: "13800138001",
        holderName: "李建国（厂长/商务主责）",
        status: "启用",
        lastLoginAt: "2026-11-28 09:40",
        lastChannel: "PC门户",
        createdAt: "2024-01-05 10:00",
        roleLabel: "企业管理员",
        mfaEnabled: true,
      },
      {
        accountId: "ACC-1002",
        supCode: "SUP-001",
        supName: "东莞强盛精工电子有限公司",
        accountType: "子账号",
        loginIdentity: "13800138002",
        holderName: "陈仓库（发货组长）",
        status: "启用",
        lastLoginAt: "2026-11-28 11:15",
        lastChannel: "独立H5",
        createdAt: "2024-03-11 14:30",
        roleLabel: "物流发运",
        mfaEnabled: true,
      },
      {
        accountId: "ACC-1003",
        supCode: "SUP-001",
        supName: "东莞强盛精工电子有限公司",
        accountType: "子账号",
        loginIdentity: "finance@qs-precision.cn",
        holderName: "王会计（结算对账）",
        status: "启用",
        lastLoginAt: "2026-11-27 17:05",
        lastChannel: "PC门户",
        createdAt: "2024-03-12 09:20",
        roleLabel: "财务对账",
        mfaEnabled: true,
      },
      {
        accountId: "ACC-2001",
        supCode: "SUP-002",
        supName: "深圳华科氮化镓科技有限公司",
        accountType: "主账号",
        loginIdentity: "13923456002",
        holderName: "周文斌（运营总监）",
        status: "启用",
        lastLoginAt: "2026-11-28 08:55",
        lastChannel: "独立H5",
        createdAt: "2024-02-01 11:00",
        roleLabel: "企业管理员",
        mfaEnabled: true,
      },
      {
        accountId: "ACC-3001",
        supCode: "SUP-003",
        supName: "惠州新能源电芯制造有限公司",
        accountType: "主账号",
        loginIdentity: "13711223344",
        holderName: "何志明（大客户经理）",
        status: "启用",
        lastLoginAt: "2026-11-26 16:45",
        lastChannel: "PC门户",
        createdAt: "2024-03-15 10:00",
        roleLabel: "商务主责",
        mfaEnabled: false,
      },
      {
        accountId: "ACC-4001",
        supCode: "SUP-004",
        supName: "东莞创艺精密包材有限公司",
        accountType: "主账号",
        loginIdentity: "13688990011",
        holderName: "林晓燕（跟单主管）",
        status: "启用",
        lastLoginAt: "2026-11-25 14:12",
        lastChannel: "PC门户",
        createdAt: "2024-05-01 09:30",
        roleLabel: "跟单协同",
        mfaEnabled: false,
      },
      {
        accountId: "ACC-5001",
        supCode: "SUP-005",
        supName: "顺德宏达电源配件厂",
        accountType: "主账号",
        loginIdentity: "13544556677",
        holderName: "吴强（总经理）",
        status: "启用",
        lastLoginAt: "2026-11-24 10:20",
        lastChannel: "独立H5",
        createdAt: "2024-01-20 15:10",
        roleLabel: "企业管理员",
        mfaEnabled: false,
      },
      {
        accountId: "ACC-7001",
        supCode: "SUP-007",
        supName: "苏州立讯精密结构件股份有限公司",
        accountType: "主账号",
        loginIdentity: "13913250088",
        holderName: "沈志远（华东交付总监）",
        status: "启用",
        lastLoginAt: "2026-11-28 10:05",
        lastChannel: "PC门户",
        createdAt: "2024-06-15 09:00",
        roleLabel: "企业管理员",
        mfaEnabled: true,
      },
      {
        accountId: "ACC-8001",
        supCode: "SUP-008",
        supName: "宁波奥克斯精密注塑有限公司",
        accountType: "主账号",
        loginIdentity: "13857410099",
        holderName: "顾明杰（PMC经理）",
        status: "启用",
        lastLoginAt: "2026-11-27 16:18",
        lastChannel: "PC门户",
        createdAt: "2024-08-25 11:00",
        roleLabel: "商务主责",
        mfaEnabled: true,
      },
      {
        accountId: "ACC-9001",
        supCode: "SUP-009",
        supName: "无锡华润微电子封装有限公司",
        accountType: "主账号",
        loginIdentity: "13961780066",
        holderName: "陆晓峰（销售经理）",
        status: "启用",
        lastLoginAt: "2026-11-28 08:30",
        lastChannel: "PC门户",
        createdAt: "2024-09-15 14:20",
        roleLabel: "商务主责",
        mfaEnabled: true,
      },
      {
        accountId: "ACC-10001",
        supCode: "SUP-010",
        supName: "深圳安克瑞线缆科技有限公司",
        accountType: "主账号",
        loginIdentity: "13728660055",
        holderName: "谢文涛（厂务副总）",
        status: "启用",
        lastLoginAt: "2026-11-27 19:20",
        lastChannel: "独立H5",
        createdAt: "2024-11-06 10:00",
        roleLabel: "企业管理员",
        mfaEnabled: false,
      },
      {
        accountId: "ACC-11001",
        supCode: "SUP-011",
        supName: "昆山彩美智能包装印刷有限公司",
        accountType: "主账号",
        loginIdentity: "13812640077",
        holderName: "唐晓玲（客户经理）",
        status: "启用",
        lastLoginAt: "2026-11-27 15:40",
        lastChannel: "PC门户",
        createdAt: "2025-03-20 10:30",
        roleLabel: "商务主责",
        mfaEnabled: false,
      },
    ],
    contracts: [
      {
        contractNo: "CON-2026-001",
        supCode: "SUP-001",
        supName: "东莞强盛精工电子有限公司",
        contractType: "合作框架协议",
        title: "2026年度3C快充成品及PCBA战略采购框架协议",
        startDate: "2026-01-01",
        endDate: "2026-12-31",
        paymentTerm: "月结30天（支持30%定金预付）",
        prepayRatio: 30,
        auditStatus: "已审查生效",
        sealedFile: "CON-2026-001_双签盖章扫描件.pdf",
        expiryStatus: "有效",
        daysLeft: 33,
        updatedAt: "2026-01-04 16:00",
        amountCap: 8000000,
        usedAmount: 3180000,
        currency: "CNY",
        taxRate: 13,
        signerBuyer: "林涛",
        signerSupplier: "李建国",
        buyerDept: "电源整机采购部",
        clauseSummary: "质保期24个月；逾期交货按未交货金额0.3%/日扣减；每月25日关账对账，收到专票后30日内付款。",
      },
      {
        contractNo: "CON-2026-002",
        supCode: "SUP-002",
        supName: "深圳华科氮化镓科技有限公司",
        contractType: "合作框架协议",
        title: "2026年度氮化镓电源成品供货框架协议",
        startDate: "2026-01-01",
        endDate: "2027-03-31",
        paymentTerm: "月结45天",
        prepayRatio: 0,
        auditStatus: "已审查生效",
        sealedFile: "CON-2026-002_双签盖章扫描件.pdf",
        expiryStatus: "有效",
        daysLeft: 123,
        updatedAt: "2026-01-06 11:20",
        amountCap: 6000000,
        usedAmount: 2450000,
        currency: "CNY",
        taxRate: 13,
        signerBuyer: "林涛",
        signerSupplier: "周文斌",
        buyerDept: "电源整机采购部",
        clauseSummary: "包含二供备货SLA条款；IQC抽检AQL=0.65，批退费用由供方全额承担。",
      },
      {
        contractNo: "CON-2026-003",
        supCode: "SUP-003",
        supName: "惠州新能源电芯制造有限公司",
        contractType: "合作框架协议",
        title: "2026年度核心锂电芯集中采购协议",
        startDate: "2026-01-01",
        endDate: "2027-06-30",
        paymentTerm: "月结30天（紧缺主料可预付20%）",
        prepayRatio: 20,
        auditStatus: "已审查生效",
        sealedFile: "CON-2026-003_盖章版.pdf",
        expiryStatus: "有效",
        daysLeft: 214,
        updatedAt: "2026-01-12 09:45",
        amountCap: 5000000,
        usedAmount: 1960000,
        currency: "CNY",
        taxRate: 13,
        signerBuyer: "陈思宇",
        signerSupplier: "何志明",
        buyerDept: "核心主料采购组",
        clauseSummary: "电芯须附UN38.3及批次容量分选报告；碳酸锂价格波动超±8%可触发季度调价机制。",
      },
      {
        contractNo: "CON-2026-004",
        supCode: "SUP-004",
        supName: "东莞创艺精密包材有限公司",
        contractType: "合作框架协议",
        title: "2026年度定制彩盒包材采购协议",
        startDate: "2025-12-10",
        endDate: "2026-12-10",
        paymentTerm: "月结30天",
        prepayRatio: 0,
        auditStatus: "已审查生效",
        sealedFile: "CON-2026-004_盖章扫描件.pdf",
        expiryStatus: "临期预警",
        daysLeft: 12,
        updatedAt: "2025-12-12 15:00",
        amountCap: 1200000,
        usedAmount: 860000,
        currency: "CNY",
        taxRate: 13,
        signerBuyer: "周悦",
        signerSupplier: "林晓燕",
        buyerDept: "包材辅料采购组",
        clauseSummary: "印刷ΔE色差控制在1.5以内；刀版菲林费用由供方保管，协议期满无条件移交。",
      },
      {
        contractNo: "CON-2025-009",
        supCode: "SUP-005",
        supName: "顺德宏达电源配件厂",
        contractType: "合作框架协议",
        title: "2025年度电源配件年度合作框架协议",
        startDate: "2025-01-01",
        endDate: "2025-12-31",
        paymentTerm: "月结30天",
        prepayRatio: 0,
        auditStatus: "已审查生效",
        sealedFile: "CON-2025-009_历史归档.pdf",
        expiryStatus: "已过期",
        daysLeft: -332,
        updatedAt: "2025-01-05 10:00",
        amountCap: 1500000,
        usedAmount: 1120000,
        currency: "CNY",
        taxRate: 13,
        signerBuyer: "林涛",
        signerSupplier: "吴强",
        buyerDept: "电源整机采购部",
        clauseSummary: "历史框架协议已到期，仅用于已锁单据在途履约与尾款核销。",
      },
      {
        contractNo: "CON-2026-005",
        supCode: "SUP-006",
        supName: "中山智联精密线材有限公司",
        contractType: "合作框架协议",
        title: "2026年度编织线及包材配套采购协议",
        startDate: "2026-03-01",
        endDate: "2027-02-28",
        paymentTerm: "月结30天",
        prepayRatio: 0,
        auditStatus: "已审查生效",
        sealedFile: "CON-2026-005_双签盖章.pdf",
        expiryStatus: "有效",
        daysLeft: 92,
        updatedAt: "2026-03-02 10:30",
        amountCap: 1800000,
        usedAmount: 620000,
        currency: "CNY",
        taxRate: 13,
        signerBuyer: "周悦",
        signerSupplier: "郑勇",
        buyerDept: "包材辅料采购组",
        clauseSummary: "支持采购代录下单与发运协同，到货需附带出厂质检单与批次号。",
      },
      {
        contractNo: "CON-2026-006",
        supCode: "SUP-007",
        supName: "苏州立讯精密结构件股份有限公司",
        contractType: "合作框架协议",
        title: "2026年度精密结构件与五金外壳年度协议",
        startDate: "2026-02-01",
        endDate: "2027-05-31",
        paymentTerm: "月结60天",
        prepayRatio: 0,
        auditStatus: "已审查生效",
        sealedFile: "CON-2026-006_双签法务归档.pdf",
        expiryStatus: "有效",
        daysLeft: 184,
        updatedAt: "2026-02-03 14:20",
        amountCap: 10000000,
        usedAmount: 4320000,
        currency: "CNY",
        taxRate: 13,
        signerBuyer: "陈思宇",
        signerSupplier: "沈志远",
        buyerDept: "结构件采购部",
        clauseSummary: "华东直发及深圳主仓双流向覆盖；VMI备库安全库存7天，支持阶梯降价。",
      },
      {
        contractNo: "CON-2026-007",
        supCode: "SUP-008",
        supName: "宁波奥克斯精密注塑有限公司",
        contractType: "合作框架协议",
        title: "2026年度PC防火阻燃外壳注塑供货协议",
        startDate: "2026-01-15",
        endDate: "2027-01-14",
        paymentTerm: "月结45天",
        prepayRatio: 0,
        auditStatus: "已审查生效",
        sealedFile: "CON-2026-007_盖章版.pdf",
        expiryStatus: "有效",
        daysLeft: 47,
        updatedAt: "2026-01-18 11:10",
        amountCap: 3500000,
        usedAmount: 1480000,
        currency: "CNY",
        taxRate: 13,
        signerBuyer: "周悦",
        signerSupplier: "顾明杰",
        buyerDept: "结构件采购部",
        clauseSummary: "须采用拜耳PC2805原厂阻燃粒子，每批随货提交材质ROHS检测报告。",
      },
      {
        contractNo: "CON-2026-008",
        supCode: "SUP-009",
        supName: "无锡华润微电子封装有限公司",
        contractType: "合作框架协议",
        title: "2026年度GaN功率芯片与核心模组框架协议",
        startDate: "2026-01-01",
        endDate: "2027-12-31",
        paymentTerm: "月结45天（大额晶圆锁量可预付15%）",
        prepayRatio: 15,
        auditStatus: "已审查生效",
        sealedFile: "CON-2026-008_双签扫描件.pdf",
        expiryStatus: "有效",
        daysLeft: 398,
        updatedAt: "2026-01-09 16:40",
        amountCap: 12000000,
        usedAmount: 5200000,
        currency: "CNY",
        taxRate: 13,
        signerBuyer: "陈思宇",
        signerSupplier: "陆晓峰",
        buyerDept: "核心主料采购组",
        clauseSummary: "晶圆级防静电真空包装，保质期12个月；N+3滚动预测锁定产能。",
      },
      {
        contractNo: "CON-2026-009",
        supCode: "SUP-010",
        supName: "深圳安克瑞线缆科技有限公司",
        contractType: "合作框架协议",
        title: "2026年度E-Marker快充线材与端子采购协议",
        startDate: "2026-02-01",
        endDate: "2027-01-31",
        paymentTerm: "月结30天",
        prepayRatio: 0,
        auditStatus: "已审查生效",
        sealedFile: "CON-2026-009_盖章归档.pdf",
        expiryStatus: "有效",
        daysLeft: 64,
        updatedAt: "2026-02-04 09:50",
        amountCap: 4200000,
        usedAmount: 1890000,
        currency: "CNY",
        taxRate: 13,
        signerBuyer: "林涛",
        signerSupplier: "谢文涛",
        buyerDept: "核心主料采购组",
        clauseSummary: "100%过吊重摇摆5000次测试及E-Marker芯片读码全检。",
      },
      {
        contractNo: "CON-2026-010",
        supCode: "SUP-011",
        supName: "昆山彩美智能包装印刷有限公司",
        contractType: "合作框架协议",
        title: "2026年度环保彩盒与外贸瓦楞箱印刷协议",
        startDate: "2025-12-22",
        endDate: "2026-12-21",
        paymentTerm: "月结30天",
        prepayRatio: 0,
        auditStatus: "已审查生效",
        sealedFile: "CON-2026-010_盖章版.pdf",
        expiryStatus: "临期预警",
        daysLeft: 23,
        updatedAt: "2025-12-23 15:30",
        amountCap: 2200000,
        usedAmount: 940000,
        currency: "CNY",
        taxRate: 9,
        signerBuyer: "周悦",
        signerSupplier: "唐晓玲",
        buyerDept: "包材辅料采购组",
        clauseSummary: "开具9%印刷品/纸箱增值税专票；紧急补单交期不超过5个工作日。",
      },
      {
        contractNo: "CON-2026-011",
        supCode: "SUP-012",
        supName: "东莞铭科精密五金压铸有限公司",
        contractType: "合作框架协议",
        title: "2026年度铝合金CNC散热结构件框架协议",
        startDate: "2026-11-20",
        endDate: "2027-11-19",
        paymentTerm: "月结30天",
        prepayRatio: 0,
        auditStatus: "待财务审查",
        sealedFile: "CON-2026-011_供方已盖章待复核.pdf",
        expiryStatus: "有效",
        daysLeft: 356,
        updatedAt: "2026-11-25 17:10",
        amountCap: 2800000,
        usedAmount: 0,
        currency: "CNY",
        taxRate: 13,
        signerBuyer: "陈思宇",
        signerSupplier: "黄伟强",
        buyerDept: "结构件采购部",
        clauseSummary: "新增阳极氧化盐雾48H检验条款，待财务合规核对银行账户后生效。",
      },
      {
        contractNo: "CON-2026-012",
        supCode: "SUP-001",
        supName: "东莞强盛精工电子有限公司",
        contractType: "单笔采购合同",
        title: "240W超薄氮化镓模块模具及首单试产合同",
        startDate: "2026-11-26",
        endDate: "2027-02-28",
        paymentTerm: "首付30%，验收合格月结30天",
        prepayRatio: 30,
        auditStatus: "待上传盖章件",
        sealedFile: "",
        expiryStatus: "有效",
        daysLeft: 92,
        updatedAt: "2026-11-27 11:00",
        amountCap: 480000,
        usedAmount: 0,
        currency: "CNY",
        taxRate: 13,
        signerBuyer: "林涛",
        signerSupplier: "李建国",
        buyerDept: "电源整机采购部",
        clauseSummary: "模具寿命保证50万模次，开模费用在首批采购满5万片后按约定阶梯返还。",
      },
    ],
    products: [
      {
        spCode: "SP-1001",
        name: "65W氮化镓三口快充头（国标黑）",
        spec: "2C1A / PD3.0 / 65W / GaN",
        category: "成品",
        unit: "件",
        taxRate: 13,
        sampleStatus: "样品已确认",
        erpSyncStatus: "已同步ERP",
        updatedAt: "2026-10-15 10:20",
        brandOrSeries: "QS-GaN Pro 系列",
        materialGroup: "快充整机成品",
        grossWeightKg: 0.145,
        packQty: 100,
        hsCode: "8504401990",
        iqcStandard: "GB/T 2828.1 AQL 0.65",
        erpMaterialNo: "101-01-0065-BK",
      },
      {
        spCode: "SP-1002",
        name: "100W氮化镓桌面充PCBA主板",
        spec: "双面沉金4层板 / 含主控IC",
        category: "半成品",
        unit: "片",
        taxRate: 13,
        sampleStatus: "样品已确认",
        erpSyncStatus: "已同步ERP",
        updatedAt: "2026-10-18 14:10",
        brandOrSeries: "QS-Desktop 平台",
        materialGroup: "PCBA核心组件",
        grossWeightKg: 0.082,
        packQty: 100,
        hsCode: "8504901900",
        iqcStandard: "IPC-A-610 Class 2",
        erpMaterialNo: "201-03-0100-MB",
      },
      {
        spCode: "SP-1003",
        name: "21700高倍率锂电芯 5000mAh",
        spec: "3.7V / 18.5Wh / A品电芯",
        category: "核心主料/包材",
        unit: "颗",
        taxRate: 13,
        sampleStatus: "样品已确认",
        erpSyncStatus: "已同步ERP",
        updatedAt: "2026-09-22 11:00",
        brandOrSeries: "QS-PowerBank 平台",
        materialGroup: "电芯原材料",
        grossWeightKg: 0.069,
        packQty: 200,
        hsCode: "8507600090",
        iqcStandard: "内阻≤18mΩ / 分容全检",
        erpMaterialNo: "301-01-21700-A",
      },
      {
        spCode: "SP-1004",
        name: "65W快充抽屉式彩盒包装",
        spec: "350g白卡覆哑膜 / UV烫银",
        category: "核心主料/包材",
        unit: "套",
        taxRate: 13,
        sampleStatus: "样品已确认",
        erpSyncStatus: "已同步ERP",
        updatedAt: "2026-10-02 16:30",
        brandOrSeries: "QS-GaN Pro 系列",
        materialGroup: "印刷彩盒包材",
        grossWeightKg: 0.042,
        packQty: 500,
        hsCode: "4819200000",
        iqcStandard: "色差ΔE≤1.5 / 覆膜附着力",
        erpMaterialNo: "401-02-0065-BX",
      },
      {
        spCode: "SP-1005",
        name: "140W PD3.1多口桌面充电器",
        spec: "3C1A / 140W / 附1.5m编织线",
        category: "成品",
        unit: "件",
        taxRate: 13,
        sampleStatus: "样品已确认",
        erpSyncStatus: "已同步ERP",
        updatedAt: "2026-11-01 09:15",
        brandOrSeries: "QS-Desktop Ultra",
        materialGroup: "快充整机成品",
        grossWeightKg: 0.31,
        packQty: 40,
        hsCode: "8504401990",
        iqcStandard: "老化4H全检 + AQL 0.4",
        erpMaterialNo: "101-02-0140-DT",
      },
      {
        spCode: "SP-1006",
        name: "C-to-C 100W E-Marker编织快充线 1.5m",
        spec: "5A 100W / 尼龙双色编织 / 铝壳",
        category: "核心主料/包材",
        unit: "条",
        taxRate: 13,
        sampleStatus: "样品已确认",
        erpSyncStatus: "已同步ERP",
        updatedAt: "2026-10-28 11:40",
        brandOrSeries: "QS-Cable 系列",
        materialGroup: "快充线缆组件",
        grossWeightKg: 0.055,
        packQty: 200,
        hsCode: "8544422100",
        iqcStandard: "E-Marker读码 + 导通全检",
        erpMaterialNo: "302-05-100W-15",
      },
      {
        spCode: "SP-1007",
        name: "65W氮化镓超声焊接防火PC外壳套件",
        spec: "PC94-V0 / 哑光黑 / 上下盖含面盖",
        category: "半成品",
        unit: "套",
        taxRate: 13,
        sampleStatus: "样品已确认",
        erpSyncStatus: "已同步ERP",
        updatedAt: "2026-10-19 15:10",
        brandOrSeries: "QS-GaN Pro 系列",
        materialGroup: "精密注塑结构件",
        grossWeightKg: 0.032,
        packQty: 500,
        hsCode: "3926909090",
        iqcStandard: "尺寸CPK≥1.33 / 无缩水毛边",
        erpMaterialNo: "202-01-0065-HS",
      },
      {
        spCode: "SP-1008",
        name: "140W桌面充铝合金CNC散热中框",
        spec: "6063铝合金 / 喷砂阳极深空灰",
        category: "半成品",
        unit: "件",
        taxRate: 13,
        sampleStatus: "样品已确认",
        erpSyncStatus: "已同步ERP",
        updatedAt: "2026-11-03 10:00",
        brandOrSeries: "QS-Desktop Ultra",
        materialGroup: "精密金属结构件",
        grossWeightKg: 0.095,
        packQty: 150,
        hsCode: "7616999000",
        iqcStandard: "三次元尺寸 + 48H盐雾测试",
        erpMaterialNo: "202-04-0140-AL",
      },
      {
        spCode: "SP-1009",
        name: "65W主控GaN功率集成芯片组",
        spec: "DFN8×8封装 / 内置650V GaN FET",
        category: "半成品",
        unit: "颗",
        taxRate: 13,
        sampleStatus: "样品已确认",
        erpSyncStatus: "已同步ERP",
        updatedAt: "2026-10-25 14:50",
        brandOrSeries: "QS-GaN Core",
        materialGroup: "功率半导体IC",
        grossWeightKg: 0.004,
        packQty: 2000,
        hsCode: "8542319000",
        iqcStandard: "MSL-3潮敏管控 / X-Ray抽检",
        erpMaterialNo: "203-01-0065-IC",
      },
      {
        spCode: "SP-1010",
        name: "140W充电器天地盖环保牛皮纸彩盒",
        spec: "400g黑卡裱灰板 / 内含EVA环保托",
        category: "核心主料/包材",
        unit: "套",
        taxRate: 9,
        sampleStatus: "样品已确认",
        erpSyncStatus: "已同步ERP",
        updatedAt: "2026-11-05 16:00",
        brandOrSeries: "QS-Desktop Ultra",
        materialGroup: "印刷彩盒包材",
        grossWeightKg: 0.088,
        packQty: 200,
        hsCode: "4819200000",
        iqcStandard: "耐破度≥1200kPa / 尺寸公差±0.5mm",
        erpMaterialNo: "401-04-0140-BX",
      },
      {
        spCode: "SP-1011",
        name: "20000mAh 65W双向快充移动电源成品（曜石黑）",
        spec: "2C1A / 数显屏 / 21700×4电芯",
        category: "成品",
        unit: "件",
        taxRate: 13,
        sampleStatus: "样品已确认",
        erpSyncStatus: "已同步ERP",
        updatedAt: "2026-11-08 11:30",
        brandOrSeries: "QS-PowerBank Pro",
        materialGroup: "移动电源整机",
        grossWeightKg: 0.42,
        packQty: 30,
        hsCode: "8507600090",
        iqcStandard: "充放电循环抽检 + 新国标3C全检",
        erpMaterialNo: "102-01-20000-BK",
      },
      {
        spCode: "SP-1012",
        name: "氮化镓折叠插脚磷铜弹片组件",
        spec: "C5191磷铜镀镍 / 国标/美规兼容",
        category: "核心主料/包材",
        unit: "套",
        taxRate: 13,
        sampleStatus: "样品已确认",
        erpSyncStatus: "已同步ERP",
        updatedAt: "2026-10-30 09:20",
        brandOrSeries: "QS-GaN Pro 系列",
        materialGroup: "五金导电端子",
        grossWeightKg: 0.012,
        packQty: 1000,
        hsCode: "8536909000",
        iqcStandard: "插拔力测试5000次 / 镀层膜厚≥3μm",
        erpMaterialNo: "303-02-PLUG-CN",
      },
      {
        spCode: "SP-1013",
        name: "30W迷你氮化镓单口快充头（冰川白）",
        spec: "1C / PD3.0 / PPS / 30×30×32mm",
        category: "成品",
        unit: "件",
        taxRate: 13,
        sampleStatus: "样品已确认",
        erpSyncStatus: "已同步ERP",
        updatedAt: "2026-11-12 10:45",
        brandOrSeries: "QS-Mini GaN",
        materialGroup: "快充整机成品",
        grossWeightKg: 0.058,
        packQty: 200,
        hsCode: "8504401990",
        iqcStandard: "GB/T 2828.1 AQL 0.65",
        erpMaterialNo: "101-03-0030-WH",
      },
      {
        spCode: "SP-1014",
        name: "外贸出口五层瓦楞防震物流外箱（定制印字）",
        spec: "BC坑加强芯 / 520×380×310mm",
        category: "核心主料/包材",
        unit: "个",
        taxRate: 9,
        sampleStatus: "待签样",
        erpSyncStatus: "已同步ERP",
        updatedAt: "2026-11-22 15:10",
        brandOrSeries: "通用出口包材",
        materialGroup: "瓦楞纸箱",
        grossWeightKg: 0.68,
        packQty: 50,
        hsCode: "4819100000",
        iqcStandard: "边压强度≥7.5kN/m / 跌落测试",
        erpMaterialNo: "402-01-OUTBOX-L",
      },
    ],
    productOnboardings: [
      {
        id: "NP-1",
        applyNo: "PRD-APPLY-20260501",
        supCode: "SUP-001",
        supName: "东莞强盛精工电子有限公司",
        name: "240W超薄氮化镓电源模块PCBA",
        spec: "PFC+LLC拓扑 / 尺寸68×42×16mm",
        category: "半成品",
        unit: "片",
        taxRate: 13,
        quotePrice: 86.0,
        sampleNote: "PVT工程样品5片已寄至深圳研发测试，温升测试通过",
        attachments: ["240W_PCBA规格书_V1.2.pdf", "PVT签样确认单.jpg"],
        auditStatus: "待品质审核",
        createdAt: "2026-11-27 15:40",
        moq: 500,
        leadTimeDays: 14,
        iqcPassRate: 99.0,
        buyerDept: "电源整机采购部",
      },
      {
        id: "NP-2",
        applyNo: "PRD-APPLY-20260422",
        supCode: "SUP-002",
        supName: "深圳华科氮化镓科技有限公司",
        name: "30W迷你氮化镓单口快充头（冰川白）",
        spec: "1C / PD3.0 / PPS / 30×30×32mm",
        category: "成品",
        unit: "件",
        taxRate: 13,
        quotePrice: 29.8,
        sampleNote: "DVT/PVT签样双通过，已完成3C衍生报备",
        attachments: ["30W_Mini_规格书.pdf", "3C认证证书.pdf"],
        auditStatus: "已通过建SP",
        generatedSpCode: "SP-1013",
        createdAt: "2026-11-10 11:20",
        moq: 500,
        leadTimeDays: 12,
        iqcPassRate: 99.5,
        buyerDept: "电源整机采购部",
      },
      {
        id: "NP-3",
        applyNo: "PRD-APPLY-20260502",
        supCode: "SUP-009",
        supName: "无锡华润微电子封装有限公司",
        name: "140W同步整流GaN驱动芯片",
        spec: "QFN5×6封装 / 支持PD3.1 EPR",
        category: "半成品",
        unit: "颗",
        taxRate: 13,
        quotePrice: 6.4,
        sampleNote: "首批工程样片300颗已到深圳实验室验证满载效率",
        attachments: ["GaN_Driver_Datasheet.pdf", "可靠性测试报告.pdf"],
        auditStatus: "待品质审核",
        createdAt: "2026-11-28 09:15",
        moq: 3000,
        leadTimeDays: 21,
        buyerDept: "核心主料采购组",
      },
      {
        id: "NP-4",
        applyNo: "PRD-APPLY-20260415",
        supCode: "SUP-012",
        supName: "东莞铭科精密五金压铸有限公司",
        name: "常规M2×4机牙固定螺丝（散装辅料）",
        spec: "304不锈钢 / 十字沉头",
        category: "零碎BOM辅料",
        unit: "颗",
        taxRate: 13,
        quotePrice: 0.03,
        sampleNote: "不满足SRM主数据SP品类边界",
        attachments: ["螺丝图纸.pdf"],
        auditStatus: "已驳回",
        createdAt: "2026-11-04 14:00",
        buyerDept: "结构件采购部",
      },
    ],
    supplyCatalog: [
      {
        id: "SC-1",
        supCode: "SUP-001",
        supName: "东莞强盛精工电子有限公司",
        spCode: "SP-1001",
        spName: "65W氮化镓三口快充头（国标黑）",
        category: "成品",
        supplierSkuCode: "QS-GAN65-BK01",
        moq: 500,
        leadTimeDays: 12,
        taxRate: 13,
        agreedPriceTaxIncl: 50.0,
        priceExclTax: 44.25,
        prevPriceTaxIncl: 52.0,
        validFrom: "2026-01-01",
        validTo: "2026-12-31",
        effectiveStatus: "生效中",
        priceVersion: "V2.0",
        updatedAt: "2026-10-20 14:00",
        currency: "CNY",
        tierPriceNote: ">=3000件 ¥48.50；>=10000件 ¥47.20",
        iqcPassRate: 99.6,
        quotaShare: 70,
      },
      {
        id: "SC-2",
        supCode: "SUP-002",
        supName: "深圳华科氮化镓科技有限公司",
        spCode: "SP-1001",
        spName: "65W氮化镓三口快充头（国标黑）",
        category: "成品",
        supplierSkuCode: "HK-65W-B",
        moq: 300,
        leadTimeDays: 14,
        taxRate: 13,
        agreedPriceTaxIncl: 51.5,
        priceExclTax: 45.58,
        prevPriceTaxIncl: 53.0,
        validFrom: "2026-03-01",
        validTo: "2026-12-31",
        effectiveStatus: "生效中",
        priceVersion: "V1.0（二供）",
        updatedAt: "2026-10-22 10:30",
        currency: "CNY",
        tierPriceNote: ">=2000件 ¥50.20；旺季应急加急+2%",
        iqcPassRate: 99.2,
        quotaShare: 30,
      },
      {
        id: "SC-3",
        supCode: "SUP-001",
        supName: "东莞强盛精工电子有限公司",
        spCode: "SP-1002",
        spName: "100W氮化镓桌面充PCBA主板",
        category: "半成品",
        supplierSkuCode: "QS-PCBA100-A",
        moq: 1000,
        leadTimeDays: 10,
        taxRate: 13,
        agreedPriceTaxIncl: 50.0,
        priceExclTax: 44.25,
        prevPriceTaxIncl: 51.8,
        validFrom: "2026-01-01",
        validTo: "2026-12-31",
        effectiveStatus: "生效中",
        priceVersion: "V1.0",
        updatedAt: "2026-09-10 11:00",
        currency: "CNY",
        tierPriceNote: ">=5000片 ¥48.80",
        iqcPassRate: 99.5,
        quotaShare: 60,
      },
      {
        id: "SC-4",
        supCode: "SUP-001",
        supName: "东莞强盛精工电子有限公司",
        spCode: "SP-1005",
        spName: "140W PD3.1多口桌面充电器",
        category: "成品",
        supplierSkuCode: "QS-PD140-PRO",
        moq: 300,
        leadTimeDays: 15,
        taxRate: 13,
        agreedPriceTaxIncl: 98.0,
        priceExclTax: 86.73,
        prevPriceTaxIncl: 102.0,
        validFrom: "2026-11-01",
        validTo: "2026-12-31",
        effectiveStatus: "生效中",
        priceVersion: "V1.0",
        updatedAt: "2026-11-01 09:30",
        currency: "CNY",
        tierPriceNote: ">=1000件 ¥95.50；>=3000件 ¥93.00",
        iqcPassRate: 99.4,
        quotaShare: 100,
      },
      {
        id: "SC-5",
        supCode: "SUP-003",
        supName: "惠州新能源电芯制造有限公司",
        spCode: "SP-1003",
        spName: "21700高倍率锂电芯 5000mAh",
        category: "核心主料/包材",
        supplierSkuCode: "HZ-21700-50H",
        moq: 2000,
        leadTimeDays: 18,
        taxRate: 13,
        agreedPriceTaxIncl: 14.8,
        priceExclTax: 13.1,
        prevPriceTaxIncl: 15.6,
        validFrom: "2026-01-01",
        validTo: "2026-12-31",
        effectiveStatus: "生效中",
        priceVersion: "V1.1",
        updatedAt: "2026-10-05 16:20",
        currency: "CNY",
        tierPriceNote: ">=10000颗 ¥14.20；月度锁量折扣3%",
        iqcPassRate: 99.4,
        quotaShare: 100,
      },
      {
        id: "SC-6",
        supCode: "SUP-004",
        supName: "东莞创艺精密包材有限公司",
        spCode: "SP-1004",
        spName: "65W快充抽屉式彩盒包装",
        category: "核心主料/包材",
        supplierSkuCode: "CY-BOX65-02",
        moq: 3000,
        leadTimeDays: 7,
        taxRate: 13,
        agreedPriceTaxIncl: 2.35,
        priceExclTax: 2.08,
        prevPriceTaxIncl: 2.45,
        validFrom: "2026-01-01",
        validTo: "2026-12-10",
        effectiveStatus: "生效中",
        priceVersion: "V1.0",
        updatedAt: "2026-08-19 10:15",
        currency: "CNY",
        tierPriceNote: ">=10000套 ¥2.20",
        iqcPassRate: 94.8,
        quotaShare: 65,
      },
      {
        id: "SC-7",
        supCode: "SUP-006",
        supName: "中山智联精密线材有限公司",
        spCode: "SP-1004",
        spName: "65W快充抽屉式彩盒包装",
        category: "核心主料/包材",
        supplierSkuCode: "ZL-PACK-65",
        moq: 2000,
        leadTimeDays: 9,
        taxRate: 13,
        agreedPriceTaxIncl: 2.42,
        priceExclTax: 2.14,
        validFrom: "2026-03-01",
        validTo: "2026-12-31",
        effectiveStatus: "生效中",
        priceVersion: "V1.0",
        updatedAt: "2026-09-25 13:45",
        currency: "CNY",
        tierPriceNote: ">=8000套 ¥2.30",
        iqcPassRate: 98.1,
        quotaShare: 35,
      },
      {
        id: "SC-8",
        supCode: "SUP-007",
        supName: "苏州立讯精密结构件股份有限公司",
        spCode: "SP-1007",
        spName: "65W氮化镓超声焊接防火PC外壳套件",
        category: "半成品",
        supplierSkuCode: "LX-PC65-HS01",
        moq: 2000,
        leadTimeDays: 10,
        taxRate: 13,
        agreedPriceTaxIncl: 6.8,
        priceExclTax: 6.02,
        prevPriceTaxIncl: 7.2,
        validFrom: "2026-02-01",
        validTo: "2027-05-31",
        effectiveStatus: "生效中",
        priceVersion: "V2.1",
        updatedAt: "2026-10-12 09:00",
        currency: "CNY",
        tierPriceNote: ">=10000套 ¥6.45；含超声焊点预检",
        iqcPassRate: 99.7,
        quotaShare: 60,
      },
      {
        id: "SC-9",
        supCode: "SUP-007",
        supName: "苏州立讯精密结构件股份有限公司",
        spCode: "SP-1008",
        spName: "140W桌面充铝合金CNC散热中框",
        category: "半成品",
        supplierSkuCode: "LX-AL140-FR02",
        moq: 1000,
        leadTimeDays: 14,
        taxRate: 13,
        agreedPriceTaxIncl: 18.5,
        priceExclTax: 16.37,
        prevPriceTaxIncl: 19.8,
        validFrom: "2026-02-01",
        validTo: "2027-05-31",
        effectiveStatus: "生效中",
        priceVersion: "V1.2",
        updatedAt: "2026-11-01 11:20",
        currency: "CNY",
        tierPriceNote: ">=5000件 ¥17.60",
        iqcPassRate: 99.5,
        quotaShare: 80,
      },
      {
        id: "SC-10",
        supCode: "SUP-007",
        supName: "苏州立讯精密结构件股份有限公司",
        spCode: "SP-1012",
        spName: "氮化镓折叠插脚磷铜弹片组件",
        category: "核心主料/包材",
        supplierSkuCode: "LX-CU-PIN09",
        moq: 3000,
        leadTimeDays: 8,
        taxRate: 13,
        agreedPriceTaxIncl: 2.2,
        priceExclTax: 1.95,
        validFrom: "2026-02-01",
        validTo: "2027-05-31",
        effectiveStatus: "生效中",
        priceVersion: "V1.0",
        updatedAt: "2026-10-15 14:10",
        currency: "CNY",
        tierPriceNote: ">=20000套 ¥2.05",
        iqcPassRate: 99.8,
        quotaShare: 50,
      },
      {
        id: "SC-11",
        supCode: "SUP-008",
        supName: "宁波奥克斯精密注塑有限公司",
        spCode: "SP-1007",
        spName: "65W氮化镓超声焊接防火PC外壳套件",
        category: "半成品",
        supplierSkuCode: "AUX-PC65-B",
        moq: 2000,
        leadTimeDays: 12,
        taxRate: 13,
        agreedPriceTaxIncl: 7.1,
        priceExclTax: 6.28,
        validFrom: "2026-01-15",
        validTo: "2027-01-14",
        effectiveStatus: "生效中",
        priceVersion: "V1.0（二供）",
        updatedAt: "2026-10-18 16:00",
        currency: "CNY",
        tierPriceNote: ">=10000套 ¥6.75",
        iqcPassRate: 98.6,
        quotaShare: 40,
      },
      {
        id: "SC-12",
        supCode: "SUP-008",
        supName: "宁波奥克斯精密注塑有限公司",
        spCode: "SP-1012",
        spName: "氮化镓折叠插脚磷铜弹片组件",
        category: "核心主料/包材",
        supplierSkuCode: "AUX-CU-PIN",
        moq: 2000,
        leadTimeDays: 10,
        taxRate: 13,
        agreedPriceTaxIncl: 2.3,
        priceExclTax: 2.04,
        validFrom: "2026-01-15",
        validTo: "2027-01-14",
        effectiveStatus: "生效中",
        priceVersion: "V1.0",
        updatedAt: "2026-10-20 10:15",
        currency: "CNY",
        tierPriceNote: ">=15000套 ¥2.15",
        iqcPassRate: 98.4,
        quotaShare: 25,
      },
      {
        id: "SC-13",
        supCode: "SUP-009",
        supName: "无锡华润微电子封装有限公司",
        spCode: "SP-1009",
        spName: "65W主控GaN功率集成芯片组",
        category: "半成品",
        supplierSkuCode: "CRMICRO-GAN65",
        moq: 2000,
        leadTimeDays: 20,
        taxRate: 13,
        agreedPriceTaxIncl: 11.2,
        priceExclTax: 9.91,
        prevPriceTaxIncl: 12.0,
        validFrom: "2026-01-01",
        validTo: "2027-12-31",
        effectiveStatus: "生效中",
        priceVersion: "V2.0",
        updatedAt: "2026-10-25 15:00",
        currency: "CNY",
        tierPriceNote: ">=20000颗 ¥10.60；年度返利1.5%",
        iqcPassRate: 99.8,
        quotaShare: 100,
      },
      {
        id: "SC-14",
        supCode: "SUP-009",
        supName: "无锡华润微电子封装有限公司",
        spCode: "SP-1002",
        spName: "100W氮化镓桌面充PCBA主板",
        category: "半成品",
        supplierSkuCode: "CRMICRO-PCBA100",
        moq: 1000,
        leadTimeDays: 15,
        taxRate: 13,
        agreedPriceTaxIncl: 49.5,
        priceExclTax: 43.81,
        validFrom: "2026-04-01",
        validTo: "2027-12-31",
        effectiveStatus: "生效中",
        priceVersion: "V1.0（二供）",
        updatedAt: "2026-10-28 09:40",
        currency: "CNY",
        tierPriceNote: ">=3000片 ¥48.00",
        iqcPassRate: 99.6,
        quotaShare: 40,
      },
      {
        id: "SC-15",
        supCode: "SUP-010",
        supName: "深圳安克瑞线缆科技有限公司",
        spCode: "SP-1006",
        spName: "C-to-C 100W E-Marker编织快充线 1.5m",
        category: "核心主料/包材",
        supplierSkuCode: "AKR-CC100-150",
        moq: 2000,
        leadTimeDays: 9,
        taxRate: 13,
        agreedPriceTaxIncl: 8.4,
        priceExclTax: 7.43,
        prevPriceTaxIncl: 8.9,
        validFrom: "2026-02-01",
        validTo: "2027-01-31",
        effectiveStatus: "生效中",
        priceVersion: "V1.3",
        updatedAt: "2026-10-29 11:00",
        currency: "CNY",
        tierPriceNote: ">=10000条 ¥7.95",
        iqcPassRate: 98.9,
        quotaShare: 100,
      },
      {
        id: "SC-16",
        supCode: "SUP-010",
        supName: "深圳安克瑞线缆科技有限公司",
        spCode: "SP-1012",
        spName: "氮化镓折叠插脚磷铜弹片组件",
        category: "核心主料/包材",
        supplierSkuCode: "AKR-PIN-CN02",
        moq: 2000,
        leadTimeDays: 8,
        taxRate: 13,
        agreedPriceTaxIncl: 2.15,
        priceExclTax: 1.9,
        validFrom: "2026-05-01",
        validTo: "2027-01-31",
        effectiveStatus: "生效中",
        priceVersion: "V1.0（二供）",
        updatedAt: "2026-11-01 14:30",
        currency: "CNY",
        tierPriceNote: ">=10000套 ¥2.00",
        iqcPassRate: 98.7,
        quotaShare: 25,
      },
      {
        id: "SC-17",
        supCode: "SUP-011",
        supName: "昆山彩美智能包装印刷有限公司",
        spCode: "SP-1010",
        spName: "140W充电器天地盖环保牛皮纸彩盒",
        category: "核心主料/包材",
        supplierSkuCode: "CM-BOX140-E",
        moq: 2000,
        leadTimeDays: 6,
        taxRate: 9,
        agreedPriceTaxIncl: 3.6,
        priceExclTax: 3.3,
        prevPriceTaxIncl: 3.85,
        validFrom: "2026-01-01",
        validTo: "2026-12-21",
        effectiveStatus: "生效中",
        priceVersion: "V1.1",
        updatedAt: "2026-11-05 16:15",
        currency: "CNY",
        tierPriceNote: ">=10000套 ¥3.35（9%专票）",
        iqcPassRate: 98.3,
        quotaShare: 100,
      },
      {
        id: "SC-18",
        supCode: "SUP-011",
        supName: "昆山彩美智能包装印刷有限公司",
        spCode: "SP-1014",
        spName: "外贸出口五层瓦楞防震物流外箱（定制印字）",
        category: "核心主料/包材",
        supplierSkuCode: "CM-CARTON-BC5",
        moq: 1000,
        leadTimeDays: 5,
        taxRate: 9,
        agreedPriceTaxIncl: 5.8,
        priceExclTax: 5.32,
        validFrom: "2026-03-01",
        validTo: "2026-12-21",
        effectiveStatus: "生效中",
        priceVersion: "V1.0",
        updatedAt: "2026-11-08 09:30",
        currency: "CNY",
        tierPriceNote: ">=5000个 ¥5.45（9%专票）",
        iqcPassRate: 98.5,
        quotaShare: 100,
      },
      {
        id: "SC-19",
        supCode: "SUP-002",
        supName: "深圳华科氮化镓科技有限公司",
        spCode: "SP-1011",
        spName: "20000mAh 65W双向快充移动电源成品（曜石黑）",
        category: "成品",
        supplierSkuCode: "HK-PB20K-65",
        moq: 500,
        leadTimeDays: 16,
        taxRate: 13,
        agreedPriceTaxIncl: 126.0,
        priceExclTax: 111.5,
        validFrom: "2026-06-01",
        validTo: "2027-03-31",
        effectiveStatus: "生效中",
        priceVersion: "V1.0",
        updatedAt: "2026-11-08 11:45",
        currency: "CNY",
        tierPriceNote: ">=2000件 ¥122.00",
        iqcPassRate: 99.3,
        quotaShare: 100,
      },
      {
        id: "SC-20",
        supCode: "SUP-002",
        supName: "深圳华科氮化镓科技有限公司",
        spCode: "SP-1013",
        spName: "30W迷你氮化镓单口快充头（冰川白）",
        category: "成品",
        supplierSkuCode: "HK-GAN30-WH",
        moq: 500,
        leadTimeDays: 12,
        taxRate: 13,
        agreedPriceTaxIncl: 29.8,
        priceExclTax: 26.37,
        validFrom: "2026-11-10",
        validTo: "2027-03-31",
        effectiveStatus: "生效中",
        priceVersion: "V1.0",
        updatedAt: "2026-11-10 11:25",
        currency: "CNY",
        tierPriceNote: ">=5000件 ¥28.50",
        iqcPassRate: 99.5,
        quotaShare: 100,
      },
      {
        id: "SC-21",
        supCode: "SUP-005",
        supName: "顺德宏达电源配件厂",
        spCode: "SP-1002",
        spName: "100W氮化镓桌面充PCBA主板",
        category: "半成品",
        supplierSkuCode: "HD-PCBA-100",
        moq: 400,
        leadTimeDays: 14,
        taxRate: 13,
        agreedPriceTaxIncl: 48.0,
        priceExclTax: 42.48,
        validFrom: "2025-01-01",
        validTo: "2025-12-31",
        effectiveStatus: "已失效",
        priceVersion: "V1.0（历史）",
        updatedAt: "2025-12-31 18:00",
        currency: "CNY",
        iqcPassRate: 91.2,
        quotaShare: 0,
      },
    ],
    purchaseOrders: [
      {
        poNo: "PO-20260501",
        erpCgddNo: "CGDD-20260501",
        supCode: "SUP-001",
        supName: "东莞强盛精工电子有限公司",
        contractNo: "CON-2026-001",
        destType: "自营仓",
        destName: "深圳宝安自营主仓",
        businessStatus: "部分收货",
        auditStatus: "已审核",
        erpSyncStatus: "已同步CGDD",
        publishedAt: "2026-11-12 09:30",
        confirmedAt: "2026-11-12 10:12",
        hoursWaiting: 0,
        isOvertime24h: false,
        totalAmountTaxIncl: 50000,
        totalAmountExclTax: 44247.79,
        buyerDept: "电源整机采购部",
        buyerName: "林涛",
        purchaseOrg: "深圳强盛实业有限公司",
        currency: "CNY",
        taxRate: 13,
        paymentTerm: "月结30天",
        deliveryAddress: "深圳市宝安区福永街道物流园3号仓月台",
        lines: [
          {
            lineNo: 1,
            spCode: "SP-1001",
            spName: "65W氮化镓三口快充头（国标黑）",
            spec: "2C1A / PD3.0 / 65W / GaN",
            unit: "件",
            moq: 500,
            qty: 1000,
            priceTaxIncl: 50.0,
            priceExclTax: 44.25,
            amountTaxIncl: 50000,
            taxRate: 13,
            promisedDate: "2026-12-05",
            erpPushableQty: 620,
            srmInTransitAsnQty: 0,
            erpReceivedQty: 380,
            erpReturnedQty: 30,
            supplierSkuCode: "QS-GAN65-BK01",
            iqcPassRate: 99.6,
            rejectQty: 30,
            warehouseLocation: "BA-A03-02",
          },
        ],
        remark: "经典算例主单：首批实收380（缺量20回补额度），二批200零收取消释放额度，采退30不恢额度，当前剩余可发620件",
      },
      {
        poNo: "PO-20260502",
        erpCgddNo: "CGDD-20260502",
        supCode: "SUP-001",
        supName: "东莞强盛精工电子有限公司",
        contractNo: "CON-2026-001",
        destType: "直送代工厂",
        destName: "指定加工厂（华科代工逻辑仓）",
        businessStatus: "部分收货",
        auditStatus: "已审核",
        erpSyncStatus: "已同步CGDD",
        publishedAt: "2026-11-15 10:00",
        confirmedAt: "2026-11-15 11:20",
        hoursWaiting: 0,
        isOvertime24h: false,
        totalAmountTaxIncl: 100000,
        totalAmountExclTax: 88495.58,
        buyerDept: "电源整机采购部",
        buyerName: "林涛",
        purchaseOrg: "深圳强盛实业有限公司",
        currency: "CNY",
        taxRate: 13,
        paymentTerm: "月结30天（30%定金预付）",
        deliveryAddress: "深圳市宝安区石岩街道塘头工业园B3栋（华科代工仓）",
        lines: [
          {
            lineNo: 1,
            spCode: "SP-1002",
            spName: "100W氮化镓桌面充PCBA主板",
            spec: "双面沉金4层板 / 含主控IC",
            unit: "片",
            moq: 1000,
            qty: 2000,
            priceTaxIncl: 50.0,
            priceExclTax: 44.25,
            amountTaxIncl: 100000,
            taxRate: 13,
            promisedDate: "2026-12-08",
            erpPushableQty: 380,
            srmInTransitAsnQty: 0,
            erpReceivedQty: 1620,
            erpReturnedQty: 0,
            supplierSkuCode: "QS-PCBA100-A",
            iqcPassRate: 100,
            rejectQty: 0,
            warehouseLocation: "OEM-HK-01",
          },
        ],
        remark: "半成品直送华科总装代工厂，已完成1620片签收入代工逻辑仓（不碰BOM核销）",
      },
      {
        poNo: "PO-20260503",
        supCode: "SUP-001",
        supName: "东莞强盛精工电子有限公司",
        contractNo: "CON-2026-001",
        destType: "自营仓",
        destName: "深圳宝安自营主仓",
        businessStatus: "待供应商确认",
        auditStatus: "已审核",
        erpSyncStatus: "未推送",
        publishedAt: "2026-11-27 11:00",
        hoursWaiting: 27,
        isOvertime24h: true,
        totalAmountTaxIncl: 58800,
        totalAmountExclTax: 52035.4,
        buyerDept: "电源整机采购部",
        buyerName: "林涛",
        purchaseOrg: "深圳强盛实业有限公司",
        currency: "CNY",
        taxRate: 13,
        paymentTerm: "月结30天",
        deliveryAddress: "深圳市宝安区福永街道物流园3号仓月台",
        lines: [
          {
            lineNo: 1,
            spCode: "SP-1005",
            spName: "140W PD3.1多口桌面充电器",
            spec: "3C1A / 140W / 附1.5m编织线",
            unit: "件",
            moq: 300,
            qty: 600,
            priceTaxIncl: 98.0,
            priceExclTax: 86.73,
            amountTaxIncl: 58800,
            taxRate: 13,
            promisedDate: "2026-12-18",
            erpPushableQty: 600,
            srmInTransitAsnQty: 0,
            erpReceivedQty: 0,
            erpReturnedQty: 0,
            supplierSkuCode: "QS-PD140-PRO",
          },
        ],
        remark: "亚马逊欧洲站春节备货首单，已发布超24小时未确认（严禁默认同意）",
      },
      {
        poNo: "PO-20260504",
        supCode: "SUP-002",
        supName: "深圳华科氮化镓科技有限公司",
        contractNo: "CON-2026-002",
        destType: "三方仓",
        destName: "东莞菜鸟三方电商仓",
        businessStatus: "待供应商确认",
        auditStatus: "已审核",
        erpSyncStatus: "未推送",
        publishedAt: "2026-11-28 11:30",
        hoursWaiting: 3,
        isOvertime24h: false,
        totalAmountTaxIncl: 25750,
        totalAmountExclTax: 22787.61,
        buyerDept: "电源整机采购部",
        buyerName: "林涛",
        purchaseOrg: "深圳强盛实业有限公司",
        currency: "CNY",
        taxRate: 13,
        paymentTerm: "月结45天",
        deliveryAddress: "东莞市麻涌镇菜鸟华南电商集散仓7号库",
        lines: [
          {
            lineNo: 1,
            spCode: "SP-1001",
            spName: "65W氮化镓三口快充头（国标黑）",
            spec: "2C1A / PD3.0 / 65W / GaN",
            unit: "件",
            moq: 300,
            qty: 500,
            priceTaxIncl: 51.5,
            priceExclTax: 45.58,
            amountTaxIncl: 25750,
            taxRate: 13,
            promisedDate: "2026-12-12",
            erpPushableQty: 500,
            srmInTransitAsnQty: 0,
            erpReceivedQty: 0,
            erpReturnedQty: 0,
            supplierSkuCode: "HK-65W-B",
          },
        ],
        remark: "二供补货测试单（验证SUP-001与SUP-002严格隔离互不可见）",
      },
      {
        poNo: "PO-20260505",
        erpCgddNo: "CGDD-20260505",
        supCode: "SUP-003",
        supName: "惠州新能源电芯制造有限公司",
        contractNo: "CON-2026-003",
        destType: "三方仓",
        destName: "东莞菜鸟三方电商仓",
        businessStatus: "交期协商中",
        auditStatus: "已审核",
        erpSyncStatus: "未推送",
        publishedAt: "2026-11-26 16:00",
        hoursWaiting: 46,
        isOvertime24h: true,
        totalAmountTaxIncl: 44400,
        totalAmountExclTax: 39292.04,
        buyerDept: "核心主料采购组",
        buyerName: "陈思宇",
        purchaseOrg: "深圳强盛实业有限公司",
        currency: "CNY",
        taxRate: 13,
        paymentTerm: "月结30天（20%预付）",
        deliveryAddress: "东莞市麻涌镇菜鸟华南电商集散仓7号库",
        lines: [
          {
            lineNo: 1,
            spCode: "SP-1003",
            spName: "21700高倍率锂电芯 5000mAh",
            spec: "3.7V / 18.5Wh / A品电芯",
            unit: "颗",
            moq: 2000,
            qty: 3000,
            priceTaxIncl: 14.8,
            priceExclTax: 13.1,
            amountTaxIncl: 44400,
            taxRate: 13,
            promisedDate: "2026-12-15",
            erpPushableQty: 3000,
            srmInTransitAsnQty: 0,
            erpReceivedQty: 0,
            erpReturnedQty: 0,
            supplierSkuCode: "HZ-21700-50H",
          },
        ],
        remark: "供应商在H5提交交期延后3天建议，待采购审核接受方生效",
      },
      {
        poNo: "PO-20260506",
        erpCgddNo: "CGDD-20260506",
        supCode: "SUP-005",
        supName: "顺德宏达电源配件厂",
        contractNo: "CON-2025-009",
        destType: "自营仓",
        destName: "深圳宝安自营主仓",
        businessStatus: "已确认履约中",
        auditStatus: "已审核",
        erpSyncStatus: "已同步CGDD",
        publishedAt: "2026-11-10 14:00",
        confirmedAt: "2026-11-10 15:30",
        hoursWaiting: 0,
        isOvertime24h: false,
        totalAmountTaxIncl: 19200,
        totalAmountExclTax: 16991.15,
        buyerDept: "电源整机采购部",
        buyerName: "林涛",
        purchaseOrg: "深圳强盛实业有限公司",
        currency: "CNY",
        taxRate: 13,
        paymentTerm: "月结30天",
        deliveryAddress: "深圳市宝安区福永街道物流园3号仓月台",
        lines: [
          {
            lineNo: 1,
            spCode: "SP-1002",
            spName: "100W氮化镓桌面充PCBA主板",
            spec: "双面沉金4层板 / 含主控IC",
            unit: "片",
            moq: 400,
            qty: 400,
            priceTaxIncl: 48.0,
            priceExclTax: 42.48,
            amountTaxIncl: 19200,
            taxRate: 13,
            promisedDate: "2026-12-02",
            erpPushableQty: 400,
            srmInTransitAsnQty: 200,
            erpReceivedQty: 0,
            erpReturnedQty: 0,
            supplierSkuCode: "HD-PCBA-100",
          },
        ],
        remark: "验证“暂停合作断新不断在途”：历史在途PO仍可发ASN与约月台",
      },
      {
        poNo: "PO-20260507",
        supCode: "SUP-006",
        supName: "中山智联精密线材有限公司",
        contractNo: "CON-2026-005",
        destType: "自营仓",
        destName: "深圳宝安自营主仓",
        businessStatus: "待供应商确认",
        auditStatus: "已审核",
        erpSyncStatus: "未推送",
        publishedAt: "2026-11-27 08:30",
        hoursWaiting: 30,
        isOvertime24h: true,
        totalAmountTaxIncl: 4840,
        totalAmountExclTax: 4283.19,
        buyerDept: "包材辅料采购组",
        buyerName: "周悦",
        purchaseOrg: "深圳强盛实业有限公司",
        currency: "CNY",
        taxRate: 13,
        paymentTerm: "月结30天",
        deliveryAddress: "深圳市宝安区福永街道物流园3号仓月台",
        lines: [
          {
            lineNo: 1,
            spCode: "SP-1004",
            spName: "65W快充抽屉式彩盒包装",
            spec: "350g白卡覆哑膜 / UV烫银",
            unit: "套",
            moq: 2000,
            qty: 2000,
            priceTaxIncl: 2.42,
            priceExclTax: 2.14,
            amountTaxIncl: 4840,
            taxRate: 13,
            promisedDate: "2026-12-06",
            erpPushableQty: 2000,
            srmInTransitAsnQty: 0,
            erpReceivedQty: 0,
            erpReturnedQty: 0,
            supplierSkuCode: "ZL-PACK-65",
          },
        ],
        remark: "未开通门户供应商，可由采购在代录中心规范代录确认与发运",
      },
      {
        poNo: "PO-20260508",
        erpCgddNo: "CGDD-20260508",
        supCode: "SUP-007",
        supName: "苏州立讯精密结构件股份有限公司",
        contractNo: "CON-2026-006",
        destType: "自营仓",
        destName: "深圳宝安自营主仓",
        businessStatus: "部分收货",
        auditStatus: "已审核",
        erpSyncStatus: "已同步CGDD",
        publishedAt: "2026-11-08 09:00",
        confirmedAt: "2026-11-08 10:15",
        hoursWaiting: 0,
        isOvertime24h: false,
        totalAmountTaxIncl: 82000,
        totalAmountExclTax: 72566.37,
        buyerDept: "结构件采购部",
        buyerName: "陈思宇",
        purchaseOrg: "深圳强盛实业有限公司",
        currency: "CNY",
        taxRate: 13,
        paymentTerm: "月结60天",
        deliveryAddress: "深圳市宝安区福永街道物流园3号仓月台",
        lines: [
          {
            lineNo: 1,
            spCode: "SP-1007",
            spName: "65W氮化镓超声焊接防火PC外壳套件",
            spec: "PC94-V0 / 哑光黑 / 上下盖含面盖",
            unit: "套",
            moq: 2000,
            qty: 5000,
            priceTaxIncl: 6.8,
            priceExclTax: 6.02,
            amountTaxIncl: 34000,
            taxRate: 13,
            promisedDate: "2026-11-28",
            erpPushableQty: 2000,
            srmInTransitAsnQty: 0,
            erpReceivedQty: 3000,
            erpReturnedQty: 100,
            supplierSkuCode: "LX-PC65-HS01",
            iqcPassRate: 96.7,
            rejectQty: 100,
            warehouseLocation: "BA-B02-04",
          },
          {
            lineNo: 2,
            spCode: "SP-1008",
            spName: "140W桌面充铝合金CNC散热中框",
            spec: "6063铝合金 / 喷砂阳极深空灰",
            unit: "件",
            moq: 1000,
            qty: 2000,
            priceTaxIncl: 18.5,
            priceExclTax: 16.37,
            amountTaxIncl: 37000,
            taxRate: 13,
            promisedDate: "2026-12-03",
            erpPushableQty: 800,
            srmInTransitAsnQty: 0,
            erpReceivedQty: 1200,
            erpReturnedQty: 0,
            supplierSkuCode: "LX-AL140-FR02",
            iqcPassRate: 100,
            rejectQty: 0,
            warehouseLocation: "BA-B05-01",
          },
          {
            lineNo: 3,
            spCode: "SP-1012",
            spName: "氮化镓折叠插脚磷铜弹片组件",
            spec: "C5191磷铜镀镍 / 国标/美规兼容",
            unit: "套",
            moq: 3000,
            qty: 5000,
            priceTaxIncl: 2.2,
            priceExclTax: 1.95,
            amountTaxIncl: 11000,
            taxRate: 13,
            promisedDate: "2026-12-05",
            erpPushableQty: 5000,
            srmInTransitAsnQty: 0,
            erpReceivedQty: 0,
            erpReturnedQty: 0,
            supplierSkuCode: "LX-CU-PIN09",
          },
        ],
        remark: "多行结构件齐套采购单：第1、2行已分批实收入库，第3行磷铜弹片待发运",
      },
      {
        poNo: "PO-20260509",
        erpCgddNo: "CGDD-20260509",
        supCode: "SUP-010",
        supName: "深圳安克瑞线缆科技有限公司",
        contractNo: "CON-2026-009",
        destType: "自营仓",
        destName: "深圳宝安自营主仓",
        businessStatus: "全部收货",
        auditStatus: "已审核",
        erpSyncStatus: "已同步CGDD",
        publishedAt: "2026-11-04 10:00",
        confirmedAt: "2026-11-04 10:45",
        hoursWaiting: 0,
        isOvertime24h: false,
        totalAmountTaxIncl: 40050,
        totalAmountExclTax: 35442.48,
        buyerDept: "核心主料采购组",
        buyerName: "林涛",
        purchaseOrg: "深圳强盛实业有限公司",
        currency: "CNY",
        taxRate: 13,
        paymentTerm: "月结30天",
        deliveryAddress: "深圳市宝安区福永街道物流园3号仓月台",
        lines: [
          {
            lineNo: 1,
            spCode: "SP-1006",
            spName: "C-to-C 100W E-Marker编织快充线 1.5m",
            spec: "5A 100W / 尼龙双色编织 / 铝壳",
            unit: "条",
            moq: 2000,
            qty: 4000,
            priceTaxIncl: 8.4,
            priceExclTax: 7.43,
            amountTaxIncl: 33600,
            taxRate: 13,
            promisedDate: "2026-11-18",
            erpPushableQty: 0,
            srmInTransitAsnQty: 0,
            erpReceivedQty: 4000,
            erpReturnedQty: 0,
            supplierSkuCode: "AKR-CC100-150",
            iqcPassRate: 99.8,
            rejectQty: 0,
            warehouseLocation: "BA-C01-08",
          },
          {
            lineNo: 2,
            spCode: "SP-1012",
            spName: "氮化镓折叠插脚磷铜弹片组件",
            spec: "C5191磷铜镀镍 / 国标/美规兼容",
            unit: "套",
            moq: 2000,
            qty: 3000,
            priceTaxIncl: 2.15,
            priceExclTax: 1.9,
            amountTaxIncl: 6450,
            taxRate: 13,
            promisedDate: "2026-11-18",
            erpPushableQty: 0,
            srmInTransitAsnQty: 0,
            erpReceivedQty: 3000,
            erpReturnedQty: 0,
            supplierSkuCode: "AKR-PIN-CN02",
            iqcPassRate: 99.5,
            rejectQty: 0,
            warehouseLocation: "BA-C02-01",
          },
        ],
        remark: "两行全额签收入库，已纳入 REC-20260503 对账开票",
      },
      {
        poNo: "PO-20260510",
        erpCgddNo: "CGDD-20260510",
        supCode: "SUP-009",
        supName: "无锡华润微电子封装有限公司",
        contractNo: "CON-2026-008",
        destType: "直送代工厂",
        destName: "指定加工厂（强盛SMT贴片代工仓）",
        businessStatus: "已确认履约中",
        auditStatus: "已审核",
        erpSyncStatus: "已同步CGDD",
        publishedAt: "2026-11-19 13:20",
        confirmedAt: "2026-11-19 14:10",
        hoursWaiting: 0,
        isOvertime24h: false,
        totalAmountTaxIncl: 116700,
        totalAmountExclTax: 103274.34,
        buyerDept: "核心主料采购组",
        buyerName: "陈思宇",
        purchaseOrg: "深圳强盛实业有限公司",
        currency: "CNY",
        taxRate: 13,
        paymentTerm: "月结45天（15%预付）",
        deliveryAddress: "东莞市长安镇振安东路88号强盛SMT车间直发仓",
        lines: [
          {
            lineNo: 1,
            spCode: "SP-1009",
            spName: "65W主控GaN功率集成芯片组",
            spec: "DFN8×8封装 / 内置650V GaN FET",
            unit: "颗",
            moq: 2000,
            qty: 6000,
            priceTaxIncl: 11.2,
            priceExclTax: 9.91,
            amountTaxIncl: 67200,
            taxRate: 13,
            promisedDate: "2026-12-10",
            erpPushableQty: 4000,
            srmInTransitAsnQty: 2000,
            erpReceivedQty: 0,
            erpReturnedQty: 0,
            supplierSkuCode: "CRMICRO-GAN65",
          },
          {
            lineNo: 2,
            spCode: "SP-1002",
            spName: "100W氮化镓桌面充PCBA主板",
            spec: "双面沉金4层板 / 含主控IC",
            unit: "片",
            moq: 1000,
            qty: 1000,
            priceTaxIncl: 49.5,
            priceExclTax: 43.81,
            amountTaxIncl: 49500,
            taxRate: 13,
            promisedDate: "2026-12-14",
            erpPushableQty: 1000,
            srmInTransitAsnQty: 0,
            erpReceivedQty: 0,
            erpReturnedQty: 0,
            supplierSkuCode: "CRMICRO-PCBA100",
          },
        ],
        remark: "首批2000颗主控芯片已生成ASN直送贴片代工仓在途",
      },
      {
        poNo: "PO-20260511",
        erpCgddNo: "CGDD-20260511",
        supCode: "SUP-011",
        supName: "昆山彩美智能包装印刷有限公司",
        contractNo: "CON-2026-010",
        destType: "三方仓",
        destName: "苏州昆山华东备货三方仓",
        businessStatus: "部分收货",
        auditStatus: "已审核",
        erpSyncStatus: "已同步CGDD",
        publishedAt: "2026-11-11 10:15",
        confirmedAt: "2026-11-11 11:05",
        hoursWaiting: 0,
        isOvertime24h: false,
        totalAmountTaxIncl: 30300,
        totalAmountExclTax: 27798.17,
        buyerDept: "包材辅料采购组",
        buyerName: "周悦",
        purchaseOrg: "深圳强盛实业有限公司",
        currency: "CNY",
        taxRate: 9,
        paymentTerm: "月结30天",
        deliveryAddress: "江苏省苏州市昆山市花桥物流大道98号三方仓2号库",
        lines: [
          {
            lineNo: 1,
            spCode: "SP-1010",
            spName: "140W充电器天地盖环保牛皮纸彩盒",
            spec: "400g黑卡裱灰板 / 内含EVA环保托",
            unit: "套",
            moq: 2000,
            qty: 6000,
            priceTaxIncl: 3.6,
            priceExclTax: 3.3,
            amountTaxIncl: 21600,
            taxRate: 9,
            promisedDate: "2026-11-26",
            erpPushableQty: 2000,
            srmInTransitAsnQty: 0,
            erpReceivedQty: 4000,
            erpReturnedQty: 0,
            supplierSkuCode: "CM-BOX140-E",
            iqcPassRate: 98.5,
            rejectQty: 0,
            warehouseLocation: "KS-D02-01",
          },
          {
            lineNo: 2,
            spCode: "SP-1014",
            spName: "外贸出口五层瓦楞防震物流外箱（定制印字）",
            spec: "BC坑加强芯 / 520×380×310mm",
            unit: "个",
            moq: 1000,
            qty: 1500,
            priceTaxIncl: 5.8,
            priceExclTax: 5.32,
            amountTaxIncl: 8700,
            taxRate: 9,
            promisedDate: "2026-11-26",
            erpPushableQty: 0,
            srmInTransitAsnQty: 0,
            erpReceivedQty: 1500,
            erpReturnedQty: 0,
            supplierSkuCode: "CM-CARTON-BC5",
            iqcPassRate: 99.0,
            rejectQty: 0,
            warehouseLocation: "KS-D04-03",
          },
        ],
        remark: "9%增值税率包材订单，华东三方仓分批收货中",
      },
      {
        poNo: "PO-20260512",
        erpCgddNo: "CGDD-20260512",
        supCode: "SUP-002",
        supName: "深圳华科氮化镓科技有限公司",
        contractNo: "CON-2026-002",
        destType: "自营仓",
        destName: "深圳宝安自营主仓",
        businessStatus: "全部收货",
        auditStatus: "已审核",
        erpSyncStatus: "已同步CGDD",
        publishedAt: "2026-11-02 09:00",
        confirmedAt: "2026-11-02 09:45",
        hoursWaiting: 0,
        isOvertime24h: false,
        totalAmountTaxIncl: 145500,
        totalAmountExclTax: 128761.06,
        buyerDept: "电源整机采购部",
        buyerName: "林涛",
        purchaseOrg: "深圳强盛实业有限公司",
        currency: "CNY",
        taxRate: 13,
        paymentTerm: "月结45天",
        deliveryAddress: "深圳市宝安区福永街道物流园3号仓月台",
        lines: [
          {
            lineNo: 1,
            spCode: "SP-1011",
            spName: "20000mAh 65W双向快充移动电源成品（曜石黑）",
            spec: "2C1A / 数显屏 / 21700×4电芯",
            unit: "件",
            moq: 500,
            qty: 800,
            priceTaxIncl: 126.0,
            priceExclTax: 111.5,
            amountTaxIncl: 100800,
            taxRate: 13,
            promisedDate: "2026-11-18",
            erpPushableQty: 0,
            srmInTransitAsnQty: 0,
            erpReceivedQty: 800,
            erpReturnedQty: 0,
            supplierSkuCode: "HK-PB20K-65",
            iqcPassRate: 99.4,
            rejectQty: 0,
            warehouseLocation: "BA-A01-06",
          },
          {
            lineNo: 2,
            spCode: "SP-1013",
            spName: "30W迷你氮化镓单口快充头（冰川白）",
            spec: "1C / PD3.0 / PPS / 30×30×32mm",
            unit: "件",
            moq: 500,
            qty: 1500,
            priceTaxIncl: 29.8,
            priceExclTax: 26.37,
            amountTaxIncl: 44700,
            taxRate: 13,
            promisedDate: "2026-11-18",
            erpPushableQty: 0,
            srmInTransitAsnQty: 0,
            erpReceivedQty: 1500,
            erpReturnedQty: 50,
            supplierSkuCode: "HK-GAN30-WH",
            iqcPassRate: 96.7,
            rejectQty: 50,
            warehouseLocation: "BA-A02-09",
          },
        ],
        remark: "双十一备货整机单，已完成入库并对账结清（含50件激光印字不良采退）",
      },
      {
        poNo: "PO-20260513",
        erpCgddNo: "CGDD-20260513",
        supCode: "SUP-008",
        supName: "宁波奥克斯精密注塑有限公司",
        contractNo: "CON-2026-007",
        destType: "自营仓",
        destName: "深圳宝安自营主仓",
        businessStatus: "交期协商中",
        auditStatus: "已审核",
        erpSyncStatus: "未推送",
        publishedAt: "2026-11-26 14:20",
        hoursWaiting: 48,
        isOvertime24h: true,
        totalAmountTaxIncl: 35300,
        totalAmountExclTax: 31238.94,
        buyerDept: "结构件采购部",
        buyerName: "周悦",
        purchaseOrg: "深圳强盛实业有限公司",
        currency: "CNY",
        taxRate: 13,
        paymentTerm: "月结45天",
        deliveryAddress: "深圳市宝安区福永街道物流园3号仓月台",
        lines: [
          {
            lineNo: 1,
            spCode: "SP-1007",
            spName: "65W氮化镓超声焊接防火PC外壳套件",
            spec: "PC94-V0 / 哑光黑 / 上下盖含面盖",
            unit: "套",
            moq: 2000,
            qty: 4000,
            priceTaxIncl: 7.1,
            priceExclTax: 6.28,
            amountTaxIncl: 28400,
            taxRate: 13,
            promisedDate: "2026-12-10",
            erpPushableQty: 4000,
            srmInTransitAsnQty: 0,
            erpReceivedQty: 0,
            erpReturnedQty: 0,
            supplierSkuCode: "AUX-PC65-B",
          },
          {
            lineNo: 2,
            spCode: "SP-1012",
            spName: "氮化镓折叠插脚磷铜弹片组件",
            spec: "C5191磷铜镀镍 / 国标/美规兼容",
            unit: "套",
            moq: 2000,
            qty: 3000,
            priceTaxIncl: 2.3,
            priceExclTax: 2.04,
            amountTaxIncl: 6900,
            taxRate: 13,
            promisedDate: "2026-12-10",
            erpPushableQty: 3000,
            srmInTransitAsnQty: 0,
            erpReceivedQty: 0,
            erpReturnedQty: 0,
            supplierSkuCode: "AUX-CU-PIN",
          },
        ],
        remark: "华东注塑厂因模具保养申请第1行顺延2天，待采购裁决",
      },
      {
        poNo: "PO-20260514",
        erpCgddNo: "CGDD-20260514",
        supCode: "SUP-004",
        supName: "东莞创艺精密包材有限公司",
        contractNo: "CON-2026-004",
        destType: "自营仓",
        destName: "深圳宝安自营主仓",
        businessStatus: "已关闭",
        auditStatus: "已审核",
        erpSyncStatus: "已同步CGDD",
        publishedAt: "2026-10-12 09:00",
        confirmedAt: "2026-10-12 10:20",
        hoursWaiting: 0,
        isOvertime24h: false,
        closedLocked: true,
        totalAmountTaxIncl: 11750,
        totalAmountExclTax: 10398.23,
        buyerDept: "包材辅料采购组",
        buyerName: "周悦",
        purchaseOrg: "深圳强盛实业有限公司",
        currency: "CNY",
        taxRate: 13,
        paymentTerm: "月结30天",
        deliveryAddress: "深圳市宝安区福永街道物流园3号仓月台",
        lines: [
          {
            lineNo: 1,
            spCode: "SP-1004",
            spName: "65W快充抽屉式彩盒包装",
            spec: "350g白卡覆哑膜 / UV烫银",
            unit: "套",
            moq: 3000,
            qty: 5000,
            priceTaxIncl: 2.35,
            priceExclTax: 2.08,
            amountTaxIncl: 11750,
            taxRate: 13,
            promisedDate: "2026-10-25",
            erpPushableQty: 0,
            srmInTransitAsnQty: 0,
            erpReceivedQty: 3500,
            erpReturnedQty: 200,
            supplierSkuCode: "CY-BOX65-02",
            iqcPassRate: 94.3,
            rejectQty: 200,
            warehouseLocation: "BA-D01-02",
          },
        ],
        remark: "实收3500套后剩余1500套因版本切换已执行未发余额关单（不可反关闭）",
      },
    ],
    deliverySuggestions: [
      {
        id: "SUG-1",
        poNo: "PO-20260505",
        lineNo: 1,
        supCode: "SUP-003",
        supName: "惠州新能源电芯制造有限公司",
        spCode: "SP-1003",
        spName: "21700高倍率锂电芯 5000mAh",
        originalDate: "2026-12-15",
        suggestedDate: "2026-12-18",
        reason: "正极材料排产顺延3天，可保证一次性齐套交货",
        channel: "独立H5",
        status: "待采购裁决",
        createdAt: "2026-11-27 18:10",
        qty: 3000,
        buyerOwner: "陈思宇",
        impactNote: "影响移动电源组装线12月19日排产，可调配安全库存缓冲",
      },
      {
        id: "SUG-2",
        poNo: "PO-20260513",
        lineNo: 1,
        supCode: "SUP-008",
        supName: "宁波奥克斯精密注塑有限公司",
        spCode: "SP-1007",
        spName: "65W氮化镓超声焊接防火PC外壳套件",
        originalDate: "2026-12-10",
        suggestedDate: "2026-12-12",
        reason: "注塑机台例行模具型腔抛光保养，预计延后2天出货",
        channel: "PC门户",
        status: "待采购裁决",
        createdAt: "2026-11-27 14:40",
        qty: 4000,
        buyerOwner: "周悦",
        impactNote: "宝安主仓当前结存2,400套，延后2天不影响整机装配",
      },
      {
        id: "SUG-3",
        poNo: "PO-20260508",
        lineNo: 2,
        supCode: "SUP-007",
        supName: "苏州立讯精密结构件股份有限公司",
        spCode: "SP-1008",
        spName: "140W桌面充铝合金CNC散热中框",
        originalDate: "2026-12-01",
        suggestedDate: "2026-12-03",
        reason: "新增阳极氧化二次全检工序，申请延后2天保证良率",
        channel: "PC门户",
        status: "已接受更新",
        createdAt: "2026-11-20 09:30",
        qty: 2000,
        buyerOwner: "陈思宇",
        impactNote: "已同意延后至12-03，并同步更新ERP预计交期",
      },
      {
        id: "SUG-4",
        poNo: "PO-20260501",
        lineNo: 1,
        supCode: "SUP-001",
        supName: "东莞强盛精工电子有限公司",
        spCode: "SP-1001",
        spName: "65W氮化镓三口快充头（国标黑）",
        originalDate: "2026-12-05",
        suggestedDate: "2026-12-12",
        reason: "贴片线排单紧张申请延后7天",
        channel: "独立H5",
        status: "已驳回",
        createdAt: "2026-11-13 11:05",
        qty: 1000,
        buyerOwner: "林涛",
        impactNote: "海外FBA空运截关在即，已驳回延后申请并要求分批先交380件",
      },
    ],
    asns: [
      {
        asnNo: "ASN-20260501",
        poNo: "PO-20260501",
        erpCgshtzNo: "CGSHTZ-20260501",
        supCode: "SUP-001",
        supName: "东莞强盛精工电子有限公司",
        destType: "自营仓",
        destName: "深圳宝安自营主仓",
        spCode: "SP-1001",
        spName: "65W氮化镓三口快充头（国标黑）",
        lineNo: 1,
        shipQty: 400,
        batchNo: "B260501",
        carrierInfo: "顺丰快运 SF14892031 · 粤S·88K12",
        asnStatus: "部分实收",
        erpSyncStatus: "已生成CGSHTZ",
        erpReceivedQty: 380,
        erpGoodQty: 380,
        erpDefectQty: 0,
        wmsBatchNo: "WMS-BA-260516-01",
        createdAt: "2026-11-16 09:20",
        trackingCompany: "顺丰快运",
        trackingNo: "SF14892031",
        vehiclePlate: "粤S·88K12",
        driverName: "陈志强",
        driverPhone: "13800138999",
        cartonCount: 4,
        iqcSampleQty: 50,
        iqcPassQty: 50,
        rejectQty: 0,
        iqcPassRate: 100,
        warehouseLocation: "BA-A03-02",
        estimatedArrival: "2026-11-16 14:30",
      },
      {
        asnNo: "ASN-20260502",
        poNo: "PO-20260501",
        erpCgshtzNo: "CGSHTZ-20260502",
        supCode: "SUP-001",
        supName: "东莞强盛精工电子有限公司",
        destType: "自营仓",
        destName: "深圳宝安自营主仓",
        spCode: "SP-1001",
        spName: "65W氮化镓三口快充头（国标黑）",
        lineNo: 1,
        shipQty: 200,
        batchNo: "B260502",
        carrierInfo: "厂车自送 · 车辆临时取消发运",
        asnStatus: "零收取消",
        erpSyncStatus: "已生成CGSHTZ",
        erpReceivedQty: 0,
        erpGoodQty: 0,
        erpDefectQty: 0,
        createdAt: "2026-11-18 14:05",
        trackingCompany: "厂车自送",
        vehiclePlate: "粤S·12A09",
        driverName: "梁伟",
        driverPhone: "13800138777",
        cartonCount: 2,
      },
      {
        asnNo: "ASN-20260503",
        poNo: "PO-20260502",
        erpCgshtzNo: "CGSHTZ-20260503",
        supCode: "SUP-001",
        supName: "东莞强盛精工电子有限公司",
        destType: "直送代工厂",
        destName: "指定加工厂（华科代工逻辑仓）",
        spCode: "SP-1002",
        spName: "100W氮化镓桌面充PCBA主板",
        lineNo: 1,
        shipQty: 1620,
        batchNo: "B260503",
        carrierInfo: "货拉拉专车 · 司机张师傅 135****9901",
        asnStatus: "全额实收",
        erpSyncStatus: "已生成CGSHTZ",
        erpReceivedQty: 1620,
        erpGoodQty: 1620,
        erpDefectQty: 0,
        wmsBatchNo: "OEM-HK-260520",
        createdAt: "2026-11-20 11:00",
        trackingCompany: "货拉拉专车",
        trackingNo: "HLL-261120-08",
        vehiclePlate: "粤B·77M31",
        driverName: "张师傅",
        driverPhone: "13510889901",
        cartonCount: 17,
        iqcSampleQty: 80,
        iqcPassQty: 80,
        rejectQty: 0,
        iqcPassRate: 100,
        warehouseLocation: "OEM-HK-01",
        estimatedArrival: "2026-11-20 16:00",
      },
      {
        asnNo: "ASN-20260504",
        poNo: "PO-20260506",
        supCode: "SUP-005",
        supName: "顺德宏达电源配件厂",
        destType: "自营仓",
        destName: "深圳宝安自营主仓",
        spCode: "SP-1002",
        spName: "100W氮化镓桌面充PCBA主板",
        lineNo: 1,
        shipQty: 200,
        batchNo: "B260504",
        carrierInfo: "跨越速运 KY882019 · 粤X·512A9",
        asnStatus: "草稿",
        erpSyncStatus: "未推送",
        erpReceivedQty: 0,
        erpGoodQty: 0,
        erpDefectQty: 0,
        createdAt: "2026-11-28 10:15",
        trackingCompany: "跨越速运",
        trackingNo: "KY882019",
        vehiclePlate: "粤X·512A9",
        driverName: "黄志强",
        driverPhone: "13544559000",
        cartonCount: 2,
        estimatedArrival: "2026-11-29 10:30",
      },
      {
        asnNo: "ASN-20260505",
        poNo: "PO-20260508",
        erpCgshtzNo: "CGSHTZ-20260505",
        supCode: "SUP-007",
        supName: "苏州立讯精密结构件股份有限公司",
        destType: "自营仓",
        destName: "深圳宝安自营主仓",
        spCode: "SP-1007",
        spName: "65W氮化镓超声焊接防火PC外壳套件",
        lineNo: 1,
        shipQty: 3000,
        batchNo: "B260505-KS",
        carrierInfo: "德邦重货快运 DB90128411 · 苏E·92H18",
        asnStatus: "全额实收",
        erpSyncStatus: "已生成CGSHTZ",
        erpReceivedQty: 3000,
        erpGoodQty: 2900,
        erpDefectQty: 100,
        wmsBatchNo: "WMS-BA-260521-03",
        createdAt: "2026-11-19 08:40",
        trackingCompany: "德邦物流",
        trackingNo: "DB90128411",
        vehiclePlate: "苏E·92H18",
        driverName: "周海涛",
        driverPhone: "13962661122",
        cartonCount: 6,
        iqcSampleQty: 125,
        iqcPassQty: 121,
        rejectQty: 100,
        iqcPassRate: 96.8,
        warehouseLocation: "BA-B02-04",
        estimatedArrival: "2026-11-21 15:00",
      },
      {
        asnNo: "ASN-20260506",
        poNo: "PO-20260508",
        erpCgshtzNo: "CGSHTZ-20260506",
        supCode: "SUP-007",
        supName: "苏州立讯精密结构件股份有限公司",
        destType: "自营仓",
        destName: "深圳宝安自营主仓",
        spCode: "SP-1008",
        spName: "140W桌面充铝合金CNC散热中框",
        lineNo: 2,
        shipQty: 1200,
        batchNo: "B260506-KS",
        carrierInfo: "跨越速运 KY9910421 · 苏E·35K71",
        asnStatus: "全额实收",
        erpSyncStatus: "已生成CGSHTZ",
        erpReceivedQty: 1200,
        erpGoodQty: 1200,
        erpDefectQty: 0,
        wmsBatchNo: "WMS-BA-260524-01",
        createdAt: "2026-11-22 10:10",
        trackingCompany: "跨越速运",
        trackingNo: "KY9910421",
        vehiclePlate: "苏E·35K71",
        driverName: "宋志敏",
        driverPhone: "13812679933",
        cartonCount: 8,
        iqcSampleQty: 80,
        iqcPassQty: 80,
        rejectQty: 0,
        iqcPassRate: 100,
        warehouseLocation: "BA-B05-01",
        estimatedArrival: "2026-11-24 11:00",
      },
      {
        asnNo: "ASN-20260507",
        poNo: "PO-20260509",
        erpCgshtzNo: "CGSHTZ-20260507",
        supCode: "SUP-010",
        supName: "深圳安克瑞线缆科技有限公司",
        destType: "自营仓",
        destName: "深圳宝安自营主仓",
        spCode: "SP-1006",
        spName: "C-to-C 100W E-Marker编织快充线 1.5m",
        lineNo: 1,
        shipQty: 4000,
        batchNo: "B260507-SZ",
        carrierInfo: "顺丰陆运 SF66291042 · 粤B·29T66",
        asnStatus: "全额实收",
        erpSyncStatus: "已生成CGSHTZ",
        erpReceivedQty: 4000,
        erpGoodQty: 4000,
        erpDefectQty: 0,
        wmsBatchNo: "WMS-BA-260517-05",
        createdAt: "2026-11-17 09:00",
        trackingCompany: "顺丰快运",
        trackingNo: "SF66291042",
        vehiclePlate: "粤B·29T66",
        driverName: "王军",
        driverPhone: "13728669988",
        cartonCount: 20,
        iqcSampleQty: 125,
        iqcPassQty: 125,
        rejectQty: 0,
        iqcPassRate: 100,
        warehouseLocation: "BA-C01-08",
        estimatedArrival: "2026-11-17 15:30",
      },
      {
        asnNo: "ASN-20260508",
        poNo: "PO-20260510",
        erpCgshtzNo: "CGSHTZ-20260508",
        supCode: "SUP-009",
        supName: "无锡华润微电子封装有限公司",
        destType: "直送代工厂",
        destName: "指定加工厂（强盛SMT贴片代工仓）",
        spCode: "SP-1009",
        spName: "65W主控GaN功率集成芯片组",
        lineNo: 1,
        shipQty: 2000,
        batchNo: "B260508-WX",
        carrierInfo: "顺丰航空件 SF77102918 · 温控防潮箱",
        asnStatus: "已推ERP转通知",
        erpSyncStatus: "已生成CGSHTZ",
        erpReceivedQty: 0,
        erpGoodQty: 0,
        erpDefectQty: 0,
        createdAt: "2026-11-27 16:30",
        trackingCompany: "顺丰快运",
        trackingNo: "SF77102918",
        vehiclePlate: "苏B·81P20",
        driverName: "赵磊",
        driverPhone: "13961789922",
        cartonCount: 1,
        estimatedArrival: "2026-11-29 14:00",
      },
      {
        asnNo: "ASN-20260509",
        poNo: "PO-20260511",
        erpCgshtzNo: "CGSHTZ-20260509",
        supCode: "SUP-011",
        supName: "昆山彩美智能包装印刷有限公司",
        destType: "三方仓",
        destName: "苏州昆山华东备货三方仓",
        spCode: "SP-1010",
        spName: "140W充电器天地盖环保牛皮纸彩盒",
        lineNo: 1,
        shipQty: 4000,
        batchNo: "B260509-CM",
        carrierInfo: "专车直达 · 苏E·50M88",
        asnStatus: "全额实收",
        erpSyncStatus: "已生成CGSHTZ",
        erpReceivedQty: 4000,
        erpGoodQty: 4000,
        erpDefectQty: 0,
        wmsBatchNo: "WMS-KS-260523-02",
        createdAt: "2026-11-23 09:40",
        trackingCompany: "昆山专车物流",
        trackingNo: "KS-261123-02",
        vehiclePlate: "苏E·50M88",
        driverName: "朱建军",
        driverPhone: "13812648811",
        cartonCount: 20,
        iqcSampleQty: 80,
        iqcPassQty: 79,
        rejectQty: 0,
        iqcPassRate: 98.8,
        warehouseLocation: "KS-D02-01",
        estimatedArrival: "2026-11-23 13:30",
      },
      {
        asnNo: "ASN-20260510",
        poNo: "PO-20260512",
        erpCgshtzNo: "CGSHTZ-20260510",
        supCode: "SUP-002",
        supName: "深圳华科氮化镓科技有限公司",
        destType: "自营仓",
        destName: "深圳宝安自营主仓",
        spCode: "SP-1013",
        spName: "30W迷你氮化镓单口快充头（冰川白）",
        lineNo: 2,
        shipQty: 1500,
        batchNo: "B260510-HK",
        carrierInfo: "中通快运 ZT5582910 · 粤B·40G15",
        asnStatus: "全额实收",
        erpSyncStatus: "已生成CGSHTZ",
        erpReceivedQty: 1500,
        erpGoodQty: 1450,
        erpDefectQty: 50,
        wmsBatchNo: "WMS-BA-260518-04",
        createdAt: "2026-11-18 10:00",
        trackingCompany: "中通快运",
        trackingNo: "ZT5582910",
        vehiclePlate: "粤B·40G15",
        driverName: "刘强",
        driverPhone: "13923458877",
        cartonCount: 8,
        iqcSampleQty: 80,
        iqcPassQty: 77,
        rejectQty: 50,
        iqcPassRate: 96.3,
        warehouseLocation: "BA-A02-09",
        estimatedArrival: "2026-11-18 15:00",
      },
    ],
    cartonCodes: [
      {
        cartonNo: "CTN-260501-000",
        asnNo: "ASN-20260501",
        poNo: "PO-20260501",
        lineNo: 1,
        supCode: "SUP-001",
        spCode: "SP-1001",
        spName: "65W氮化镓三口快充头（国标黑）",
        qty: 100,
        batchNo: "B260501",
        status: "已作废",
        voidReason: "外箱水渍破损重打替换",
        printedAt: "2026-11-16 09:05",
        grossWeightKg: 14.8,
        dimensionsCm: "46×34×28",
        warehouseLocation: "BA-A03-02",
        palletNo: "PLT-260516-01",
      },
      ...Array.from({ length: 4 }, (_, idx) => ({
        cartonNo: `CTN-260501-00${idx + 1}`,
        asnNo: "ASN-20260501",
        poNo: "PO-20260501",
        lineNo: 1,
        supCode: "SUP-001",
        spCode: "SP-1001",
        spName: "65W氮化镓三口快充头（国标黑）",
        qty: 100,
        batchNo: "B260501",
        status: "有效" as const,
        printedAt: "2026-11-16 09:15",
        grossWeightKg: 14.8,
        dimensionsCm: "46×34×28",
        warehouseLocation: "BA-A03-02",
        palletNo: "PLT-260516-01",
      })),
      ...Array.from({ length: 2 }, (_, idx) => ({
        cartonNo: `CTN-260504-00${idx + 1}`,
        asnNo: "ASN-20260504",
        poNo: "PO-20260506",
        lineNo: 1,
        supCode: "SUP-005",
        spCode: "SP-1002",
        spName: "100W氮化镓桌面充PCBA主板",
        qty: 100,
        batchNo: "B260504",
        status: "有效" as const,
        printedAt: "2026-11-28 10:12",
        grossWeightKg: 8.6,
        dimensionsCm: "42×32×22",
      })),
      ...Array.from({ length: 4 }, (_, idx) => ({
        cartonNo: `CTN-260505-00${idx + 1}`,
        asnNo: "ASN-20260505",
        poNo: "PO-20260508",
        lineNo: 1,
        supCode: "SUP-007",
        spCode: "SP-1007",
        spName: "65W氮化镓超声焊接防火PC外壳套件",
        qty: 500,
        batchNo: "B260505-KS",
        status: "有效" as const,
        printedAt: "2026-11-19 08:30",
        grossWeightKg: 16.5,
        dimensionsCm: "52×38×32",
        warehouseLocation: "BA-B02-04",
        palletNo: "PLT-260521-02",
      })),
      ...Array.from({ length: 3 }, (_, idx) => ({
        cartonNo: `CTN-260507-00${idx + 1}`,
        asnNo: "ASN-20260507",
        poNo: "PO-20260509",
        lineNo: 1,
        supCode: "SUP-010",
        spCode: "SP-1006",
        spName: "C-to-C 100W E-Marker编织快充线 1.5m",
        qty: 200,
        batchNo: "B260507-SZ",
        status: "有效" as const,
        printedAt: "2026-11-17 08:50",
        grossWeightKg: 11.4,
        dimensionsCm: "45×32×26",
        warehouseLocation: "BA-C01-08",
        palletNo: "PLT-260517-01",
      })),
      {
        cartonNo: "CTN-260508-001",
        asnNo: "ASN-20260508",
        poNo: "PO-20260510",
        lineNo: 1,
        supCode: "SUP-009",
        spCode: "SP-1009",
        spName: "65W主控GaN功率集成芯片组",
        qty: 2000,
        batchNo: "B260508-WX",
        status: "有效",
        printedAt: "2026-11-27 16:25",
        grossWeightKg: 8.4,
        dimensionsCm: "38×30×20",
      },
    ],
    dockAppointments: [
      {
        id: "APT-1",
        asnNo: "ASN-20260501",
        poNo: "PO-20260501",
        supCode: "SUP-001",
        supName: "东莞强盛精工电子有限公司",
        destType: "自营仓",
        destName: "深圳宝安自营主仓",
        slotWindow: "2026-11-16 14:00-15:00（3号月台）",
        vehiclePlate: "粤S·88K12",
        driverPhone: "13800138999",
        driverName: "陈志强",
        trackingCompany: "顺丰快运",
        dockNo: "3号月台",
        cartonCount: 4,
        warehouseLocation: "BA-A03-02",
        status: "已批准月台",
        updatedAt: "2026-11-16 10:00",
      },
      {
        id: "APT-2",
        asnNo: "ASN-20260503",
        poNo: "PO-20260502",
        supCode: "SUP-001",
        supName: "东莞强盛精工电子有限公司",
        destType: "直送代工厂",
        destName: "指定加工厂（华科代工逻辑仓）",
        etaDate: "2026-11-20",
        vehiclePlate: "粤B·77M31",
        driverPhone: "13510889901",
        driverName: "张师傅",
        trackingCompany: "货拉拉专车",
        cartonCount: 17,
        warehouseLocation: "OEM-HK-01",
        receiptAttachment: "华科总装厂签收单_20261120_H5现场拍照.jpg",
        status: "已核验入代工仓",
        updatedAt: "2026-11-20 17:30",
      },
      {
        id: "APT-3",
        asnNo: "ASN-20260504",
        poNo: "PO-20260506",
        supCode: "SUP-005",
        supName: "顺德宏达电源配件厂",
        destType: "自营仓",
        destName: "深圳宝安自营主仓",
        slotWindow: "2026-11-29 10:00-11:00（2号月台）",
        vehiclePlate: "粤X·512A9",
        driverPhone: "13544559000",
        driverName: "黄志强",
        trackingCompany: "跨越速运",
        dockNo: "2号月台",
        cartonCount: 2,
        status: "待仓管审核",
        updatedAt: "2026-11-28 10:18",
      },
      {
        id: "APT-4",
        asnNo: "ASN-20260505",
        poNo: "PO-20260508",
        supCode: "SUP-007",
        supName: "苏州立讯精密结构件股份有限公司",
        destType: "自营仓",
        destName: "深圳宝安自营主仓",
        slotWindow: "2026-11-21 15:00-16:00（1号月台）",
        vehiclePlate: "苏E·92H18",
        driverPhone: "13962661122",
        driverName: "周海涛",
        trackingCompany: "德邦物流",
        dockNo: "1号月台",
        cartonCount: 6,
        warehouseLocation: "BA-B02-04",
        status: "已批准月台",
        updatedAt: "2026-11-20 16:00",
      },
      {
        id: "APT-5",
        asnNo: "ASN-20260506",
        poNo: "PO-20260508",
        supCode: "SUP-007",
        supName: "苏州立讯精密结构件股份有限公司",
        destType: "自营仓",
        destName: "深圳宝安自营主仓",
        slotWindow: "2026-11-24 10:00-11:00（4号月台）",
        vehiclePlate: "苏E·35K71",
        driverPhone: "13812679933",
        driverName: "宋志敏",
        trackingCompany: "跨越速运",
        dockNo: "4号月台",
        cartonCount: 8,
        warehouseLocation: "BA-B05-01",
        status: "已批准月台",
        updatedAt: "2026-11-23 14:20",
      },
      {
        id: "APT-6",
        asnNo: "ASN-20260508",
        poNo: "PO-20260510",
        supCode: "SUP-009",
        supName: "无锡华润微电子封装有限公司",
        destType: "直送代工厂",
        destName: "指定加工厂（强盛SMT贴片代工仓）",
        etaDate: "2026-11-29",
        vehiclePlate: "苏B·81P20",
        driverPhone: "13961789922",
        driverName: "赵磊",
        trackingCompany: "顺丰快运",
        cartonCount: 1,
        receiptAttachment: "强盛SMT车间接货暂存签字单.jpg",
        status: "待采购核验签收",
        updatedAt: "2026-11-28 09:50",
      },
      {
        id: "APT-7",
        asnNo: "ASN-20260509",
        poNo: "PO-20260511",
        supCode: "SUP-011",
        supName: "昆山彩美智能包装印刷有限公司",
        destType: "三方仓",
        destName: "苏州昆山华东备货三方仓",
        etaDate: "2026-11-23",
        vehiclePlate: "苏E·50M88",
        driverPhone: "13812648811",
        driverName: "朱建军",
        trackingCompany: "昆山专车物流",
        cartonCount: 20,
        warehouseLocation: "KS-D02-01",
        status: "ETA已报备",
        updatedAt: "2026-11-22 18:10",
      },
      {
        id: "APT-8",
        asnNo: "ASN-20260510",
        poNo: "PO-20260512",
        supCode: "SUP-002",
        supName: "深圳华科氮化镓科技有限公司",
        destType: "自营仓",
        destName: "深圳宝安自营主仓",
        slotWindow: "2026-11-18 09:00-10:00（2号月台）",
        vehiclePlate: "粤B·40G15",
        driverPhone: "13923458877",
        driverName: "刘强",
        trackingCompany: "中通快运",
        dockNo: "2号月台",
        cartonCount: 8,
        status: "已驳回重约",
        rejectReason: "原9点档期满载，已改约当日15:00-16:00 3号月台完成卸货",
        updatedAt: "2026-11-18 08:30",
      },
    ],
    erpInouts: [
      {
        erpDocNo: "CGRK-20260501",
        docType: "CGRK",
        supCode: "SUP-001",
        supName: "东莞强盛精工电子有限公司",
        poNo: "PO-20260501",
        asnNo: "ASN-20260501",
        spCode: "SP-1001",
        spName: "65W氮化镓三口快充头（国标黑）",
        destName: "深圳宝安自营主仓",
        qty: 380,
        goodQty: 380,
        defectQty: 0,
        priceTaxIncl: 50.0,
        amountTaxIncl: 19000,
        taxRate: 13,
        amountExclTax: 16814.16,
        currency: "CNY",
        batchNo: "B260501",
        wmsBatchNo: "WMS-BA-260516-01",
        warehouseLocation: "BA-A03-02",
        iqcSampleQty: 50,
        iqcPassQty: 50,
        rejectQty: 0,
        iqcPassRate: 100,
        reconLocked: true,
        lockedReconNo: "REC-20260501",
        kingdeeEstimateStatus: "已推暂估",
        kingdeeVoucherNo: "KD-ZG-2026111601",
        auditedAt: "2026-11-16 18:05",
      },
      {
        erpDocNo: "CGRK-20260502",
        docType: "CGRK",
        supCode: "SUP-001",
        supName: "东莞强盛精工电子有限公司",
        poNo: "PO-20260502",
        asnNo: "ASN-20260503",
        spCode: "SP-1002",
        spName: "100W氮化镓桌面充PCBA主板",
        destName: "指定加工厂（华科代工逻辑仓）",
        qty: 1620,
        goodQty: 1620,
        defectQty: 0,
        priceTaxIncl: 50.0,
        amountTaxIncl: 81000,
        taxRate: 13,
        amountExclTax: 71681.42,
        currency: "CNY",
        batchNo: "B260503",
        wmsBatchNo: "OEM-HK-260520",
        warehouseLocation: "OEM-HK-01",
        iqcSampleQty: 80,
        iqcPassQty: 80,
        rejectQty: 0,
        iqcPassRate: 100,
        reconLocked: true,
        lockedReconNo: "REC-20260501",
        kingdeeEstimateStatus: "已推暂估",
        kingdeeVoucherNo: "KD-ZG-2026112002",
        auditedAt: "2026-11-20 18:10",
      },
      {
        erpDocNo: "CTCK-20260501",
        docType: "CTCK",
        supCode: "SUP-001",
        supName: "东莞强盛精工电子有限公司",
        poNo: "PO-20260501",
        cgthNo: "CGTH-20260501",
        ctfhtzNo: "CTFHTZ-20260501",
        spCode: "SP-1001",
        spName: "65W氮化镓三口快充头（国标黑）",
        destName: "深圳宝安自营主仓",
        qty: 30,
        goodQty: 0,
        defectQty: 30,
        priceTaxIncl: 50.0,
        amountTaxIncl: 1500,
        taxRate: 13,
        amountExclTax: 1327.43,
        currency: "CNY",
        batchNo: "B260501",
        wmsBatchNo: "WMS-BA-260516-01",
        warehouseLocation: "BA-Q01-01",
        rejectQty: 30,
        reconLocked: true,
        lockedReconNo: "REC-20260501",
        returnConfirmStatus: "待供应商确认",
        kingdeeEstimateStatus: "已推暂估",
        kingdeeVoucherNo: "KD-CT-2026112201",
        eightDReportNo: "8D-20261122-001",
        defectReason: "产线老化测试发现30件C1口PD协议握手偶发掉电，整批隔离采退",
        auditedAt: "2026-11-22 15:20",
      },
      {
        erpDocNo: "CGRK-20260408",
        docType: "CGRK",
        supCode: "SUP-002",
        supName: "深圳华科氮化镓科技有限公司",
        poNo: "PO-20260512",
        asnNo: "ASN-20260409",
        spCode: "SP-1001",
        spName: "65W氮化镓三口快充头（国标黑）",
        destName: "深圳宝安自营主仓",
        qty: 800,
        goodQty: 800,
        defectQty: 0,
        priceTaxIncl: 51.5,
        amountTaxIncl: 41200,
        taxRate: 13,
        amountExclTax: 36460.18,
        currency: "CNY",
        batchNo: "B260409",
        wmsBatchNo: "WMS-BA-260428-02",
        warehouseLocation: "BA-A03-04",
        iqcSampleQty: 50,
        iqcPassQty: 50,
        rejectQty: 0,
        iqcPassRate: 100,
        reconLocked: true,
        lockedReconNo: "REC-20260401",
        kingdeeEstimateStatus: "已推暂估",
        kingdeeVoucherNo: "KD-ZG-2026102801",
        auditedAt: "2026-10-28 17:40",
      },
      {
        erpDocNo: "CGRK-20260503",
        docType: "CGRK",
        supCode: "SUP-007",
        supName: "苏州立讯精密结构件股份有限公司",
        poNo: "PO-20260508",
        asnNo: "ASN-20260505",
        spCode: "SP-1007",
        spName: "65W氮化镓超声焊接防火PC外壳套件",
        destName: "深圳宝安自营主仓",
        qty: 3000,
        goodQty: 2900,
        defectQty: 100,
        priceTaxIncl: 6.8,
        amountTaxIncl: 20400,
        taxRate: 13,
        amountExclTax: 18053.1,
        currency: "CNY",
        batchNo: "B260505-KS",
        wmsBatchNo: "WMS-BA-260521-03",
        warehouseLocation: "BA-B02-04",
        iqcSampleQty: 125,
        iqcPassQty: 121,
        rejectQty: 100,
        iqcPassRate: 96.8,
        reconLocked: true,
        lockedReconNo: "REC-20260502",
        kingdeeEstimateStatus: "已推暂估",
        kingdeeVoucherNo: "KD-ZG-2026112103",
        auditedAt: "2026-11-21 16:30",
      },
      {
        erpDocNo: "CGRK-20260504",
        docType: "CGRK",
        supCode: "SUP-007",
        supName: "苏州立讯精密结构件股份有限公司",
        poNo: "PO-20260508",
        asnNo: "ASN-20260506",
        spCode: "SP-1008",
        spName: "140W桌面充铝合金CNC散热中框",
        destName: "深圳宝安自营主仓",
        qty: 1200,
        goodQty: 1200,
        defectQty: 0,
        priceTaxIncl: 18.5,
        amountTaxIncl: 22200,
        taxRate: 13,
        amountExclTax: 19646.02,
        currency: "CNY",
        batchNo: "B260506-KS",
        wmsBatchNo: "WMS-BA-260524-01",
        warehouseLocation: "BA-B05-01",
        iqcSampleQty: 80,
        iqcPassQty: 80,
        rejectQty: 0,
        iqcPassRate: 100,
        reconLocked: true,
        lockedReconNo: "REC-20260502",
        kingdeeEstimateStatus: "已推暂估",
        kingdeeVoucherNo: "KD-ZG-2026112401",
        auditedAt: "2026-11-24 14:15",
      },
      {
        erpDocNo: "CTCK-20260502",
        docType: "CTCK",
        supCode: "SUP-007",
        supName: "苏州立讯精密结构件股份有限公司",
        poNo: "PO-20260508",
        cgthNo: "CGTH-20260502",
        ctfhtzNo: "CTFHTZ-20260502",
        spCode: "SP-1007",
        spName: "65W氮化镓超声焊接防火PC外壳套件",
        destName: "深圳宝安自营主仓",
        qty: 100,
        goodQty: 0,
        defectQty: 100,
        priceTaxIncl: 6.8,
        amountTaxIncl: 680,
        taxRate: 13,
        amountExclTax: 601.77,
        currency: "CNY",
        batchNo: "B260505-KS",
        wmsBatchNo: "WMS-BA-260521-03",
        warehouseLocation: "BA-Q01-03",
        rejectQty: 100,
        reconLocked: true,
        lockedReconNo: "REC-20260502",
        returnConfirmStatus: "退货已发运",
        returnTrackingNo: "DB90218842",
        trackingCompany: "德邦物流",
        kingdeeEstimateStatus: "已推暂估",
        kingdeeVoucherNo: "KD-CT-2026112302",
        eightDReportNo: "8D-20261122-004",
        defectReason: "面盖超声焊线高度偏低导致卡扣装配间隙偏大，挑选出100套退回重工",
        auditedAt: "2026-11-23 11:40",
      },
      {
        erpDocNo: "CGRK-20260505",
        docType: "CGRK",
        supCode: "SUP-010",
        supName: "深圳安克瑞线缆科技有限公司",
        poNo: "PO-20260509",
        asnNo: "ASN-20260507",
        spCode: "SP-1006",
        spName: "C-to-C 100W E-Marker编织快充线 1.5m",
        destName: "深圳宝安自营主仓",
        qty: 4000,
        goodQty: 4000,
        defectQty: 0,
        priceTaxIncl: 8.4,
        amountTaxIncl: 33600,
        taxRate: 13,
        amountExclTax: 29734.51,
        currency: "CNY",
        batchNo: "B260507-SZ",
        wmsBatchNo: "WMS-BA-260517-05",
        warehouseLocation: "BA-C01-08",
        iqcSampleQty: 125,
        iqcPassQty: 125,
        rejectQty: 0,
        iqcPassRate: 100,
        reconLocked: true,
        lockedReconNo: "REC-20260503",
        kingdeeEstimateStatus: "已推暂估",
        kingdeeVoucherNo: "KD-ZG-2026111705",
        auditedAt: "2026-11-17 17:15",
      },
      {
        erpDocNo: "CGRK-20260506",
        docType: "CGRK",
        supCode: "SUP-010",
        supName: "深圳安克瑞线缆科技有限公司",
        poNo: "PO-20260509",
        spCode: "SP-1012",
        spName: "氮化镓折叠插脚磷铜弹片组件",
        destName: "深圳宝安自营主仓",
        qty: 3000,
        goodQty: 3000,
        defectQty: 0,
        priceTaxIncl: 2.15,
        amountTaxIncl: 6450,
        taxRate: 13,
        amountExclTax: 5707.96,
        currency: "CNY",
        batchNo: "B260507-SZ2",
        wmsBatchNo: "WMS-BA-260518-02",
        warehouseLocation: "BA-C02-01",
        iqcSampleQty: 80,
        iqcPassQty: 80,
        rejectQty: 0,
        iqcPassRate: 100,
        reconLocked: true,
        lockedReconNo: "REC-20260503",
        kingdeeEstimateStatus: "已推暂估",
        kingdeeVoucherNo: "KD-ZG-2026111802",
        auditedAt: "2026-11-18 14:50",
      },
      {
        erpDocNo: "CGRK-20260507",
        docType: "CGRK",
        supCode: "SUP-011",
        supName: "昆山彩美智能包装印刷有限公司",
        poNo: "PO-20260511",
        asnNo: "ASN-20260509",
        spCode: "SP-1010",
        spName: "140W充电器天地盖环保牛皮纸彩盒",
        destName: "苏州昆山华东备货三方仓",
        qty: 4000,
        goodQty: 4000,
        defectQty: 0,
        priceTaxIncl: 3.6,
        amountTaxIncl: 14400,
        taxRate: 9,
        amountExclTax: 13211.01,
        currency: "CNY",
        batchNo: "B260509-CM",
        wmsBatchNo: "WMS-KS-260523-02",
        warehouseLocation: "KS-D02-01",
        iqcSampleQty: 80,
        iqcPassQty: 79,
        rejectQty: 0,
        iqcPassRate: 98.8,
        reconLocked: true,
        lockedReconNo: "REC-20260504",
        kingdeeEstimateStatus: "已推暂估",
        kingdeeVoucherNo: "KD-ZG-2026112304",
        auditedAt: "2026-11-23 16:40",
      },
      {
        erpDocNo: "CGRK-20260508",
        docType: "CGRK",
        supCode: "SUP-011",
        supName: "昆山彩美智能包装印刷有限公司",
        poNo: "PO-20260511",
        spCode: "SP-1014",
        spName: "外贸出口五层瓦楞防震物流外箱（定制印字）",
        destName: "苏州昆山华东备货三方仓",
        qty: 1500,
        goodQty: 1500,
        defectQty: 0,
        priceTaxIncl: 5.8,
        amountTaxIncl: 8700,
        taxRate: 9,
        amountExclTax: 7981.65,
        currency: "CNY",
        batchNo: "B260510-CM",
        wmsBatchNo: "WMS-KS-260524-05",
        warehouseLocation: "KS-D04-03",
        iqcSampleQty: 50,
        iqcPassQty: 50,
        rejectQty: 0,
        iqcPassRate: 100,
        reconLocked: true,
        lockedReconNo: "REC-20260504",
        kingdeeEstimateStatus: "已推暂估",
        kingdeeVoucherNo: "KD-ZG-2026112405",
        auditedAt: "2026-11-24 15:20",
      },
      {
        erpDocNo: "CGRK-20260509",
        docType: "CGRK",
        supCode: "SUP-002",
        supName: "深圳华科氮化镓科技有限公司",
        poNo: "PO-20260512",
        spCode: "SP-1011",
        spName: "20000mAh 65W双向快充移动电源成品（曜石黑）",
        destName: "深圳宝安自营主仓",
        qty: 800,
        goodQty: 800,
        defectQty: 0,
        priceTaxIncl: 126.0,
        amountTaxIncl: 100800,
        taxRate: 13,
        amountExclTax: 89203.54,
        currency: "CNY",
        batchNo: "B260510-PB",
        wmsBatchNo: "WMS-BA-260515-01",
        warehouseLocation: "BA-A01-06",
        iqcSampleQty: 50,
        iqcPassQty: 50,
        rejectQty: 0,
        iqcPassRate: 100,
        reconLocked: true,
        lockedReconNo: "REC-20260505",
        kingdeeEstimateStatus: "已推暂估",
        kingdeeVoucherNo: "KD-ZG-2026111501",
        auditedAt: "2026-11-15 17:30",
      },
      {
        erpDocNo: "CGRK-20260510",
        docType: "CGRK",
        supCode: "SUP-002",
        supName: "深圳华科氮化镓科技有限公司",
        poNo: "PO-20260512",
        asnNo: "ASN-20260510",
        spCode: "SP-1013",
        spName: "30W迷你氮化镓单口快充头（冰川白）",
        destName: "深圳宝安自营主仓",
        qty: 1500,
        goodQty: 1450,
        defectQty: 50,
        priceTaxIncl: 29.8,
        amountTaxIncl: 44700,
        taxRate: 13,
        amountExclTax: 39557.52,
        currency: "CNY",
        batchNo: "B260510-HK",
        wmsBatchNo: "WMS-BA-260518-04",
        warehouseLocation: "BA-A02-09",
        iqcSampleQty: 80,
        iqcPassQty: 77,
        rejectQty: 50,
        iqcPassRate: 96.3,
        reconLocked: true,
        lockedReconNo: "REC-20260505",
        kingdeeEstimateStatus: "已推暂估",
        kingdeeVoucherNo: "KD-ZG-2026111804",
        auditedAt: "2026-11-18 17:05",
      },
      {
        erpDocNo: "CTCK-20260503",
        docType: "CTCK",
        supCode: "SUP-002",
        supName: "深圳华科氮化镓科技有限公司",
        poNo: "PO-20260512",
        cgthNo: "CGTH-20260503",
        ctfhtzNo: "CTFHTZ-20260503",
        spCode: "SP-1013",
        spName: "30W迷你氮化镓单口快充头（冰川白）",
        destName: "深圳宝安自营主仓",
        qty: 50,
        goodQty: 0,
        defectQty: 50,
        priceTaxIncl: 29.8,
        amountTaxIncl: 1490,
        taxRate: 13,
        amountExclTax: 1318.58,
        currency: "CNY",
        batchNo: "B260510-HK",
        wmsBatchNo: "WMS-BA-260518-04",
        warehouseLocation: "BA-Q01-02",
        rejectQty: 50,
        reconLocked: true,
        lockedReconNo: "REC-20260505",
        returnConfirmStatus: "供应商已确认",
        returnTrackingNo: "SF14988201",
        trackingCompany: "顺丰快运",
        kingdeeEstimateStatus: "已推暂估",
        kingdeeVoucherNo: "KD-CT-2026111903",
        eightDReportNo: "8D-20261119-002",
        defectReason: "激光丝印LOGO偏移超过0.4mm，挑退返厂重激光印字",
        auditedAt: "2026-11-19 14:20",
      },
      {
        erpDocNo: "CGRK-20260409",
        docType: "CGRK",
        supCode: "SUP-003",
        supName: "惠州新能源电芯制造有限公司",
        poNo: "PO-20260505",
        spCode: "SP-1003",
        spName: "21700高倍率锂电芯 5000mAh",
        destName: "东莞菜鸟三方电商仓",
        qty: 5000,
        goodQty: 5000,
        defectQty: 0,
        priceTaxIncl: 14.8,
        amountTaxIncl: 74000,
        taxRate: 13,
        amountExclTax: 65486.73,
        currency: "CNY",
        batchNo: "B260415-HZ",
        wmsBatchNo: "WMS-CN-260426-01",
        warehouseLocation: "CN-E01-01",
        iqcSampleQty: 125,
        iqcPassQty: 125,
        rejectQty: 0,
        iqcPassRate: 100,
        reconLocked: true,
        lockedReconNo: "REC-20260402",
        kingdeeEstimateStatus: "已推暂估",
        kingdeeVoucherNo: "KD-ZG-2026102601",
        auditedAt: "2026-10-26 16:50",
      },
      {
        erpDocNo: "CGRK-20260412",
        docType: "CGRK",
        supCode: "SUP-004",
        supName: "东莞创艺精密包材有限公司",
        poNo: "PO-20260514",
        spCode: "SP-1004",
        spName: "65W快充抽屉式彩盒包装",
        destName: "深圳宝安自营主仓",
        qty: 3500,
        goodQty: 3300,
        defectQty: 200,
        priceTaxIncl: 2.35,
        amountTaxIncl: 8225,
        taxRate: 13,
        amountExclTax: 7278.76,
        currency: "CNY",
        batchNo: "B260412-CY",
        wmsBatchNo: "WMS-BA-260422-03",
        warehouseLocation: "BA-D01-02",
        iqcSampleQty: 80,
        iqcPassQty: 75,
        rejectQty: 200,
        iqcPassRate: 93.8,
        reconLocked: false,
        kingdeeEstimateStatus: "已推暂估",
        kingdeeVoucherNo: "KD-ZG-2026102203",
        auditedAt: "2026-10-22 14:30",
      },
      {
        erpDocNo: "CTCK-20260402",
        docType: "CTCK",
        supCode: "SUP-004",
        supName: "东莞创艺精密包材有限公司",
        poNo: "PO-20260514",
        cgthNo: "CGTH-20260402",
        ctfhtzNo: "CTFHTZ-20260402",
        spCode: "SP-1004",
        spName: "65W快充抽屉式彩盒包装",
        destName: "深圳宝安自营主仓",
        qty: 200,
        goodQty: 0,
        defectQty: 200,
        priceTaxIncl: 2.35,
        amountTaxIncl: 470,
        taxRate: 13,
        amountExclTax: 415.93,
        currency: "CNY",
        batchNo: "B260412-CY",
        wmsBatchNo: "WMS-BA-260422-03",
        warehouseLocation: "BA-Q01-05",
        rejectQty: 200,
        reconLocked: false,
        returnConfirmStatus: "待供应商确认",
        kingdeeEstimateStatus: "待推送",
        eightDReportNo: "8D-20261024-001",
        defectReason: "彩盒UV膜局部起泡划伤，挑出200套退回重印",
        auditedAt: "2026-10-24 10:15",
      },
    ],
    deductions: [
      {
        adjNo: "ADJ-20260501",
        supCode: "SUP-001",
        supName: "东莞强盛精工电子有限公司",
        direction: "扣款",
        category: "逾期交货扣款",
        amount: 500,
        basisDocNo: "PO-20260501",
        reason: "首批次延迟2个工作日到仓，按框架协议第6.2条扣减500元",
        auditStatus: "已审核生效",
        reconLocked: true,
        lockedReconNo: "REC-20260501",
        createdAt: "2026-11-23 11:00",
        currency: "CNY",
        creator: "林涛",
        reviewer: "阿兰（财务中心）",
      },
      {
        adjNo: "ADJ-20260502",
        supCode: "SUP-004",
        supName: "东莞创艺精密包材有限公司",
        direction: "扣款",
        category: "品质不良扣款",
        amount: 320,
        basisDocNo: "CGRK-20260412",
        reason: "彩盒UV膜划伤返工分摊",
        auditStatus: "待审核",
        reconLocked: false,
        createdAt: "2026-11-27 16:00",
        currency: "CNY",
        eightDReportNo: "8D-20261024-001",
        creator: "周悦",
      },
      {
        adjNo: "ADJ-20260503",
        supCode: "SUP-007",
        supName: "苏州立讯精密结构件股份有限公司",
        direction: "扣款",
        category: "品质不良扣款",
        amount: 820,
        basisDocNo: "CTCK-20260502",
        reason: "PC外壳超声焊线不良导致产线挑选工时分摊（4人×4小时+辅料损耗）",
        auditStatus: "已审核生效",
        reconLocked: true,
        lockedReconNo: "REC-20260502",
        createdAt: "2026-11-24 10:20",
        currency: "CNY",
        eightDReportNo: "8D-20261122-004",
        creator: "陈思宇",
        reviewer: "阿兰（财务中心）",
      },
      {
        adjNo: "ADJ-20260504",
        supCode: "SUP-008",
        supName: "宁波奥克斯精密注塑有限公司",
        direction: "费用加计",
        category: "模具/返修费用",
        amount: 1800,
        basisDocNo: "CON-2026-007",
        reason: "65W外壳模具型腔加急改模确认（研发ECR-202611-09）",
        auditStatus: "已审核生效",
        reconLocked: false,
        createdAt: "2026-11-26 14:15",
        currency: "CNY",
        creator: "周悦",
        reviewer: "阿兰（财务中心）",
      },
      {
        adjNo: "ADJ-20260505",
        supCode: "SUP-005",
        supName: "顺德宏达电源配件厂",
        direction: "扣款",
        category: "逾期交货扣款",
        amount: 1200,
        basisDocNo: "PO-20260506",
        reason: "未按约交付且未报备导致SMT停线待料违约金",
        auditStatus: "已审核生效",
        reconLocked: false,
        createdAt: "2026-11-25 17:30",
        currency: "CNY",
        creator: "林涛",
        reviewer: "阿兰（财务中心）",
      },
      {
        adjNo: "ADJ-20260506",
        supCode: "SUP-012",
        supName: "东莞铭科精密五金压铸有限公司",
        direction: "扣款",
        category: "品质不良扣款",
        amount: 450,
        basisDocNo: "CON-2026-011",
        reason: "PVT试产铝合金中框氧化色差返工费用",
        auditStatus: "已驳回",
        reconLocked: false,
        createdAt: "2026-11-22 09:45",
        currency: "CNY",
        creator: "陈思宇",
        reviewer: "阿兰（财务中心）",
      },
    ],
    prepayments: [
      {
        prepayNo: "PRE-20260501",
        supCode: "SUP-001",
        supName: "东莞强盛精工电子有限公司",
        contractNo: "CON-2026-001",
        poNo: "PO-20260502",
        applyAmount: 30000,
        paidAmount: 30000,
        offsetUsedAmount: 30000,
        remainingOffsetAmount: 0,
        status: "已打款可冲抵",
        bankReceiptNo: "BOC-20261116-99182",
        createdAt: "2026-11-15 15:30",
        currency: "CNY",
        kingdeeVoucherNo: "KD-YF-2026111601",
        applicant: "李建国",
      },
      {
        prepayNo: "PRE-20260502",
        supCode: "SUP-003",
        supName: "惠州新能源电芯制造有限公司",
        contractNo: "CON-2026-003",
        poNo: "PO-20260505",
        applyAmount: 8880,
        paidAmount: 0,
        offsetUsedAmount: 0,
        remainingOffsetAmount: 0,
        status: "待财务审核",
        createdAt: "2026-11-27 14:20",
        currency: "CNY",
        applicant: "何志明",
      },
      {
        prepayNo: "PRE-20260503",
        supCode: "SUP-002",
        supName: "深圳华科氮化镓科技有限公司",
        contractNo: "CON-2026-002",
        poNo: "PO-20260512",
        applyAmount: 20000,
        paidAmount: 20000,
        offsetUsedAmount: 20000,
        remainingOffsetAmount: 0,
        status: "已冲抵清零",
        bankReceiptNo: "CMB-20261103-44109",
        createdAt: "2026-11-03 11:10",
        currency: "CNY",
        kingdeeVoucherNo: "KD-YF-2026110302",
        applicant: "周文斌",
      },
      {
        prepayNo: "PRE-20260504",
        supCode: "SUP-009",
        supName: "无锡华润微电子封装有限公司",
        contractNo: "CON-2026-008",
        poNo: "PO-20260510",
        applyAmount: 17505,
        paidAmount: 17505,
        offsetUsedAmount: 0,
        remainingOffsetAmount: 17505,
        status: "已打款可冲抵",
        bankReceiptNo: "ICBC-20261121-77210",
        createdAt: "2026-11-20 10:00",
        currency: "CNY",
        kingdeeVoucherNo: "KD-YF-2026112104",
        applicant: "陆晓峰",
      },
    ],
    reconStatements: [
      {
        reconNo: "REC-20260501",
        supCode: "SUP-001",
        supName: "东莞强盛精工电子有限公司",
        period: "2026-11期",
        cgrkAmount: 100000,
        ctckAmount: 1500,
        deductionAmount: 500,
        prepayOffsetAmount: 30000,
        netPayableAmount: 68000,
        docNos: ["CGRK-20260501", "CGRK-20260502", "CTCK-20260501"],
        adjNos: ["ADJ-20260501"],
        prepayNo: "PRE-20260501",
        status: "待供应商确认",
        createdAt: "2026-11-25 18:00",
        currency: "CNY",
        taxRate: 13,
        amountExclTax: 60176.99,
        taxAmount: 7823.01,
        cgrkCount: 2,
        ctckCount: 1,
        buyerDept: "电源整机采购部",
        ownerName: "阿兰（财务中心）",
      },
      {
        reconNo: "REC-20260401",
        supCode: "SUP-002",
        supName: "深圳华科氮化镓科技有限公司",
        period: "2026-10期",
        cgrkAmount: 41200,
        ctckAmount: 0,
        deductionAmount: 0,
        prepayOffsetAmount: 0,
        netPayableAmount: 41200,
        docNos: ["CGRK-20260408"],
        adjNos: [],
        status: "已开票待付款",
        confirmChannel: "PC门户",
        confirmedAt: "2026-11-03 10:15",
        createdAt: "2026-11-02 10:00",
        currency: "CNY",
        taxRate: 13,
        amountExclTax: 36460.18,
        taxAmount: 4739.82,
        cgrkCount: 1,
        ctckCount: 0,
        buyerDept: "电源整机采购部",
        ownerName: "阿兰（财务中心）",
      },
      {
        reconNo: "REC-20260502",
        supCode: "SUP-007",
        supName: "苏州立讯精密结构件股份有限公司",
        period: "2026-11期",
        cgrkAmount: 42600,
        ctckAmount: 680,
        deductionAmount: 820,
        prepayOffsetAmount: 0,
        netPayableAmount: 41100,
        docNos: ["CGRK-20260503", "CGRK-20260504", "CTCK-20260502"],
        adjNos: ["ADJ-20260503"],
        status: "已确认待开票",
        confirmChannel: "PC门户",
        confirmedAt: "2026-11-26 11:20",
        createdAt: "2026-11-25 17:30",
        currency: "CNY",
        taxRate: 13,
        amountExclTax: 36371.68,
        taxAmount: 4728.32,
        cgrkCount: 2,
        ctckCount: 1,
        buyerDept: "结构件采购部",
        ownerName: "阿兰（财务中心）",
      },
      {
        reconNo: "REC-20260503",
        supCode: "SUP-010",
        supName: "深圳安克瑞线缆科技有限公司",
        period: "2026-11期",
        cgrkAmount: 40050,
        ctckAmount: 0,
        deductionAmount: 0,
        prepayOffsetAmount: 0,
        netPayableAmount: 40050,
        docNos: ["CGRK-20260505", "CGRK-20260506"],
        adjNos: [],
        status: "已开票待付款",
        confirmChannel: "独立H5",
        confirmedAt: "2026-11-22 14:40",
        createdAt: "2026-11-21 18:00",
        currency: "CNY",
        taxRate: 13,
        amountExclTax: 35442.48,
        taxAmount: 4607.52,
        cgrkCount: 2,
        ctckCount: 0,
        buyerDept: "核心主料采购组",
        ownerName: "阿兰（财务中心）",
      },
      {
        reconNo: "REC-20260504",
        supCode: "SUP-011",
        supName: "昆山彩美智能包装印刷有限公司",
        period: "2026-11期",
        cgrkAmount: 23100,
        ctckAmount: 0,
        deductionAmount: 0,
        prepayOffsetAmount: 0,
        netPayableAmount: 23100,
        docNos: ["CGRK-20260507", "CGRK-20260508"],
        adjNos: [],
        status: "已确认待开票",
        confirmChannel: "PC门户",
        confirmedAt: "2026-11-26 16:00",
        createdAt: "2026-11-25 16:30",
        currency: "CNY",
        taxRate: 9,
        amountExclTax: 21192.66,
        taxAmount: 1907.34,
        cgrkCount: 2,
        ctckCount: 0,
        buyerDept: "包材辅料采购组",
        ownerName: "阿兰（财务中心）",
      },
      {
        reconNo: "REC-20260505",
        supCode: "SUP-002",
        supName: "深圳华科氮化镓科技有限公司",
        period: "2026-11期",
        cgrkAmount: 145500,
        ctckAmount: 1490,
        deductionAmount: 0,
        prepayOffsetAmount: 20000,
        netPayableAmount: 124010,
        docNos: ["CGRK-20260509", "CGRK-20260510", "CTCK-20260503"],
        adjNos: [],
        prepayNo: "PRE-20260503",
        status: "已结清",
        confirmChannel: "PC门户",
        confirmedAt: "2026-11-21 09:30",
        createdAt: "2026-11-20 18:30",
        currency: "CNY",
        taxRate: 13,
        amountExclTax: 109743.36,
        taxAmount: 14266.64,
        cgrkCount: 2,
        ctckCount: 1,
        buyerDept: "电源整机采购部",
        ownerName: "阿兰（财务中心）",
        kingdeeVoucherNo: "KD-AP-2026112401",
      },
      {
        reconNo: "REC-20260402",
        supCode: "SUP-003",
        supName: "惠州新能源电芯制造有限公司",
        period: "2026-10期",
        cgrkAmount: 74000,
        ctckAmount: 0,
        deductionAmount: 0,
        prepayOffsetAmount: 0,
        netPayableAmount: 74000,
        docNos: ["CGRK-20260409"],
        adjNos: [],
        status: "已结清",
        confirmChannel: "PC门户",
        confirmedAt: "2026-11-02 15:10",
        createdAt: "2026-11-01 10:00",
        currency: "CNY",
        taxRate: 13,
        amountExclTax: 65486.73,
        taxAmount: 8513.27,
        cgrkCount: 1,
        ctckCount: 0,
        buyerDept: "核心主料采购组",
        ownerName: "阿兰（财务中心）",
        kingdeeVoucherNo: "KD-AP-2026111002",
      },
      {
        reconNo: "REC-20260403",
        supCode: "SUP-004",
        supName: "东莞创艺精密包材有限公司",
        period: "2026-10期",
        cgrkAmount: 8225,
        ctckAmount: 470,
        deductionAmount: 0,
        prepayOffsetAmount: 0,
        netPayableAmount: 7755,
        docNos: ["CGRK-20260412", "CTCK-20260402"],
        adjNos: [],
        status: "异议退回",
        disputeChannel: "PC门户",
        disputeReason: "CTCK-20260402 采退数量应为180套而非200套，请仓管与品保复核签收单后重取",
        createdAt: "2026-11-03 14:20",
        currency: "CNY",
        taxRate: 13,
        amountExclTax: 6862.83,
        taxAmount: 892.17,
        cgrkCount: 1,
        ctckCount: 1,
        buyerDept: "包材辅料采购组",
        ownerName: "阿兰（财务中心）",
      },
    ],
    invoices: [
      {
        id: "INV-1",
        invoiceNo: "26442000000188291032",
        invoiceType: "数电专票",
        supCode: "SUP-002",
        supName: "深圳华科氮化镓科技有限公司",
        reconNo: "REC-20260401",
        amountTaxIncl: 41200,
        taxRate: 13,
        amountExclTax: 36460.18,
        taxAmount: 4739.82,
        currency: "CNY",
        invoiceDate: "2026-11-05",
        buyerTaxNo: "91440300MA51QS001A",
        sellerTaxNo: "91440300MA56G2219B",
        buyerTaxNoMatch: true,
        duplicateCheckPassed: true,
        precheckStatus: "预校验通过",
        auditStatus: "已审通过",
        threeWayMatchStatus: "三单匹配通过",
        kingdeeVoucherNo: "KD-FP-2026110601",
        attachmentName: "数电票_26442000000188291032.pdf",
        createdAt: "2026-11-05 14:15",
      },
      {
        id: "INV-2",
        invoiceNo: "26442000000192045518",
        invoiceType: "数电专票",
        supCode: "SUP-010",
        supName: "深圳安克瑞线缆科技有限公司",
        reconNo: "REC-20260503",
        amountTaxIncl: 40050,
        taxRate: 13,
        amountExclTax: 35442.48,
        taxAmount: 4607.52,
        currency: "CNY",
        invoiceDate: "2026-11-23",
        buyerTaxNo: "91440300MA51QS001A",
        sellerTaxNo: "91440300MA57P4420N",
        buyerTaxNoMatch: true,
        duplicateCheckPassed: true,
        precheckStatus: "预校验通过",
        auditStatus: "待财务复核",
        threeWayMatchStatus: "三单匹配通过",
        attachmentName: "数电票_26442000000192045518.pdf",
        createdAt: "2026-11-23 11:30",
      },
      {
        id: "INV-3",
        invoiceNo: "26442000000191108821",
        invoiceType: "数电专票",
        supCode: "SUP-002",
        supName: "深圳华科氮化镓科技有限公司",
        reconNo: "REC-20260505",
        amountTaxIncl: 124010,
        taxRate: 13,
        amountExclTax: 109743.36,
        taxAmount: 14266.64,
        currency: "CNY",
        invoiceDate: "2026-11-22",
        buyerTaxNo: "91440300MA51QS001A",
        sellerTaxNo: "91440300MA56G2219B",
        buyerTaxNoMatch: true,
        duplicateCheckPassed: true,
        precheckStatus: "预校验通过",
        auditStatus: "已审通过",
        threeWayMatchStatus: "三单匹配通过",
        kingdeeVoucherNo: "KD-FP-2026112203",
        attachmentName: "数电票_26442000000191108821.pdf",
        createdAt: "2026-11-22 10:05",
      },
      {
        id: "INV-4",
        invoiceNo: "26442000000187012204",
        invoiceType: "纸质专票",
        supCode: "SUP-003",
        supName: "惠州新能源电芯制造有限公司",
        reconNo: "REC-20260402",
        amountTaxIncl: 74000,
        taxRate: 13,
        amountExclTax: 65486.73,
        taxAmount: 8513.27,
        currency: "CNY",
        invoiceDate: "2026-11-04",
        buyerTaxNo: "91440300MA51QS001A",
        sellerTaxNo: "91441300MA53L7781C",
        buyerTaxNoMatch: true,
        duplicateCheckPassed: true,
        precheckStatus: "预校验通过",
        auditStatus: "已审通过",
        threeWayMatchStatus: "三单匹配通过",
        kingdeeVoucherNo: "KD-FP-2026110502",
        attachmentName: "纸质专票扫描件_187012204.pdf",
        createdAt: "2026-11-04 16:40",
      },
      {
        id: "INV-5",
        invoiceNo: "26322000000178201109",
        invoiceType: "数电专票",
        supCode: "SUP-011",
        supName: "昆山彩美智能包装印刷有限公司",
        reconNo: "REC-20260504",
        amountTaxIncl: 23100,
        taxRate: 9,
        amountExclTax: 21192.66,
        taxAmount: 1907.34,
        currency: "CNY",
        invoiceDate: "2026-11-27",
        buyerTaxNo: "91440300MA51QS001A",
        sellerTaxNo: "91320583MA20L5519P",
        buyerTaxNoMatch: true,
        duplicateCheckPassed: true,
        precheckStatus: "预校验通过",
        auditStatus: "待财务复核",
        threeWayMatchStatus: "三单匹配通过",
        attachmentName: "数电票_9pct_26322000000178201109.pdf",
        createdAt: "2026-11-27 09:50",
      },
      {
        id: "INV-6",
        invoiceNo: "26322000000181094412",
        invoiceType: "数电专票",
        supCode: "SUP-007",
        supName: "苏州立讯精密结构件股份有限公司",
        reconNo: "REC-20260502",
        amountTaxIncl: 41100,
        taxRate: 13,
        amountExclTax: 36371.68,
        taxAmount: 4728.32,
        currency: "CNY",
        invoiceDate: "2026-11-27",
        buyerTaxNo: "91440300MA51QS001A",
        sellerTaxNo: "91320583MA1N89201X",
        buyerTaxNoMatch: true,
        duplicateCheckPassed: true,
        precheckStatus: "预校验通过",
        auditStatus: "待财务复核",
        threeWayMatchStatus: "三单匹配通过",
        attachmentName: "数电票_立讯_26322000000181094412.pdf",
        createdAt: "2026-11-27 14:20",
      },
      {
        id: "INV-7",
        invoiceNo: "26442000000180033199",
        invoiceType: "数电专票",
        supCode: "SUP-004",
        supName: "东莞创艺精密包材有限公司",
        reconNo: "REC-20260403",
        amountTaxIncl: 8225,
        taxRate: 13,
        amountExclTax: 7278.76,
        taxAmount: 946.24,
        currency: "CNY",
        invoiceDate: "2026-11-06",
        buyerTaxNo: "91440300MA51QS001A",
        sellerTaxNo: "91441900MA51K9940D",
        buyerTaxNoMatch: true,
        duplicateCheckPassed: true,
        precheckStatus: "校验异常",
        auditStatus: "已驳回",
        threeWayMatchStatus: "金额差异预警",
        attachmentName: "数电票_创艺_差异驳回.pdf",
        createdAt: "2026-11-06 10:10",
      },
      {
        id: "INV-8",
        invoiceNo: "26442000000188291990",
        invoiceType: "红字发票",
        supCode: "SUP-002",
        supName: "深圳华科氮化镓科技有限公司",
        reconNo: "REC-20260505",
        amountTaxIncl: -1490,
        taxRate: 13,
        amountExclTax: -1318.58,
        taxAmount: -171.42,
        currency: "CNY",
        invoiceDate: "2026-11-20",
        buyerTaxNo: "91440300MA51QS001A",
        sellerTaxNo: "91440300MA56G2219B",
        buyerTaxNoMatch: true,
        duplicateCheckPassed: true,
        precheckStatus: "预校验通过",
        auditStatus: "已审通过",
        threeWayMatchStatus: "三单匹配通过",
        kingdeeVoucherNo: "KD-FP-HZ-20261120",
        attachmentName: "红字信息表确认单_CTCK-20260503.pdf",
        createdAt: "2026-11-20 15:00",
      },
    ],
    payments: [
      {
        payAppNo: "PAY-APP-20260401",
        payType: "月结结算款",
        supCode: "SUP-002",
        supName: "深圳华科氮化镓科技有限公司",
        reconNo: "REC-20260401",
        invoiceNo: "26442000000188291032",
        relatedInoutNos: ["CGRK-20260408"],
        amount: 41200,
        auditStatus: "审批通过待打款",
        kingdeeSyncStatus: "未推送",
        createdAt: "2026-11-08 09:30",
        currency: "CNY",
        bankName: "中国银行深圳宝安支行",
        bankAccount: "7445 6281 0093 118",
        approver: "阿兰（财务中心）",
      },
      {
        payAppNo: "PAY-APP-20260500",
        payOrderNo: "FKD-20260500",
        payType: "合同预付款",
        supCode: "SUP-001",
        supName: "东莞强盛精工电子有限公司",
        prepayNo: "PRE-20260501",
        relatedInoutNos: [],
        amount: 30000,
        auditStatus: "已线下打款标记",
        bankReceiptNo: "BOC-20261116-99182",
        paidAt: "2026-11-16 11:20",
        kingdeeSyncStatus: "金蝶已核销",
        createdAt: "2026-11-15 16:00",
        currency: "CNY",
        bankName: "招商银行东莞长安支行",
        bankAccount: "7559 0182 3410 901",
        kingdeeVoucherNo: "KD-FK-2026111601",
        approver: "阿兰（财务中心）",
      },
      {
        payAppNo: "PAY-APP-20260503",
        payType: "月结结算款",
        supCode: "SUP-010",
        supName: "深圳安克瑞线缆科技有限公司",
        reconNo: "REC-20260503",
        invoiceNo: "26442000000192045518",
        relatedInoutNos: ["CGRK-20260505", "CGRK-20260506"],
        amount: 40050,
        auditStatus: "待财务审批",
        kingdeeSyncStatus: "未推送",
        createdAt: "2026-11-23 11:35",
        currency: "CNY",
        bankName: "中信银行深圳龙华支行",
        bankAccount: "8110 3010 1320 0482 910",
      },
      {
        payAppNo: "PAY-APP-20260505",
        payOrderNo: "FKD-20260505",
        payType: "月结结算款",
        supCode: "SUP-002",
        supName: "深圳华科氮化镓科技有限公司",
        reconNo: "REC-20260505",
        invoiceNo: "26442000000191108821",
        relatedInoutNos: ["CGRK-20260509", "CGRK-20260510", "CTCK-20260503"],
        amount: 124010,
        auditStatus: "已线下打款标记",
        bankReceiptNo: "CMB-20261124-88210",
        paidAt: "2026-11-24 15:40",
        kingdeeSyncStatus: "金蝶已核销",
        createdAt: "2026-11-22 14:00",
        currency: "CNY",
        bankName: "中国银行深圳宝安支行",
        bankAccount: "7445 6281 0093 118",
        kingdeeVoucherNo: "KD-FK-2026112401",
        approver: "阿兰（财务中心）",
      },
      {
        payAppNo: "PAY-APP-20260402",
        payOrderNo: "FKD-20260402",
        payType: "月结结算款",
        supCode: "SUP-003",
        supName: "惠州新能源电芯制造有限公司",
        reconNo: "REC-20260402",
        invoiceNo: "26442000000187012204",
        relatedInoutNos: ["CGRK-20260409"],
        amount: 74000,
        auditStatus: "已线下打款标记",
        bankReceiptNo: "ICBC-20261110-10394",
        paidAt: "2026-11-10 10:30",
        kingdeeSyncStatus: "金蝶已核销",
        createdAt: "2026-11-06 09:00",
        currency: "CNY",
        bankName: "工商银行惠州仲恺支行",
        bankAccount: "2008 0219 0920 014",
        kingdeeVoucherNo: "KD-FK-2026111002",
        approver: "阿兰（财务中心）",
      },
      {
        payAppNo: "PAY-APP-20260501-PRE",
        payOrderNo: "FKD-PRE-20260503",
        payType: "合同预付款",
        supCode: "SUP-002",
        supName: "深圳华科氮化镓科技有限公司",
        prepayNo: "PRE-20260503",
        relatedInoutNos: [],
        amount: 20000,
        auditStatus: "已线下打款标记",
        bankReceiptNo: "CMB-20261103-44109",
        paidAt: "2026-11-03 14:20",
        kingdeeSyncStatus: "金蝶已核销",
        createdAt: "2026-11-03 11:30",
        currency: "CNY",
        bankName: "中国银行深圳宝安支行",
        bankAccount: "7445 6281 0093 118",
        kingdeeVoucherNo: "KD-FK-2026110302",
        approver: "阿兰（财务中心）",
      },
      {
        payAppNo: "PAY-APP-20260504-PRE",
        payOrderNo: "FKD-PRE-20260504",
        payType: "合同预付款",
        supCode: "SUP-009",
        supName: "无锡华润微电子封装有限公司",
        prepayNo: "PRE-20260504",
        relatedInoutNos: [],
        amount: 17505,
        auditStatus: "已线下打款标记",
        bankReceiptNo: "ICBC-20261121-77210",
        paidAt: "2026-11-21 16:15",
        kingdeeSyncStatus: "金蝶已核销",
        createdAt: "2026-11-20 14:00",
        currency: "CNY",
        bankName: "兴业银行无锡新吴支行",
        bankAccount: "4084 2010 0100 2918 45",
        kingdeeVoucherNo: "KD-FK-2026112104",
        approver: "阿兰（财务中心）",
      },
      {
        payAppNo: "PAY-APP-20260502",
        payType: "月结结算款",
        supCode: "SUP-007",
        supName: "苏州立讯精密结构件股份有限公司",
        reconNo: "REC-20260502",
        invoiceNo: "26322000000181094412",
        relatedInoutNos: ["CGRK-20260503", "CGRK-20260504", "CTCK-20260502"],
        amount: 41100,
        auditStatus: "审批通过待打款",
        kingdeeSyncStatus: "未推送",
        createdAt: "2026-11-27 16:00",
        currency: "CNY",
        bankName: "交通银行昆山开发区支行",
        bankAccount: "3256 0100 0018 0104 221",
        approver: "阿兰（财务中心）",
      },
    ],
    integrationTasks: [
      {
        id: "INT-1",
        direction: "SRM→ERP",
        bizType: "PO确认生成CGDD",
        bizNo: "PO-20260501",
        idempotentKey: "IDEM-PO-20260501-V1",
        status: "成功",
        retryCount: 0,
        updatedAt: "2026-11-12 10:12",
        latencyMs: 142,
        httpStatus: 200,
        idempotentBlockedCount: 1,
        requestPayload: JSON.stringify({ poNo: "PO-20260501", supCode: "SUP-001", contractNo: "CON-2026-001", totalAmount: 50000, lines: [{ lineNo: 1, spCode: "SP-1001", qty: 1000, priceTaxIncl: 50.0 }] }, null, 2),
        responsePayload: JSON.stringify({ code: 0, msg: "OK", erpCgddNo: "CGDD-20260501", lockStatus: "CONFIRMED" }, null, 2),
      },
      {
        id: "INT-2",
        direction: "SRM→ERP",
        bizType: "ASN转CGSHTZ",
        bizNo: "ASN-20260501",
        idempotentKey: "IDEM-ASN-20260501",
        status: "成功",
        retryCount: 0,
        updatedAt: "2026-11-16 09:22",
        latencyMs: 186,
        httpStatus: 200,
        idempotentBlockedCount: 0,
        requestPayload: JSON.stringify({ asnNo: "ASN-20260501", poNo: "PO-20260501", shipQty: 400, batchNo: "B260501", cartons: 4 }, null, 2),
        responsePayload: JSON.stringify({ code: 0, erpCgshtzNo: "CGSHTZ-20260501", wmsSync: true }, null, 2),
      },
      {
        id: "INT-3",
        direction: "SRM→金蝶",
        bizType: "付款单核销推送",
        bizNo: "FKD-20260500",
        idempotentKey: "IDEM-PAY-20260500",
        status: "成功",
        retryCount: 0,
        updatedAt: "2026-11-16 11:25",
        latencyMs: 312,
        httpStatus: 200,
        idempotentBlockedCount: 0,
        requestPayload: JSON.stringify({ payOrderNo: "FKD-20260500", payType: "合同预付款", supCode: "SUP-001", amount: 30000, bankReceiptNo: "BOC-20261116-99182" }, null, 2),
        responsePayload: JSON.stringify({ IsSuccess: true, BillNo: "FKD-20260500", VoucherNo: "KD-FK-2026111601" }, null, 2),
      },
      {
        id: "INT-4",
        direction: "SRM→ERP",
        bizType: "PO交期建议同步",
        bizNo: "PO-20260505",
        idempotentKey: "IDEM-PO-20260505-DELIV",
        status: "失败待重试",
        errorMsg: "ERP接口响应超时（504 Gateway Timeout），原单现场已保留，待同幂等键重试",
        retryCount: 1,
        updatedAt: "2026-11-27 18:12",
        latencyMs: 5004,
        httpStatus: 504,
        idempotentBlockedCount: 2,
        requestPayload: JSON.stringify({ poNo: "PO-20260505", lineNo: 1, originalDate: "2026-12-15", suggestedDate: "2026-12-18" }, null, 2),
        responsePayload: JSON.stringify({ code: 504, error: "Upstream ERP service timeout after 5000ms" }, null, 2),
      },
      {
        id: "INT-5",
        direction: "ERP→SRM",
        bizType: "WMS实收回传生成CGRK",
        bizNo: "CGRK-20260503",
        idempotentKey: "IDEM-CGRK-20260503",
        status: "成功",
        retryCount: 0,
        updatedAt: "2026-11-21 16:31",
        latencyMs: 95,
        httpStatus: 200,
        idempotentBlockedCount: 1,
        requestPayload: JSON.stringify({ erpDocNo: "CGRK-20260503", asnNo: "ASN-20260505", poNo: "PO-20260508", receivedQty: 3000, goodQty: 2900, defectQty: 100 }, null, 2),
        responsePayload: JSON.stringify({ code: 0, msg: "PO quota & ASN status updated" }, null, 2),
      },
      {
        id: "INT-6",
        direction: "ERP→金蝶",
        bizType: "采购入库暂估凭证同步",
        bizNo: "CGRK-20260504",
        idempotentKey: "IDEM-KD-ZG-2026112401",
        status: "成功",
        retryCount: 0,
        updatedAt: "2026-11-24 14:20",
        latencyMs: 268,
        httpStatus: 200,
        idempotentBlockedCount: 0,
        requestPayload: JSON.stringify({ docNo: "CGRK-20260504", supCode: "SUP-007", amountExclTax: 19646.02, taxRate: 13 }, null, 2),
        responsePayload: JSON.stringify({ IsSuccess: true, VoucherNo: "KD-ZG-2026112401" }, null, 2),
      },
      {
        id: "INT-7",
        direction: "SRM→ERP",
        bizType: "供应商主数据同步",
        bizNo: "SUP-011",
        idempotentKey: "IDEM-SUP-011-SYNC",
        status: "成功",
        retryCount: 0,
        updatedAt: "2026-10-28 14:35",
        latencyMs: 118,
        httpStatus: 200,
        idempotentBlockedCount: 0,
        requestPayload: JSON.stringify({ supCode: "SUP-011", creditCode: "91320583MA20L5519P", bankBranchCode: "308305011022" }, null, 2),
        responsePayload: JSON.stringify({ code: 0, erpSyncKey: "SYNC-SUP-011" }, null, 2),
      },
      {
        id: "INT-8",
        direction: "SRM→金蝶",
        bizType: "月结应付核销推送",
        bizNo: "FKD-20260505",
        idempotentKey: "IDEM-PAY-FKD-20260505",
        status: "成功",
        retryCount: 0,
        updatedAt: "2026-11-24 15:42",
        latencyMs: 284,
        httpStatus: 200,
        idempotentBlockedCount: 1,
        requestPayload: JSON.stringify({ payOrderNo: "FKD-20260505", reconNo: "REC-20260505", invoiceNo: "26442000000191108821", amount: 124010 }, null, 2),
        responsePayload: JSON.stringify({ IsSuccess: true, VoucherNo: "KD-FK-2026112401" }, null, 2),
      },
      {
        id: "INT-9",
        direction: "ERP→金蝶",
        bizType: "采购退库红字暂估冲回",
        bizNo: "CTCK-20260402",
        idempotentKey: "IDEM-KD-CT-20261024",
        status: "失败待重试",
        errorMsg: "金蝶云·星空期间[2026-10]已关账，需切换至当期[2026-11]会计期间重推",
        retryCount: 2,
        updatedAt: "2026-11-26 17:45",
        latencyMs: 412,
        httpStatus: 422,
        idempotentBlockedCount: 0,
        requestPayload: JSON.stringify({ docNo: "CTCK-20260402", period: "2026-10", amount: 470 }, null, 2),
        responsePayload: JSON.stringify({ IsSuccess: false, ErrorCode: "GL_PERIOD_CLOSED", Message: "Accounting period 2026-10 is closed" }, null, 2),
      },
      {
        id: "INT-10",
        direction: "SRM→ERP",
        bizType: "未发余额关单同步",
        bizNo: "PO-20260514",
        idempotentKey: "IDEM-CLOSE-PO-20260514",
        status: "成功",
        retryCount: 0,
        updatedAt: "2026-10-26 11:10",
        latencyMs: 131,
        httpStatus: 200,
        idempotentBlockedCount: 0,
        requestPayload: JSON.stringify({ poNo: "PO-20260514", closedQty: 1500, locked: true }, null, 2),
        responsePayload: JSON.stringify({ code: 0, erpClosed: true }, null, 2),
      },
    ],
    auditLogs: [
      {
        id: "LOG-1",
        time: "2026-11-28 10:18",
        actor: "吴强（顺德宏达）",
        channel: "供应商独立H5",
        action: "提交月台预约",
        target: "ASN-20260504",
        detail: "预约2026-11-29 10:00-11:00（2号月台），车牌 粤X·512A9，待宝安主仓仓管审核",
        ipAddress: "183.14.22.91",
        module: "发运与预约",
        result: "成功",
      },
      {
        id: "LOG-2",
        time: "2026-11-28 09:50",
        actor: "陆晓峰（无锡华润微）",
        channel: "供应商PC门户",
        action: "上传直送签收凭据",
        target: "ASN-20260508",
        detail: "上传强盛SMT车间接货暂存签字单.jpg，等待采购核验后进ERP代工逻辑仓",
        ipAddress: "58.215.104.33",
        module: "发运与预约",
        result: "成功",
      },
      {
        id: "LOG-3",
        time: "2026-11-27 18:10",
        actor: "何志明（惠州新能源）",
        channel: "供应商独立H5",
        action: "提交交期建议",
        target: "PO-20260505",
        detail: "原交期 2026-12-15 → 建议 2026-12-18（待采购审核生效），原因：正极材料排产顺延3天",
        ipAddress: "113.106.45.12",
        module: "交期协商",
        result: "成功",
      },
      {
        id: "LOG-4",
        time: "2026-11-27 15:40",
        actor: "李建国（强盛精工）",
        channel: "供应商PC门户",
        action: "发起新品准入申请",
        target: "PRD-APPLY-20260501",
        detail: "品类「半成品」，240W超薄氮化镓电源模块PCBA（含PVT工程签样报告）",
        ipAddress: "120.236.11.45",
        module: "商品打样",
        result: "成功",
      },
      {
        id: "LOG-5",
        time: "2026-11-27 14:20",
        actor: "沈志远（苏州立讯）",
        channel: "供应商PC门户",
        action: "登记发票并预校验",
        target: "26322000000181094412",
        detail: "关联对账单 REC-20260502，数电票格式/全司防重/三单金额一致预校验通过（¥41,100.00）",
        ipAddress: "221.224.88.19",
        module: "业财发票",
        result: "成功",
      },
      {
        id: "LOG-6",
        time: "2026-11-27 10:25",
        actor: "赵敏（珠海芯创）",
        channel: "供应商PC门户",
        action: "提交供方自注册准入",
        target: "SUP-APPLY-20260501",
        detail: "上传营业执照、开户许可证与ISO9001证书，待采购合规准入初审",
        ipAddress: "14.155.20.88",
        module: "供方准入",
        result: "成功",
      },
      {
        id: "LOG-7",
        time: "2026-11-26 16:00",
        actor: "唐晓玲（昆山彩美）",
        channel: "供应商PC门户",
        action: "在线确认对账单",
        target: "REC-20260504",
        detail: "双方确认 2026-11期 9%税率包材账单（¥23,100.00），解锁PC端开票申请",
        ipAddress: "180.108.92.14",
        module: "采购对账",
        result: "成功",
      },
      {
        id: "LOG-8",
        time: "2026-11-25 18:00",
        actor: "阿兰（财务中心）",
        channel: "采购PC工作台",
        action: "生成对账单",
        target: "REC-20260501",
        detail: "归集 CGRK-20260501、CGRK-20260502、CTCK-20260501、ADJ-20260501 与 PRE-20260501，应结净额 ¥68,000.00",
        ipAddress: "10.16.8.42",
        module: "采购对账",
        result: "成功",
      },
      {
        id: "LOG-9",
        time: "2026-11-24 15:40",
        actor: "阿兰（财务中心）",
        channel: "采购PC工作台",
        action: "线下打款标记推金蝶",
        target: "FKD-20260505",
        detail: "登记招行回单 CMB-20261124-88210，金额 ¥124,010.00 推送金蝶云·星空核销成功",
        ipAddress: "10.16.8.42",
        module: "付款核销",
        result: "成功",
      },
      {
        id: "LOG-10",
        time: "2026-11-23 11:40",
        actor: "宝安主仓IQC/WMS",
        channel: "系统集成",
        action: "回传采退出库单",
        target: "CTCK-20260502",
        detail: "PC外壳卡扣不良100套采退德邦退回，生成8D整改单 8D-20261122-004",
        ipAddress: "10.16.2.10",
        module: "退货管理",
        result: "成功",
      },
      {
        id: "LOG-11",
        time: "2026-11-22 14:40",
        actor: "谢文涛（安克瑞线缆）",
        channel: "供应商独立H5",
        action: "在线确认对账单",
        target: "REC-20260503",
        detail: "H5端核对 CGRK-20260505/0506 金额 ¥40,050.00 一致并确认",
        ipAddress: "113.87.190.22",
        module: "采购对账",
        result: "成功",
      },
      {
        id: "LOG-12",
        time: "2026-11-20 17:30",
        actor: "林涛（采购部）",
        channel: "采购PC工作台",
        action: "核验直送签收",
        target: "ASN-20260503",
        detail: "核验华科代工逻辑仓签收照片无误，驱动ERP生成 CGRK-20260502（1,620片）",
        ipAddress: "10.16.8.15",
        module: "发运与预约",
        result: "成功",
      },
      {
        id: "LOG-13",
        time: "2026-11-18 16:40",
        actor: "强盛ERP中枢",
        channel: "系统集成",
        action: "零收取消回传",
        target: "ASN-20260502",
        detail: "仓内回传实收=0，ERP取消 CGSHTZ-20260502，释放 200 件额度至 PO-20260501，未生成零数量入库单",
        ipAddress: "10.16.2.8",
        module: "收货实绩",
        result: "成功",
      },
      {
        id: "LOG-14",
        time: "2026-11-16 18:05",
        actor: "深圳宝安主仓WMS",
        channel: "系统集成",
        action: "缺量实收回传",
        target: "ASN-20260501",
        detail: "通知400件，实收380件生成 CGRK-20260501，少收20件自动回补 PO-20260501 可发额度",
        ipAddress: "10.16.2.10",
        module: "收货实绩",
        result: "成功",
      },
      {
        id: "LOG-15",
        time: "2026-11-16 09:05",
        actor: "陈仓库（强盛精工）",
        channel: "供应商PC门户",
        action: "作废并重打外箱码",
        target: "CTN-260501-000",
        detail: "因外箱水渍破损作废旧码并重打新箱码，WMS已锁定旧码禁止扫码入库",
        ipAddress: "120.236.11.45",
        module: "外箱条码",
        result: "成功",
      },
      {
        id: "LOG-16",
        time: "2026-11-12 10:12",
        actor: "李建国（强盛精工）",
        channel: "供应商PC门户",
        action: "确认接单推ERP",
        target: "PO-20260501",
        detail: "一对一幂等推ERP生成 CGDD-20260501 并固化协议价快照 ¥50.00/件",
        ipAddress: "120.236.11.45",
        module: "采购订单",
        result: "成功",
      },
      {
        id: "LOG-17",
        time: "2026-11-06 10:15",
        actor: "SRM发票防重引擎",
        channel: "系统集成",
        action: "发票金额差异拦截",
        target: "26442000000180033199",
        detail: "发票金额 ¥8,225.00 与异议后待核对账单 REC-20260403 净额 ¥7,755.00 不一致，自动预校验拦截",
        ipAddress: "10.16.2.5",
        module: "业财发票",
        result: "拦截",
      },
      {
        id: "LOG-18",
        time: "2026-10-26 11:10",
        actor: "周悦（采购部）",
        channel: "采购PC工作台",
        action: "未发余额关单",
        target: "PO-20260514",
        detail: "因包材版本切换关闭剩余1,500套余额并同步ERP，永久锁定后续ASN（不可反关闭）",
        ipAddress: "10.16.8.19",
        module: "采购订单",
        result: "成功",
      },
    ],
  };
}

function readStoredState(): SrmState {
  if (typeof window === "undefined") return createInitialSrmState();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createInitialSrmState();
    return JSON.parse(raw) as SrmState;
  } catch {
    return createInitialSrmState();
  }
}

let memoryState: SrmState = readStoredState();
const listeners = new Set<() => void>();

export function getSrmState(): SrmState {
  return memoryState;
}

function commitState(updater: (prev: SrmState) => SrmState) {
  memoryState = updater(memoryState);
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(memoryState));
    } catch {
      // ignore storage quota errors
    }
  }
  listeners.forEach((fn) => fn());
}

export function resetSrmDemoData() {
  commitState(() => createInitialSrmState());
}

export function useSrmState(): SrmState {
  const [state, setState] = useState<SrmState>(() => memoryState);
  useEffect(() => {
    const onChange = () => setState(memoryState);
    listeners.add(onChange);
    return () => {
      listeners.delete(onChange);
    };
  }, []);
  return state;
}

function prependLog(
  logs: AuditLogRecord[],
  actor: string,
  channel: AuditLogRecord["channel"],
  action: string,
  target: string,
  detail: string,
): AuditLogRecord[] {
  return [
    {
      id: `LOG-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      time: nowStr(),
      actor,
      channel,
      action,
      target,
      detail,
      result: "成功",
    },
    ...logs,
  ];
}

// ==========================================
// 业务规则校验与状态流转操作
// ==========================================

/** 下单三前置硬拦截校验 */
export function validatePoPrechecks(
  state: SrmState,
  supCode: string,
  spCode: string,
): { ok: boolean; reasons: string[]; supplier?: SupplierRecord; contract?: ContractRecord; catalog?: SupplyCatalogRecord } {
  const reasons: string[] = [];
  const supplier = state.suppliers.find((s) => s.supCode === supCode);
  if (!supplier) {
    return { ok: false, reasons: ["未找到对应供应商档案"] };
  }
  if (supplier.status === "暂停合作" || supplier.status === "已淘汰") {
    reasons.push(`供应商状态为「${supplier.status}」，触发异常断新单拦截（不影响在途老单履约）`);
  }
  if (supplier.licenseStatus === "已过期") {
    reasons.push(`供应商营业执照/核心资质已过期（${supplier.licenseExpiry}），硬性阻断建单`);
  }

  const validContract = state.contracts.find(
    (c) => c.supCode === supCode && c.auditStatus === "已审查生效" && c.expiryStatus !== "已过期",
  );
  if (!validContract) {
    reasons.push("缺少有效期内且已审查归档的合作框架协议或采购合同（一期无合同特批白名单）");
  }

  const catalog = state.supplyCatalog.find(
    (sc) => sc.supCode === supCode && sc.spCode === spCode && sc.effectiveStatus === "生效中",
  );
  if (!catalog) {
    reasons.push(`商品 ${spCode} 尚未对该供应商完成「供应商×商品」供货准入或含税协议价已失效`);
  }

  return {
    ok: reasons.length === 0,
    reasons,
    supplier,
    contract: validContract,
    catalog,
  };
}

export function createPurchaseOrderAction(params: {
  supCode: string;
  spCode: string;
  qty: number;
  destType: WarehouseDestType;
  destName: string;
  promisedDate: string;
  belowMoqReason?: string;
  actor: string;
  buyerDept?: string;
  deliveryAddress?: string;
  currency?: string;
  remark?: string;
}): { ok: boolean; message: string; poNo?: string } {
  const state = getSrmState();
  const check = validatePoPrechecks(state, params.supCode, params.spCode);
  if (!check.ok || !check.supplier || !check.contract || !check.catalog) {
    return { ok: false, message: check.reasons.join("；") };
  }
  if (params.qty <= 0) {
    return { ok: false, message: "订购数量必须大于 0" };
  }
  if (params.qty < check.catalog.moq && !params.belowMoqReason?.trim()) {
    return { ok: false, message: `订购数低于 MOQ（${check.catalog.moq}），请填写低于最小起订量说明` };
  }
  const sp = state.products.find((p) => p.spCode === params.spCode)!;
  const poNo = `PO-2026${String(Math.floor(1000 + Math.random() * 8999))}`;
  const totalAmount = Number((params.qty * check.catalog.agreedPriceTaxIncl).toFixed(2));
  const exclTax = Number((totalAmount / (1 + check.catalog.taxRate / 100)).toFixed(2));
  const newPo: PurchaseOrderRecord = {
    poNo,
    supCode: check.supplier.supCode,
    supName: check.supplier.name,
    contractNo: check.contract.contractNo,
    destType: params.destType,
    destName: params.destName,
    businessStatus: "待供应商确认",
    auditStatus: "已审核",
    erpSyncStatus: "未推送",
    publishedAt: nowStr(),
    hoursWaiting: 0,
    isOvertime24h: false,
    totalAmountTaxIncl: totalAmount,
    totalAmountExclTax: exclTax,
    buyerDept: params.buyerDept || check.contract.buyerDept || "供应链采购部",
    buyerName: params.actor.split("（")[0] || params.actor,
    purchaseOrg: "深圳强盛实业有限公司",
    currency: params.currency || "CNY",
    taxRate: check.catalog.taxRate,
    paymentTerm: check.contract.paymentTerm,
    deliveryAddress: params.deliveryAddress || params.destName,
    lines: [
      {
        lineNo: 1,
        spCode: sp.spCode,
        spName: sp.name,
        spec: sp.spec,
        unit: sp.unit,
        moq: check.catalog.moq,
        qty: params.qty,
        priceTaxIncl: check.catalog.agreedPriceTaxIncl,
        priceExclTax: Number((check.catalog.agreedPriceTaxIncl / (1 + check.catalog.taxRate / 100)).toFixed(2)),
        amountTaxIncl: totalAmount,
        taxRate: check.catalog.taxRate,
        promisedDate: params.promisedDate,
        erpPushableQty: params.qty,
        srmInTransitAsnQty: 0,
        erpReceivedQty: 0,
        erpReturnedQty: 0,
        supplierSkuCode: check.catalog.supplierSkuCode,
      },
    ],
    remark: params.remark || (params.belowMoqReason ? `低于MOQ放行原因：${params.belowMoqReason}` : "SRM三前置校验通过后建单发布"),
  };

  commitState((prev) => ({
    ...prev,
    purchaseOrders: [newPo, ...prev.purchaseOrders],
    auditLogs: prependLog(
      prev.auditLogs,
      params.actor,
      "采购PC工作台",
      "新建并发布PO",
      poNo,
      `供应商 ${check.supplier!.supCode}，商品 ${formatCodeName(sp.spCode, sp.name)} × ${params.qty}，带出含税协议价 ¥${check.catalog!.agreedPriceTaxIncl.toFixed(2)}`,
    ),
  }));
  return { ok: true, message: `已创建并发布 ${poNo} 至供应商门户（PC/H5）`, poNo };
}

export function confirmPurchaseOrderAction(params: {
  poNo: string;
  actor: string;
  channel: "PC门户" | "独立H5" | "采购代录";
  proxyBasis?: string;
}): { ok: boolean; message: string } {
  const state = getSrmState();
  const target = state.purchaseOrders.find((p) => p.poNo === params.poNo);
  if (!target) return { ok: false, message: "订单不存在" };
  if (params.channel === "采购代录" && !params.proxyBasis?.trim()) {
    return { ok: false, message: "采购代录必须填写代录依据与沟通凭据说明" };
  }
  const cgddNo = target.erpCgddNo ?? `CGDD-${target.poNo.replace("PO-", "")}`;
  commitState((prev) => ({
    ...prev,
    purchaseOrders: prev.purchaseOrders.map((po) =>
      po.poNo === params.poNo
        ? {
            ...po,
            erpCgddNo: cgddNo,
            businessStatus: "已确认履约中",
            erpSyncStatus: "已同步CGDD",
            confirmedAt: nowStr(),
            isOvertime24h: false,
            isProxyAction: params.channel === "采购代录" ? true : po.isProxyAction,
            proxyBasis: params.proxyBasis ?? po.proxyBasis,
          }
        : po,
    ),
    integrationTasks: [
      {
        id: `INT-${Date.now()}`,
        direction: "SRM→ERP",
        bizType: "PO确认生成CGDD",
        bizNo: params.poNo,
        idempotentKey: `IDEM-${params.poNo}-CONFIRM`,
        status: "成功",
        retryCount: 0,
        latencyMs: 138,
        httpStatus: 200,
        updatedAt: nowStr(),
      },
      ...prev.integrationTasks,
    ],
    auditLogs: prependLog(
      prev.auditLogs,
      params.actor,
      params.channel === "PC门户" ? "供应商PC门户" : params.channel === "独立H5" ? "供应商独立H5" : "采购PC工作台",
      params.channel === "采购代录" ? "采购代录确认接单" : "确认接单推ERP",
      params.poNo,
      `一对一幂等推ERP生成 ${cgddNo} 并固化协议价快照${params.proxyBasis ? `（代录依据：${params.proxyBasis}）` : ""}`,
    ),
  }));
  return { ok: true, message: `${params.poNo} 已确认接单，幂等推送ERP生成 ${cgddNo}` };
}

export function rejectPurchaseOrderAction(params: {
  poNo: string;
  reason: string;
  actor: string;
  channel: "PC门户" | "独立H5";
}) {
  if (!params.reason.trim()) return { ok: false, message: "拒绝接单必须填写拒绝原因" };
  commitState((prev) => ({
    ...prev,
    purchaseOrders: prev.purchaseOrders.map((po) =>
      po.poNo === params.poNo ? { ...po, businessStatus: "已拒绝", rejectReason: params.reason, isOvertime24h: false } : po,
    ),
    auditLogs: prependLog(
      prev.auditLogs,
      params.actor,
      params.channel === "PC门户" ? "供应商PC门户" : "供应商独立H5",
      "拒绝接单",
      params.poNo,
      `未推送ERP，原因：${params.reason}`,
    ),
  }));
  return { ok: true, message: `已退回 ${params.poNo} 至采购工作台` };
}

export function submitDeliverySuggestionAction(params: {
  poNo: string;
  suggestedDate: string;
  reason: string;
  actor: string;
  channel: "PC门户" | "独立H5" | "采购代录";
}) {
  const po = getSrmState().purchaseOrders.find((p) => p.poNo === params.poNo);
  if (!po || !po.lines[0]) return { ok: false, message: "未找到采购订单" };
  if (!params.suggestedDate || !params.reason.trim()) return { ok: false, message: "请填写建议交期与原因" };
  const line = po.lines[0];
  const sug: DeliverySuggestionRecord = {
    id: `SUG-${Date.now()}`,
    poNo: po.poNo,
    lineNo: line.lineNo,
    supCode: po.supCode,
    supName: po.supName,
    spCode: line.spCode,
    spName: line.spName,
    originalDate: line.promisedDate,
    suggestedDate: params.suggestedDate,
    reason: params.reason,
    channel: params.channel,
    status: "待采购裁决",
    createdAt: nowStr(),
    qty: line.qty,
    buyerOwner: po.buyerName,
  };
  commitState((prev) => ({
    ...prev,
    deliverySuggestions: [sug, ...prev.deliverySuggestions],
    purchaseOrders: prev.purchaseOrders.map((item) =>
      item.poNo === po.poNo ? { ...item, businessStatus: "交期协商中", isOvertime24h: false } : item,
    ),
    auditLogs: prependLog(
      prev.auditLogs,
      params.actor,
      params.channel === "PC门户" ? "供应商PC门户" : params.channel === "独立H5" ? "供应商独立H5" : "采购PC工作台",
      "提交交期建议",
      po.poNo,
      `原交期 ${line.promisedDate} → 建议 ${params.suggestedDate}（待采购审核生效），原因：${params.reason}`,
    ),
  }));
  return { ok: true, message: "交期建议已提交，等待采购审核确认后生效" };
}

export function decideDeliverySuggestionAction(sugId: string, accept: boolean, actor: string) {
  const sug = getSrmState().deliverySuggestions.find((s) => s.id === sugId);
  if (!sug) return;
  commitState((prev) => ({
    ...prev,
    deliverySuggestions: prev.deliverySuggestions.map((s) =>
      s.id === sugId ? { ...s, status: accept ? "已接受更新" : "已驳回" } : s,
    ),
    purchaseOrders: prev.purchaseOrders.map((po) => {
      if (po.poNo !== sug.poNo) return po;
      const cgdd = po.erpCgddNo ?? `CGDD-${po.poNo.replace("PO-", "")}`;
      return {
        ...po,
        erpCgddNo: accept ? cgdd : po.erpCgddNo,
        erpSyncStatus: accept ? "已同步CGDD" : po.erpSyncStatus,
        businessStatus: accept ? "已确认履约中" : "待供应商确认",
        lines: accept
          ? po.lines.map((l) => (l.lineNo === sug.lineNo ? { ...l, promisedDate: sug.suggestedDate } : l))
          : po.lines,
      };
    }),
    auditLogs: prependLog(
      prev.auditLogs,
      actor,
      "采购PC工作台",
      accept ? "接受交期建议" : "驳回交期建议",
      sug.poNo,
      accept ? `承诺交期更新为 ${sug.suggestedDate} 并同步ERP` : `驳回交期建议 ${sug.suggestedDate}，退回供应商重新确认`,
    ),
  }));
}

export function closePoRemainingBalanceAction(poNo: string, actor: string): { ok: boolean; message: string } {
  const po = getSrmState().purchaseOrders.find((p) => p.poNo === poNo);
  if (!po) return { ok: false, message: "订单不存在" };
  if (po.closedLocked) return { ok: false, message: "该订单已关闭且不可反关闭" };
  commitState((prev) => ({
    ...prev,
    purchaseOrders: prev.purchaseOrders.map((item) =>
      item.poNo === poNo
        ? {
            ...item,
            businessStatus: "已关闭",
            closedLocked: true,
            lines: item.lines.map((l) => ({ ...l, erpPushableQty: 0 })),
          }
        : item,
    ),
    auditLogs: prependLog(
      prev.auditLogs,
      actor,
      "采购PC工作台",
      "未发余额关单",
      poNo,
      "SRM单源主控关闭未发余额并同步ERP，永久锁定后续ASN（不可反关闭）",
    ),
  }));
  return { ok: true, message: `${poNo} 未发余额已关闭并同步ERP，不可反关闭` };
}

export function updateSupplierStatusAction(supCode: string, nextStatus: SupplierTierStatus, reason: string, actor: string) {
  commitState((prev) => ({
    ...prev,
    suppliers: prev.suppliers.map((s) =>
      s.supCode === supCode ? { ...s, status: nextStatus, statusReason: reason || s.statusReason } : s,
    ),
    auditLogs: prependLog(
      prev.auditLogs,
      actor,
      "采购PC工作台",
      "调整供应商状态",
      supCode,
      `状态变更至「${nextStatus}」${nextStatus === "暂停合作" || nextStatus === "已淘汰" ? "（仅断新单不断在途）" : ""}，原因：${reason || "常规维护"}`,
    ),
  }));
}

export function createAsnWithCartonsAction(params: {
  poNo: string;
  shipQty: number;
  batchNo: string;
  cartonCount: number;
  carrierInfo: string;
  slotWindow?: string;
  etaDate?: string;
  vehiclePlate?: string;
  actor: string;
  channel: "PC门户" | "采购代录";
  proxyBasis?: string;
}): { ok: boolean; message: string; asnNo?: string } {
  const state = getSrmState();
  const po = state.purchaseOrders.find((p) => p.poNo === params.poNo);
  if (!po || !po.lines[0]) return { ok: false, message: "未找到采购订单" };
  if (po.closedLocked || po.businessStatus === "已关闭") {
    return { ok: false, message: "该订单已关闭未发余额，禁止新建ASN" };
  }
  const line = po.lines[0];
  const maxShippable = Math.max(0, line.erpPushableQty - line.srmInTransitAsnQty);
  if (params.shipQty <= 0 || params.shipQty > maxShippable) {
    return {
      ok: false,
      message: `超可发额度硬拦截！本次最大可发 = ERP剩余可下推(${line.erpPushableQty}) - SRM在途(${line.srmInTransitAsnQty}) = ${maxShippable}（零超收容差）`,
    };
  }
  if (!params.batchNo.trim()) return { ok: false, message: "必须录入出厂产品批号" };
  if (params.cartonCount <= 0 || params.cartonCount > params.shipQty) {
    return { ok: false, message: "请输入有效外箱数（箱码装箱总数须严格等于ASN发货数量）" };
  }

  const asnNo = `ASN-2026${String(Math.floor(5050 + Math.random() * 4000))}`;
  const cgshtzNo = `CGSHTZ-${asnNo.replace("ASN-", "")}`;
  const baseQty = Math.floor(params.shipQty / params.cartonCount);
  const remainder = params.shipQty % params.cartonCount;
  const newCartons: CartonCodeRecord[] = Array.from({ length: params.cartonCount }, (_, idx) => ({
    cartonNo: `CTN-${asnNo.replace("ASN-", "")}-${String(idx + 1).padStart(3, "0")}`,
    asnNo,
    poNo: po.poNo,
    lineNo: line.lineNo,
    supCode: po.supCode,
    spCode: line.spCode,
    spName: line.spName,
    qty: baseQty + (idx === params.cartonCount - 1 ? remainder : 0),
    batchNo: params.batchNo,
    status: "有效",
    printedAt: nowStr(),
  }));

  const newAsn: AsnRecord = {
    asnNo,
    poNo: po.poNo,
    erpCgshtzNo: cgshtzNo,
    supCode: po.supCode,
    supName: po.supName,
    destType: po.destType,
    destName: po.destName,
    spCode: line.spCode,
    spName: line.spName,
    lineNo: line.lineNo,
    shipQty: params.shipQty,
    batchNo: params.batchNo,
    carrierInfo: params.carrierInfo || "专线送货",
    asnStatus: "已推ERP转通知",
    erpSyncStatus: "已生成CGSHTZ",
    isProxyAction: params.channel === "采购代录",
    proxyBasis: params.proxyBasis,
    erpReceivedQty: 0,
    erpGoodQty: 0,
    erpDefectQty: 0,
    cartonCount: params.cartonCount,
    vehiclePlate: params.vehiclePlate || "粤B·62A88",
    createdAt: nowStr(),
  };

  const newApt: DockAppointmentRecord = {
    id: `APT-${Date.now()}`,
    asnNo,
    poNo: po.poNo,
    supCode: po.supCode,
    supName: po.supName,
    destType: po.destType,
    destName: po.destName,
    slotWindow: po.destType === "自营仓" ? params.slotWindow || "2026-11-30 14:00-15:00（1号月台）" : undefined,
    etaDate: po.destType !== "自营仓" ? params.etaDate || "2026-11-30" : undefined,
    vehiclePlate: params.vehiclePlate || "粤B·62A88",
    cartonCount: params.cartonCount,
    status:
      po.destType === "自营仓"
        ? "待仓管审核"
        : po.destType === "三方仓"
          ? "ETA已报备"
          : "待采购核验签收",
    updatedAt: nowStr(),
  };

  commitState((prev) => ({
    ...prev,
    asns: [newAsn, ...prev.asns],
    cartonCodes: [...newCartons, ...prev.cartonCodes],
    dockAppointments: [newApt, ...prev.dockAppointments],
    purchaseOrders: prev.purchaseOrders.map((item) =>
      item.poNo === po.poNo
        ? {
            ...item,
            lines: item.lines.map((l) =>
              l.lineNo === line.lineNo
                ? { ...l, erpPushableQty: Math.max(0, l.erpPushableQty - params.shipQty) }
                : l,
            ),
          }
        : item,
    ),
    auditLogs: prependLog(
      prev.auditLogs,
      params.actor,
      params.channel === "PC门户" ? "供应商PC门户" : "采购PC工作台",
      "创建ASN并生成通用箱码",
      asnNo,
      `绑定 ${po.poNo}，发货 ${params.shipQty}，批号 ${params.batchNo}，生成 ${params.cartonCount} 个跨仓外箱码并推ERP转为 ${cgshtzNo}`,
    ),
  }));

  return { ok: true, message: `${asnNo} 已生成 ${params.cartonCount} 个外箱码并推ERP转为 ${cgshtzNo}`, asnNo };
}

export function voidAndReissueCartonAction(cartonNo: string, reason: string, actor: string) {
  const target = getSrmState().cartonCodes.find((c) => c.cartonNo === cartonNo);
  if (!target || target.status === "已作废") return;
  const newCarton: CartonCodeRecord = {
    ...target,
    cartonNo: `${target.cartonNo}-R`,
    status: "有效",
    voidReason: undefined,
    printedAt: nowStr(),
  };
  commitState((prev) => ({
    ...prev,
    cartonCodes: [
      newCarton,
      ...prev.cartonCodes.map((c) =>
        c.cartonNo === cartonNo ? { ...c, status: "已作废" as const, voidReason: reason || "破损换标作废" } : c,
      ),
    ],
    auditLogs: prependLog(
      prev.auditLogs,
      actor,
      "供应商PC门户",
      "作废并重打外箱码",
      cartonNo,
      `旧箱码 ${cartonNo} 置为已作废（WMS禁收），重打新码 ${newCarton.cartonNo}（数量守恒 ${target.qty}）`,
    ),
  }));
}

export function reviewDockAppointmentAction(aptId: string, approve: boolean, rejectReason: string, actor: string) {
  const apt = getSrmState().dockAppointments.find((a) => a.id === aptId);
  if (!apt) return;
  commitState((prev) => ({
    ...prev,
    dockAppointments: prev.dockAppointments.map((a) =>
      a.id === aptId
        ? {
            ...a,
            status:
              a.destType === "自营仓"
                ? approve
                  ? "已批准月台"
                  : "已驳回重约"
                : approve
                  ? "已核验入代工仓"
                  : "待采购核验签收",
            rejectReason: approve ? undefined : rejectReason || "月台排班冲突，请改约其他时段",
            updatedAt: nowStr(),
          }
        : a,
    ),
    auditLogs: prependLog(
      prev.auditLogs,
      actor,
      "采购PC工作台",
      approve ? "批准预约/核验签收" : "驳回预约",
      apt.asnNo,
      approve ? `${apt.destName} 协同已通过` : `驳回原因：${rejectReason || "排班已满"}`,
    ),
  }));
}

export function uploadDirectReceiptPhotoAction(aptId: string, fileName: string, actor: string, channel: "PC门户" | "独立H5") {
  commitState((prev) => ({
    ...prev,
    dockAppointments: prev.dockAppointments.map((a) =>
      a.id === aptId
        ? { ...a, receiptAttachment: fileName, status: "待采购核验签收", updatedAt: nowStr() }
        : a,
    ),
    auditLogs: prependLog(
      prev.auditLogs,
      actor,
      channel === "独立H5" ? "供应商独立H5" : "供应商PC门户",
      "上传直送加工厂签收凭据",
      aptId,
      `上传签收照片 ${fileName}，等待采购核验后进ERP代工逻辑仓`,
    ),
  }));
}

/** 模拟ERP/WMS一次最终收货回传 */
export function mockWmsReceiveAction(asnNo: string, mode: "full" | "short" | "zero" | "over", actor: string): { ok: boolean; message: string } {
  const state = getSrmState();
  const asn = state.asns.find((a) => a.asnNo === asnNo);
  if (!asn) return { ok: false, message: "未找到ASN单据" };
  if (mode === "over") {
    return {
      ok: false,
      message: `ERP超量拒收拦截：WMS回传实收(${asn.shipQty + 20}) > CGSHTZ通知数(${asn.shipQty})，ERP接口已直接拒绝过账！`,
    };
  }
  const po = state.purchaseOrders.find((p) => p.poNo === asn.poNo);
  const matchedLine = po?.lines.find((l) => l.lineNo === asn.lineNo) ?? po?.lines[0];
  const price = matchedLine?.priceTaxIncl ?? 50;
  const taxRate = matchedLine?.taxRate ?? 13;

  if (mode === "zero") {
    commitState((prev) => ({
      ...prev,
      asns: prev.asns.map((a) =>
        a.asnNo === asnNo ? { ...a, asnStatus: "零收取消", erpReceivedQty: 0 } : a,
      ),
      purchaseOrders: prev.purchaseOrders.map((p) =>
        p.poNo === asn.poNo
          ? {
              ...p,
              lines: p.lines.map((l) =>
                l.lineNo === asn.lineNo ? { ...l, erpPushableQty: l.erpPushableQty + asn.shipQty } : l,
              ),
            }
          : p,
      ),
      auditLogs: prependLog(
        prev.auditLogs,
        actor,
        "系统集成",
        "Mock仓库零收取消",
        asnNo,
        `实收=0，ERP取消 ${asn.erpCgshtzNo ?? asnNo}，不生成零数量CGRK，释放 ${asn.shipQty} 额度回原PO`,
      ),
    }));
    return { ok: true, message: `${asnNo} 已执行零收取消，释放 ${asn.shipQty} 件额度回 ${asn.poNo}` };
  }

  const received = mode === "full" ? asn.shipQty : Math.max(1, Math.floor(asn.shipQty * 0.9));
  const diff = asn.shipQty - received;
  const cgrkNo = `CGRK-2026${String(Math.floor(5100 + Math.random() * 4000))}`;
  const amountTaxIncl = Number((received * price).toFixed(2));
  const newInout: ErpInoutRecord = {
    erpDocNo: cgrkNo,
    docType: "CGRK",
    supCode: asn.supCode,
    supName: asn.supName,
    poNo: asn.poNo,
    asnNo: asn.asnNo,
    spCode: asn.spCode,
    spName: asn.spName,
    destName: asn.destName,
    qty: received,
    goodQty: received,
    defectQty: 0,
    priceTaxIncl: price,
    amountTaxIncl,
    taxRate,
    amountExclTax: Number((amountTaxIncl / (1 + taxRate / 100)).toFixed(2)),
    currency: "CNY",
    batchNo: asn.batchNo,
    wmsBatchNo: `WMS-${nowStr().slice(5, 10).replace("-", "")}-01`,
    reconLocked: false,
    kingdeeEstimateStatus: "已推暂估",
    auditedAt: nowStr(),
  };

  commitState((prev) => ({
    ...prev,
    asns: prev.asns.map((a) =>
      a.asnNo === asnNo
        ? {
            ...a,
            asnStatus: mode === "full" ? "全额实收" : "部分实收",
            erpReceivedQty: received,
            erpGoodQty: received,
            wmsBatchNo: newInout.wmsBatchNo,
          }
        : a,
    ),
    erpInouts: [newInout, ...prev.erpInouts],
    purchaseOrders: prev.purchaseOrders.map((p) =>
      p.poNo === asn.poNo
        ? {
            ...p,
            businessStatus: "部分收货",
            lines: p.lines.map((l) =>
              l.lineNo === asn.lineNo
                ? {
                    ...l,
                    erpReceivedQty: l.erpReceivedQty + received,
                    erpPushableQty: l.erpPushableQty + diff,
                  }
                : l,
            ),
          }
        : p,
    ),
    auditLogs: prependLog(
      prev.auditLogs,
      actor,
      "系统集成",
      mode === "full" ? "Mock仓库全额实收" : "Mock仓库缺量实收",
      cgrkNo,
      `通知 ${asn.shipQty}，实收 ${received} 生成 ${cgrkNo}，${diff > 0 ? `少收 ${diff} 自动回补 ${asn.poNo} 可发额度` : "全额入账"}`,
    ),
  }));
  return {
    ok: true,
    message: `WMS回传实收 ${received} 件，ERP已生成 ${cgrkNo}${diff > 0 ? `（少收 ${diff} 件已回补原PO额度）` : ""}`,
  };
}

export function confirmReturnAction(erpDocNo: string, trackingNo: string, actor: string, channel: "PC门户" | "独立H5") {
  commitState((prev) => ({
    ...prev,
    erpInouts: prev.erpInouts.map((d) =>
      d.erpDocNo === erpDocNo
        ? {
            ...d,
            returnConfirmStatus: trackingNo.trim() ? "退货已发运" : "供应商已确认",
            returnTrackingNo: trackingNo.trim() || d.returnTrackingNo,
          }
        : d,
    ),
    auditLogs: prependLog(
      prev.auditLogs,
      actor,
      channel === "独立H5" ? "供应商独立H5" : "供应商PC门户",
      "确认采购退货",
      erpDocNo,
      `供应商确认知悉采退单${trackingNo.trim() ? `并回填退货单号 ${trackingNo.trim()}` : ""}（采退不恢复原PO可发额度）`,
    ),
  }));
}

export function confirmOrDisputeReconAction(params: {
  reconNo: string;
  confirm: boolean;
  reason?: string;
  actor: string;
  channel: "PC门户" | "独立H5";
}) {
  if (!params.confirm && !params.reason?.trim()) {
    return { ok: false, message: "发起异议退回必须标注差异行与原因说明" };
  }
  const target = getSrmState().reconStatements.find((r) => r.reconNo === params.reconNo);
  if (!target) return { ok: false, message: "未找到对账单" };
  commitState((prev) => ({
    ...prev,
    reconStatements: prev.reconStatements.map((r) =>
      r.reconNo === params.reconNo
        ? {
            ...r,
            status: params.confirm ? "已确认待开票" : "异议退回",
            confirmChannel: params.confirm ? params.channel : undefined,
            confirmedAt: params.confirm ? nowStr() : undefined,
            disputeChannel: params.confirm ? undefined : params.channel,
            disputeReason: params.confirm ? undefined : params.reason,
          }
        : r,
    ),
    erpInouts: params.confirm
      ? prev.erpInouts
      : prev.erpInouts.map((doc) =>
          target.docNos.includes(doc.erpDocNo) ? { ...doc, reconLocked: false, lockedReconNo: undefined } : doc,
        ),
    auditLogs: prependLog(
      prev.auditLogs,
      params.actor,
      params.channel === "独立H5" ? "供应商独立H5" : "供应商PC门户",
      params.confirm ? "在线确认对账单" : "对账单异议退回",
      params.reconNo,
      params.confirm
        ? `双方对账确认一致（¥${target.netPayableAmount.toLocaleString()}），解锁PC端开票申请`
        : `退回原因：${params.reason}，已释放关联 CGRK/CTCK 锁定待源头核实重取`,
    ),
  }));
  return {
    ok: true,
    message: params.confirm ? `${params.reconNo} 已确认一致，已解锁开票申请` : `${params.reconNo} 已异议退回采购/财务源头核实`,
  };
}

export function registerInvoiceAction(params: {
  reconNo: string;
  invoiceNo: string;
  invoiceType: InvoiceRecord["invoiceType"];
  amountTaxIncl: number;
  attachmentName: string;
  actor: string;
}): { ok: boolean; message: string } {
  const state = getSrmState();
  const recon = state.reconStatements.find((r) => r.reconNo === params.reconNo);
  if (!recon) return { ok: false, message: "未找到对账单" };
  if (recon.status !== "已确认待开票") {
    return { ok: false, message: "违反「先对账确认后开票」规则：该对账单尚未双方确认！" };
  }
  const dup = state.invoices.some((i) => i.invoiceNo === params.invoiceNo.trim());
  if (dup) {
    return { ok: false, message: `全司发票号防重拦截：发票号码 ${params.invoiceNo} 已存在！` };
  }
  if (Math.abs(params.amountTaxIncl - recon.netPayableAmount) > 0.01) {
    return {
      ok: false,
      message: `金额预校验不通过：录入发票金额 ¥${params.amountTaxIncl.toFixed(2)} 与对账单应结金额 ¥${recon.netPayableAmount.toFixed(2)} 不一致`,
    };
  }
  const taxRate = recon.taxRate ?? 13;
  const amountExclTax = Number((params.amountTaxIncl / (1 + taxRate / 100)).toFixed(2));
  const taxAmount = Number((params.amountTaxIncl - amountExclTax).toFixed(2));
  const inv: InvoiceRecord = {
    id: `INV-${Date.now()}`,
    invoiceNo: params.invoiceNo.trim(),
    invoiceType: params.invoiceType,
    supCode: recon.supCode,
    supName: recon.supName,
    reconNo: recon.reconNo,
    amountTaxIncl: params.amountTaxIncl,
    taxRate,
    amountExclTax,
    taxAmount,
    currency: "CNY",
    buyerTaxNoMatch: true,
    duplicateCheckPassed: true,
    precheckStatus: "预校验通过",
    auditStatus: "待财务复核",
    threeWayMatchStatus: "三单匹配通过",
    attachmentName: params.attachmentName || `数电票_${params.invoiceNo}.pdf`,
    createdAt: nowStr(),
  };
  const payApp: PaymentRecord = {
    payAppNo: `PAY-APP-2026${String(Math.floor(5100 + Math.random() * 4000))}`,
    payType: "月结结算款",
    supCode: recon.supCode,
    supName: recon.supName,
    reconNo: recon.reconNo,
    invoiceNo: inv.invoiceNo,
    relatedInoutNos: recon.docNos,
    amount: recon.netPayableAmount,
    auditStatus: "待财务审批",
    kingdeeSyncStatus: "未推送",
    currency: "CNY",
    createdAt: nowStr(),
  };
  commitState((prev) => ({
    ...prev,
    invoices: [inv, ...prev.invoices],
    payments: [payApp, ...prev.payments],
    reconStatements: prev.reconStatements.map((r) =>
      r.reconNo === recon.reconNo ? { ...r, status: "已开票待付款" } : r,
    ),
    auditLogs: prependLog(
      prev.auditLogs,
      params.actor,
      "供应商PC门户",
      "登记发票并预校验",
      inv.invoiceNo,
      `关联对账单 ${recon.reconNo}，数电票格式/全司防重/金额一致预校验通过，生成付款申请 ${payApp.payAppNo}`,
    ),
  }));
  return { ok: true, message: `发票 ${inv.invoiceNo} 预校验通过，已联动生成付款申请 ${payApp.payAppNo}` };
}

export function markOfflinePaidAndPushKingdeeAction(payAppNo: string, bankReceiptNo: string, actor: string): { ok: boolean; message: string } {
  if (!bankReceiptNo.trim()) return { ok: false, message: "请填写线下网银打款回单号" };
  const payOrderNo = `FKD-${payAppNo.replace("PAY-APP-", "")}`;
  commitState((prev) => ({
    ...prev,
    payments: prev.payments.map((p) =>
      p.payAppNo === payAppNo
        ? {
            ...p,
            payOrderNo,
            auditStatus: "已线下打款标记",
            bankReceiptNo: bankReceiptNo.trim(),
            paidAt: nowStr(),
            kingdeeSyncStatus: "金蝶已核销",
            kingdeeVoucherNo: `KD-FK-${Date.now().toString().slice(-8)}`,
          }
        : p,
    ),
    integrationTasks: [
      {
        id: `INT-${Date.now()}`,
        direction: "SRM→金蝶",
        bizType: "付款单核销推送",
        bizNo: payOrderNo,
        idempotentKey: `IDEM-${payOrderNo}`,
        status: "成功",
        retryCount: 0,
        latencyMs: 265,
        httpStatus: 200,
        updatedAt: nowStr(),
      },
      ...prev.integrationTasks,
    ],
    auditLogs: prependLog(
      prev.auditLogs,
      actor,
      "采购PC工作台",
      "线下打款标记推金蝶",
      payOrderNo,
      `登记网银回单 ${bankReceiptNo} 生成正式《付款单》，携带对账发票与关联CGRK/CTCK幂等推送金蝶云·星空核销成功`,
    ),
  }));
  return { ok: true, message: `已生成正式《付款单》${payOrderNo} 并推送金蝶云·星空完成应付核销` };
}

export function retryIntegrationTaskAction(taskId: string, actor: string) {
  const task = getSrmState().integrationTasks.find((t) => t.id === taskId);
  if (!task) return;
  commitState((prev) => ({
    ...prev,
    integrationTasks: prev.integrationTasks.map((t) =>
      t.id === taskId
        ? { ...t, status: "成功", errorMsg: undefined, httpStatus: 200, latencyMs: 145, retryCount: t.retryCount + 1, updatedAt: nowStr() }
        : t,
    ),
    auditLogs: prependLog(
      prev.auditLogs,
      actor,
      "采购PC工作台",
      "同幂等键重推成功",
      task.bizNo,
      `使用原幂等键 ${task.idempotentKey} 重试恢复成功，未产生重复单据`,
    ),
  }));
}

export function addSubAccountAction(params: {
  supCode: string;
  supName: string;
  loginIdentity: string;
  holderName: string;
  actor: string;
}): { ok: boolean; message: string } {
  if (!params.loginIdentity.trim() || !params.holderName.trim()) {
    return { ok: false, message: "请填写登录手机号/邮箱与使用人姓名" };
  }
  const acc: PortalAccountRecord = {
    accountId: `ACC-${Date.now().toString().slice(-4)}`,
    supCode: params.supCode,
    supName: params.supName,
    accountType: "子账号",
    loginIdentity: params.loginIdentity.trim(),
    holderName: params.holderName.trim(),
    status: "启用",
    lastLoginAt: "-",
    lastChannel: "未登录",
    createdAt: nowStr(),
  };
  commitState((prev) => ({
    ...prev,
    portalAccounts: [acc, ...prev.portalAccounts],
    auditLogs: prependLog(
      prev.auditLogs,
      params.actor,
      "供应商PC门户",
      "主账号自助新增同权限子账号",
      acc.accountId,
      `为 ${params.supCode} 开通子账号 ${acc.loginIdentity}（${acc.holderName}），与主账号共享一致菜单视图，操作留痕到人`,
    ),
  }));
  return { ok: true, message: `子账号 ${acc.loginIdentity} 已开通，通行PC与独立H5端` };
}

export function toggleAccountStatusAction(accountId: string, actor: string, channel: "采购PC工作台" | "供应商PC门户") {
  commitState((prev) => ({
    ...prev,
    portalAccounts: prev.portalAccounts.map((a) =>
      a.accountId === accountId ? { ...a, status: a.status === "启用" ? "已停用" : "启用" } : a,
    ),
    auditLogs: prependLog(
      prev.auditLogs,
      actor,
      channel,
      "切换门户账号状态",
      accountId,
      "账号凭证启停变更（独立于SUP档案，不影响历史业务单据流转）",
    ),
  }));
}

export function getToneByStatus(status: string): Tone {
  if (["合格", "有效", "已审查生效", "已同步ERP", "已同步CGDD", "已生成CGSHTZ", "全额实收", "已批准月台", "已核验入代工仓", "ETA已报备", "已审核生效", "已打款可冲抵", "已冲抵清零", "预校验通过", "已审通过", "三单匹配通过", "已线下打款标记", "金蝶已核销", "成功", "启用", "样品已确认", "生效中", "已确认履约中", "全部收货", "已通过", "已通过建SP", "已结清"].includes(status)) {
    return "green";
  }
  if (["观察", "临期", "临期预警", "待供应商确认", "待审核", "待财务审查", "待上传盖章件", "待品质审核", "待采购裁决", "待仓管审核", "待采购核验签收", "部分收货", "部分实收", "交期协商中", "待财务复核", "待财务审批", "审批通过待打款", "已确认待开票", "待线下打款", "待推送", "待签样", "待核验"].includes(status)) {
    return "orange";
  }
  if (["暂停合作", "已淘汰", "已过期", "同步异常", "失败待重试", "已驳回", "已驳回重约", "已拒绝", "异议退回", "零收取消", "已作废", "校验异常", "金额差异预警", "推送异常", "已失效"].includes(status)) {
    return "red";
  }
  if (["已开票待付款", "已推暂估", "供应商已确认", "退货已发运", "已接受更新"].includes(status)) {
    return "blue";
  }
  return "gray";
}

export function auditOnboardingAction(id: string, approve: boolean, rejectReason: string, actor: string) {
  const ob = getSrmState().onboardings.find((o) => o.id === id);
  if (!ob) return;
  const supCode = `SUP-${String(100 + getSrmState().suppliers.length + 1)}`;
  commitState((prev) => {
    const nextSuppliers = approve
      ? [
          {
            supCode,
            name: ob.companyName,
            shortName: ob.companyName.slice(0, 6),
            creditCode: ob.creditCode,
            taxNo: ob.creditCode,
            categoryScope: ob.categoryScope,
            isStrategicEquity: false,
            status: "合格" as const,
            licenseExpiry: "2028-12-31",
            licenseStatus: "有效" as const,
            bankName: ob.bankName,
            bankAccount: ob.bankAccount,
            bankBranchCode: ob.bankBranchCode,
            contactName: ob.contactName,
            contactPhone: ob.contactPhone,
            portalEnabled: true,
            erpSyncStatus: "已同步ERP" as const,
            erpSyncKey: `SYNC-${supCode}`,
            region: ob.region,
            paymentTerm: ob.expectedPaymentTerm || "月结30天",
            currency: "CNY",
            taxRate: ob.taxRate ?? 13,
            createdAt: nowStr(),
          },
          ...prev.suppliers,
        ]
      : prev.suppliers;
    const nextAccounts = approve
      ? [
          {
            accountId: `ACC-${Date.now().toString().slice(-4)}`,
            supCode,
            supName: ob.companyName,
            accountType: "主账号" as const,
            loginIdentity: ob.contactPhone,
            holderName: ob.contactName,
            status: "启用" as const,
            lastLoginAt: "-",
            lastChannel: "未登录" as const,
            createdAt: nowStr(),
          },
          ...prev.portalAccounts,
        ]
      : prev.portalAccounts;
    return {
      ...prev,
      onboardings: prev.onboardings.map((o) =>
        o.id === id
          ? {
              ...o,
              auditStatus: approve ? "已通过" : "已驳回",
              rejectReason: approve ? undefined : rejectReason,
              generatedSupCode: approve ? supCode : undefined,
              erpSyncStatus: approve ? "已同步" : "未触发",
              reviewer: actor,
            }
          : o,
      ),
      suppliers: nextSuppliers,
      portalAccounts: nextAccounts,
      auditLogs: prependLog(
        prev.auditLogs,
        actor,
        "采购PC工作台",
        approve ? "准入审查通过建SUP" : "驳回供应商准入",
        ob.applyNo,
        approve
          ? `幂等推ERP生成共用编码 ${supCode}，并同步开通PC/H5门户主账号 ${ob.contactPhone}`
          : `驳回原因：${rejectReason}`,
      ),
    };
  });
}

export function createNewProductAction(params: {
  supCode: string;
  name: string;
  spec: string;
  category: string;
  unit: string;
  quotePrice: number;
  actor: string;
  channel: "采购PC工作台" | "供应商PC门户";
}): { ok: boolean; message: string } {
  if (!["成品", "半成品", "核心主料/包材"].includes(params.category)) {
    return {
      ok: false,
      message: `品类边界硬拦截：「${params.category}」属于零碎BOM辅料或非生产物资，严禁纳入SRM与ERP共用SP主数据池！`,
    };
  }
  const sup = getSrmState().suppliers.find((s) => s.supCode === params.supCode);
  if (!sup) return { ok: false, message: "请选择关联供应商" };
  const np: ProductOnboardingRecord = {
    id: `NP-${Date.now()}`,
    applyNo: `PRD-APPLY-2026${String(Math.floor(5100 + Math.random() * 4000))}`,
    supCode: sup.supCode,
    supName: sup.name,
    name: params.name,
    spec: params.spec,
    category: params.category,
    unit: params.unit || "件",
    taxRate: 13,
    quotePrice: params.quotePrice,
    sampleNote: "待寄送工程样品确认",
    attachments: [`${params.name}_规格书.pdf`],
    auditStatus: "待品质审核",
    createdAt: nowStr(),
  };
  commitState((prev) => ({
    ...prev,
    productOnboardings: [np, ...prev.productOnboardings],
    auditLogs: prependLog(
      prev.auditLogs,
      params.actor,
      params.channel,
      "发起新品准入申请",
      np.applyNo,
      `品类「${params.category}」，${params.name}（待产品/品质单级审核后同步ERP生成唯一SP）`,
    ),
  }));
  return { ok: true, message: `新品准入申请 ${np.applyNo} 已提交，待产品品质单级审核` };
}

export function approveNewProductAction(id: string, actor: string) {
  const np = getSrmState().productOnboardings.find((p) => p.id === id);
  if (!np || np.auditStatus !== "待品质审核") return;
  const spCode = `SP-${1001 + getSrmState().products.length}`;
  const cat = np.category as ProductCategory;
  commitState((prev) => ({
    ...prev,
    productOnboardings: prev.productOnboardings.map((item) =>
      item.id === id ? { ...item, auditStatus: "已通过建SP", generatedSpCode: spCode } : item,
    ),
    products: [
      {
        spCode,
        name: np.name,
        spec: np.spec,
        category: cat,
        unit: np.unit,
        taxRate: np.taxRate,
        sampleStatus: "样品已确认",
        erpSyncStatus: "已同步ERP",
        updatedAt: nowStr(),
      },
      ...prev.products,
    ],
    supplyCatalog: [
      {
        id: `SC-${Date.now()}`,
        supCode: np.supCode,
        supName: np.supName,
        spCode,
        spName: np.name,
        category: cat,
        supplierSkuCode: `SUP-SKU-${spCode.replace("SP-", "")}`,
        moq: np.moq ?? 500,
        leadTimeDays: np.leadTimeDays ?? 14,
        taxRate: np.taxRate,
        agreedPriceTaxIncl: np.quotePrice,
        priceExclTax: Number((np.quotePrice / (1 + np.taxRate / 100)).toFixed(2)),
        validFrom: "2026-11-28",
        validTo: "2027-12-31",
        effectiveStatus: "生效中",
        priceVersion: "V1.0",
        updatedAt: nowStr(),
      },
      ...prev.supplyCatalog,
    ],
    auditLogs: prependLog(
      prev.auditLogs,
      actor,
      "采购PC工作台",
      "新品准入通过并建SP",
      spCode,
      `幂等推送ERP生成唯一SP编码 ${spCode}，自动生效 ${np.supCode} 首供准入关系`,
    ),
  }));
}

export function bindSecondSupplierAction(params: {
  spCode: string;
  supCode: string;
  moq: number;
  leadTimeDays: number;
  price: number;
  supplierSkuCode: string;
  actor: string;
}): { ok: boolean; message: string } {
  const state = getSrmState();
  const sp = state.products.find((p) => p.spCode === params.spCode);
  const sup = state.suppliers.find((s) => s.supCode === params.supCode);
  if (!sp || !sup) return { ok: false, message: "请选择有效的SP商品与供应商" };
  const exists = state.supplyCatalog.some((c) => c.spCode === params.spCode && c.supCode === params.supCode);
  if (exists) return { ok: false, message: `${sup.supCode} 已绑定 ${sp.spCode}，请直接在目录调整协议价` };
  const sc: SupplyCatalogRecord = {
    id: `SC-${Date.now()}`,
    supCode: sup.supCode,
    supName: sup.name,
    spCode: sp.spCode,
    spName: sp.name,
    category: sp.category,
    supplierSkuCode: params.supplierSkuCode || `V2-${sp.spCode}`,
    moq: params.moq,
    leadTimeDays: params.leadTimeDays,
    taxRate: sp.taxRate,
    agreedPriceTaxIncl: params.price,
    priceExclTax: Number((params.price / (1 + sp.taxRate / 100)).toFixed(2)),
    validFrom: "2026-11-28",
    validTo: "2027-12-31",
    effectiveStatus: "生效中",
    priceVersion: "V1.0（二供绑定）",
    updatedAt: nowStr(),
  };
  commitState((prev) => ({
    ...prev,
    supplyCatalog: [sc, ...prev.supplyCatalog],
    auditLogs: prependLog(
      prev.auditLogs,
      params.actor,
      "采购PC工作台",
      "一品多供增绑二供",
      `${sup.supCode}×${sp.spCode}`,
      `直接引用既有 ${sp.spCode} 增绑供货关系（未新建重复SP编码），含税协议价 ¥${params.price.toFixed(2)}`,
    ),
  }));
  return { ok: true, message: `已引用既有 ${sp.spCode} 成功绑定二供 ${sup.shortName}` };
}

export function updateCatalogPriceAction(id: string, nextPrice: number, actor: string) {
  const item = getSrmState().supplyCatalog.find((c) => c.id === id);
  if (!item || nextPrice <= 0) return;
  commitState((prev) => ({
    ...prev,
    supplyCatalog: prev.supplyCatalog.map((c) =>
      c.id === id
        ? {
            ...c,
            prevPriceTaxIncl: c.agreedPriceTaxIncl,
            agreedPriceTaxIncl: nextPrice,
            priceExclTax: Number((nextPrice / (1 + c.taxRate / 100)).toFixed(2)),
            priceVersion: `V${Number(c.priceVersion.replace(/[^0-9.]/g, "") || "1") + 1}.0`,
            updatedAt: nowStr(),
          }
        : c,
    ),
    auditLogs: prependLog(
      prev.auditLogs,
      actor,
      "采购PC工作台",
      "调整含税协议价",
      `${item.supCode}×${item.spCode}`,
      `协议价 ¥${item.agreedPriceTaxIncl.toFixed(2)} → ¥${nextPrice.toFixed(2)}（仅作用于调价后新建PO，不回改在途订单成交快照）`,
    ),
  }));
}

export function createDeductionAction(params: {
  supCode: string;
  direction: "扣款" | "费用加计";
  category: DeductionRecord["category"];
  amount: number;
  basisDocNo: string;
  reason: string;
  actor: string;
}) {
  const sup = getSrmState().suppliers.find((s) => s.supCode === params.supCode);
  if (!sup) return;
  const adj: DeductionRecord = {
    adjNo: `ADJ-2026${String(Math.floor(5100 + Math.random() * 4000))}`,
    supCode: sup.supCode,
    supName: sup.name,
    direction: params.direction,
    category: params.category,
    amount: params.amount,
    basisDocNo: params.basisDocNo,
    reason: params.reason,
    auditStatus: "已审核生效",
    reconLocked: false,
    currency: "CNY",
    creator: params.actor,
    createdAt: nowStr(),
  };
  commitState((prev) => ({
    ...prev,
    deductions: [adj, ...prev.deductions],
    auditLogs: prependLog(
      prev.auditLogs,
      params.actor,
      "采购PC工作台",
      "创建并审核扣款调整单",
      adj.adjNo,
      `${params.direction} ¥${params.amount.toFixed(2)}，依据单号 ${params.basisDocNo}`,
    ),
  }));
}

export function createPrepaymentAction(params: {
  supCode: string;
  poNo: string;
  applyAmount: number;
  actor: string;
  channel: "采购PC工作台" | "供应商PC门户";
}): { ok: boolean; message: string } {
  const state = getSrmState();
  const po = state.purchaseOrders.find((p) => p.poNo === params.poNo && p.supCode === params.supCode);
  if (!po || !po.erpCgddNo) {
    return { ok: false, message: "预付申请必须关联已确认并推送ERP的采购订单（CGDD）" };
  }
  const pre: PrepaymentRecord = {
    prepayNo: `PRE-2026${String(Math.floor(5100 + Math.random() * 4000))}`,
    supCode: po.supCode,
    supName: po.supName,
    contractNo: po.contractNo,
    poNo: po.poNo,
    applyAmount: params.applyAmount,
    paidAmount: 0,
    offsetUsedAmount: 0,
    remainingOffsetAmount: 0,
    status: "待财务审核",
    currency: "CNY",
    applicant: params.actor,
    createdAt: nowStr(),
  };
  commitState((prev) => ({
    ...prev,
    prepayments: [pre, ...prev.prepayments],
    auditLogs: prependLog(
      prev.auditLogs,
      params.actor,
      params.channel,
      "发起合同预付款申请",
      pre.prepayNo,
      `关联有效合同 ${po.contractNo} 及已确认订单 ${po.poNo}，申请预付 ¥${params.applyAmount.toFixed(2)}`,
    ),
  }));
  return { ok: true, message: `预付款申请 ${pre.prepayNo} 已提交财务审核` };
}

export function approvePrepaymentAndMarkPaidAction(prepayNo: string, bankReceiptNo: string, actor: string) {
  const pre = getSrmState().prepayments.find((p) => p.prepayNo === prepayNo);
  if (!pre) return;
  const payOrderNo = `FKD-PRE-${prepayNo.replace("PRE-", "")}`;
  commitState((prev) => ({
    ...prev,
    prepayments: prev.prepayments.map((p) =>
      p.prepayNo === prepayNo
        ? {
            ...p,
            paidAmount: p.applyAmount,
            remainingOffsetAmount: p.applyAmount,
            status: "已打款可冲抵",
            bankReceiptNo: bankReceiptNo || `BOC-${Date.now().toString().slice(-6)}`,
          }
        : p,
    ),
    payments: [
      {
        payAppNo: `PAY-APP-${prepayNo}`,
        payOrderNo,
        payType: "合同预付款",
        supCode: pre.supCode,
        supName: pre.supName,
        prepayNo: pre.prepayNo,
        relatedInoutNos: [],
        amount: pre.applyAmount,
        auditStatus: "已线下打款标记",
        bankReceiptNo: bankReceiptNo || `BOC-${Date.now().toString().slice(-6)}`,
        paidAt: nowStr(),
        kingdeeSyncStatus: "金蝶已核销",
        currency: "CNY",
        createdAt: nowStr(),
      },
      ...prev.payments,
    ],
    auditLogs: prependLog(
      prev.auditLogs,
      actor,
      "采购PC工作台",
      "预付款打款确认推金蝶",
      prepayNo,
      `生成预付《付款单》${payOrderNo} 推金蝶，累加待冲抵预付余额 ¥${pre.applyAmount.toFixed(2)}`,
    ),
  }));
}

export function approvePaymentAppAction(payAppNo: string, actor: string) {
  commitState((prev) => ({
    ...prev,
    payments: prev.payments.map((p) =>
      p.payAppNo === payAppNo ? { ...p, auditStatus: "审批通过待打款", approver: actor } : p,
    ),
    auditLogs: prependLog(
      prev.auditLogs,
      actor,
      "采购PC工作台",
      "审批付款申请单",
      payAppNo,
      "财务单级审批通过，等待线下网银打款并登记回单",
    ),
  }));
}

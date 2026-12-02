/** 启用状态 */
export type EnableStatus = 'enabled' | 'disabled'

/** 端类型：采购协同工作台 / 供应商门户端 */
export type PortalEnd = 'buyer' | 'supplier'

/** 通用状态色调 */
export type StatusTone = 'primary' | 'green' | 'orange' | 'red' | 'gray' | 'purple'

/** 下拉选项 */
export interface Option<T extends string = string> {
  label: string
  value: T
}

/** 通用单据状态 */
export type OrderStatus = 'draft' | 'pending' | 'approved' | 'partial' | 'completed' | 'closed'

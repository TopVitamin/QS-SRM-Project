import { getToneByStatus, type Tone } from '@/data/srmWorkspace'
import type { EnableStatus, Option, OrderStatus, StatusTone } from '@/types'

interface DictItem {
  label: string
  tone: StatusTone
}

export const enableStatusDict: Record<EnableStatus, DictItem> = {
  enabled: { label: '启用', tone: 'green' },
  disabled: { label: '停用', tone: 'gray' },
}

export const orderStatusDict: Record<OrderStatus, DictItem> = {
  draft: { label: '草稿', tone: 'gray' },
  pending: { label: '待审核', tone: 'orange' },
  approved: { label: '已审核', tone: 'primary' },
  partial: { label: '部分完成', tone: 'purple' },
  completed: { label: '已完成', tone: 'green' },
  closed: { label: '已关闭', tone: 'red' },
}

export function dictToOptions<T extends string>(dict: Record<T, DictItem>): Option<T>[] {
  return (Object.keys(dict) as T[]).map((value) => ({ value, label: dict[value].label }))
}

export function stringsToOptions(items: readonly string[]): Option[] {
  return items.map((s) => ({ label: s, value: s }))
}

/** 将 srmWorkspace 状态色映射为 StatusBadge 色调 */
export function mapSrmTone(tone: Tone): StatusTone {
  if (tone === 'blue') return 'primary'
  return tone
}

export function getSrmStatusTone(status: string): StatusTone {
  if (status === '部分收货' || status === '部分实收') return 'primary'
  return mapSrmTone(getToneByStatus(status))
}

/** 下拉框中代表“全部”的值 */
export const ALL = 'all'

export const money = (n: number, digits = 2) =>
  `¥${n.toLocaleString('zh-CN', { minimumFractionDigits: digits, maximumFractionDigits: digits })}`
export const moneyShort = (n: number) => (Math.abs(n) >= 10000 ? `¥${(n / 10000).toFixed(n >= 1e6 ? 0 : 1)}万` : money(n, 0))
export const qty = (n: number) => n.toLocaleString('zh-CN')
export const md = (d?: string) => (d ? d.slice(5, 10).replace('-', '/') : '—')
export const mdhm = (d?: string) => (d ? `${d.slice(5, 10).replace('-', '/')} ${d.slice(11, 16)}` : '—')
export const codeName = (code: string, name: string) => `${code} ${name}`
const WEEK = ['周日', '周一', '周二', '周三', '周四', '周五', '周六']
export const weekday = (d: string) => WEEK[new Date(d).getDay()]
export const addDays = (d: string, n: number) => {
  const t = new Date(d)
  t.setDate(t.getDate() + n)
  return t.toISOString().slice(0, 10)
}

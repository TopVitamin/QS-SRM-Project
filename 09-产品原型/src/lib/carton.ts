import type { ASN, SupplyRel } from '@/store/types'

export interface Carton { no: string; seq: string; qty: number; batch: string; kg: number; tail: boolean; sp: string; line: number }

/** 跨仓通用外箱码：QS + 供应商编码 + 发货单流水 + 箱序（供应商前缀保证全局唯一） */
export function makeCartons(asn: Pick<ASN, 'no' | 'sup' | 'lines'>, relOf: (sp: string) => SupplyRel | undefined): Carton[] {
  const out: Carton[] = []
  const total = asn.lines.reduce((n, l) => n + Math.ceil(l.qty / (relOf(l.sp)?.boxQty ?? l.qty)), 0)
  let k = 0
  for (const l of asn.lines) {
    const r = relOf(l.sp)
    const per = r?.boxQty ?? l.qty
    const n = Math.ceil(l.qty / per)
    for (let i = 0; i < n; i++) {
      k++
      const q = i === n - 1 ? l.qty - per * (n - 1) : per
      out.push({
        no: `QS${asn.sup.replace('SUP-', '')}${asn.no.replace('ASN-', '').replace('-', '')}${String(k).padStart(3, '0')}`,
        seq: `${k}/${total}`,
        qty: q,
        batch: l.batch,
        kg: r ? Math.round((r.boxKg * q) / per * 10) / 10 : 0,
        tail: q < per,
        sp: l.sp,
        line: l.line,
      })
    }
  }
  return out
}

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { NOW, seed } from './seed'
import type { ASN, Appointment, DB, Invoice, LineChange, LogItem, PO, Risk, Schedule, Statement } from './types'

const KEY = 'qs-srm-proto-v2'

function load(): DB {
  try {
    const raw = localStorage.getItem(KEY)
    if (raw) return JSON.parse(raw) as DB
  } catch {
    /* ignore */
  }
  return structuredClone(seed)
}

/* ---------------- 纯函数选择器 ---------------- */

export const hoursSince = (from?: string, to = NOW) => {
  if (!from) return 0
  return Math.floor((new Date(to.replace(' ', 'T')).getTime() - new Date(from.replace(' ', 'T')).getTime()) / 3600000)
}
export const daysBetween = (from: string, to: string) =>
  Math.round((new Date(to).getTime() - new Date(from).getTime()) / 86400000)

export const lineAmount = (l: { qty: number; price: number }) => l.qty * l.price
export const poAmount = (po: PO) => po.lines.reduce((s, l) => s + lineAmount(l), 0)
export const poQty = (po: PO) => po.lines.reduce((s, l) => s + l.qty, 0)
export const schedTarget = (s: Schedule) => s.promiseQty ?? s.needQty
export const schedDate = (s: Schedule) => s.promiseDate ?? s.needDate
/** 供应商视角的可发数量（演示口径：ERP 剩余可下推 − 已提交未转通知在途，零容差） */
export const schedRemaining = (s: Schedule) => Math.max(0, schedTarget(s) - s.shipped)

export function statementTotals(st: Statement) {
  const inAmt = st.lines.filter((l) => l.type === '入库').reduce((s, l) => s + l.qty * l.price, 0)
  const retAmt = st.lines.filter((l) => l.type === '采退').reduce((s, l) => s + l.qty * l.price, 0)
  const adj = st.adjustments.reduce((s, a) => s + a.amount, 0)
  const total = inAmt - retAmt + adj - st.prepay
  const disputes = st.lines.filter((l) => l.dispute).length + st.adjustments.filter((a) => a.dispute).length
  return { inAmt, retAmt, adj, prepay: st.prepay, total, disputes }
}

export function timeoutInfo(po: PO) {
  if (po.status !== '待确认' || !po.publishedAt) return null
  const pending = po.lines.some((l) => l.response === '待回复')
  if (!pending) return null
  const h = hoursSince(po.publishedAt)
  return { hours: h, over: Math.max(0, h - 24), overdue: h >= 24, viewed: !!po.viewedAt }
}

/* ---------------- 待办 ---------------- */

export type TaskLevel = '紧急' | '今天' | '关注'
export interface Task {
  id: string
  kind: string
  level: TaskLevel
  title: string
  desc: string
  link: string
  at: string
  ref?: { po?: string; line?: number; sched?: string; id?: string }
  group: '订单' | '到货' | '结算' | '主数据' | '系统'
}

export function buyerTasks(db: DB, supName: (c: string) => string): Task[] {
  const t: Task[] = []
  for (const po of db.pos) {
    for (const l of po.lines) {
      for (const s of l.schedules) {
        if (s.risk)
          t.push({ id: `risk-${po.no}-${s.no}`, kind: '交期风险', level: '紧急', group: '订单', link: `/buyer/order-lines?focus=${po.no}:${s.no}`, at: s.risk.at,
            title: `${supName(po.sup)} 报告交期风险 · ${s.risk.reason}`, desc: `${po.no} 计划行 ${s.no}：${schedDate(s).slice(5)} → ${s.risk.newDate.slice(5)}`, ref: { po: po.no, line: l.no, sched: s.no } })
        if (s.proposal)
          t.push({ id: `prop-${po.no}-${s.no}`, kind: '交期建议', level: '今天', group: '订单', link: `/buyer/order-lines?focus=${po.no}:${s.no}`, at: s.proposal.at,
            title: `${supName(po.sup)} 建议新交期`, desc: `${po.no} 计划行 ${s.no}：要求 ${s.needDate.slice(5)}，建议 ${s.proposal.date.slice(5)}`, ref: { po: po.no, line: l.no, sched: s.no } })
      }
    }
    const to = timeoutInfo(po)
    if (to?.overdue)
      t.push({ id: `to-${po.no}`, kind: '超时未确认', level: '紧急', group: '订单', link: `/buyer/orders/${po.no}`, at: po.publishedAt!,
        title: `${supName(po.sup)} 超时 ${to.over} 小时未确认`, desc: `${po.no} · 已发布 ${to.hours} 小时 · ${to.viewed ? '已查看未回复' : '尚未查看'}${db.suppliers.find((x) => x.code === po.sup)?.portal === '未开通' ? ' · 供应商未上线，可代录' : ''}`, ref: { po: po.no } })
    if (po.status === '待审核')
      t.push({ id: `ap-${po.no}`, kind: '订单待审核', level: '今天', group: '订单', link: `/buyer/orders/${po.no}`, at: po.created, title: `订单待审核`, desc: `${po.no} · ${supName(po.sup)}`, ref: { po: po.no } })
    if (po.status === '变更待确认' && po.change)
      t.push({ id: `chg-${po.no}`, kind: '变更待供应商确认', level: '关注', group: '订单', link: `/buyer/orders/${po.no}`, at: po.change.at,
        title: `等待 ${supName(po.sup)} 确认变更`, desc: `${po.no} 行 ${po.change.line} ${po.change.field}：${po.change.from} → ${po.change.to}`, ref: { po: po.no } })
    if (po.erp === '同步失败')
      t.push({ id: `erp-${po.no}`, kind: '推送 ERP 失败', level: '关注', group: '系统', link: `/buyer/integration`, at: po.respondedAt ?? po.created, title: '订单推送 ERP 失败', desc: `${po.no} · 接口超时，已自动重试 3 次`, ref: { po: po.no } })
  }
  for (const a of db.appointments.filter((x) => x.status === '待审核' && x.wh === 'WH-SZ01'))
    t.push({ id: `appt-${a.id}`, kind: '月台预约待审核', level: '今天', group: '到货', link: `/buyer/dock?date=${a.date}`, at: a.date, title: `${a.sup} 申请 ${a.date.slice(5)} ${a.slot}`, desc: `宝安主仓 · ${a.boxes} 箱 · ${a.plate}`, ref: { id: a.id } })
  for (const s of db.asns.filter((x) => x.signoff === '待核验'))
    t.push({ id: `sign-${s.no}`, kind: '直送签收待核验', level: '今天', group: '到货', link: `/buyer/asn?focus=${s.no}`, at: s.eta, title: '直送签收凭据待核验', desc: `${s.no} · ${supName(s.sup)} → 代工厂`, ref: { id: s.no } })
  for (const st of db.statements.filter((x) => x.status === '供应商有异议'))
    t.push({ id: `rec-${st.no}`, kind: '对账异议', level: '今天', group: '结算', link: `/buyer/statements/${st.no}`, at: st.sentAt ?? st.generated, title: `${supName(st.sup)} 对账单有异议`, desc: `${st.no} · ${statementTotals(st).disputes} 条差异待核实`, ref: { id: st.no } })
  for (const c of db.contracts) {
    const d = daysBetween(NOW.slice(0, 10), c.end)
    if (c.review === '审查通过' && d >= 0 && d <= 30)
      t.push({ id: `con-${c.no}`, kind: '合同临期', level: '关注', group: '主数据', link: `/buyer/suppliers/${c.sup}`, at: c.end, title: `合同 ${d} 天后到期`, desc: `${supName(c.sup)} · ${c.title} · 到期后阻断新建订单`, ref: { id: c.no } })
  }
  for (const r of db.supply)
    for (const c of r.certs)
      if (c.expire !== '长期' && c.expire !== '—' && daysBetween(NOW.slice(0, 10), c.expire) <= 30)
        t.push({ id: `cert-${r.sup}-${r.sp}-${c.type}`, kind: '合规文件到期', level: daysBetween(NOW.slice(0, 10), c.expire) < 0 ? '紧急' : '关注', group: '主数据', link: `/buyer/products?focus=${r.sp}`, at: c.expire,
          title: `${c.type} ${daysBetween(NOW.slice(0, 10), c.expire) < 0 ? '已过期' : '即将到期'}`, desc: `${supName(r.sup)} · ${r.sp} · 有效期 ${c.expire}`, ref: { id: r.sp } })
  const order: Record<TaskLevel, number> = { 紧急: 0, 今天: 1, 关注: 2 }
  return t.sort((a, b) => order[a.level] - order[b.level] || b.at.localeCompare(a.at))
}

export function supplierTasks(db: DB, sup: string): Task[] {
  const t: Task[] = []
  for (const po of db.pos.filter((p) => p.sup === sup)) {
    if (po.status === '待确认' && po.lines.some((l) => l.response === '待回复')) {
      const to = timeoutInfo(po)
      t.push({ id: `cf-${po.no}`, kind: '待接单', level: to?.overdue ? '紧急' : '今天', group: '订单', link: `/portal/orders/${po.no}`, at: po.publishedAt!,
        title: to?.overdue ? `已超时 ${to.over} 小时，请尽快回复` : `新订单待确认（剩余 ${24 - (to?.hours ?? 0)} 小时）`, desc: `${po.no} · ${po.lines.length} 行 · 交期 ${po.lines[0].schedules[0].needDate.slice(5)} 起`, ref: { po: po.no } })
    }
    if (po.status === '变更待确认' && po.change)
      t.push({ id: `chg-${po.no}`, kind: '变更待确认', level: '紧急', group: '订单', link: `/portal/orders/${po.no}`, at: po.change.at,
        title: `采购变更了订单，请确认`, desc: `${po.no} 行 ${po.change.line} ${po.change.field}：${po.change.from} → ${po.change.to}`, ref: { po: po.no } })
    for (const l of po.lines)
      for (const s of l.schedules) {
        if (s.inquiry === '待回复')
          t.push({ id: `inq-${po.no}-${s.no}`, kind: '交期问询', level: '今天', group: '订单', link: `/portal/orders/${po.no}`, at: s.needDate, title: '请回复能否按期交货', desc: `${po.no} 计划行 ${s.no} · 交期 ${schedDate(s).slice(5)}`, ref: { po: po.no } })
        if (po.status === '履约中' && po.erp === '已同步' && schedRemaining(s) > 0 && daysBetween(NOW.slice(0, 10), schedDate(s)) <= 7)
          t.push({ id: `ship-${po.no}-${s.no}`, kind: '近 7 天需发货', level: daysBetween(NOW.slice(0, 10), schedDate(s)) <= 3 ? '紧急' : '今天', group: '到货', link: `/portal/ship`, at: schedDate(s),
            title: `计划行 ${s.no} 需在 ${schedDate(s).slice(5)} 前送达`, desc: `${po.no} · 剩余可发 ${schedRemaining(s).toLocaleString()}`, ref: { po: po.no } })
      }
  }
  for (const r of db.returns.filter((x) => x.sup === sup && x.status === '待供应商确认'))
    t.push({ id: `ret-${r.no}`, kind: '退货待确认', level: '今天', group: '到货', link: `/portal/returns`, at: r.created, title: '采购退货待确认', desc: `${r.no} · ${r.qty} PCS · ${r.reason}` })
  for (const a of db.asns.filter((x) => x.sup === sup && x.signoff === '待上传'))
    t.push({ id: `sg-${a.no}`, kind: '上传签收单', level: '今天', group: '到货', link: `/portal/asn`, at: a.eta, title: '直送到厂后请上传签收单', desc: `${a.no} · 预计 ${a.eta.slice(5)}` })
  for (const st of db.statements.filter((x) => x.sup === sup && x.status === '待供应商确认'))
    t.push({ id: `st-${st.no}`, kind: '对账待确认', level: '今天', group: '结算', link: `/portal/statements/${st.no}`, at: st.sentAt!, title: `${st.period} 对账单待确认`, desc: `${st.no} · 应结 ¥${statementTotals(st).total.toLocaleString()}` })
  for (const st of db.statements.filter((x) => x.sup === sup && x.status === '已确认'))
    t.push({ id: `inv-${st.no}`, kind: '待开票', level: '关注', group: '结算', link: `/portal/statements/${st.no}`, at: st.confirmedAt!, title: `${st.period} 对账已确认，请登记发票`, desc: `${st.no} · ¥${statementTotals(st).total.toLocaleString()}` })
  const s = db.suppliers.find((x) => x.code === sup)
  for (const lic of s?.licenses ?? [])
    if (lic.expire !== '长期' && daysBetween(NOW.slice(0, 10), lic.expire) <= 30)
      t.push({ id: `lic-${lic.name}`, kind: '资质到期', level: '关注', group: '主数据', link: '/portal/company', at: lic.expire, title: `${lic.name} 将于 ${lic.expire} 到期`, desc: '请上传新证照，过期将影响新订单' })
  const order: Record<TaskLevel, number> = { 紧急: 0, 今天: 1, 关注: 2 }
  return t.sort((a, b) => order[a.level] - order[b.level] || a.at.localeCompare(b.at))
}

/* ---------------- Context ---------------- */

type Mut = (d: DB) => void

export interface LineResponse {
  line: number
  sched: string
  accept: number
  delay?: { qty: number; date: string; reason: string }
  reject?: { qty: number; reason: string }
}

function useActions(update: (fn: Mut) => void) {
  const log = (po: PO, item: Omit<LogItem, 'at'>) => po.log.push({ at: NOW, ...item })
  const find = (d: DB, no: string) => d.pos.find((p) => p.no === no)!
  const allAccepted = (po: PO) => po.lines.every((l) => l.response === '已接受')
  const syncIfDone = (d: DB, po: PO, who: string, end: LogItem['end']) => {
    if (po.status === '待确认' && allAccepted(po)) {
      po.status = '履约中'
      po.erp = '已同步'
      po.erpNo = po.erpNo ?? `CGDD-20261202-${po.no.slice(-4)}`
      log(po, { who, end, action: '全部行已达成一致，订单生效' })
      log(po, { who: '系统', end: '系统', action: '推送 ERP 成功', detail: po.erpNo })
      d.integration.unshift({ id: `INT-${Date.now() % 100000}`, target: 'ERP', direction: '推送', object: '采购订单', doc: po.no, status: '成功', at: NOW, tries: 1, msg: `已生成 ${po.erpNo}` })
    }
  }

  return {
    reset: () => update((d) => Object.assign(d, structuredClone(seed))),

    acceptProposal: (no: string, lineNo: number, schedNo: string) =>
      update((d) => {
        const po = find(d, no)
        const l = po.lines.find((x) => x.no === lineNo)!
        const s = l.schedules.find((x) => x.no === schedNo)!
        if (!s.proposal) return
        s.promiseDate = s.proposal.date
        s.promiseQty = s.proposal.qty
        log(po, { who: '张伟', end: '采购端', action: `接受交期建议`, detail: `计划行 ${schedNo} 承诺交期 ${s.proposal.date}` })
        delete s.proposal
        if (l.schedules.every((x) => !x.proposal)) l.response = '已接受'
        syncIfDone(d, po, '张伟', '采购端')
      }),

    rejectProposal: (no: string, lineNo: number, schedNo: string, reason: string) =>
      update((d) => {
        const po = find(d, no)
        const l = po.lines.find((x) => x.no === lineNo)!
        const s = l.schedules.find((x) => x.no === schedNo)!
        delete s.proposal
        l.response = '待回复'
        log(po, { who: '张伟', end: '采购端', action: '驳回交期建议，退回供应商重新回复', detail: `计划行 ${schedNo}：${reason}` })
      }),

    acceptRisk: (no: string, lineNo: number, schedNo: string, split: boolean) =>
      update((d) => {
        const po = find(d, no)
        const l = po.lines.find((x) => x.no === lineNo)!
        const idx = l.schedules.findIndex((x) => x.no === schedNo)
        const s = l.schedules[idx]
        if (!s.risk) return
        const r = s.risk
        if (split && r.partialQty) {
          const rest = schedTarget(s) - r.partialQty
          s.promiseQty = r.partialQty
          s.needQty = r.partialQty
          const ns: Schedule = { no: `${schedNo}B`, needDate: s.needDate, needQty: rest, promiseDate: r.newDate, promiseQty: rest, shipped: 0, received: 0 }
          l.schedules.splice(idx + 1, 0, ns)
          log(po, { who: '张伟', end: '采购端', action: '拆分接受交期风险', detail: `${schedNo} 原期交 ${r.partialQty.toLocaleString()}，${ns.no} ${rest.toLocaleString()} 改至 ${r.newDate}` })
        } else {
          s.promiseDate = r.newDate
          log(po, { who: '张伟', end: '采购端', action: '接受新交期', detail: `计划行 ${schedNo} 承诺交期改为 ${r.newDate}` })
        }
        delete s.risk
        log(po, { who: '系统', end: '系统', action: '交期变更已同步 ERP', detail: po.erpNo })
      }),

    rejectRisk: (no: string, lineNo: number, schedNo: string, reason: string) =>
      update((d) => {
        const po = find(d, no)
        const s = po.lines.find((x) => x.no === lineNo)!.schedules.find((x) => x.no === schedNo)!
        delete s.risk
        log(po, { who: '张伟', end: '采购端', action: '驳回新交期，要求按原期交付', detail: reason })
      }),

    remind: (no: string) =>
      update((d) => {
        const po = find(d, no)
        log(po, { who: '张伟', end: '采购端', action: '催办', detail: '已通过站内信和微信服务号提醒业务接单人' })
      }),

    proxyConfirm: (no: string, basis: string) =>
      update((d) => {
        const po = find(d, no)
        po.lines.forEach((l) => {
          l.response = '已接受'
          l.schedules.forEach((s) => {
            s.promiseDate = s.needDate
            s.promiseQty = s.needQty
          })
        })
        po.proxy = true
        po.respondedAt = NOW
        log(po, { who: '张伟（代录）', end: '采购端', action: '代供应商确认接单', detail: `代录依据：${basis}` })
        syncIfDone(d, po, '张伟（代录）', '采购端')
      }),

    startChange: (no: string, change: LineChange & { line: number }) =>
      update((d) => {
        const po = find(d, no)
        po.change = change
        po.status = '变更待确认'
        po.erp = '待同步变更'
        po.version += 1
        log(po, { who: '张伟', end: '采购端', action: '发起变更，等待供应商确认', detail: `行 ${change.line} ${change.field}：${change.from} → ${change.to}；原因：${change.reason}` })
      }),

    withdrawChange: (no: string) =>
      update((d) => {
        const po = find(d, no)
        po.change = undefined
        po.status = '履约中'
        po.erp = '已同步'
        po.version -= 1
        log(po, { who: '张伟', end: '采购端', action: '撤回变更' })
      }),

    submitPO: (no: string) =>
      update((d) => {
        const po = find(d, no)
        po.status = '待审核'
        po.approval = '审核中'
        log(po, { who: '张伟', end: '采购端', action: '提交审核' })
      }),
    approvePO: (no: string) =>
      update((d) => {
        const po = find(d, no)
        po.status = '待发布'
        po.approval = '已通过'
        log(po, { who: '陈刚', end: '采购端', action: '审核通过' })
      }),
    publishPO: (no: string) =>
      update((d) => {
        const po = find(d, no)
        po.status = '待确认'
        po.publishedAt = NOW
        log(po, { who: '张伟', end: '采购端', action: '发布给供应商', detail: '已推送站内待办和微信服务号消息' })
      }),
    addPOs: (list: PO[]) => update((d) => d.pos.unshift(...list)),

    retryIntegration: (id: string) =>
      update((d) => {
        const it = d.integration.find((x) => x.id === id)!
        it.tries += 1
        it.status = '成功'
        it.at = NOW
        if (it.doc.startsWith('PO-')) {
          const po = d.pos.find((p) => p.no === it.doc)
          if (po && po.erp === '同步失败') {
            po.erp = '已同步'
            po.erpNo = `CGDD-20261202-${po.no.slice(-4)}`
            it.msg = `重推成功，已生成 ${po.erpNo}（同一幂等键，未重复建单）`
            log(po, { who: '张伟', end: '采购端', action: '手动重推 ERP 成功', detail: po.erpNo })
          }
        } else if (it.doc.startsWith('ASN-')) {
          const a = d.asns.find((x) => x.no === it.doc)
          if (a) {
            a.status = '已生成通知'
            a.noticeNo = `CGSHTZ-20261202-${a.no.slice(-4)}`
            it.msg = `ERP 校验通过，已生成 ${a.noticeNo}`
          }
        }
      }),

    approveAppointment: (id: string, dock: number) =>
      update((d) => {
        const a = d.appointments.find((x) => x.id === id)!
        a.status = '已批准'
        a.dock = dock
      }),
    rejectAppointment: (id: string, reason: string) =>
      update((d) => {
        const a = d.appointments.find((x) => x.id === id)!
        a.status = '已退回'
        a.note = `退回原因：${reason}`
      }),
    verifySignoff: (no: string) =>
      update((d) => {
        const a = d.asns.find((x) => x.no === no)!
        a.signoff = '已核验'
        a.status = '已收货'
        a.cgrk = `CGRK-20261202-${a.no.slice(-4)}`
        a.lines.forEach((l) => (l.received = l.qty))
        const po = d.pos.find((p) => p.no === a.po)!
        a.lines.forEach((al) => {
          const s = po.lines.find((x) => x.no === al.line)!.schedules.find((x) => x.no === al.sched)!
          s.received += al.qty
        })
        log(po, { who: '张伟', end: '采购端', action: '核验直送签收单', detail: `${a.no} 已在 ERP 代工逻辑仓确认入库 ${a.cgrk}` })
      }),

    sendStatement: (no: string) =>
      update((d) => {
        const s = d.statements.find((x) => x.no === no)!
        s.status = '待供应商确认'
        s.sentAt = NOW
      }),
    resolveDispute: (no: string, withdrawAdj: boolean) =>
      update((d) => {
        const s = d.statements.find((x) => x.no === no)!
        if (withdrawAdj) s.adjustments = s.adjustments.filter((a) => !a.dispute)
        else s.adjustments.forEach((a) => delete a.dispute)
        s.lines.forEach((l) => delete l.dispute)
        s.status = '待供应商确认'
        s.sentAt = NOW
      }),
    approvePayment: (no: string) =>
      update((d) => {
        d.payments.find((x) => x.no === no)!.status = '待打款'
      }),
    registerPayment: (no: string, bankRef: string) =>
      update((d) => {
        const p = d.payments.find((x) => x.no === no)!
        p.status = '已推金蝶'
        p.paidAt = NOW
        p.bankRef = bankRef
        p.payOrder = `FKD-20261202-${p.no.slice(-3)}`
        const st = d.statements.find((x) => x.no === p.ref)
        if (st) {
          st.status = '已付款'
          st.kingdee = '已推送'
        }
        d.integration.unshift({ id: `INT-${Date.now() % 100000}`, target: '金蝶', direction: '推送', object: '付款单', doc: p.payOrder, status: '成功', at: NOW, tries: 1, msg: `随对账单 ${p.ref} 与发票推送，应付核销完成` })
      }),

    /* ---------- 供应商端 ---------- */
    markViewed: (no: string) =>
      update((d) => {
        const po = find(d, no)
        if (!po.viewedAt && po.status === '待确认') {
          po.viewedAt = NOW
          log(po, { who: '供应商', end: '供应商PC', action: '查看订单' })
        }
      }),

    supplierRespond: (no: string, rs: LineResponse[], who: string, end: LogItem['end']) =>
      update((d) => {
        const po = find(d, no)
        const parts: string[] = []
        for (const r of rs) {
          const l = po.lines.find((x) => x.no === r.line)!
          const s = l.schedules.find((x) => x.no === r.sched)!
          if (r.reject && r.reject.qty > 0 && r.accept === 0 && !r.delay) {
            l.response = '已拒绝'
            l.rejectReason = r.reject.reason
            parts.push(`行 ${l.no} 拒绝（${r.reject.reason}）`)
          } else if ((r.delay && r.delay.qty > 0) || (r.reject && r.reject.qty > 0)) {
            l.response = '建议交期'
            const date = r.delay?.date ?? s.needDate
            const qty = r.accept + (r.delay?.qty ?? 0)
            s.proposal = { date, qty, reason: [r.delay?.reason, r.reject ? `拒绝 ${r.reject.qty}：${r.reject.reason}` : ''].filter(Boolean).join('；'), at: NOW, by: who }
            if (r.accept > 0 && r.delay) s.proposal.reason = `按期交 ${r.accept.toLocaleString()}，其余 ${r.delay.qty.toLocaleString()} 延至 ${date}。${r.delay.reason}`
            parts.push(`行 ${l.no} 建议调整`)
          } else {
            l.response = '已接受'
            s.promiseDate = s.needDate
            s.promiseQty = s.needQty
            parts.push(`行 ${l.no} 接受`)
          }
        }
        po.respondedAt = NOW
        po.viewedAt = po.viewedAt ?? NOW
        log(po, { who, end, action: '提交逐行回复', detail: parts.join('；') })
        syncIfDone(d, po, who, end)
      }),

    supplierConfirmChange: (no: string, who: string, end: LogItem['end']) =>
      update((d) => {
        const po = find(d, no)
        const c = po.change
        if (!c) return
        const l = po.lines.find((x) => x.no === c.line)!
        if (c.field === '数量') {
          const to = Number(c.to.replace(/,/g, ''))
          const s = l.schedules.find((x) => x.no === c.sched) ?? l.schedules[0]
          s.needQty = to
          s.promiseQty = to
          l.qty = l.schedules.reduce((a, x) => a + x.needQty, 0)
        } else if (c.field === '目的仓') po.dest = c.to
        else {
          const s = l.schedules.find((x) => x.no === c.sched) ?? l.schedules[0]
          s.needDate = c.to
          s.promiseDate = c.to
        }
        po.change = undefined
        po.status = '履约中'
        po.erp = '已同步'
        log(po, { who, end, action: '确认变更', detail: `${c.field}：${c.from} → ${c.to}` })
        log(po, { who: '系统', end: '系统', action: '变更已同步 ERP', detail: po.erpNo })
        const it = d.integration.find((x) => x.doc === no && x.status === '重试中')
        if (it) {
          it.status = '成功'
          it.msg = '供应商已确认变更，已同步 ERP'
          it.at = NOW
        }
      }),
    supplierRejectChange: (no: string, reason: string, who: string, end: LogItem['end']) =>
      update((d) => {
        const po = find(d, no)
        po.change = undefined
        po.status = '履约中'
        po.erp = '已同步'
        log(po, { who, end, action: '拒绝变更，订单保持原确认内容', detail: reason })
      }),
    reportRisk: (no: string, lineNo: number, schedNo: string, risk: Risk) =>
      update((d) => {
        const po = find(d, no)
        const s = po.lines.find((x) => x.no === lineNo)!.schedules.find((x) => x.no === schedNo)!
        s.risk = risk
        s.inquiry = undefined
        log(po, { who: risk.by, end: '供应商PC', action: '报告交期风险', detail: `${schedNo}：→ ${risk.newDate}，${risk.reason}` })
      }),
    createASN: (asn: ASN, appt?: Appointment) =>
      update((d) => {
        d.asns.unshift(asn)
        if (appt) d.appointments.push(appt)
        const po = find(d, asn.po)
        asn.lines.forEach((al) => {
          const s = po.lines.find((x) => x.no === al.line)!.schedules.find((x) => x.no === al.sched)!
          s.shipped += al.qty
        })
        log(po, { who: '罗建华', end: '供应商PC', action: `提交发货单 ${asn.no}`, detail: `${asn.lines.reduce((a, x) => a + x.qty, 0).toLocaleString()} PCS` })
        d.integration.unshift({ id: `INT-${Date.now() % 100000}`, target: 'ERP', direction: '推送', object: '发货单', doc: asn.no, status: '重试中', at: NOW, tries: 1, msg: 'ERP 校验可发额度中' })
      }),
    withdrawASN: (no: string) =>
      update((d) => {
        d.asns.find((x) => x.no === no)!.status = '撤回申请中'
      }),
    uploadSignoff: (no: string) =>
      update((d) => {
        d.asns.find((x) => x.no === no)!.signoff = '待核验'
      }),
    confirmReturn: (no: string, logistics: string) =>
      update((d) => {
        const r = d.returns.find((x) => x.no === no)!
        r.status = '已确认待出库'
        r.logistics = logistics
      }),
    supplierConfirmStatement: (no: string) =>
      update((d) => {
        const s = d.statements.find((x) => x.no === no)!
        s.status = '已确认'
        s.confirmedAt = NOW
      }),
    supplierDisputeStatement: (no: string, lineDisputes: Record<string, string>, adjDisputes: Record<string, string>) =>
      update((d) => {
        const s = d.statements.find((x) => x.no === no)!
        s.lines.forEach((l) => lineDisputes[l.doc] && (l.dispute = lineDisputes[l.doc]))
        s.adjustments.forEach((a) => adjDisputes[a.no] && (a.dispute = adjDisputes[a.no]))
        s.status = '供应商有异议'
      }),
    registerInvoice: (inv: Invoice) =>
      update((d) => {
        d.invoices.unshift(inv)
        const s = d.statements.find((x) => x.no === inv.statement)!
        s.status = '已开票'
        d.payments.unshift({ no: `PAY-2612-${String(d.payments.length + 1).padStart(3, '0')}`, type: '结算款', sup: inv.sup, ref: inv.statement, amount: inv.amount, status: '待审批' })
      }),
  }
}

export type Actions = ReturnType<typeof useActions>

interface Ctx {
  db: DB
  act: Actions
  sup: (code: string) => DB['suppliers'][number]
  supName: (code: string) => string
  prod: (code: string) => DB['products'][number]
  wh: (code: string) => DB['warehouses'][number]
  rel: (sup: string, sp: string) => DB['supply'][number] | undefined
  po: (no: string) => PO | undefined
}

const StoreCtx = createContext<Ctx | null>(null)

export function StoreProvider({ children }: { children: ReactNode }) {
  const [db, setDb] = useState<DB>(load)
  useEffect(() => {
    localStorage.setItem(KEY, JSON.stringify(db))
  }, [db])
  const update = useCallback((fn: Mut) => {
    setDb((s) => {
      const d = structuredClone(s)
      fn(d)
      return d
    })
  }, [])
  const act = useActions(update)
  const value = useMemo<Ctx>(() => {
    const sm = new Map(db.suppliers.map((s) => [s.code, s]))
    const pm = new Map(db.products.map((p) => [p.code, p]))
    const wm = new Map(db.warehouses.map((w) => [w.code, w]))
    return {
      db,
      act,
      sup: (c) => sm.get(c)!,
      supName: (c) => sm.get(c)?.short ?? c,
      prod: (c) => pm.get(c) ?? { code: c, name: c, cat: '成品', unit: 'PCS', spec: '' },
      wh: (c) => wm.get(c)!,
      rel: (s, p) => db.supply.find((r) => r.sup === s && r.sp === p),
      po: (no) => db.pos.find((p) => p.no === no),
    }
    // act 每次渲染都是新对象，但内部只依赖稳定的 update
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [db])
  return <StoreCtx.Provider value={value}>{children}</StoreCtx.Provider>
}

export function useStore() {
  const c = useContext(StoreCtx)
  if (!c) throw new Error('StoreProvider missing')
  return c
}

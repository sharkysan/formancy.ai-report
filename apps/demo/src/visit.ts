/**
 * What this tab remembers of a visitor's copy while the page is loaded again,
 * as it is where they change the language: that they opened one, which of its
 * invoices are their own, and the year before the first of them, which a
 * change is told against. The copy itself is the demo's; where that has made
 * a new one meanwhile, none of this is true of it, and it is forgotten. A copy
 * holds both firms: opened is opened for either page, and each firm's
 * invoices are kept apart.
 */
import type { Firm, Order } from './firm.js'
import type { Country } from './speech/speech.js'

type Rows = readonly Readonly<Record<string, unknown>>[]

export interface Mine {
  readonly order: Order
  /** What it asks for, in hundredths. */
  readonly due: bigint
}

export interface Visit {
  /** The invoices this visitor made, the last one last. */
  readonly mine: readonly Mine[]
  /** The year as it was before the first of them. */
  readonly before: Rows | undefined
}

export const NOTHING: Visit = { mine: [], before: undefined }

/** Set once a copy was opened in this tab. */
const OPENED = 'formancy-demo-opened'
const visitIn = (country: Country): string => `formancy-demo-visit-${country}`

/** A browser that keeps nothing for the page answers as one that was never here, which is as true. */
const kept = (key: string): string | null => {
  try {
    return sessionStorage.getItem(key)
  } catch {
    return null
  }
}
const keep = (key: string, value: string): void => {
  try {
    sessionStorage.setItem(key, value)
  } catch {
    // Full, or not allowed: the page goes on without.
  }
}

export const wasOpened = (): boolean => kept(OPENED) === 'yes'
export const rememberOpened = (): void => {
  keep(OPENED, 'yes')
}
export const rememberVisit = ({ mine, before }: Visit, country: Country): void => {
  keep(visitIn(country), JSON.stringify({ mine: mine.map(({ order, due }) => ({ order, due: String(due) })), before }))
}
export const forget = (): void => {
  try {
    sessionStorage.removeItem(OPENED)
    for (const country of ['CH', 'DE'] as const) sessionStorage.removeItem(visitIn(country))
  } catch {
    // Nothing was kept.
  }
}

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null && !Array.isArray(value)

/** An order as this page wrote one, or undefined where the stored text is not one. */
function orderOf(value: unknown): Order | undefined {
  if (!isRecord(value)) return undefined
  const { record, number, customer, orderedOn, invoiceNo, invoiced, business } = value
  if (typeof record !== 'string' || typeof number !== 'string' || typeof customer !== 'string' || typeof orderedOn !== 'string') return undefined
  if (invoiceNo !== undefined && typeof invoiceNo !== 'string') return undefined
  if (typeof invoiced !== 'boolean' || typeof business !== 'boolean') return undefined
  return { record, number, customer, orderedOn, invoiceNo, invoiced, business }
}

/** What `text` holds of a visit, or nothing where it is not one this page wrote. */
function visitInText(text: string): { mine: readonly { order: Order; due: string }[]; before: Rows | undefined } | undefined {
  let parsed: unknown
  try {
    parsed = JSON.parse(text)
  } catch {
    return undefined
  }
  if (!isRecord(parsed) || !Array.isArray(parsed['mine'])) return undefined
  const mine: { order: Order; due: string }[] = []
  for (const item of parsed['mine']) {
    if (!isRecord(item) || typeof item['due'] !== 'string' || !/^-?[0-9]+$/.test(item['due'])) return undefined
    const order = orderOf(item['order'])
    if (order === undefined) return undefined
    mine.push({ order, due: item['due'] })
  }
  if (parsed['before'] !== undefined && !Array.isArray(parsed['before'])) return undefined
  const before = parsed['before'] as Rows | undefined
  if (before !== undefined && before.some((row) => !isRecord(row))) return undefined
  return { mine, before }
}

/** What this tab knew of the copy behind `firm`, if that is the copy it knew: an order it saw invoiced waits for its invoice in no other. */
export async function visitOf(firm: Firm, country: Country): Promise<Visit> {
  const text = kept(visitIn(country))
  if (text === null) return NOTHING
  const held = visitInText(text)
  if (held === undefined) {
    forget()
    return NOTHING
  }
  const waiting = await firm.toInvoice()
  if (!waiting.ok || waiting.value.some(({ record }) => held.mine.some(({ order }) => order.record === record))) return NOTHING
  return { mine: held.mine.map(({ order, due }) => ({ order, due: BigInt(due) })), before: held.before }
}

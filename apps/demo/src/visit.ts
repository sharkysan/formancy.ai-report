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

/** What this tab knew of the copy behind `firm`, if that is the copy it knew: an order it saw invoiced waits for its invoice in no other. */
export async function visitOf(firm: Firm, country: Country): Promise<Visit> {
  const text = kept(visitIn(country))
  if (text === null) return NOTHING
  let parsed: unknown
  try {
    parsed = JSON.parse(text)
  } catch {
    forget()
    return NOTHING
  }
  if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
    forget()
    return NOTHING
  }
  const held = parsed as { readonly mine?: unknown; readonly before?: unknown }
  if (
    !Array.isArray(held.mine) ||
    held.mine.some(
      (each) =>
        typeof each !== 'object' ||
        each === null ||
        typeof (each as { due?: unknown }).due !== 'string' ||
        typeof (each as { order?: unknown }).order !== 'object' ||
        (each as { order?: unknown }).order === null,
    )
  ) {
    forget()
    return NOTHING
  }
  const mine = held.mine as readonly { readonly order: Order; readonly due: string }[]
  const before = held.before === undefined ? undefined : Array.isArray(held.before) ? (held.before as Rows) : undefined
  if (held.before !== undefined && before === undefined) {
    forget()
    return NOTHING
  }
  let parsedMine: Mine[]
  try {
    parsedMine = mine.map(({ order, due }) => ({ order, due: BigInt(due) }))
  } catch {
    forget()
    return NOTHING
  }
  const waiting = await firm.toInvoice()
  if (!waiting.ok || waiting.value.some(({ record }) => parsedMine.some(({ order }) => order.record === record))) return NOTHING
  return { mine: parsedMine, before }
}

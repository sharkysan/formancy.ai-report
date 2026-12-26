/**
 * A firm in Formancy Data's live demo (formancy.ai-data 0070, 0215, 0222): a
 * server and a PostgreSQL database of the visitor's own, which holds both,
 * started by signing in as the firm's bookkeeper, asked through Data's client and read into the
 * reports by Report's provider. What the demo's Worker and server say, they
 * say in English and of themselves; the sentences here are the page's.
 */
import { createDataClient, isUnknownWrite } from '@formancy/data-client'
import type { DataClient, FormRecord } from '@formancy/data-client'
import { readReportData } from '@formancy/report-data-provider'
import type { DataBinding } from '@formancy/report-data-provider'
import type { ReportData, ReportDefinition } from '@formancy/report-runtime'
import type { Answer, Firm, Line, OpenFirm, Order } from './firm.js'
import type { Reports } from './reports/reports.js'
import type { Country } from './speech/speech.js'
import type { Words } from './speech/words.js'

/** The demo's own address on this site, which the page's policy lets it ask (scripts/demo-headers.mjs). */
export const DEMO = '/data/demo'
/** Each firm's bookkeeper, the one person who may read it and take an order to its invoice, and what the ids of its forms begin with. */
const BOOKS: Readonly<Record<Country, { readonly bookkeeper: string; readonly forms: string }>> = {
  CH: { bookkeeper: 'nora', forms: 'firm-' },
  DE: { bookkeeper: 'jonas', forms: 'firm-de-' },
}
/** The day the demo's rows end on, and the business year that ends with it. */
export const FIRM_DAY = '2026-09-30'
const FIRST_MONTH = '2025-10-01'
const FIRM_YEAR = '2025/26'

type Refusal = Extract<Answer<never>, { ok: false }>
type PrintedReports = Pick<Reports, 'invoice' | 'turnover' | 'turnoverYears' | 'openInvoices' | 'contents'>

type Refusals = Words['refusals']

/** Data's refusal in the page's words, by its status and code and never by its sentence. */
const refusing =
  (refusals: Refusals) =>
  ({ status, code }: { readonly status: number; readonly code: string }): Refusal => {
    const says = (sentence: string, gone = false): Refusal => ({ ok: false, says: sentence, gone })
    if (status === 401) return says(refusals.expired, true)
    if (status === 503 && code === 'unavailable') return says(refusals.gone, true)
    if (status === 0) return says(refusals.unreached)
    if (status === 409 || status === 404) return says(refusals.moved)
    // The one thing the database refuses the bookkeeper: a line of an order that is invoiced.
    if (status === 422 && code === 'declined') return says(refusals.held)
    return says(refusals.refused)
  }

const order = (row: FormRecord): Order => {
  const said = (key: string): string => String(row.answers[key])
  return {
    record: row.record ?? '',
    number: said('id'),
    customer: `${said('billing_name')}, ${said('billing_city')}`,
    orderedOn: said('ordered_on'),
    invoiceNo: typeof row.answers['invoice_no'] === 'string' ? row.answers['invoice_no'] : undefined,
    invoiced: row.answers['status'] === 'invoiced',
    business: row.answers['billing_business'] === true,
  }
}

export function firmOver(client: DataClient, reports: PrintedReports, refusals: Refusals, country: Country = 'CH'): Firm {
  /** The id of a form of this firm's. */
  const its = (form: string): string => `${BOOKS[country].forms}${form}`
  const refusal = refusing(refusals)
  /** Each line's answers as it was last read: a save sends the record whole. */
  const held = new Map<string, FormRecord>()
  /** Every row, a page after the other: a list cut at Data's fifty would say so nowhere. */
  const rows = async (form: string, query: NonNullable<Parameters<DataClient['list']>[1]>): Promise<Answer<readonly FormRecord[]>> => {
    const found: FormRecord[] = []
    for (let after: string | null = null; ;) {
      const page = await client.list(form, { ...query, after })
      if (!page.ok) return refusal(page)
      found.push(...page.value.rows)
      if (!page.value.hasMore) return { ok: true, value: found }
      after = page.value.next
    }
  }
  const data = async (report: ReportDefinition, binding: DataBinding): Promise<Answer<ReportData>> => {
    const read = await readReportData(client, report, binding)
    if (read.ok) return { ok: true, value: read.data }
    const refused = read.errors.find((error) => error.refusal !== undefined)?.refusal
    return refused === undefined ? { ok: false, says: refusals.refused, gone: false } : refusal(refused)
  }
  const update = async (form: string, record: FormRecord, answers: Readonly<Record<string, unknown>>): Promise<Answer<FormRecord>> => {
    const saved = await client.update(form, { record: record.record ?? '', version: record.version ?? '', answers: { ...record.answers, ...answers } })
    if (saved.ok) return { ok: true, value: saved.value }
    return isUnknownWrite(saved) ? { ok: false, says: refusals.lost, gone: false } : refusal(saved)
  }
  return {
    today: FIRM_DAY,
    year: FIRM_YEAR,
    toInvoice: async () => {
      const done = await rows(its('order'), { filter: [{ field: 'status', op: 'equals', value: 'done' }], sort: [{ field: 'ordered_on', direction: 'asc' }] })
      return done.ok ? { ok: true, value: done.value.map(order) } : done
    },
    lines: async ({ record }) => {
      const found = await rows(its('order-line'), { parent: { field: 'work_order', record }, sort: [{ field: 'line_no', direction: 'asc' }] })
      if (!found.ok) return found
      const lines = found.value.map((row): Line => {
        held.set(row.record ?? '', row)
        const said = (key: string): string => String(row.answers[key])
        return {
          record: row.record ?? '',
          version: row.version ?? '',
          description: said('description'),
          unit: said('unit'),
          quantity: said('quantity'),
          amount: said('amount'),
          place: said('line_no'),
        }
      })
      return { ok: true, value: lines }
    },
    shifts: async ({ record }) => {
      const found = await rows(its('work-report'), { parent: { field: 'work_order', record }, sort: [{ field: 'worked_on', direction: 'asc' }] })
      return found.ok ? { ok: true, value: found.value.map(({ answers }) => ({ day: String(answers['worked_on']), hours: String(answers['hours']) })) } : found
    },
    setQuantity: async (line, quantity) => {
      const row = held.get(line.record)
      if (row === undefined || row.version !== line.version) return { ok: false, says: refusals.moved, gone: false }
      const saved = await update(its('order-line'), row, { quantity })
      return saved.ok ? { ok: true, value: null } : saved
    },
    invoice: async ({ record }) => {
      const read = await client.read(its('order'), record)
      if (!read.ok) return refusal(read)
      const saved = await update(its('order'), read.value, { status: 'invoiced' })
      return saved.ok ? { ok: true, value: order(saved.value) } : saved
    },
    invoiceData: ({ record }) => data(reports.invoice, { header: { form: its('order'), record }, detail: { form: its('order-line'), parent: 'header' } }),
    turnoverData: () =>
      data(reports.turnover, {
        detail: {
          form: its('turnover-group'),
          filter: [{ field: 'month', op: 'range', from: FIRST_MONTH, to: FIRM_DAY }],
          sort: [{ field: 'month', direction: 'asc' }],
        },
      }),
    turnoverYearsData: () => data(reports.turnoverYears, { detail: { form: its('turnover-month'), sort: [{ field: 'month', direction: 'asc' }] } }),
    contentsData: () => data(reports.contents, { detail: { form: its('contents') } }),
    openInvoicesData: () =>
      data(reports.openInvoices, {
        detail: {
          form: its('invoice'),
          filter: [{ field: 'open_amount', op: 'range', from: '0.01', to: null }],
          sort: [{ field: 'due_on', direction: 'asc' }],
        },
      }),
  }
}

/** The code a refusal of the demo's Worker carries, or nothing where its body is none of its. */
async function codeOf(answer: Response): Promise<unknown> {
  const body = (await answer.json().catch(() => null)) as { readonly code?: unknown } | null
  return body?.code
}

/** Why no copy was opened: none is free for anybody, or none more for the visitor's own connection (formancy.ai-data 0227). */
function notOpened(refusals: Refusals, status: number, code: unknown): string {
  if (status === 503) return refusals.full
  return status === 429 && code === 'demo-connection-full' ? refusals.connection : refusals.refused
}

/** Signs in as the bookkeeper, which starts the visitor's own server where none runs, and answers the firm behind it. */
export const openFirmOverData =
  (reports: PrintedReports, refusals: Refusals, country: Country = 'CH', ask: typeof fetch = (input, init) => fetch(input, init)): OpenFirm =>
  async () => {
    let token: unknown
    try {
      const answer = await ask(`${DEMO}/session`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ persona: BOOKS[country].bookkeeper }),
        cache: 'no-store',
        redirect: 'error',
      })
      if (!answer.ok) return { ok: false, says: notOpened(refusals, answer.status, await codeOf(answer)), gone: true }
      token = ((await answer.json()) as { readonly token?: unknown } | null)?.token
    } catch {
      return { ok: false, says: refusals.unreached, gone: true }
    }
    if (typeof token !== 'string' || token === '') return { ok: false, says: refusals.refused, gone: true }
    const signed = token
    return { ok: true, value: firmOver(createDataClient({ token: () => signed, base: DEMO, fetch: ask }), reports, refusals, country) }
  }

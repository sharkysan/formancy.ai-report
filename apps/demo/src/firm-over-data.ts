/**
 * The firm in Formancy Data's live demo (formancy.ai-data 0070, 0215): a
 * server and a PostgreSQL database of the visitor's own, started by signing
 * in as the firm's bookkeeper, asked through Data's client and read into the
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

/** The demo's own address on this site, which the page's policy lets it ask (scripts/demo-headers.mjs). */
export const DEMO = '/data/demo'
/** The firm's bookkeeper, the one person who may read the firm and take an order to its invoice. */
const BOOKKEEPER = 'nora'
/** The day the demo's rows end on, and the business year that ends with it. */
export const FIRM_DAY = '2026-09-30'
const FIRST_MONTH = '2025-10-01'
const FIRM_YEAR = '2025/26'

const GONE = 'Ihre Beispielfirma gibt es nicht mehr: Sie wird wenige Minuten nach dem letzten Klick gelöscht. Starten Sie die Demo noch einmal.'
const EXPIRED = 'Die Demo war eine Stunde offen und ist jetzt zu Ende. Starten Sie sie noch einmal.'
const FULL = 'Gerade probieren zu viele die Demo aus. Versuchen Sie es in ein paar Minuten noch einmal.'
const UNREACHED = 'Die Datenbank antwortet nicht. Prüfen Sie Ihre Verbindung.'
const REFUSED = 'Die Datenbank hat das nicht angenommen.'
const MOVED = 'Dieser Auftrag wurde inzwischen geändert.'
const HELD = 'Die Rechnung zu diesem Auftrag ist schon gestellt, seine Mengen lassen sich nicht mehr ändern.'
const UNKNOWN = 'Die Antwort der Datenbank ist unterwegs verloren gegangen.'

type Refusal = Extract<Answer<never>, { ok: false }>
type PrintedReports = Pick<Reports, 'invoice' | 'turnover' | 'turnoverYears' | 'openInvoices' | 'contents'>

/** Data's refusal in the page's words, by its status and code and never by its sentence. */
function refusal({ status, code }: { readonly status: number; readonly code: string }): Refusal {
  const says = (sentence: string, gone = false): Refusal => ({ ok: false, says: sentence, gone })
  if (status === 401) return says(EXPIRED, true)
  if (status === 503 && code === 'unavailable') return says(GONE, true)
  if (status === 0) return says(UNREACHED)
  if (status === 409 || status === 404) return says(MOVED)
  // The one thing the database refuses the bookkeeper: a line of an order that is invoiced.
  if (status === 422 && code === 'declined') return says(HELD)
  return says(REFUSED)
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
  }
}

export function firmOver(client: DataClient, reports: PrintedReports): Firm {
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
    return refused === undefined ? { ok: false, says: REFUSED, gone: false } : refusal(refused)
  }
  const update = async (form: string, record: FormRecord, answers: Readonly<Record<string, unknown>>): Promise<Answer<FormRecord>> => {
    const saved = await client.update(form, { record: record.record ?? '', version: record.version ?? '', answers: { ...record.answers, ...answers } })
    if (saved.ok) return { ok: true, value: saved.value }
    return isUnknownWrite(saved) ? { ok: false, says: UNKNOWN, gone: false } : refusal(saved)
  }
  return {
    today: FIRM_DAY,
    year: FIRM_YEAR,
    toInvoice: async () => {
      const done = await rows('firm-order', { filter: [{ field: 'status', op: 'equals', value: 'done' }], sort: [{ field: 'ordered_on', direction: 'asc' }] })
      return done.ok ? { ok: true, value: done.value.map(order) } : done
    },
    lines: async ({ record }) => {
      const found = await rows('firm-order-line', { parent: { field: 'work_order', record }, sort: [{ field: 'line_no', direction: 'asc' }] })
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
      const found = await rows('firm-work-report', { parent: { field: 'work_order', record }, sort: [{ field: 'worked_on', direction: 'asc' }] })
      return found.ok ? { ok: true, value: found.value.map(({ answers }) => ({ day: String(answers['worked_on']), hours: String(answers['hours']) })) } : found
    },
    setQuantity: async (line, quantity) => {
      const row = held.get(line.record)
      if (row === undefined || row.version !== line.version) return { ok: false, says: MOVED, gone: false }
      const saved = await update('firm-order-line', row, { quantity })
      return saved.ok ? { ok: true, value: null } : saved
    },
    invoice: async ({ record }) => {
      const read = await client.read('firm-order', record)
      if (!read.ok) return refusal(read)
      const saved = await update('firm-order', read.value, { status: 'invoiced' })
      return saved.ok ? { ok: true, value: order(saved.value) } : saved
    },
    invoiceData: ({ record }) => data(reports.invoice, { header: { form: 'firm-order', record }, detail: { form: 'firm-order-line', parent: 'header' } }),
    turnoverData: () =>
      data(reports.turnover, {
        detail: {
          form: 'firm-turnover-group',
          filter: [{ field: 'month', op: 'range', from: FIRST_MONTH, to: FIRM_DAY }],
          sort: [{ field: 'month', direction: 'asc' }],
        },
      }),
    turnoverYearsData: () => data(reports.turnoverYears, { detail: { form: 'firm-turnover-month', sort: [{ field: 'month', direction: 'asc' }] } }),
    contentsData: () => data(reports.contents, { detail: { form: 'firm-contents' } }),
    openInvoicesData: () =>
      data(reports.openInvoices, {
        detail: {
          form: 'firm-invoice',
          filter: [{ field: 'open_amount', op: 'range', from: '0.01', to: null }],
          sort: [{ field: 'due_on', direction: 'asc' }],
        },
      }),
  }
}

/** Signs in as the bookkeeper, which starts the visitor's own server where none runs, and answers the firm behind it. */
export const openFirmOverData =
  (reports: PrintedReports, ask: typeof fetch = (input, init) => fetch(input, init)): OpenFirm =>
  async () => {
    let token: unknown
    try {
      const answer = await ask(`${DEMO}/session`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ persona: BOOKKEEPER }),
        cache: 'no-store',
        redirect: 'error',
      })
      if (!answer.ok) return { ok: false, says: answer.status === 503 ? FULL : REFUSED, gone: true }
      token = ((await answer.json()) as { readonly token?: unknown } | null)?.token
    } catch {
      return { ok: false, says: UNREACHED, gone: true }
    }
    if (typeof token !== 'string' || token === '') return { ok: false, says: REFUSED, gone: true }
    const signed = token
    return { ok: true, value: firmOver(createDataClient({ token: () => signed, base: DEMO, fetch: ask }), reports) }
  }

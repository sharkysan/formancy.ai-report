/**
 * The firm as the page asks it: its orders, what a person changes in one,
 * and the data its three reports print from. The page knows this and no
 * server; `firm-over-data.ts` answers it from Formancy Data, and the suite's
 * `test-firm.ts` from memory.
 */
import type { ReportData } from '@formancy/report-runtime'

/** What was asked, or a sentence for the person why not; `gone` once their copy of the firm is no longer there to be asked. */
export type Answer<T> = { readonly ok: true; readonly value: T } | { readonly ok: false; readonly says: string; readonly gone: boolean }

export interface Order {
  /** How the firm finds it again: opaque to the page. */
  readonly record: string
  readonly number: string
  readonly customer: string
  /** ISO dates, as the reports take them. */
  readonly orderedOn: string
  /** Given as it is invoiced; none before. */
  readonly invoiceNo: string | undefined
  readonly invoiced: boolean
  /** Whether it bills a business, which a German firm sends an e-invoice, and not a person at home. */
  readonly business: boolean
}

/** One line of an order. Every number is its digits, as the database wrote them. */
export interface Line {
  readonly record: string
  readonly version: string
  readonly description: string
  readonly unit: string
  readonly quantity: string
  readonly amount: string
  /** Its place among the order's lines, as the sheet prints it. */
  readonly place: string
}

/** A day's work in an order's reports. */
export interface Shift {
  readonly day: string
  readonly hours: string
}

export interface Firm {
  /** The firm's own day, which its rows end on: what is overdue is so on this day. */
  readonly today: string
  /** The business year that ends on that day, as its people write it. */
  readonly year: string
  /** The orders whose work is done and which nobody has invoiced yet, the longest waiting first. */
  toInvoice(): Promise<Answer<readonly Order[]>>
  lines(order: Order): Promise<Answer<readonly Line[]>>
  /** The reports of the order's work, day by day. */
  shifts(order: Order): Promise<Answer<readonly Shift[]>>
  setQuantity(line: Line, quantity: string): Promise<Answer<null>>
  /** Sets the order to invoiced, which writes its invoice and holds its lines. */
  invoice(order: Order): Promise<Answer<Order>>
  invoiceData(order: Order): Promise<Answer<ReportData>>
  /** Each article group's turnover in each month of the business year that ends today. */
  turnoverData(): Promise<Answer<ReportData>>
  /** Five business years, month by month. */
  turnoverYearsData(): Promise<Answer<ReportData>>
  openInvoicesData(): Promise<Answer<ReportData>>
  /** The firm's tables and how many rows each had when the copy was made. */
  contentsData(): Promise<Answer<ReportData>>
}

/** Starts the person's own copy of the firm and answers it. */
export type OpenFirm = () => Promise<Answer<Firm>>

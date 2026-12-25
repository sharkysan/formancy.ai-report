/** Every sentence the page says, in the shape each language fills: a language that lacks one does not compile. */
import type { ReactNode } from 'react'

export type View = 'invoice' | 'turnover' | 'open' | 'contents'

/** A unit of the firm's: as the page writes it beside a quantity, and in full for whoever hears a field's name. */
export interface Unit {
  readonly short: string
  readonly full: string
}

export interface Words {
  readonly skip: string
  /** The bar's two lists of links, for whoever hears them. */
  readonly products: string
  readonly languages: string
  readonly invented: string
  readonly legal: string
  readonly privacy: string
  readonly again: string

  readonly opening: {
    readonly heading: string
    readonly tools: (data: ReactNode, report: ReactNode) => ReactNode
    readonly firm: string
    readonly start: string
    readonly resume: string
    readonly starting: string
    readonly wait: string
    readonly hint: string
    /** The same two where a copy was opened in this tab before. */
    readonly waitAgain: string
    readonly hintAgain: string
  }
  /** The sheet that lies there before a copy is opened. */
  readonly sample: { readonly file: string; readonly label: string; readonly caption: string }

  readonly whichSheet: string
  readonly views: Readonly<Record<View, { readonly tab: string; readonly heading: string }>>
  /** Which product does what, under every view, and what day it is in the firm. */
  readonly made: (day: string, data: ReactNode, report: ReactNode) => ReactNode

  readonly sheet: {
    readonly beside: string
    readonly sheet: string
    readonly enlarge: string
    readonly download: string
    readonly back: string
    readonly see: string
    readonly undrawn: string
    readonly unprintable: string
    readonly unprinted: string
  }

  readonly invoice: {
    readonly which: string
    /** How many orders wait. */
    readonly waiting: (orders: number) => string
    readonly readingOrders: string
    readonly allIssued: string
    readonly readingOrder: string
    readonly areTheyRight: string
    readonly onTheInvoice: string
    /** What the reports of the work say: each day's hours, and all of them where there is more than one day. */
    readonly worked: (days: readonly { readonly hours: string; readonly day: string }[], together: string | undefined) => string
    readonly agrees: string
    readonly differs: (billed: string, line: string, right: string) => string
    readonly quantityIn: (unit: string) => string
    readonly issue: string
    readonly issuing: string
    readonly final: string
    readonly toMine: string
    readonly toSlip: string
    readonly next: string
  }

  /** What is said of an order as it is worked on. */
  readonly desk: {
    readonly opened: (customer: string, amount: string) => string
    readonly draft: { readonly file: (order: string) => string; readonly label: string }
    readonly issued: {
      readonly file: (invoice: string) => string
      readonly label: (invoice: string) => string
      readonly note: (invoice: string, amount: string) => string
    }
    readonly saving: string
    readonly saved: string
    readonly same: string
    readonly comesTo: (now: string, before: string) => string
    readonly notSaved: (why: string) => string
    readonly pressAgain: string
    readonly oneUnsaved: string
    readonly notIssued: (why: string) => string
    readonly first: (line: string) => string
    readonly draftComes: string
    readonly issuing: string
    readonly wentWrong: string
  }
  /** Why what was typed is no quantity. */
  readonly quantity: { readonly none: string; readonly small: string; readonly fine: string; readonly large: (most: string) => string }
  readonly units: Readonly<Record<string, Unit>>

  readonly turnover: {
    readonly which: string
    readonly year: string
    readonly years: string
    readonly reading: string
    readonly yearWas: (year: string, total: string) => string
    readonly yearIs: (total: string, more: string, month: string) => string
    readonly yearsAre: (total: string) => string
    readonly ownIn: (own: string, month: string) => string
    readonly explained: string
    readonly table: string
    readonly month: string
    readonly amount: string
    readonly yearSheet: { readonly file: string; readonly label: string }
    readonly yearsSheet: { readonly file: string; readonly label: string }
  }
  readonly open: {
    readonly reading: string
    readonly are: (invoices: number, count: string, late: string, total: string) => string
    readonly none: string
    readonly mine: (invoice: string, amount: string, page: number) => string
    readonly toMine: string
    readonly sheet: { readonly file: string; readonly label: string }
  }
  readonly contents: {
    readonly reading: string
    readonly are: (tables: string, rows: string) => string
    readonly explained: string
    readonly openData: string
    readonly yours: string
    readonly yoursSaid: (data: ReactNode, report: ReactNode) => ReactNode
    readonly sheet: { readonly file: string; readonly label: string }
  }

  /** Why the firm did not answer, in the page's words. */
  readonly refusals: {
    readonly gone: string
    readonly expired: string
    readonly full: string
    readonly unreached: string
    readonly refused: string
    readonly moved: string
    readonly held: string
    readonly lost: string
  }

  /**
   * The firm's own headings, which its database holds in German: the article
   * groups, and what each of its tables is. A name that is not here, as one
   * the demo gets later, prints as the database has it. Its articles and its
   * customers are nobody's to translate.
   */
  readonly firm: Readonly<Record<string, string>>
}

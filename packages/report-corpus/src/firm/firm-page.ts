import type { ReportDefinition } from '@formancy/report-runtime'
import { GERMAN } from '../starters/invoice-words.js'
import { sender } from '../starters/invoice.js'
import { LETTERHEAD, LOGO_ASSET } from '../starters/logo.js'
import { inFourLanguages } from './firm-words.js'

type Component = ReportDefinition['regions']['body'][number]

/** What one of the demo firm's lists says; the paper it is on is the firm's own, the same for each. */
interface FirmList {
  readonly id: string
  readonly title: string
  readonly detail: NonNullable<ReportDefinition['datasets']['detail']>
  readonly parameters: ReportDefinition['parameters']
  readonly aggregates: ReportDefinition['aggregates']
  /** Under the title: what it is of, and its key figure. */
  readonly head: readonly Component[]
  readonly body: readonly Component[]
}

const text = (value: string) => ({ kind: 'text', text: value }) as const

/** The firm's letter paper, A4 upright. */
const firmPage = { size: 'A4', orientation: 'portrait', margins: { top: 56.69, right: 56.69, bottom: 56.69, left: 56.69 } } as const

/** A list of the live demo's firm (formancy.ai-data 0215) on its letter paper: the letterhead on page 1, its title over every other, and the pages counted. */
export const firmReport = ({ id, title, detail, parameters, aggregates, head, body }: FirmList): ReportDefinition =>
  inFourLanguages({
    reportSpecVersion: '0',
    id,
    title,
    locale: 'de-CH',
    page: firmPage,
    styles: [
      { id: 'sender', size: 8, color: '#555555' },
      { id: 'title', size: 16, bold: true },
      { id: 'heading', size: 11, bold: true },
      { id: 'strong', bold: true },
      { id: 'small', size: 8, color: '#555555' },
      { id: 'footer', size: 8, align: 'center' },
    ],
    datasets: { detail },
    parameters,
    assets: [LOGO_ASSET],
    aggregates,
    regions: {
      firstPageHeader: [...LETTERHEAD, { id: 'sender', kind: 'text', style: 'sender', content: [text(sender(GERMAN.creditor, GERMAN.vatNumber))] }],
      pageHeader: [{ id: 'running-head', kind: 'text', style: 'small', content: [text(`${title} · ${GERMAN.creditor.name}`)] }],
      reportHeader: [{ id: 'title', kind: 'text', style: 'title', content: [text(title)] }, ...head, { id: 'head-gap', kind: 'spacer', height: 14 }],
      body,
      summary: [],
      pageFooter: [{ id: 'page-of', kind: 'text', style: 'footer', content: [text('Seite '), { kind: 'pageNumber' }, text(' von '), { kind: 'pageCount' }] }],
    },
    provenance: { kind: 'blank' },
  })

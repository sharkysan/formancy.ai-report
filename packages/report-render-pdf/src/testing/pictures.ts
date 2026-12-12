import {
  E_INVOICE,
  EURO_INVOICE,
  EURO_INVOICE_AT,
  EURO_INVOICE_ES,
  EURO_INVOICE_FR,
  EURO_INVOICE_IE,
  EURO_INVOICE_IT,
  EURO_INVOICE_NL,
  FLAT_HANDOVER,
  GROUPED_EQUIPMENT,
  INVOICE,
  INVOICE_EN,
  INVOICE_FR,
  INVOICE_IT,
  drawingsOn,
  ORDER_CONFIRMATION,
  PAYMENT_REMINDER,
  PRODUCT_DATA_SHEET,
  QUOTATION,
  rasterPage,
  readPdf,
  SALES_REPORT,
  SERVICE_INSPECTION,
  SITE_VISIT_STARTER,
  starterImages,
  XRECHNUNG_SAMPLE,
  type Drawing,
  type Starter,
} from '@formancy/report-corpus'
import { resolveReport } from '@formancy/report-runtime'
import { renderPdf } from '../node.js'
import { pageLines } from './lines.js'

/**
 * The pictures of the starters' pages, which docs/starters.md shows and
 * the README two of: a page of each starter, and of each invoice
 * sample, resolved by the runtime, rendered by this package and drawn by
 * PDF.js (`rasterPage`). `scripts/readme-pictures.ts` writes them to
 * `docs/images/` with a manifest for each list, `pictures.json` for the
 * starters' and `samples.json` for the samples'; `pictures.test.ts` holds
 * each picture to the lines of the page it was drawn from, with where each
 * starts, and to its drawings, and its caption to those lines.
 */

export interface PictureSpec {
  /** The file under `docs/images/`. */
  readonly file: string
  /** The starter, or the sample in a starter's shape, it is a page of. */
  readonly starter: Starter
  readonly page: number
  /** The picture's caption, its alt text in docs/starters.md and the README. */
  readonly caption: string
  /** Lines the caption quotes, each of which the page prints. */
  readonly shows: readonly string[]
}

export const PICTURES: readonly PictureSpec[] = [
  {
    file: 'starter-quotation.png',
    starter: QUOTATION,
    page: 1,
    caption:
      "The quotation starter, an Offerte under the firm's mark: line items in Swiss francs, then Zwischensumme, MWST 8.1 %, Rundung and Total CHF 3'143.00",
    shows: ['Offerte', "Total CHF 3'143.00"],
  },
  {
    file: 'starter-service-inspection.png',
    starter: SERVICE_INSPECTION,
    page: 2,
    caption:
      "The service inspection starter, page 2: the frame headed Defect found, the photo from the data, and the sign-off above Inspector's signature kept with it",
    shows: ['Defect found', "Inspector's signature"],
  },
  {
    file: 'starter-grouped-equipment.png',
    starter: GROUPED_EQUIPMENT,
    page: 1,
    caption: 'The equipment register starter, grouped by site: Basel (12 items) heads its group, and Subtotal Basel 12 closes it',
    shows: ['Basel (12 items)', 'Subtotal Basel 12'],
  },
  {
    file: 'starter-invoice.png',
    starter: INVOICE,
    page: 1,
    caption:
      "The invoice starter, a Rechnung under the firm's mark: its line items, then Zwischensumme, MWST 8.1 % and Total CHF 1'416.52, and across the foot of the page its QR-bill, the Empfangsschein and the Zahlteil with its Swiss QR Code, each for CHF 1 416.52",
    shows: ['Rechnung', "Total CHF 1'416.52", 'Empfangsschein', 'Zahlteil', 'CHF 1 416.52'],
  },
  {
    file: 'starter-euro-invoice.png',
    starter: EURO_INVOICE,
    page: 1,
    caption:
      "The euro invoice starter, a German Rechnung under the firm's mark: its line items in euro, then Nettobetrag, Umsatzsteuer 19 % and Rechnungsbetrag 1.132,44 €, and under them the Bankverbindung, IBAN: DE83 0123 4567 0012 3456 78, beside the EPC QR code that pays it",
    shows: ['Rechnung', 'Nettobetrag', 'Umsatzsteuer 19 %', 'Rechnungsbetrag 1.132,44 €', 'Bankverbindung', 'IBAN: DE83 0123 4567 0012 3456 78'],
  },
  {
    file: 'starter-e-invoice.png',
    starter: E_INVOICE,
    page: 1,
    caption:
      "The e-invoice starter, a German Rechnung under the firm's mark, whose final render is a PDF/A-3b that embeds its XML: its line items in euro, then Nettobetrag 743,30 €, Umsatzsteuer 19 % auf 635,80 €, Umsatzsteuer 7 % auf 107,50 € and Rechnungsbetrag 871,63 €, the totals the XML holds, and under them the Bankverbindung beside the EPC QR code that pays it",
    shows: [
      'Rechnung',
      'Nettobetrag 743,30 €',
      'Umsatzsteuer 19 % auf 635,80 €',
      'Umsatzsteuer 7 % auf 107,50 €',
      'Rechnungsbetrag 871,63 €',
      'Bankverbindung',
    ],
  },
  {
    file: 'starter-e-invoice-xrechnung.png',
    starter: XRECHNUNG_SAMPLE,
    page: 1,
    caption:
      "The XRechnung starter, the e-invoice's template in the other kind, an XRechnung 3.0 billing a German public buyer of its own, whose PDF is its copy: the page headed Copy of an XRechnung: the invoice is its XML, and this PDF is not the invoice, the Leitweg-ID: 991-33333TEST-33 at the foot of its head, its line items in euro, then Nettobetrag 535,00 €, Umsatzsteuer 19 % auf 535,00 € and Rechnungsbetrag 636,65 €, the totals its XML holds, and under them the Bankverbindung beside the EPC QR code that pays it",
    shows: [
      'Copy of an XRechnung: the invoice is its XML, and this PDF is not the invoice',
      'Leitweg-ID: 991-33333TEST-33',
      'Nettobetrag 535,00 €',
      'Umsatzsteuer 19 % auf 535,00 €',
      'Rechnungsbetrag 636,65 €',
      'Bankverbindung',
    ],
  },
  {
    file: 'starter-site-visit.png',
    starter: SITE_VISIT_STARTER,
    page: 1,
    caption:
      'The site visit starter, generated from version 2 of a formancy form: a line for each answer, from Objekt: Bahnhofplatz 1, 3011 Bern, the inspector, the ticked boxes and the matrix under their headings, Elektrik: [x] among them, the findings one table under Befunde, and the page counted, 1 / 1',
    shows: ['Objekt: Bahnhofplatz 1, 3011 Bern', 'Elektrik: [x]', 'Befunde', '1 / 1'],
  },
  {
    file: 'starter-order-confirmation.png',
    starter: ORDER_CONFIRMATION,
    page: 2,
    caption:
      "The order confirmation starter, page 2: under its running header, Auftragsbestätigung AB-2026-1107, the third delivery's header, Lieferung vom 11. Januar 2027, kept with its lines, then the services down to Total Leistungen CHF 7'342.00 and the returns down to Total Rücknahmen CHF-606.40, each table totalling its own lines, and under them the order's Total CHF 51'704.28 over every line",
    shows: [
      'Auftragsbestätigung AB-2026-1107',
      'Lieferung vom 11. Januar 2027',
      "Total Leistungen CHF 7'342.00",
      'Total Rücknahmen CHF-606.40',
      "Total CHF 51'704.28",
    ],
  },
  {
    file: 'starter-product-data-sheet.png',
    starter: PRODUCT_DATA_SHEET,
    page: 1,
    caption:
      "The product data sheet starter, a Produktdatenblatt under the firm's mark: its Technische Daten and its Ökobilanz, each value beside its label, the units' powers, CO₂'s index and the footnotes' marks set as runs above and below the line, as in 30 kg/m³, 1.11 W/(m²·K) and 2.9 kg CO₂-Äq. pro m²",
    shows: ['Produktdatenblatt', 'Technische Daten', 'Ökobilanz'],
  },
  {
    file: 'starter-payment-reminder.png',
    starter: PAYMENT_REMINDER,
    page: 1,
    caption:
      "The payment reminder starter, a Mahnung under the firm's letterhead: the overdue invoices, each with its due date and its days overdue, down to Total überfällige Rechnungen CHF 4'773.65, the payments and the credit note received against them down to Total Zahlungen und Gutschriften CHF-1'586.35, each table totalling its own items, then Mahngebühr CHF 20.00 and Zu bezahlen CHF 3'207.30, and across the foot of the page its QR-bill, the Empfangsschein and the Zahlteil with its Swiss QR Code, each for CHF 3 207.30",
    shows: [
      'Mahnung',
      "Total überfällige Rechnungen CHF 4'773.65",
      "Total Zahlungen und Gutschriften CHF-1'586.35",
      'Mahngebühr CHF 20.00',
      "Zu bezahlen CHF 3'207.30",
      'Empfangsschein',
      'Zahlteil',
      'CHF 3 207.30',
    ],
  },
  {
    file: 'starter-sales-report.png',
    starter: SALES_REPORT,
    page: 1,
    caption:
      "The sales report starter, an Umsatzbericht November 2026 under the firm's mark, Umsatz CHF 124'793.00 aus 42 Belegen: a bar chart of each product line's sales, its Heizung bar labelled 63'482.00, the total its group in the table closes with, Total Heizung CHF 63'482.00, beside a pie of each region's share, its legend saying each region's total and share, as Stadt Bern: 38'209.70 (30.6%), and under them the month's lines grouped by product line",
    shows: ['Umsatzbericht November 2026', "Umsatz CHF 124'793.00 aus 42 Belegen", "63'482.00", "Total Heizung CHF 63'482.00", "Stadt Bern: 38'209.70 (30.6%)"],
  },
  {
    file: 'starter-flat-handover.png',
    starter: FLAT_HANDOVER,
    page: 2,
    caption:
      "The flat handover starter, generated from a formancy form and finished by commands, page 2: under its running header, Wohnungsübergabe · Beispielweg 14, 3000 Bern · Seite 2, the bedroom's heading, Schlafzimmer, kept with its first two defects, the last room's defects, the overview photos two to a row under Fotos: 3, the tenant's signature drawn from the strokes the form collected, and under it a place for the owner to sign and one to date, Unterschrift Eigentümerin oder Eigentümer and Datum",
    shows: ['Wohnungsübergabe · Beispielweg 14, 3000 Bern · Seite 2', 'Schlafzimmer', 'Fotos: 3', 'Unterschrift Eigentümerin oder Eigentümer', 'Datum'],
  },
]

/**
 * The samples' pictures: the invoice's, in the order of `INVOICE_SAMPLES`,
 * then the euro invoice's, in the order of `EURO_INVOICE_SAMPLES`, each
 * but the German's: those samples are the starters, whose pictures are in
 * `PICTURES`. They have a manifest of their own because the Studio's
 * browser gate holds every picture `pictures.json` lists to a starter its
 * picker offers, and the samples are not offered there.
 */
export const SAMPLE_PICTURES: readonly PictureSpec[] = [
  {
    file: 'invoice-fr.png',
    starter: INVOICE_FR,
    page: 1,
    caption:
      "The invoice in French, a Facture under the firm's mark: its line items, then Sous-total, TVA 8,1 % and Total 1'416.52 CHF, and across the foot of the page its QR-bill, the Récépissé and the Section paiement with its Swiss QR Code, each for CHF 1 416.52",
    shows: ['Facture', 'Sous-total', 'TVA 8,1 %', "Total 1'416.52 CHF", 'Récépissé', 'Section paiement', 'CHF 1 416.52'],
  },
  {
    file: 'invoice-it.png',
    starter: INVOICE_IT,
    page: 1,
    caption:
      "The invoice in Italian, a Fattura under the firm's mark: its line items, then Subtotale, IVA 8,1 % and Totale CHF 1416.52, and across the foot of the page its QR-bill, the Ricevuta and the Sezione pagamento with its Swiss QR Code, each for CHF 1 416.52",
    shows: ['Fattura', 'Subtotale', 'IVA 8,1 %', 'Totale CHF 1416.52', 'Ricevuta', 'Sezione pagamento', 'CHF 1 416.52'],
  },
  {
    file: 'invoice-en.png',
    starter: INVOICE_EN,
    page: 1,
    caption:
      "The invoice in English, an Invoice under the firm's mark: its line items, then Subtotal, VAT 8.1% and Total CHF 1'416.52, and across the foot of the page its QR-bill, the Receipt and the Payment part with its Swiss QR Code, each for CHF 1 416.52",
    shows: ['Invoice', 'Subtotal', 'VAT 8.1%', "Total CHF 1'416.52", 'Receipt', 'Payment part', 'CHF 1 416.52'],
  },
  {
    file: 'euro-invoice-at.png',
    starter: EURO_INVOICE_AT,
    page: 1,
    caption:
      "The euro invoice from Austria, a Rechnung under the firm's mark: the boiler's parts, then Nettobetrag, USt 20 % and Gesamtbetrag € 629,44, and under them the Bankverbindung, IBAN: AT93 8012 3000 1234 5678, beside the EPC QR code in Austria's frame, Zahlen mit Code up its side",
    shows: ['Rechnung', 'Nettobetrag', 'USt 20 %', 'Gesamtbetrag € 629,44', 'Bankverbindung', 'IBAN: AT93 8012 3000 1234 5678', 'Zahlen mit Code'],
  },
  {
    file: 'euro-invoice-fr.png',
    starter: EURO_INVOICE_FR,
    page: 1,
    caption:
      "The euro invoice from France, a Facture under the firm's mark: the boiler's parts, then Total HT, TVA 20 % and Total TTC 629,44 €, and under them the Coordonnées bancaires, IBAN : FR76 0123 4000 1200 0123 4567 880, beside the EPC QR code that pays it",
    shows: ['Facture', 'Total HT', 'TVA 20 %', 'Total TTC 629,44 €', 'Coordonnées bancaires', 'IBAN : FR76 0123 4000 1200 0123 4567 880'],
  },
  {
    file: 'euro-invoice-it.png',
    starter: EURO_INVOICE_IT,
    page: 1,
    caption:
      "The euro invoice from Italy, a Fattura under the firm's mark: the boiler's parts, then Imponibile, IVA 22% and Totale fattura 639,93 €, the notice Copia di cortesia, and under them the Coordinate bancarie, IBAN: IT53 N000 0000 0120 0001 2345 678, beside the EPC QR code that pays it",
    shows: [
      'Fattura',
      'Imponibile',
      'IVA 22%',
      'Totale fattura 639,93 €',
      'Copia di cortesia',
      'Coordinate bancarie',
      'IBAN: IT53 N000 0000 0120 0001 2345 678',
    ],
  },
  {
    file: 'euro-invoice-es.png',
    starter: EURO_INVOICE_ES,
    page: 1,
    caption:
      "The euro invoice from Spain, a Factura under the firm's mark: the boiler's parts, then Base imponible, IVA 21 % and Total factura 634,68 €, and under them the Datos bancarios, IBAN: ES25 0000 0012 7000 1234 5678, beside the EPC QR code that pays it",
    shows: ['Factura', 'Base imponible', 'IVA 21 %', 'Total factura 634,68 €', 'Datos bancarios', 'IBAN: ES25 0000 0012 7000 1234 5678'],
  },
  {
    file: 'euro-invoice-nl.png',
    starter: EURO_INVOICE_NL,
    page: 1,
    caption:
      "The euro invoice from the Netherlands, a Factuur under the firm's mark: the boiler's parts, then Totaal excl. btw, Btw 21% and Totaal incl. btw € 634,68, and under them the Bankgegevens, IBAN: NL17 FMNC 0123 4567 89, beside the EPC QR code that pays it",
    shows: ['Factuur', 'Totaal excl. btw', 'Btw 21%', 'Totaal incl. btw € 634,68', 'Bankgegevens', 'IBAN: NL17 FMNC 0123 4567 89'],
  },
  {
    file: 'euro-invoice-ie.png',
    starter: EURO_INVOICE_IE,
    page: 1,
    caption:
      "The euro invoice from Ireland, an Invoice under the firm's mark: the boiler's parts, then Subtotal, VAT 23% and Total due €645.17, and under them the Bank details, IBAN: IE30 FMNC 0000 0012 3456 78, beside the EPC QR code that pays it",
    shows: ['Invoice', 'Subtotal', 'VAT 23%', 'Total due €645.17', 'Bank details', 'IBAN: IE30 FMNC 0000 0012 3456 78'],
  },
]

/** Pixels to the point: 745 by 1053 pixels for an A4 page. */
export const SCALE = 1.25

/** Where a line starts on its page: its left edge and its top, to the hundredth of a point. */
export type Place = readonly [number, number]

const hundredth = (value: number): number => Math.round(value * 100) / 100

/**
 * The starter's page as a PNG, and what PDF.js reads on that page of the
 * same PDF: its lines, where each of them starts, in the same order, and
 * its drawings (report-corpus's `drawingsOn`).
 */
export async function picture(
  spec: PictureSpec,
): Promise<{ readonly png: Uint8Array; readonly lines: readonly string[]; readonly places: readonly Place[]; readonly drawings: readonly Drawing[] }> {
  const pdf = await starterPdf(spec.starter)
  const page = (await readPdf(pdf)).pages[spec.page - 1]
  if (page === undefined) throw new RangeError(`${spec.starter.id} has no page ${spec.page}`)
  const lines = pageLines(page)
  return {
    png: await rasterPage(pdf, spec.page, SCALE),
    lines: lines.map((line) => line.text),
    places: lines.map((line) => [hundredth(line.x), hundredth(line.top)] as const),
    drawings: drawingsOn(page),
  }
}

/** The starter's own data, resolved for a final render and rendered. */
export async function starterPdf(starter: Starter): Promise<Uint8Array> {
  const outcome = resolveReport(starter.report, starter.data, {
    mode: 'final',
    parameters: starter.parameters,
    images: starterImages,
    creationDate: '2026-10-15T08:00:00Z',
  })
  if (!outcome.ok) throw new Error(`${starter.id} was refused: ${outcome.errors.map((error) => `${error.code} ${error.path}`).join(', ')}`)
  return renderPdf(outcome.document, { maxPages: 20 })
}

/**
 * What the palette offers: each kind the format has, with the component
 * inserting it puts in, or why the report cannot hold one yet.
 *
 * A default is chosen to be valid somewhere in any report that has what it
 * needs: an id `nextComponentId` gives, a size that fits the smallest
 * printable area the format allows, and the report's own asset or field for
 * what has to draw or read one -- the newest image, so that the one a person
 * just added is the one Insert's Image draws (0033). Whether it is valid in
 * a given place is the validator's question, asked by the drop targets. What a default says --
 * a new text's words -- is in the report's language, because it prints; the
 * palette's own labels are in the editor's.
 */
import { nextComponentId } from '@formancy/report-core'
import { CHART_CATEGORY_TYPES, COMPONENT_KINDS, MAX_SIGNING_PLACES, mmToPt, printableArea, squareRoom, walkComponents } from '@formancy/report-spec'
import type {
  Alignment,
  Component,
  ComponentKind,
  DatasetRole,
  FieldContract,
  FieldInline,
  FieldType,
  Format,
  ImageSource,
  Inline,
  ParameterDef,
  ParameterType,
  ReportDefinition,
  TextComponent,
} from '@formancy/report-spec'
import { freshSeries } from './chart-lists.js'
import { KIND_ICONS } from './kind-icons.js'
import { kindLabel } from './labels.js'
import type { PaletteEntry } from './model.js'
import { markCaption } from './signing-place-fields.js'
import { contentLocale, editorText } from './text.js'
import type { EditorText, MessageId } from './text.js'

/**
 * A new image's, rectangle's, chart's or signing place's box, in points,
 * when the printable area has room for it: a place's about 63 by 13 mm,
 * room for a hand's signature. Chosen, not measured (0071).
 */
const BOX = {
  image: { width: 100, height: 50 },
  rectangle: { width: 100, height: 40 },
  chart: { width: 300, height: 180 },
  signingPlace: { width: 180, height: 36 },
} as const
/** A new QR code's side, its quiet zone included, in points, when the printable area has room for it both ways: 30 mm. */
const QR_SIDE = mmToPt(30)
/**
 * A new EPC payment code's, likewise: 32 mm, the least whole millimetre in
 * which every payload the EPC allows prints, up to version 13's 331 bytes,
 * with Austria's frame and without -- in 30 mm the longest are refused, by
 * the length of the data alone (0025).
 */
const EPC_SIDE = mmToPt(32)
/**
 * What a new EPC payment code pays to until the author says: the IBAN of
 * bank code 00000000, which no bank keeps -- every bank code in the
 * Bundesbank's Bankleitzahlendatei starts with a digit from 1 to 8 -- so a
 * code inserted and never edited pays nobody. Its check digits are right
 * (ISO 13616), or the insert would be refused; and it is the same in every
 * language, so no editor changes whom a new code pays. An e-invoice's
 * payment instructions added from nothing pay it too (0044); in a report
 * with an e-invoice, a new code pays the e-invoice's account instead
 * (`paymentAccount`).
 */
export const NO_ACCOUNT = 'DE36 0000 0000 0000 0000 00'
/** A new rule's thickness, in points: a hairline that prints. */
const RULE = 0.5
/** A new spacer's height, in points: about a line of body text. */
const GAP = 12

/** What a column of a new table aligns to, by the type of the field it shows: numbers to the right. */
export const ALIGN: { readonly [T in FieldType]: Alignment } = {
  string: 'left',
  integer: 'right',
  decimal: 'right',
  boolean: 'center',
  date: 'left',
  datetime: 'left',
  instant: 'left',
  image: 'left',
}

/** The kind's default component, without its id and kind, or the message saying what the report lacks. */
type Body = Readonly<Record<string, unknown>> | MessageId

/**
 * What a new EPC payment code pays: in a report with an e-invoice, the
 * account the validator holds every payment code printed with it to
 * (BT-84), as written -- its binding where the data gives it -- with its
 * bank's BIC (BT-86) where it names one, which an account outside the EEA
 * needs; without payment instructions there is none, and the message says
 * what to add first (0044). Elsewhere, the account that pays nobody.
 */
function paymentAccount(report: ReportDefinition): Body {
  const invoice = report.eInvoice
  if (invoice === undefined) return { iban: [{ kind: 'text', text: NO_ACCOUNT }] }
  if (invoice.payment === undefined) return 'palette.needsPayment'
  return { iban: invoice.payment.iban, ...(invoice.payment.bic === undefined ? {} : { bic: invoice.payment.bic }) }
}

/** The report's newest asset -- an add appends -- else the header's image field. */
function imageSource(report: ReportDefinition): ImageSource | undefined {
  const asset = report.assets.at(-1)
  if (asset !== undefined) return { kind: 'asset', asset: asset.id }
  const field = report.datasets.header?.fields.find((candidate) => candidate.type === 'image')
  return field === undefined ? undefined : { kind: 'field', field: { dataset: 'header', field: field.id } }
}

/** A new image's body, drawing `source`, its box as large as the printable area has room for. */
function imageBody(report: ReportDefinition, source: ImageSource) {
  const room = printableArea(report.page)
  return { source, width: Math.min(BOX.image.width, room.width), height: Math.min(BOX.image.height, room.height), fit: 'contain' } as const
}

/**
 * What prints a field's value where a person puts it, as a report generated
 * from a form prints one (0045): a date or an instant in the report's own
 * language, a number that declares its places to them, and anything else as
 * it is. Without a format a date prints as the data writes it, 2026-12-22.
 */
export function printedField(dataset: DatasetRole, field: FieldContract): FieldInline {
  return { kind: 'field', field: { dataset, field: field.id }, ...printedAs(field.type, field.scale) }
}

/** A parameter's value where a person puts it, as a field's of its type is. */
export function printedParameter({ id, type }: ParameterDef): Inline {
  return { kind: 'parameter', parameter: id, ...printedAs(type, undefined) }
}

function printedAs(type: FieldType | ParameterType, scale: number | undefined): { readonly format?: Format } {
  if (type === 'date' || type === 'datetime' || type === 'instant') return { format: { kind: 'date', style: 'medium' } }
  return type === 'decimal' && scale !== undefined ? { format: { kind: 'number', scale, grouping: true } } : {}
}

/** A new table's body: one column, of `field`, and what it prints with no rows. */
function tableBody(field: FieldContract, words: EditorText) {
  const column = {
    id: 'column-1',
    header: field.label,
    width: 'fill',
    align: ALIGN[field.type],
    value: printedField('detail', field),
  } as const
  return { dataset: 'detail', columns: [column], emptyText: words('default.emptyText'), repeatHeader: true } as const
}

/** A new text that holds `content`, a new image that draws `source`, a new table of one column of `field`: a field of the data placed on the page (0106). */
export function textOf(report: ReportDefinition, content: TextComponent['content']): Component {
  return { id: nextComponentId(report, 'text'), kind: 'text', content }
}

export function imageOf(report: ReportDefinition, source: ImageSource): Component {
  return { id: nextComponentId(report, 'image'), kind: 'image', ...imageBody(report, source) }
}

export function tableOf(report: ReportDefinition, field: FieldContract): Component {
  return { id: nextComponentId(report, 'table'), kind: 'table', ...tableBody(field, editorText(contentLocale(report.locale))) }
}

/**
 * What each kind starts with, its words in `words`; `stored` says whether
 * the host keeps images a person adds, which is how an image with nothing
 * to draw gets one. A table over every kind, so a kind added to the format
 * without a default does not compile.
 */
const DEFAULTS: { readonly [K in ComponentKind]: (report: ReportDefinition, words: EditorText, stored: boolean) => Body } = {
  text: (_report, words) => ({ content: [{ kind: 'text', text: words('default.text') }] }),
  image: (report, _words, stored) => {
    const source = imageSource(report)
    if (source === undefined) return stored ? 'palette.addImageFirst' : 'palette.needsImage'
    return imageBody(report, source)
  },
  qrCode: (report, words) => ({
    content: [{ kind: 'text', text: words('default.qrCode') }],
    size: Math.min(QR_SIDE, squareRoom(printableArea(report.page)).length),
    errorCorrection: 'M',
  }),
  // No amount, which the payer fills in, and no frame, which is Austria's to ask for.
  epcQrCode: (report, words) => {
    const account = paymentAccount(report)
    if (typeof account === 'string') return account
    return {
      size: Math.min(EPC_SIDE, squareRoom(printableArea(report.page)).length),
      beneficiary: [{ kind: 'text', text: words('default.epcBeneficiary') }],
      ...account,
    }
  },
  line: () => ({ thickness: RULE }),
  rectangle: (report) => {
    const room = printableArea(report.page)
    return { width: Math.min(BOX.rectangle.width, room.width), height: Math.min(BOX.rectangle.height, room.height) }
  },
  spacer: () => ({ height: GAP }),
  columns: () => ({
    columns: [
      { width: 'fill', components: [] },
      { width: 'fill', components: [] },
    ],
  }),
  section: () => ({ components: [] }),
  table: (report, words) => {
    const field = report.datasets.detail?.fields.find((candidate) => candidate.type !== 'image')
    return field === undefined ? 'palette.needsDetail' : tableBody(field, words)
  },
  /*
   * A bar chart of the detail rows, by the first field that can name a
   * category: its rows without one labelled whether or not the field may be
   * null, so that a form version that removes the field can be reviewed
   * into printing nothing of it, which declares it nullable (0048). Its
   * series is the one Add series makes (`freshSeries`, 0093), its values
   * printed at the places of the field it sums.
   */
  chart: (report, words) => {
    const fields = report.datasets.detail?.fields ?? []
    const category = fields.find((candidate) => CHART_CATEGORY_TYPES.includes(candidate.type))
    if (category === undefined) return 'palette.needsChartData'
    const series = freshSeries(report, category.id)
    const number = fields.find((candidate) => candidate.id === series.of?.field)
    const room = printableArea(report.page)
    return {
      chart: 'bar',
      dataset: 'detail',
      width: Math.min(BOX.chart.width, room.width),
      height: Math.min(BOX.chart.height, room.height),
      category: { field: { dataset: 'detail', field: category.id }, order: 'data', nullLabel: words('default.chartNoCategory') },
      series: [series],
      valueFormat: { kind: 'number', scale: number?.scale ?? 0, grouping: true },
      emptyText: words('default.chartEmpty'),
    }
  },
  /*
   * A signature, by a role the host maps to a person when it sends (0071),
   * its caption the report's own word for it: the role of the report's
   * last place, so that a date put beside a signature signs for the same
   * person, else `signer` (0094). None in a report that carries an
   * e-invoice, and none past `MAX_SIGNING_PLACES`, counted through
   * containers: the validator's two rules, read again here to say why, and
   * held to it by palette.test.ts.
   */
  signingPlace: (report) => {
    if (report.eInvoice !== undefined) return 'palette.signingInEInvoice'
    const places = walkComponents(report).flatMap(({ component }) => (component.kind === 'signingPlace' ? [component] : []))
    if (places.length >= MAX_SIGNING_PLACES) return 'palette.signingFull'
    const room = printableArea(report.page)
    return {
      signer: places.at(-1)?.signer ?? 'signer',
      mark: 'signature',
      width: Math.min(BOX.signingPlace.width, room.width),
      height: Math.min(BOX.signingPlace.height, room.height),
      caption: markCaption(report, 'signature'),
    }
  },
  pageBreak: () => ({}),
  keepTogether: () => ({ components: [] }),
}

/** The default component of `kind` for `report`, or the message saying what the report must declare -- or a person add -- first. */
export function defaultComponent(report: ReportDefinition, kind: ComponentKind, stored = false): Component | MessageId {
  const body = DEFAULTS[kind](report, editorText(contentLocale(report.locale)), stored)
  if (typeof body === 'string') return body
  return { id: nextComponentId(report, kind), kind, ...body } as Component
}

/** Every kind the format has, with its default, or why the report cannot hold one: the sentence, the bound it names derived, never typed. */
export function paletteEntries(report: ReportDefinition, t: EditorText, stored = false): PaletteEntry[] {
  return COMPONENT_KINDS.map((kind) => {
    const component = defaultComponent(report, kind, stored)
    const label = kindLabel(kind, t)
    return typeof component === 'string'
      ? { kind, icon: KIND_ICONS[kind], label, component: null, unavailable: t(component, { add: t('images.add'), count: MAX_SIGNING_PLACES }) }
      : { kind, icon: KIND_ICONS[kind], label, component }
  })
}

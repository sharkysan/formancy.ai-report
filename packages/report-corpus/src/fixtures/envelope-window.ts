import type { Block, Columns, Image, ResolvedDocument, TextStyle } from '../document.js'
import { expectation, type Fixture } from '../fixture.js'
import { details, documentOf, ledger, paragraph, totalRow } from './build.js'
import { SVG_MARK } from './svg.js'

/**
 * An invoice's first page with the customer's address in an envelope's
 * window (0141): at the left, under a letterhead in the body, and at the
 * right, under one in page 1's own header (0060), with an address as long
 * as the window shows and facts beside it that go on under it. What stands
 * over the address is shorter than its place, what follows is held under
 * the window, and the table runs on to a second page as any does.
 *
 * Not in `ALL_FIXTURES`: the trial's adapters put a row where it falls.
 */

const PAGE: ResolvedDocument['page'] = { size: 'A4', orientation: 'portrait', margins: { top: 56.69, right: 56.69, bottom: 56.69, left: 56.69 } }
const MM = 72 / 25.4
/** Points of so many millimetres, to the hundredth a report stores. */
const mm = (millimetres: number): number => Math.round(millimetres * MM * 100) / 100

const MARK: Image = { kind: 'image', id: 'logo', asset: { id: 'logo', mediaType: 'image/svg+xml', bytes: SVG_MARK }, width: 34, height: 34, fit: 'contain' }
const SMALL: TextStyle = { size: 8, color: '#555555' }
const LETTERHEAD: readonly Block[] = [
  MARK,
  { kind: 'spacer', height: 4 },
  paragraph('Invented Supplies Ltd · 1 Example Street · 1000 Sample Town · UID 123.456.789', SMALL),
]

const lines = (texts: readonly string[], style: TextStyle = { size: 10 }): readonly Block[] => texts.map((text) => paragraph(text, style))
const FACTS = [paragraph('Invoice', { size: 16, bold: true }), ...lines(['Number: 2026-0731', 'Date: 15 October 2026', 'Payable by: 14 November 2026'])]

const ROWS = details(1, 40)
const TABLE = ledger('lines', [...ROWS, totalRow(ROWS)])

function windowed(id: string, title: string, body: readonly Block[], more: Partial<ResolvedDocument> = {}): Fixture {
  const document: ResolvedDocument = { ...documentOf(title, body), page: PAGE, pageHeader: [], ...more }
  return { id: `envelope-window-${id}`, title, document, maxPages: 5, expect: expectation(document, { minPagesExpected: 2, maxPagesExpected: 2 }) }
}

const LEFT: Columns = {
  kind: 'columns',
  id: 'addresses',
  envelopeWindow: 'left',
  gap: mm(22),
  columns: [
    { width: mm(75), blocks: lines(['Bakery Miller Ltd', '12 High Street', '3011 Sample City']) },
    { width: 'fill', blocks: FACTS },
  ],
}

/** The most an address is: six lines, one of them as wide as its column. */
const LONG_ADDRESS = lines([
  'Registered',
  'Bakery Miller and Daughters Ltd',
  'Accounts, attention Alex Sample',
  '12 High Street, rear building, 3rd floor',
  'P.O. Box 1234',
  '3011 Sample City',
])

const RIGHT: Columns = {
  kind: 'columns',
  id: 'addresses',
  envelopeWindow: 'right',
  gap: mm(22),
  columns: [
    { width: 'fill', blocks: [...FACTS, ...lines(Array.from({ length: 11 }, (_, index) => `Term ${index + 1} of the order`))] },
    { width: mm(73), blocks: LONG_ADDRESS },
  ],
}

export const envelopeWindowLeft = windowed('left', "An address in an envelope's window at the left, the table under what it may show", [
  ...LETTERHEAD,
  { kind: 'spacer', height: 12 },
  LEFT,
  { kind: 'spacer', height: 18 },
  TABLE,
])

export const envelopeWindowRight = windowed(
  'right',
  "An address of six lines in an envelope's window at the right, under page 1's own header",
  [RIGHT, { kind: 'spacer', height: 18 }, TABLE],
  { firstPageHeader: LETTERHEAD, pageHeader: [paragraph('Invoice 2026-0731, continued', { size: 8 })] },
)

/** The fixtures of an address in an envelope's window, which both writers answer to beside `ALL_FIXTURES`. */
export const ENVELOPE_WINDOW_FIXTURES: readonly Fixture[] = [envelopeWindowLeft, envelopeWindowRight]

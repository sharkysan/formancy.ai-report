/*
 * Where each component landed (0102), from the packed packages under Node.
 * consume.ts runs it and prints what it returns; it lives apart because
 * consume.ts stood near its size budget when it came.
 *
 * - report-runtime names every block it resolves by the component it
 *   prints;
 * - report-render-pdf's renderPdfWithBoxes draws the very bytes renderPdf
 *   draws of the same document, and says where each component landed: the
 *   heading inside its section, one subject deeper, and the section around
 *   it;
 * - its boxAt selects the heading at its middle, the innermost box there,
 *   and nothing beside the page's text;
 * - and it says how wide the heading may be and in what it prints, and hands
 *   the face over whole (0122): a TrueType font a page loads as it is;
 * - and its columnNeeds says how narrow a table's column may be, wider where
 *   the report prints all its text larger (0147, 0148).
 */
import type { ReportDefinition } from '@formancy/report-spec'
import { resolveReport } from '@formancy/report-runtime'
import type { ReportData } from '@formancy/report-runtime'
import { boxAt, columnNeeds, renderPdf, renderPdfWithBoxes } from '@formancy/report-render-pdf'
import type { DrawnBox } from '@formancy/report-render-pdf'

/** A letter whose heading and lines stand in one section. */
const letter: ReportDefinition = {
  reportSpecVersion: '0',
  id: 'boxes',
  title: 'Letter',
  locale: 'en',
  page: { size: 'A4', orientation: 'portrait', margins: { top: 40, right: 40, bottom: 40, left: 40 } },
  styles: [],
  datasets: {},
  parameters: [],
  assets: [],
  aggregates: [],
  regions: {
    reportHeader: [],
    pageHeader: [],
    body: [
      {
        id: 'frame',
        kind: 'section',
        components: [
          { id: 'heading', kind: 'text', content: [{ kind: 'text', text: 'Order 2026-0042' }] },
          { id: 'terms', kind: 'text', content: [{ kind: 'text', text: 'Terms of delivery: thirty days, free at the door.' }] },
        ],
      },
    ],
    pageFooter: [],
    summary: [],
  },
}

const data: ReportData = { completeness: { complete: true, captured: 0 }, consistency: 'host-captured' }

const of = (boxes: readonly DrawnBox[], id: string): DrawnBox | undefined => boxes.find(({ subject }) => 'component' in subject && subject.component === id)

/** The least the one column of a table may be, printed at `textPercent` of its sizes. */
async function narrowest(textPercent: number): Promise<number> {
  const item = { id: 'item', type: 'string', label: 'Item', nullable: false } as const
  const report: ReportDefinition = {
    ...letter,
    page: { ...letter.page, textPercent },
    datasets: { detail: { id: 'lines', fields: [item] } },
    regions: {
      ...letter.regions,
      body: [
        {
          id: 'lines',
          kind: 'table',
          dataset: 'detail',
          repeatHeader: true,
          columns: [{ id: 'item', header: 'Item', width: 'fill', align: 'left', value: { kind: 'field', field: { dataset: 'detail', field: 'item' } } }],
          emptyText: 'None',
        },
      ],
    },
  }
  const rows: ReportData = { detail: [{ item: 'Zwischensumme' }], completeness: { complete: true, captured: 1 }, consistency: 'host-captured' }
  const resolution = resolveReport(report, rows, { mode: 'final', parameters: {}, creationDate: '2026-12-30T08:00:00Z' })
  if (!resolution.ok) throw new Error(`the table was refused: ${resolution.errors.map((error) => `${error.code} at ${error.path}`).join('; ')}`)
  return (await columnNeeds(resolution.document)).get('lines')?.get('item') ?? 0
}

export async function boxesReported(): Promise<string> {
  const resolution = resolveReport(letter, data, { mode: 'final', parameters: {}, creationDate: '2026-12-22T08:00:00Z' })
  if (!resolution.ok) throw new Error(`the letter was refused: ${resolution.errors.map((error) => `${error.code} at ${error.path}`).join('; ')}`)
  const { document } = resolution
  const { pdf, boxes, texts, faces } = await renderPdfWithBoxes(document, { maxPages: 5 })
  const drawn = await renderPdf(document, { maxPages: 5 })
  if (pdf.length !== drawn.length || pdf.some((byte, index) => byte !== drawn[index])) throw new Error('renderPdfWithBoxes drew other bytes than renderPdf')
  const heading = of(boxes, 'heading')
  const frame = of(boxes, 'frame')
  if (heading === undefined || frame === undefined) throw new Error(`no box was reported for the heading or its section: ${JSON.stringify(boxes)}`)
  if (heading.page !== 1 || heading.depth !== 1 || frame.depth !== 0)
    throw new Error(`the heading is not one subject inside its section: ${JSON.stringify([heading, frame])}`)
  const middle = boxAt(boxes, 1, heading.box.left + heading.box.width / 2, heading.box.top + heading.box.height / 2)
  if (middle !== heading) throw new Error(`boxAt did not select the heading at its middle: ${JSON.stringify(middle)}`)
  if (boxAt(boxes, 1, 2, 2) !== undefined) throw new Error("boxAt selected something in the page's corner, where nothing is printed")
  const text = texts.find(({ component }) => component === 'heading')
  const face = faces.get(text?.runs[0]?.face ?? '')
  if (text === undefined || text.left !== 40 || Math.abs(text.width - 515.28) > 0.001 || text.lines.length !== 1)
    throw new Error(`the heading is not said to stand on one line of the page's width: ${JSON.stringify(text)}`)
  if (face === undefined || face.unitsPerEm !== 2048 || face.bytes[1] !== 1)
    throw new Error(`the heading's face was not handed over: ${JSON.stringify([...faces.keys()])}`)
  const [plain, larger] = [await narrowest(100), await narrowest(110)]
  // Its padding stays, and its word is a tenth wider.
  if (plain < 40 || Math.abs((larger - 8) / (plain - 8) - 1.1) > 0.01)
    throw new Error(`a column is said to need ${String(plain)} pt, and ${String(larger)} at 110 per cent`)
  return `a letter's final render was drawn through renderPdfWithBoxes to the ${String(pdf.length)} bytes renderPdf draws of it, its heading reported one subject inside its section, boxAt selected the heading at its middle and nothing in the page's corner, and the heading's line was said with the face it prints in; and columnNeeds said how narrow a table's column may be, and that it is wider at 110 per cent`
}

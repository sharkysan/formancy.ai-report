// A click on the Preview's paper selects what printed there, and the paper
// outlines what the builder has selected (0102), in a real browser: what
// jsdom cannot show is PDF.js's drawing and its text layer taking a real
// pointer's click, and a page laid out at the zoom it is drawn at.
//
// On the invoice, in the builder `framework` names, at every pass of the
// journey: where each component landed is worked out under Node, by the
// renderer's own `renderPdfWithBoxes` over the invoice the runtime
// resolves as the Preview does -- a host's account, not the page's -- and
// at the middle of three boxes there a real pointer clicks page 1 of the
// paper: the innermost component the outline names, a table's column by a
// cell, and the QR-bill's slip. After each click the outline's row of what
// Node says landed there is selected, and the paper holds one mark, over
// that box at the zoom shown, within a pixel. Then a row of the outline
// selected by itself is outlined on the paper too, and nothing is edited,
// so the journey goes on from the invoice as it was.
//
// Found by role and accessible name, but for two things read from the DOM:
// the scale a page is drawn at, which places a click on it, and the
// selection's marks, which are hidden from the accessibility tree -- the
// outline is what says what is selected.

import { STARTERS } from '@formancy/report-corpus'
import { renderPdfWithBoxes } from '@formancy/report-render-pdf'
import { resolveReport } from '@formancy/report-runtime'
import { editedInNode, editorOf, images, open, previewInView, previewOf, rowsOf, settled, showing, said } from './gate-steps.mjs'

/** The invoice's preview under Node, as the Studio's pipeline prints it, and where each component landed on it; the outline's rows, in the Studio's English. */
async function invoiceInNode() {
  const starter = STARTERS.find((each) => each.id === 'invoice')
  const { given: rows } = editedInNode('invoice', (editor) => rowsOf(editor.state()))
  const outcome = resolveReport(starter.report, starter.data, {
    mode: 'preview',
    parameters: starter.parameters,
    images,
    creationDate: new Date().toISOString(),
  })
  if (!outcome.ok) throw new Error(`under Node, the invoice is refused: ${outcome.errors.map((error) => error.code).join(', ')}`)
  const { boxes } = await renderPdfWithBoxes(outcome.document, { maxPages: 40 })
  return { rows, boxes }
}

/** The outline's label of what `subject` names: the part's, the column's row, else its component's. */
function labelOf(rows, subject) {
  if ('part' in subject) return said('canvas.paymentPart')
  const row = rows.find((each) => each.id === subject.component && each.column === subject.column)
  if (row === undefined) throw new Error(`the outline has no row for ${JSON.stringify(subject)}`)
  return row.label
}

/** Page 1 of the paper, and the pixels a point is drawn at there. */
async function firstPage(page) {
  await previewInView(page)
  const sheet = previewOf(page).getByRole('group', { name: /^Page 1 of \d+$/ })
  await sheet.waitFor()
  const scale = Number(await sheet.evaluate((element) => element.style.getPropertyValue('--total-scale-factor')))
  return { sheet, scale }
}

/** The marks on page 1, each its box in CSS pixels from the page's corner. */
const marksOn = (sheet) =>
  sheet.evaluate((element) => {
    const corner = element.getBoundingClientRect()
    return [...element.querySelectorAll('.paper-mark')].map((mark) => {
      const box = mark.getBoundingClientRect()
      return [box.left - corner.left, box.top - corner.top, box.width, box.height]
    })
  })

/** Null where page 1 holds one mark, over `box` at `scale` within a pixel, within a few seconds; else what it holds. */
async function markedAt(sheet, scale, box) {
  const wanted = [box.left, box.top, box.width, box.height].map((at) => at * scale)
  const deadline = Date.now() + 5_000
  for (;;) {
    const marks = await marksOn(sheet)
    if (marks.length === 1 && marks[0].every((at, index) => Math.abs(at - wanted[index]) <= 1)) return null
    if (Date.now() > deadline)
      return `page 1 holds ${String(marks.length)} marks, ${JSON.stringify(marks.map((each) => each.map(Math.round)))}, where one was wanted at ${JSON.stringify(wanted.map(Math.round))}`
    await sheet.page().waitForTimeout(100)
  }
}

/** Null once the outline's row named `label` is the one selected, within a few seconds; else why not. */
const rowSelected = async (page, label) => {
  const editor = editorOf(page)
  const tree = await showing(editor, 'Outline', editor.getByRole('tree', { name: said('pane.outline'), exact: true }))
  return tree
    .getByRole('treeitem', { name: label, exact: true, selected: true })
    .waitFor({ timeout: 5_000 })
    .then(
      () => null,
      async () => `the row selected is ${JSON.stringify(await tree.getByRole('treeitem', { selected: true }).allInnerTexts())}`,
    )
}

export async function previewSelectChecks(gate, page, framework) {
  const { check } = gate
  await open(page, 'invoice')
  await settled(page)
  const { rows, boxes } = await invoiceInNode()
  const onFirst = boxes.filter((each) => each.page === 1)
  const innermost = (wanted) => onFirst.filter((each) => wanted(each.subject)).sort((a, b) => b.depth - a.depth)[0]
  const targets = [
    ['the innermost component', innermost((subject) => 'component' in subject && subject.column === undefined)],
    ["a table's column, by a cell", innermost((subject) => 'component' in subject && subject.column !== undefined)],
    ["the QR-bill's slip", innermost((subject) => 'part' in subject)],
  ]
  for (const [what, target] of targets) {
    if (target === undefined) {
      check(`${framework}: the invoice's page 1 holds ${what}, under Node`, 'the renderer reports no such box there')
      continue
    }
    const label = labelOf(rows, target.subject)
    const { sheet, scale } = await firstPage(page)
    const { box } = target
    await sheet.click({ position: { x: (box.left + box.width / 2) * scale, y: (box.top + box.height / 2) * scale } })
    check(`${framework}: a click on ${what} on the Preview's paper outlines it where the renderer under Node says it landed`, await markedAt(sheet, scale, box))
    check(`${framework}: and selects its outline row, ${label}`, await rowSelected(page, label))
  }

  // The other way: a row of the outline selected by itself is outlined on the paper.
  const title = innermost((subject) => 'component' in subject && subject.column === undefined)
  if (title !== undefined) {
    const editor = editorOf(page)
    const tree = await showing(editor, 'Outline', editor.getByRole('tree', { name: said('pane.outline'), exact: true }))
    await tree.getByRole('treeitem', { name: labelOf(rows, title.subject), exact: true }).click()
    const { sheet, scale } = await firstPage(page)
    check(`${framework}: a row selected in the outline is outlined on the paper, where it landed`, await markedAt(sheet, scale, title.box))
  }
}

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
// outline is what says what is selected. Before each click the paper is
// turned by the mouse wheel, as a person turns it, until the point is in
// its view: Playwright scrolls a page into view, not a point on it, and a
// page taller than the paper's view would take the click elsewhere.

import { renderPdfWithBoxes } from '@formancy/report-render-pdf'
import { resolveReport } from '@formancy/report-runtime'
import { editedInNode, editorOf, images, open, previewInView, previewOf, rowsOf, settled, showing, said } from './gate-steps.mjs'
import { openedStarter } from './opened.mjs'

/** The invoice's preview under Node, as the Studio's pipeline prints it, and where each component landed on it; the outline's rows, in the Studio's English. */
async function invoiceInNode() {
  const starter = openedStarter('invoice')
  const { given: rows } = editedInNode('invoice', (editor) => rowsOf(editor.state()))
  const outcome = resolveReport(starter.report, starter.data, {
    mode: 'preview',
    parameters: starter.parameters,
    images,
    creationDate: new Date().toISOString(),
    locale: starter.printed,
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

/** The pixels a point of page 1 is drawn at now. */
const scaleOf = (sheet) => sheet.evaluate((element) => Number(element.style.getPropertyValue('--total-scale-factor')))

/**
 * Page 1 of the paper, and the pixels a point is drawn at there once its
 * zoom holds: a Preview shown again is drawn at its zoom before it has
 * measured the width it fits, and a click placed by that zoom would land
 * elsewhere.
 */
async function firstPage(page) {
  await previewInView(page)
  const sheet = previewOf(page).getByRole('group', { name: /^Page 1 of \d+$/ })
  await sheet.waitFor()
  let scale = await scaleOf(sheet)
  for (let turn = 0; turn < 20; turn += 1) {
    await page.waitForTimeout(300)
    const now = await scaleOf(sheet)
    if (now === scale) return { sheet, scale }
    scale = now
  }
  throw new Error(`page 1 of the paper was drawn at another zoom every time it was read, the last ${String(scale)}`)
}

/** The marks on page 1, each its box in CSS pixels from the page's corner, and the pixels a point is drawn at, read together. */
const marksOn = (sheet) =>
  sheet.evaluate((element) => {
    const corner = element.getBoundingClientRect()
    return {
      scale: Number(element.style.getPropertyValue('--total-scale-factor')),
      marks: [...element.querySelectorAll('.paper-mark')].map((mark) => {
        const box = mark.getBoundingClientRect()
        return [box.left - corner.left, box.top - corner.top, box.width, box.height]
      }),
    }
  })

/**
 * Turns the paper by the mouse wheel over it until the point (x, y) of
 * `sheet`, in CSS pixels from its corner, is inside the part of the paper
 * the window shows, a few pixels in from its edges.
 */
async function pointInView(page, sheet, x, y) {
  const paper = previewOf(page).getByRole('region', { name: 'PDF pages', exact: true })
  await paper.scrollIntoViewIfNeeded()
  const margin = 8
  for (let turn = 0; turn < 20; turn += 1) {
    const viewport = page.viewportSize()
    const [region, corner] = [await paper.boundingBox(), await sheet.boundingBox()]
    if (viewport === null || region === null || corner === null) throw new Error('the paper or page 1 has no box to click in')
    const top = Math.max(region.y, 0) + margin
    const bottom = Math.min(region.y + region.height, viewport.height) - margin
    const left = Math.max(region.x, 0) + margin
    const right = Math.min(region.x + region.width, viewport.width) - margin
    const at = { x: corner.x + x, y: corner.y + y }
    if (at.y >= top && at.y <= bottom && at.x >= left && at.x <= right) return
    await page.mouse.move((left + right) / 2, (top + bottom) / 2)
    await page.mouse.wheel(at.x < left || at.x > right ? at.x - (left + right) / 2 : 0, at.y < top || at.y > bottom ? at.y - (top + bottom) / 2 : 0)
    await page.waitForTimeout(100)
  }
  throw new Error(`the mouse wheel did not bring the point ${String(Math.round(x))}, ${String(Math.round(y))} of page 1 into the paper's view`)
}

/** Null where page 1 holds one mark, over `box` at the zoom it is drawn at within a pixel, within a few seconds; else what it holds. */
async function markedAt(sheet, box) {
  const deadline = Date.now() + 5_000
  for (;;) {
    const { scale, marks } = await marksOn(sheet)
    const wanted = [box.left, box.top, box.width, box.height].map((at) => at * scale)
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
    const point = { x: (box.left + box.width / 2) * scale, y: (box.top + box.height / 2) * scale }
    await pointInView(page, sheet, point.x, point.y)
    await sheet.click({ position: point })
    check(`${framework}: a click on ${what} on the Preview's paper outlines it where the renderer under Node says it landed`, await markedAt(sheet, box))
    check(`${framework}: and selects its outline row, ${label}`, await rowSelected(page, label))
  }

  // The other way: a row of the outline selected by itself is outlined on the paper.
  const title = innermost((subject) => 'component' in subject && subject.column === undefined)
  if (title !== undefined) {
    const editor = editorOf(page)
    const tree = await showing(editor, 'Outline', editor.getByRole('tree', { name: said('pane.outline'), exact: true }))
    await tree.getByRole('treeitem', { name: labelOf(rows, title.subject), exact: true }).click()
    const { sheet } = await firstPage(page)
    check(`${framework}: a row selected in the outline is outlined on the paper, where it landed`, await markedAt(sheet, title.box))
  }
}

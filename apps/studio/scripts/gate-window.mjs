// The address in an envelope's window (0141), in a real browser, on the
// invoice: chosen in the list by the three buttons, and read from the
// Download PDF, in millimetres of the paper and not by the format's own
// measures. At the left and at the right the address stands whole where
// the post's window always shows a sheet, and nothing else of the page
// where it may; the window is drawn on the page where it is; the logo over
// it grows no larger and says why; and none gives the invoice back as it
// was.
//
// Found by role and accessible name, but for the window's frame, which is
// drawn for the eye alone and measured where it stands.

import { mmToPt } from '@formancy/report-spec'
import { closed, untilPdf } from './gate-arranging.mjs'
import { part, partsOf, print } from './gate-questions.mjs'
import { previewOf } from './gate-steps.mjs'

const ADDRESS = 'Customer’s address'
const LINES = ['Riverside Coffee Roasters AG', 'Rheingasse 21', '4058 Basel']
/** Across the paper in millimetres: what the window on each side always shows, what it may, and where it is itself. */
const SIDES = { Left: { shown: [15, 95], seen: [0, 114], pane: [5, 105] }, Right: { shown: [117, 196], seen: [98, 210], pane: [106.5, 206.5] } }
const mm = (points) => (points * 25.4) / 72
/** How far off the frame may be drawn, in millimetres: a pixel of the smallest page is a third of one, and the sheet has an edge of one. */
const PIXELS = 1

/** What is wrong with the address of the invoice in the window on `side`, as its first page prints `items`; null where nothing is. */
function wrongIn(side, items) {
  const { shown, seen } = SIDES[side]
  const read = items.filter(({ x, width, top, bottom }) => mm(x) < seen[1] - 0.2 && mm(x + width) > seen[0] + 0.2 && mm(top) < 94.8 && mm(bottom) > 47.2)
  const said = read.map(({ text }) => text.trim()).filter((text) => text !== '')
  if (said.join(' ') !== LINES.join(' ')) return `${JSON.stringify(said)} to be read through the window`
  const out = read.find(({ x, width, top, bottom }) => mm(x) < shown[0] || mm(x + width) > shown[1] || mm(top) < 46.5 || mm(bottom) > 81)
  return out === undefined ? null : `"${out.text}" at ${mm(out.x).toFixed(1)} and ${mm(out.top).toFixed(1)} mm, past what the window always shows`
}

/** The checks, on the invoice; it is left as it was, with nothing open. */
export async function windowChecks(gate, page, { measured }) {
  const { check } = gate
  const before = (await print(page)).says
  await part(page, ADDRESS).click()
  const asked = partsOf(page).getByRole('group', { name: 'Window in the C5 envelope', exact: true })
  const choose = (name) => asked.getByRole('button', { name, exact: true }).click()
  for (const side of ['Left', 'Right']) {
    await choose(side)
    check(
      `the address stands in the envelope’s window at the ${side.toLowerCase()} on the PDF, and nothing else does`,
      await untilPdf(page, (items) => wrongIn(side, items)),
    )
    const drawn = await previewOf(page).evaluate((preview) => {
      const [pane, sheet] = [preview.querySelector('.paper-pane')?.getBoundingClientRect(), preview.querySelector('.paper-page')?.getBoundingClientRect()]
      return pane === undefined || sheet === undefined
        ? null
        : [pane.left, pane.right, pane.top].map((at, index) => ((at - (index < 2 ? sheet.left : sheet.top)) / sheet.width) * 210)
    })
    const wanted = [...SIDES[side].pane, 39]
    check(
      `and the window is drawn there`,
      drawn !== null && drawn.every((at, index) => Math.abs(at - wanted[index]) < PIXELS) ? null : `it is at ${JSON.stringify(drawn)} mm`,
    )
  }
  await measured(gate, page, 'the page’s parts, the address in a window', { builder: false })
  await part(page, 'Logo').click()
  const larger = partsOf(page).getByRole('button', { name: 'Larger', exact: true })
  check(
    'the logo over it grows no larger, and says why',
    await larger.evaluate((button) => {
      const why = document.getElementById(button.getAttribute('aria-describedby') ?? '')?.textContent ?? ''
      return button.getAttribute('aria-disabled') === 'true' && why.includes('envelope') ? null : `it says "${why}"`
    }),
  )
  await part(page, ADDRESS).click()
  await choose('None')
  check(
    'and in no window the page is what it was',
    await untilPdf(page, (items) => {
      const table = items.find(({ text }) => text.trim() === 'Item')
      return table !== undefined && table.top < mmToPt(80) ? null : `the table at ${table === undefined ? 'no place' : `${mm(table.top).toFixed(1)} mm`}`
    }),
  )
  const undo = partsOf(page).getByRole('button', { name: 'Undo', exact: true })
  for (let step = 0; step < 3; step += 1) await undo.click()
  await untilPdf(page, (items) => (items.some(({ text }) => text.trim() === 'Item') ? null : 'no table'))
  const after = (await print(page)).says
  check('and the invoice says what it did before', after === before ? null : `it says "${after.slice(0, 300)}"`)
  await closed(page)
}

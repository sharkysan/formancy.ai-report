// A code, a chart and a new page put on the invoice where it is printed
// (0139), in a real browser, each read back from the Download PDF: the code
// decoded from its pixels as a phone reads it, the chart by the names beside
// its colours, and the new page by what stands on which. The end of a page
// is no ink, so that what a person sees of it, and pulls with the mouse, is
// measured on the paper. Undo gives the invoice back as it was.
//
// In a whole pass alone, and where the paper is large enough to be worked
// on; from the list, the same menu is measured by `gate-arranging.mjs`.

import { readCodes } from '@formancy/report-corpus'
import { closed, plusAfter, topOf, untilPdf } from './gate-arranging.mjs'
import { part, partsOf, print } from './gate-questions.mjs'
import { present, previewOf, WITHIN } from './gate-steps.mjs'

const POSITIONS = 'Positionen und Total'
const TERMS = 'Zahlungsfrist'
const TERMS_SAY = 'Bitte bezahlen Sie bis'
const ADDRESS = 'https://www.example.com/pay/731'
/** A line of the invoice whose name is short enough to stand whole in the table and beside its colour. */
const LINE = 'Dichtungsband EPDM'

/** Puts `what` on the page after the part `name`. */
async function put(page, name, what) {
  await plusAfter(page, name).click()
  await previewOf(page).getByRole('menuitem', { name: what, exact: true }).click()
}

/** The checks, on the invoice; it is left as it was, with nothing open. */
export async function insertingChecks(gate, page, { measured }) {
  const { check } = gate
  if (
    (await previewOf(page)
      .getByRole('button', { name: /^Insert / })
      .count()) === 0
  )
    return
  const before = (await print(page)).says
  const undo = async (steps) => {
    for (let step = 0; step < steps; step += 1) await partsOf(page).getByRole('button', { name: 'Undo', exact: true }).click()
  }

  await put(page, TERMS, 'QR code')
  const says = partsOf(page).getByRole('textbox', { name: 'What the code holds', exact: true })
  check('a code put on the page asks what it holds', await present(says, 'field "What the code holds"'))
  // The keyboard is in the field, whose note came as it was left and pushed the button from under the hand.
  const smaller = await partsOf(page).getByRole('button', { name: 'Smaller', exact: true }).boundingBox()
  await page.mouse.move(smaller.x + smaller.width / 2, smaller.y + smaller.height / 2)
  await page.mouse.down()
  await page.waitForTimeout(80)
  await page.mouse.up()
  const foot = partsOf(page).getByRole('status')
  await page.waitForTimeout(100)
  check('the first press of Smaller makes it smaller', /is smaller/.test(await foot.innerText()) ? null : `the list's foot says "${await foot.innerText()}"`)
  await says.fill(ADDRESS)
  await says.press('Enter')
  let codes = []
  check(
    'and a phone reads that from the PDF',
    await untilPdf(page, async (_, { bytes }) => {
      codes = (await readCodes(bytes, 1)).map(({ text }) => text)
      return codes.some((text) => text === ADDRESS) ? null : `the codes ${JSON.stringify(codes.map((text) => text.slice(0, 40)))}`
    }),
  )
  await measured(gate, page, 'the page’s parts, a code put there open', { builder: false })
  await undo(3)

  await put(page, POSITIONS, 'Chart')
  const shows = partsOf(page).getByRole('combobox', { name: 'What it shows', exact: true })
  check('a chart put on the page asks what it shows', await present(shows, 'choice "What it shows"'))
  check(
    'and prints as it begins, a colour for each line of the invoice',
    await untilPdf(page, (_, __, { pages }) => {
      const named = pages.flatMap(({ items }) => items).filter(({ text }) => text.trim().startsWith(LINE)).length
      return named === 2 ? null : `"${LINE}" ${String(named)} times`
    }),
  )
  await measured(gate, page, 'the page’s parts, a chart put there open', { builder: false })
  await undo(1)

  /** Until the payment term is on the page `wanted`. */
  const termOn = (wanted) =>
    untilPdf(page, (_, __, { pages }) => {
      const on = pages.findIndex(({ items }) => topOf(items, TERMS_SAY) !== undefined) + 1
      return on === wanted && pages.length === 2 ? null : `the payment term on page ${String(on)} of ${String(pages.length)}`
    })
  await put(page, POSITIONS, 'New page')
  check('a new page begins under the table: the payment term is on the second', await termOn(2))
  const end = previewOf(page).locator('.paper-end')
  await end.waitFor({ timeout: WITHIN })
  check('and is seen where the first ends', await end.evaluate((mark) => (mark.textContent === 'New page' ? null : `it says "${mark.textContent}"`)))
  await undo(1)

  // Under the payment term there is the slip alone, which then has a page to itself.
  await put(page, TERMS, 'New page')
  check('put under the payment term, it gives the slip a page of its own', await termOn(1))
  await end.scrollIntoViewIfNeeded()
  const [from, to] = [await end.boundingBox(), await plusAfter(page, POSITIONS).boundingBox()]
  await page.mouse.move(from.x + from.width / 2, from.y + from.height / 2)
  await page.mouse.down()
  await page.mouse.move(from.x + from.width / 2 + 4, from.y - 12, { steps: 3 })
  await page.mouse.move(from.x + from.width / 2 + 8, to.y + to.height / 2, { steps: 6 })
  await page.mouse.up()
  check('pulled over it with the mouse, the payment term goes along', await termOn(2))
  await undo(2)
  const after = (await print(page)).says
  check('and the invoice says what it did before any of it', after === before ? null : `it says "${after.slice(0, 300)}"`)
  await closed(page)
  await part(page, POSITIONS).scrollIntoViewIfNeeded()
}

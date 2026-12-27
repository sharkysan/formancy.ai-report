// The page worked on where it is printed (0136), in a real browser, on the
// invoice: what no jsdom can see. The tools over the page are measured with
// something open, and the bar at a part is held to cover no word the page
// prints. In a whole pass a click puts the caret in a text; a "+" puts a new
// one on the page, typed over with real keys and read from the Download PDF;
// the mouse takes it over the payment term, by its place on that PDF; and
// Undo gives the invoice back as it was. Where the paper is too small to be
// worked on, a phone's, the list does the same: a line put under a part, and
// taken off.
//
// Found by role and accessible name, but for the text layer PDF.js draws and
// the bar's box, which are measured where they stand.

import { readPdf } from '@formancy/report-corpus'
import { offeredPdf } from './gate-download.mjs'
import { describeFocus } from './gate-measure.mjs'
import { part, partsOf, print, untilSays } from './gate-questions.mjs'
import { present, previewOf, printed, WITHIN } from './gate-steps.mjs'

const TERMS = 'Zahlungsfrist'
const TERMS_SAY = 'Bitte bezahlen Sie bis'
const THANKS = 'Vielen Dank für Ihren Auftrag.'
/** Parts of the invoice whose bar has little room: a block beside another, one as wide as the page, and a picture. */
const TIGHT = ['Adresse des Kunden', 'Positionen und Total', 'Logo', TERMS]

const wordsOf = (page, words) => previewOf(page).locator('.paper-text span').filter({ hasText: words }).first()
const plusAfter = (page, name) => previewOf(page).getByRole('button', { name: `Insert after “${name}”`, exact: true })

/** Whether the bar on the page covers a word it prints; null, or the first it does. */
const covered = (page) =>
  previewOf(page).evaluate((preview) => {
    const bar = preview.querySelector('.paper-bar')?.getBoundingClientRect()
    if (bar === undefined) return 'no bar stands at the part'
    for (const word of preview.querySelectorAll('.paper-text span')) {
      const box = word.getBoundingClientRect()
      if (word.textContent.trim() === '' || box.width === 0) continue
      if (box.left < bar.right - 1 && bar.left < box.right - 1 && box.top < bar.bottom - 1 && bar.top < box.bottom - 1) return `it covers "${word.textContent}"`
    }
    return null
  })

/** Until the page's PDF has `first` over `second`; null, or where they stand. */
async function untilOver(page, first, second) {
  const deadline = Date.now() + WITHIN
  let read = null
  let seen = 'no PDF'
  for (;;) {
    await printed(page)
    const file = await offeredPdf(page, previewOf(page), { besides: read })
    if (file !== null) {
      read = file.href
      const items = (await readPdf(file.bytes)).pages[0].items
      const [one, other] = [first, second].map((words) => items.find(({ text }) => text.trim().startsWith(words.slice(0, 12)))?.top)
      if (one !== undefined && other !== undefined && one < other) return null
      seen = `"${first}" at ${String(one)} and "${second}" at ${String(other)}`
    }
    if (Date.now() > deadline) return `it has ${seen}`
    await page.waitForTimeout(100)
  }
}

/** The checks, on the invoice, which the page opens with; it is left as it was, with nothing open. */
export async function arrangingChecks(gate, page, { measured, whole }) {
  const { check } = gate
  await printed(page)
  const before = (await print(page)).says
  const large =
    (await previewOf(page)
      .getByRole('button', { name: /^Insert / })
      .count()) > 0
  if (!large) return void (await inList(gate, page, { measured }))

  for (const name of TIGHT) {
    await part(page, name).click()
    check(`the bar at ${name} covers no word of the page`, await covered(page))
  }
  // With nothing open and the list at its top: a line of an open part that ends at the very edge of the list is a contrast axe cannot decide.
  await closed(page)
  await partsOf(page).getByRole('heading', { name: 'What would you like to change?', exact: true }).scrollIntoViewIfNeeded()
  await plusAfter(page, TERMS).click()
  const menu = previewOf(page).getByRole('menu', { name: 'What should stand here?', exact: true })
  check('a "+" asks what should stand there', await present(menu, 'menu of what may be put there'))
  await measured(gate, page, 'the page’s parts, something about to be put on it', { builder: false })
  await page.keyboard.press('Escape')
  check(
    'Escape closes it and gives the "+" the keyboard',
    (await plusAfter(page, TERMS).evaluate((button) => button === document.activeElement)) ? null : `the keyboard is on ${await describeFocus(page)}`,
  )
  if (whole) await rearranged(gate, page, before)
  await closed(page)
}

/** Nothing of the invoice open, as it was found: what follows opens the builder on the report's own properties. */
async function closed(page) {
  const open = partsOf(page).getByRole('button', { expanded: true })
  if ((await open.count()) > 0) await open.first().click()
}

/** What a person does there with a mouse and the keys. */
async function rearranged(gate, page, before) {
  const { check } = gate
  const written = previewOf(page).getByRole('textbox', { name: /, on the page$/ })
  await wordsOf(page, TERMS_SAY).click()
  check('a click on a text puts the caret in it, on the page', await present(written, 'text open on the page'))
  await page.keyboard.press('Escape')

  await plusAfter(page, TERMS).click()
  await page.keyboard.press('Enter')
  await written.waitFor({ timeout: WITHIN })
  await page.keyboard.type(THANKS)
  await page.keyboard.press('ControlOrMeta+Enter')
  check('a text put at a "+" and typed over is on the page’s PDF', await untilSays(page, THANKS, true))
  check('under the payment term', await untilOver(page, TERMS_SAY, THANKS))

  const [from, to] = [await wordsOf(page, THANKS).boundingBox(), await wordsOf(page, TERMS_SAY).boundingBox()]
  await page.mouse.move(from.x + 20, from.y + from.height / 2)
  await page.mouse.down()
  await page.mouse.move(from.x + 40, from.y, { steps: 3 })
  await page.mouse.move(from.x + 60, to.y - 6, { steps: 6 })
  await page.mouse.up()
  check('taken by the mouse and let go over the payment term, it stands over it on the PDF', await untilOver(page, THANKS, TERMS_SAY))

  const undo = partsOf(page).getByRole('button', { name: 'Undo', exact: true })
  for (let step = 0; step < 3; step += 1) await undo.click()
  check('three presses of Undo take it off again', await untilSays(page, THANKS, false))
  const after = (await print(page)).says
  check('and the invoice says what it did', after === before ? null : `it says "${after.slice(0, 300)}"`)
}

/** Where the paper is too small to be worked on: the same from the list. */
async function inList(gate, page, { measured }) {
  const { check } = gate
  await part(page, TERMS).click()
  const acts = partsOf(page).getByRole('group', { name: `Move or remove “${TERMS}”`, exact: true })
  await acts.getByRole('button', { name: 'Insert below', exact: true }).click()
  await measured(gate, page, 'the page’s parts, something about to be put under one', { builder: false })
  await partsOf(page).getByRole('menuitem', { name: 'Line', exact: true }).click()
  const line = part(page, 'Line')
  check('a line put under a part is a part of the page', await present(line, 'part called "Line"'))
  await partsOf(page).getByRole('button', { name: 'Remove', exact: true }).click()
  check('and is taken off again', (await line.count()) === 0 ? null : 'it is still in the list')
  const undo = partsOf(page).getByRole('button', { name: 'Undo', exact: true })
  for (let step = 0; step < 2; step += 1) await undo.click()
  await closed(page)
}

// The page the Studio opens (0133), in a real browser: the page's parts
// beside the page, measured as it opens and with a part open; and, in a
// whole pass, one part's words typed with the keyboard, taken without
// leaving the field, printed and undone from the list's foot, a column a
// customer does not see left out and brought back, a press on the page that
// opens its part, and all settings opened on it.
//
// What the page prints is read from its Download PDF with PDF.js, never
// from the list, which says a text as that print has it. The words are the
// quotation's, in the report's German; the Studio's are English, as the
// gate's browser asks for it.
//
// Found by role and accessible name, but for the text layer PDF.js draws
// over the page, which has neither and is what a person presses.

import { readPdf } from '@formancy/report-corpus'
import { offeredPdf } from './gate-download.mjs'
import { keyboard } from './gate-keyboard.mjs'
import { describeFocus } from './gate-measure.mjs'
import { editorOf, present, previewOf, printed, said, showing, view, WITHIN } from './gate-steps.mjs'

const STARTER = 'quotation'
/** A part of the quotation by its name, what it says, and what is typed after it. */
const VALIDITY = 'Gültigkeit'
const TYPED = ' Danach fragen Sie uns.'
/** The part that holds the table, and a column of it. */
const TABLE = 'Positionen und Total'
const COLUMN = 'Menge'
/** The part pressed on the page, by its words there. */
const TERMS = 'Zahlungsfrist'
const TERMS_SAY = 'Zahlbar innert 30 Tagen netto.'

const partsOf = (page) => page.getByRole('region', { name: 'What would you like to change?', exact: true })
/** A part's button: named by the part and what it says today. */
const part = (page, name) => partsOf(page).getByRole('button', { name: new RegExp(`^${name}`) })

/** What the page's Download PDF says, its runs joined by spaces, and where it was read; `besides` an address read before, waited past. */
async function print(page, besides = null) {
  const deadline = Date.now() + WITHIN
  for (;;) {
    await printed(page)
    const file = await offeredPdf(page, previewOf(page), { besides })
    if (file !== null) {
      const { pages } = await readPdf(file.bytes)
      return {
        href: file.href,
        says: pages
          .flatMap((each) => each.items.map(({ text }) => text))
          .join(' ')
          .replaceAll(/\s+/g, ' '),
      }
    }
    if (Date.now() > deadline) throw new Error(`the page offered no newer PDF in ${String(WITHIN)} ms`)
    await page.waitForTimeout(100)
  }
}

/** Until the page's PDF says, or no longer says, `words`; null, or what it says instead. The typing of an edit may print more than once. */
async function untilSays(page, words, wanted) {
  const deadline = Date.now() + WITHIN
  let last = await print(page)
  while (last.says.includes(words) !== wanted) {
    if (Date.now() > deadline) return `it says "${last.says.slice(0, 400)}"`
    last = await print(page, last.href)
  }
  return null
}

/**
 * The checks, on the page as it opened; `whole` in a pass that walks the
 * whole journey. Leaves the starter open that the page opened with.
 */
export async function questionsChecks(gate, page, { measured, whole }) {
  const { check } = gate
  check('the Studio opens on the parts of the page', await present(partsOf(page), 'list of the page’s parts'))
  check('and on no builder', (await editorOf(page).count()) === 0 ? null : 'the builder is drawn beside it')
  await printed(page)
  await measured(gate, page, 'the page’s parts, as the Studio opens', { builder: false })
  const picker = page.getByRole('combobox', { name: 'Starter', exact: true })
  const opened = await picker.inputValue()
  await picker.selectOption(STARTER)
  await part(page, VALIDITY).click()
  const words = partsOf(page).getByRole('textbox', { name: 'What it says here', exact: true })
  check('a part pressed asks for its words', await present(words, 'field "What it says here"'))
  await printed(page)
  await measured(gate, page, 'the page’s parts, one open', { builder: false })
  if (whole) await answered(gate, page, words)
  await picker.selectOption(opened)
}

/** What a person does there, in the quotation, whose validity stands open with its `words`. */
async function answered(gate, page, words) {
  const { check } = gate
  await keyboard(gate, page, 'Skip to the content')

  await words.focus()
  await page.keyboard.press('ControlOrMeta+End')
  await page.keyboard.type(TYPED)
  check('words typed are on the page’s PDF while the keyboard is still in them', await untilSays(page, TYPED.trim(), true))
  check('where it stayed', (await words.evaluate((element) => element === document.activeElement)) ? null : `the focus is on ${await describeFocus(page)}`)
  check('and the part says them', (await part(page, VALIDITY).innerText()).includes(TYPED.trim()) ? null : await part(page, VALIDITY).innerText())
  const undo = partsOf(page).getByRole('button', { name: 'Undo', exact: true })
  await undo.click()
  check('one press of Undo at the list’s foot takes the whole visit back', await untilSays(page, TYPED.trim(), false))

  await part(page, TABLE).click()
  const column = partsOf(page).getByRole('checkbox', { name: COLUMN, exact: true })
  check(`the table asks what the customer sees, ${COLUMN} among it`, await present(column, `box "${COLUMN}"`))
  await column.uncheck()
  check(`${COLUMN} unticked is on the page’s PDF no more`, await untilSays(page, COLUMN, false))
  await undo.click()
  check('and undone it is', await untilSays(page, COLUMN, true))

  const line = previewOf(page).locator('.paper-text span').filter({ hasText: TERMS_SAY }).first()
  await line.scrollIntoViewIfNeeded()
  await line.click()
  check(
    `a press on "${TERMS_SAY}" on the page opens ${TERMS} in the list`,
    await present(partsOf(page).getByRole('button', { name: new RegExp(`^${TERMS}`), expanded: true }), `${TERMS} open`),
  )
  await view(page, 'All settings')
  const editor = editorOf(page)
  const tree = await showing(editor, 'Outline', editor.getByRole('tree', { name: said('pane.outline'), exact: true }))
  check('and all settings open on it', await present(tree.getByRole('treeitem', { name: TERMS, exact: true, selected: true }), `row "${TERMS}" selected`))
}

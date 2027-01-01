// The page the Studio opens (0133), in a real browser: the page's parts
// beside the page, measured as it opens and with a part open; and, in a
// whole pass, one part's words typed with the keyboard, taken without
// leaving the field, printed and undone from the list's foot, typed again
// and saved by a press on Download PDF at once (0143), a column a
// customer does not see left out and brought back, a press on the page that
// opens its part, its title made larger there press after press (0145), the
// whole page written in another family and size (0148), and the builder
// opened on it. On the invoice, which the page opens with,
// the account its bill pays is typed (0135): a wrong digit told in words,
// the old and the new measured one over the other, the new left waiting and
// said to wait, taken by a second Enter and never by the first, and read from the Swiss QR Code on the PDF's pixels; its mark is
// exchanged through the platform's file chooser; and on the euro invoice,
// which prints its account beside its code, one edit changes both.
//
// What the page prints is read from its Download PDF with PDF.js, never
// from the list, which says a text as that print has it. The words are the
// quotation's, in the report's German; the Studio's are English, as the
// gate's browser asks for it.
//
// Found by role and accessible name, but for the text layer PDF.js draws
// over the page, which has neither and is what a person presses.

import { readFileSync } from 'node:fs'
import { rasterPixels, readCodes, readPdf } from '@formancy/report-corpus'
import { offeredPdf } from './gate-download.mjs'
import { keyboard } from './gate-keyboard.mjs'
import { describeFocus } from './gate-measure.mjs'
import { untilAccount } from './gate-payment-part.mjs'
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
/** The part that opens on the title, and the title. */
const FACTS = 'Angaben zur Offerte'
const TITLE = 'Offerte'

/** An ordinary IBAN, from the bank whose example it is, and one with its last digit wrong. */
const ORDINARY = 'CH93 0076 2011 6238 5295 7'
const MISREAD = 'CH93 0076 2011 6238 5295 8'
/** The part of the euro invoice that holds its code, an account at another bank and that bank's BIC, and the BIC it had. */
const PAID = 'Bankverbindung und Zahlcode'
const EURO = 'DE89 3704 0044 0532 0130 00'
const EURO_BIC = 'COBADEFFXXX'
const OLD_BIC = 'FMNCDEF0XXX'
/** A mark of one red patch, which no starter prints. */
const MARK = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120"><rect width="120" height="120" fill="#c8102e"/></svg>'

export const partsOf = (page) => page.getByRole('region', { name: 'What would you like to change?', exact: true })
/** A part's button: named by the part and what it says today. */
export const part = (page, name) => partsOf(page).getByRole('button', { name: new RegExp(`^${name}`) })

/** What the page's Download PDF says, its runs joined by spaces, and where it was read; `besides` an address read before, waited past. */
export async function print(page, besides = null) {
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
export async function untilSays(page, words, wanted) {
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
  await payment(gate, page, { measured, whole })
  const picker = page.getByRole('combobox', { name: 'Starter', exact: true })
  const opened = await picker.inputValue()
  await picker.selectOption(STARTER)
  await part(page, VALIDITY).click()
  const words = partsOf(page).getByRole('textbox', { name: 'What it says here', exact: true })
  check('a part pressed asks for its words', await present(words, 'field "What it says here"'))
  await printed(page)
  // What the list's foot covers is no smaller for it: the last of what the part asks is brought into sight.
  await partsOf(page).getByRole('button', { name: 'Remove', exact: true }).scrollIntoViewIfNeeded()
  await measured(gate, page, 'the page’s parts, one open', { builder: false })
  if (whole) {
    await answered(gate, page, words)
    await view(page, 'Change')
    await picker.selectOption('euro-invoice')
    await agreeing(gate, page)
  }
  await picker.selectOption(opened)
}

/** The invoice's bill, on which the page opens: its account asked, the old and the new measured one over the other, and, in a whole pass, taken with Enter, read from the code on the page's PDF and undone; and its mark exchanged. */
async function payment(gate, page, { measured, whole }) {
  const { check } = gate
  await part(page, 'Payment part').click()
  const iban = partsOf(page).getByRole('textbox', { name: 'IBAN your customers pay to', exact: true })
  check('the payment part asks for the account', await present(iban, 'field for the IBAN'))
  await iban.fill(MISREAD)
  check(
    'a wrong digit is told in words',
    await present(partsOf(page).getByRole('alert').filter({ hasText: 'a digit is wrong' }), 'sentence that says a digit is wrong'),
  )
  await iban.fill(ORDINARY)
  const take = partsOf(page).getByRole('button', { name: 'Use the new IBAN', exact: true })
  check('the old and the new account stand one over the other', await present(take, 'button that takes the new IBAN'))
  await measured(gate, page, 'the page’s parts, an account about to change', { builder: false })
  if (!whole) {
    await partsOf(page).getByRole('button', { name: 'Keep the old one', exact: true }).click()
    // Closed, so that nothing of the invoice is selected: what follows opens the builder on the report's own properties.
    await part(page, 'Payment part').click()
    return
  }
  await part(page, 'Logo').click()
  const waits = previewOf(page).getByText('The new IBAN does not count yet. Payments still go to the old one.', { exact: true })
  check('left there, it is said over the page to wait', await present(waits, 'sentence that the new IBAN does not count yet'))
  await part(page, 'Payment part').click()
  await iban.focus()
  await page.keyboard.press('Enter')
  check(
    'the first Enter leads to the button that takes it',
    (await take.evaluate((button) => button === document.activeElement)) ? null : `the keyboard is on ${await describeFocus(page)}`,
  )
  await page.keyboard.press('Enter')
  check('the second takes it, and the Swiss QR Code on the page’s PDF pays it', await untilAccount(page, ORDINARY.replaceAll(' ', ''), printed))
  const undo = partsOf(page).getByRole('button', { name: 'Undo', exact: true })
  await undo.click()
  check('undone, it pays the account it did', await untilAccount(page, 'CH4431999123000889012', printed))

  await part(page, 'Logo').click()
  const chosen = page.waitForEvent('filechooser')
  await partsOf(page).getByRole('button', { name: 'Choose another picture…', exact: true }).press('Enter')
  await (await chosen).setFiles({ name: 'mark.svg', mimeType: 'image/svg+xml', buffer: Buffer.from(MARK) })
  check('another picture chosen stands where the mark stood, on the page’s PDF', await untilRed(page, true))
  await undo.click()
  check('and undone, the mark is back', await untilRed(page, false))
  // Closed as it was found, for the checks of the builder that follow.
  await part(page, 'Logo').click()
}

/** The euro invoice, whose page prints its account in a line beside the code that pays it: one edit, and both say the new one. */
async function agreeing(gate, page) {
  const { check } = gate
  await part(page, PAID).click()
  await partsOf(page).getByRole('textbox', { name: 'IBAN your customers pay to', exact: true }).fill(EURO)
  await page.keyboard.press('Enter')
  await page.keyboard.type(EURO_BIC)
  await page.keyboard.press('Enter')
  await page.keyboard.press('Enter')
  check('an account taken on the euro invoice is in the line that prints it', await untilSays(page, EURO, true))
  const file = await offeredPdf(page, previewOf(page))
  const paid = file === null ? [] : (await readCodes(file.bytes, 1)).filter(({ text }) => text.startsWith('BCD\n')).map(({ text }) => text.split('\n'))
  check(
    'and its QR code pays it, at the bank typed with it',
    paid.length === 1 && paid[0][6] === EURO.replaceAll(' ', '') && paid[0][4] === EURO_BIC ? null : `the codes hold ${JSON.stringify(paid)}`,
  )
  const { says } = await print(page)
  check('and the page names the old bank nowhere', says.includes(EURO_BIC) && !says.includes(OLD_BIC) ? null : `the page says ${says.slice(-400)}`)
  await partsOf(page).getByRole('button', { name: 'Undo', exact: true }).click()
  check('one press of Undo gives all of it back', await untilSays(page, EURO, false))
  await part(page, PAID).click()
}

/** The whole page in the classic family and larger (0148), read from the PDF: the title in Liberation Serif, a tenth larger, on a page whose table still holds its words. */
async function wholePage(gate, page) {
  const { check } = gate
  const list = partsOf(page)
  await list.getByRole('button', { name: /^Whole page/ }).click()
  check(
    "a font of one's own may be chosen under the three families",
    await present(list.getByRole('button', { name: 'Choose your own font…', exact: true }), "the button for a font of one's own"),
  )
  const ready = async () => {
    await page.waitForFunction(() => document.querySelector('.whole[aria-busy]') === null, undefined, { timeout: WITHIN })
    await printed(page)
  }
  await list.getByRole('group', { name: 'Font family', exact: true }).getByRole('button', { name: 'Classic, like Times', exact: true }).click()
  await ready()
  await list.getByRole('group', { name: 'Size of all text', exact: true }).getByRole('button', { name: 'Larger', exact: true }).click()
  await ready()
  const titles = async () => {
    const file = await offeredPdf(page, previewOf(page))
    const { pages } = await readPdf(file?.bytes ?? new Uint8Array())
    return pages
      .flatMap(({ items }) => items.filter(({ text }) => text === TITLE).map(({ height, font }) => `${font.replace(/^[A-Z]{6}\+/, '')} ${height.toFixed(1)}`))
      .join()
  }
  const found = await titles()
  check('the page’s PDF is in the classic family, and a tenth larger', found === 'LiberationSerif-Bold 17.6' ? null : `its title is in ${found || 'nothing'}`)
  const undo = list.getByRole('button', { name: 'Undo', exact: true })
  for (const _ of [1, 2]) await undo.click()
  await printed(page)
  const back = await titles()
  check('and two presses of Undo give the page back', back === 'Roboto-Medium 16.0' ? null : `its title is in ${back || 'nothing'}`)
  await list.getByRole('button', { name: /^Whole page/ }).click()
}

/** How the quotation's title is written (0145): larger by two presses in a row, on the page where that is worked on and else in the list, and in the mark's blue. */
async function written(gate, page) {
  const { check } = gate
  await part(page, FACTS).click()
  const size = partsOf(page).getByRole('textbox', { name: 'Font size', exact: true })
  check('a text asks how it is written', await present(size, 'field for the size of the title'))
  // On a phone the paper is too small to be worked on, and no part of it has a "+".
  const onPage = (await previewOf(page).locator('.paper-plus').count()) > 0
  const larger = (onPage ? previewOf(page).getByRole('group', { name: `“${FACTS}” on the page`, exact: true }) : partsOf(page)).getByRole('button', {
    name: 'Larger',
    exact: true,
  })
  await larger.scrollIntoViewIfNeeded()
  const at = await larger.boundingBox()
  // The second while the first is printed: on the page it fell through the bar, and closed the part.
  for (const _ of [1, 2]) await page.mouse.click(at.x + at.width / 2, at.y + at.height / 2, { delay: 40 })
  check('two presses in a row are two sizes', (await size.inputValue()) === '20' ? null : `it is ${await size.inputValue()} points`)
  await printed(page)
  const still = await larger.boundingBox()
  check(
    'and what was pressed is where the mouse is',
    still.x === at.x && still.y === at.y ? null : `it went from ${JSON.stringify(at)} to ${JSON.stringify(still)}`,
  )
  await partsOf(page).getByRole('button', { name: 'Blue, from your logo', exact: true }).click()
  const sizes = async () => {
    const file = await offeredPdf(page, previewOf(page))
    const { pages } = await readPdf(file?.bytes ?? new Uint8Array())
    return pages.flatMap(({ items }) => items.filter(({ text }) => text === TITLE).map(({ height }) => Math.round(height)))
  }
  await printed(page)
  const found = await sizes()
  check('the page’s PDF prints the title in that size', found.join() === '20' ? null : `it prints it at ${found.join() || 'no size'}`)
  const undo = partsOf(page).getByRole('button', { name: 'Undo', exact: true })
  for (const _ of [1, 2, 3]) await undo.click()
  await printed(page)
  const back = await sizes()
  check('and three presses of Undo give it back', back.join() === '16' ? null : `it prints it at ${back.join() || 'no size'}`)
  await part(page, FACTS).click()
}

/** Until the page's PDF has, or no longer has, a patch of MARK's red on its first page; null, or how much of it there is. */
async function untilRed(page, wanted) {
  const deadline = Date.now() + WITHIN
  let read = null
  let seen = 'no newer PDF'
  for (;;) {
    await printed(page)
    const file = await offeredPdf(page, previewOf(page), { besides: read })
    if (file !== null) {
      read = file.href
      const { data } = await rasterPixels(file.bytes, 1, 1)
      let red = 0
      for (let at = 0; at < data.length; at += 4) if (data[at] > 170 && data[at + 1] < 60 && data[at + 2] < 60) red += 1
      if (red > 200 === wanted) return null
      seen = `${String(red)} red pixels`
    }
    if (Date.now() > deadline) return `it has ${seen}`
    await page.waitForTimeout(100)
  }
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

  // The press takes the words from the field, and the link named the print before them (0143).
  await words.focus()
  await page.keyboard.press('ControlOrMeta+End')
  await page.keyboard.type(TYPED)
  const [file] = await Promise.all([
    page.waitForEvent('download', { timeout: WITHIN }),
    previewOf(page).getByRole('link', { name: 'Download PDF', exact: true }).click(),
  ])
  const { pages } = await readPdf(new Uint8Array(readFileSync(await file.path())))
  const says = pages
    .flatMap((each) => each.items.map(({ text }) => text))
    .join(' ')
    .replaceAll(/\s+/g, ' ')
  check('Download PDF pressed straight after typing saves the page with the words', says.includes(TYPED.trim()) ? null : `it says "${says.slice(0, 400)}"`)
  await undo.click()
  check('and Undo takes them back', await untilSays(page, TYPED.trim(), false))

  await part(page, TABLE).click()
  const column = partsOf(page).getByRole('checkbox', { name: COLUMN, exact: true })
  check(`the table asks what the customer sees, ${COLUMN} among it`, await present(column, `box "${COLUMN}"`))
  await column.uncheck()
  check(`${COLUMN} unticked is on the page’s PDF no more`, await untilSays(page, COLUMN, false))
  await undo.click()
  check('and undone it is', await untilSays(page, COLUMN, true))

  await written(gate, page)
  await wholePage(gate, page)

  const line = previewOf(page).locator('.paper-text span').filter({ hasText: TERMS_SAY }).first()
  await line.scrollIntoViewIfNeeded()
  await line.click()
  check(
    `a press on "${TERMS_SAY}" on the page opens ${TERMS} in the list`,
    await present(partsOf(page).getByRole('button', { name: new RegExp(`^${TERMS}`), expanded: true }), `${TERMS} open`),
  )
  await view(page, 'Build the template')
  const editor = editorOf(page)
  const tree = await showing(editor, 'Outline', editor.getByRole('tree', { name: said('pane.outline'), exact: true }))
  check('and the builder opens on it', await present(tree.getByRole('treeitem', { name: TERMS, exact: true, selected: true }), `row "${TERMS}" selected`))
}

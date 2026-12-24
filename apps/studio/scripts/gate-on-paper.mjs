// A text written on the paper it prints on (0123), in each builder: the
// quotation's validity opened by the viewer's tool from the keyboard, its
// words where the PDF has them, a sentence typed that runs over more than
// one line, a key at a line's end that takes one press, a value put in, and
// Ctrl+Enter, the page drawn at full size first where it was too small to
// write in; then the lines that stood there held to the lines the new
// Download PDF prints, and that PDF and the Download Word to the document
// the runtime resolves under Node of the same edit; Escape, which writes
// nothing; a table, which says why it is not written there; and one undo.
//
// Found by role and accessible name, but for the lines the words stand in
// and where they stand, which the accessibility tree does not have.

import { readPdf } from '@formancy/report-corpus'
import { addresses, afterEdit, heldTo, undone } from './gate-chart.mjs'
import { audit } from './gate-measure.mjs'
import { editedInNode, editorOf, open, present, previewInView, previewOf, rowsOf, selectRow, settled } from './gate-steps.mjs'

const STARTER = 'quotation'
const TEXT = 'validity'
/** What is typed after the text's own words, and the value put in after them: long enough for a second line, with letters a browser kerns across a space. */
const WORDS = ' Wir freuen uns auf Ihren Auftrag und beraten Sie gerne: Rufen Sie uns an oder schreiben Sie uns eine E-Mail an unser Büro. Tel. AV To T '
const VALUE = 'Kontakt'
/** How far a word may stand from where the PDF's text layer has it, in CSS pixels: half of one. */
const BESIDE = 0.5

/** The edit under Node, and what the page calls the text and a table that is none. */
const writtenInNode = () =>
  editedInNode(STARTER, (node, done) => {
    done(node.dispatch({ type: 'select', id: TEXT }))
    const { heading, fields } = node.state().properties
    const field = fields.find(({ key }) => key === '/content')
    const value = field.sentence.insert.offered.find(({ label }) => label === VALUE)
    done(node.dispatch({ type: 'setProperty', key: '/content', value: `${field.value}${WORDS}${value.letter}` }))
    const rows = rowsOf(node.state())
    return { heading, table: rows.find((row) => row.kind === 'table').label }
  })

/** Run in the page: each line the words stand in, as it reads, and how far its first word is from the same word on the PDF's text layer, or null where that has none. */
function linesIn(words) {
  const spans = [...words.closest('.paper-page').querySelectorAll('.paper-text span')].filter((span) => span.firstChild instanceof Text)
  const firstOf = (text) => {
    const range = document.createRange()
    const at = Math.max(0, text.data.search(/\S/u))
    range.setStart(text, at)
    range.setEnd(text, at + 1)
    return range.getBoundingClientRect()
  }
  return [...words.querySelectorAll('[data-report-part="sentence-line"]')].map((line) => {
    const word = [...line.querySelectorAll('[data-width]')].find((each) => each.textContent.trim() !== '')
    const at = word === undefined ? undefined : firstOf(word.firstChild)
    const beside =
      at === undefined
        ? []
        : spans.map((span) => firstOf(span.firstChild)).filter((box) => Math.abs((box.top + box.bottom - at.top - at.bottom) / 2) < at.height / 2)
    return { text: line.textContent, off: beside.length === 0 ? null : Math.min(...beside.map((box) => Math.abs(box.left - at.left))) }
  })
}

const bare = (text) => text.normalize('NFKC').replace(/\s+/gu, '')

/** The lines `read` prints, each its runs from left to right without their spaces. */
function printedLines(read) {
  return read.pages.flatMap(({ items }) => {
    const lines = []
    for (const item of [...items].sort((a, b) => a.bottom - b.bottom || a.x - b.x)) {
      const line = lines.at(-1)
      if (line !== undefined && Math.abs(line.bottom - item.bottom) < 1) line.items.push(item)
      else lines.push({ bottom: item.bottom, items: [item] })
    }
    return lines.map((line) =>
      bare(
        line.items
          .sort((a, b) => a.x - b.x)
          .map((item) => item.text)
          .join(''),
      ),
    )
  })
}

/** The checks, in the builder shown, which `framework` names. */
export async function onPaperChecks(gate, page, framework) {
  const { check } = gate
  const editor = editorOf(page)
  const preview = previewOf(page)
  await open(page, STARTER)
  await settled(page)
  const written = writtenInNode()
  const row = rowsOf(editedInNode(STARTER, (node) => node.state()).given).find(({ id }) => id === TEXT).label
  const tool = preview.getByRole('button', { name: 'Write on the page', exact: true })
  const words = preview.getByRole('textbox', { name: `${written.given.heading}, on the page`, exact: true })
  const closed = () =>
    words.waitFor({ state: 'detached' }).then(
      () => null,
      () => 'they are open',
    )

  await selectRow(editor, written.given.table)
  await previewInView(page)
  check(
    `${framework}: a table is not written on the paper, and the tool says why`,
    (await tool.getAttribute('aria-disabled')) === 'true' &&
      (await tool.evaluate((button) => document.getElementById(button.getAttribute('aria-describedby') ?? '')?.textContent)) ===
        'This is no text. It is edited in the properties.'
      ? null
      : 'it is offered, or says nothing',
  )

  await selectRow(editor, row)
  await previewInView(page)
  const before = await addresses(page)
  await tool.press('Enter')
  check(`${framework}: the tool opens the text's words on the paper from the keyboard`, await present(words, 'words'))
  check(`${framework}: and the keyboard is in them`, (await words.evaluate((element) => element === document.activeElement)) ? null : 'it is elsewhere')
  const [letters, zoom] = await words.evaluate((element) => [
    parseFloat(getComputedStyle(element).fontSize),
    Number(element.closest('.paper-page').style.getPropertyValue('--total-scale-factor')) / (4 / 3),
  ])
  check(
    `${framework}: in letters large enough to write in, the page drawn at full size where it was too small`,
    letters >= 11 || zoom >= 1 ? null : `${letters} pixels at ${zoom}`,
  )
  const stood = await words.evaluate(linesIn)
  check(`${framework}: where the PDF has them`, stood.every(({ off }) => off !== null && off < BESIDE) ? null : JSON.stringify(stood))
  const within = await audit(page, await words.elementHandle())
  gate.axe(within.axe)
  check(
    `${framework}: with them open, axe finds nothing in them, their contrast measured`,
    within.violations.length === 0 && within.undecided.length === 0 && within.measured.includes('color-contrast')
      ? null
      : `${within.violations.join('; ')} undecided: ${within.undecided.join('; ')}`,
  )

  await page.keyboard.press('ControlOrMeta+a')
  await page.keyboard.type('nothing')
  await page.keyboard.press('Escape')
  check(
    `${framework}: Escape closes them, and writes nothing`,
    (await closed()) ?? ((await addresses(page)).pdf === before.pdf ? null : 'the page was printed anew'),
  )
  const paper = preview.getByRole('region', { name: 'PDF pages', exact: true })
  check(`${framework}: and the keyboard is on the paper`, (await paper.evaluate((element) => element === document.activeElement)) ? null : 'it is elsewhere')

  await page.keyboard.press('Enter')
  await words.waitFor()
  await page.keyboard.press('ControlOrMeta+End')
  await page.keyboard.type(WORDS)
  const insert = preview.getByRole('button', { name: 'Insert a value on the page', exact: true })
  await insert.press('Enter')
  await preview.getByRole('menuitem', { name: VALUE, exact: true }).press('Enter')
  const typed = await words.evaluate(linesIn)
  check(`${framework}: a sentence longer than the line breaks while it is typed`, typed.length > stood.length ? null : JSON.stringify(typed))
  // From the last character of the first line to the first of the second: one press past the end, and back.
  await page.keyboard.press('ControlOrMeta+Home')
  await page.keyboard.press('ArrowDown')
  await page.keyboard.press('Home')
  await page.keyboard.press('Backspace')
  await page.keyboard.type(' ')
  const again = await words.evaluate(linesIn)
  check(
    `${framework}: Backspace at a line's start takes the space before it, and a space puts it back`,
    JSON.stringify(again.map(({ text }) => text)) === JSON.stringify(typed.map(({ text }) => text)) ? null : JSON.stringify(again),
  )
  await page.keyboard.press('ControlOrMeta+Enter')
  const files = await afterEdit(page, before)
  check(`${framework}: written, they close once the page is drawn with them`, await closed())
  const lines = files.pdf === null ? [] : printedLines(await readPdf(files.pdf.bytes))
  const wanted = typed.map(({ text }) => bare(text))
  const at = lines.indexOf(wanted[0])
  check(
    `${framework}: and the Download PDF prints the very lines that stood there`,
    at >= 0 && wanted.every((line, index) => lines[at + index] === line) ? null : `${JSON.stringify(wanted)}, printed ${JSON.stringify(lines.slice(-6))}`,
  )
  const held = await heldTo(written, files)
  check(`${framework}: as the runtime resolves them`, held.pdf)
  check(`${framework}: and so does the Download Word`, held.word)
  await undone(page, editor)
  await tool.press('Enter')
  await words.waitFor()
  const back = await words.evaluate(linesIn)
  check(
    `${framework}: and one undo takes them all back`,
    JSON.stringify(back.map(({ text }) => text)) === JSON.stringify(stood.map(({ text }) => text)) ? null : JSON.stringify(back),
  )
  await page.keyboard.press('Escape')
  await closed()
  // The page as every other check finds it.
  const fit = preview.getByRole('button', { name: 'Fit width', exact: true })
  if ((await fit.getAttribute('aria-pressed')) !== 'true') await fit.click()
  await settled(page)
}

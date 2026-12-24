// A text's words and values typed as one sentence in a real browser (0118):
// what jsdom cannot show of it is what the browser itself does to an
// element it edits -- a caret moved by its own keys, a value cut to its own
// clipboard and pasted -- and that what was typed so is what prints.
//
// In the builder `framework` names, at every pass of the journey, on the
// order confirmation's line that names the customer's order: the caret put
// at the line's end with End and words typed there; the customer chosen in
// the menu of values by the keyboard, a mark typed before it with one press
// of the left arrow; the order selected in one press and cut, and pasted at
// the end; Backspace taking it whole and Ctrl+Z giving it back; the digit of
// the words just typed selected and set above the line. The Download PDF is
// held by the corpus's `verify`, and the Download Word by `verifyDocx`, to
// the document the runtime resolves under Node of the same edit made as one
// string through builder-core's editor, as gate-chart.mjs holds a chart;
// and undone in the steps it was made in, the words in one.
//
// Found by role and accessible name, but for which characters of the field
// are values, which the accessibility tree does not say.

import { sentencePieces } from '@formancy/report-builder-core'
import { addresses, afterEdit, heldTo, undone } from './gate-chart.mjs'
import { editedInNode, editorOf, open, present, said, selectRow, settled, showing } from './gate-steps.mjs'

/** The line, as its row is named, the values the gate moves and puts in, by the names a person sees, and the words it types. */
const REPORT = 'order-confirmation'
const ROW = 'Ihre Bestellung: [Bestellung des Kunden]'
const [ORDER, CUSTOMER] = ['Bestellung des Kunden', 'Kunde']
const BEFORE = 'Ihre Bestellung: '
const WORDS = ', 30 m2 von '
const LINE = `${BEFORE}${WORDS}(`

/** What the field shows once all is typed, each value its label in brackets. */
const SHOWN = `${LINE}[${CUSTOMER}][${ORDER}]`

/** The same edit under Node: the sentence written whole, then its digit set above the line. */
const inNode = () =>
  editedInNode(REPORT, (node, done) => {
    const row = node
      .state()
      .outline.flatMap((region) => region.nodes)
      .flatMap(function every(each) {
        return [each, ...each.children.flatMap(every)]
      })
      .find((each) => each.label === ROW)
    if (row === undefined) throw new Error(`under Node, the report has no row ${ROW}`)
    done(node.dispatch({ type: 'select', id: row.id }))
    const field = () => node.state().properties.fields.find((each) => each.kind === 'sentence')
    const { values, insert } = field().sentence
    const letter = (among, label) => among.find((each) => each.label === label).letter
    done(node.dispatch({ type: 'setProperty', key: field().key, value: `${LINE}${letter(insert.offered, CUSTOMER)}${letter(values, ORDER)}` }))
    const text = field().value
    const at = text.indexOf('m2') + 1
    done(node.dispatch({ type: 'setBaseline', key: field().key, baseline: 'superscript', selected: { start: at, end: at + 1, text } }))
    const read = sentencePieces(field().value, field().sentence)
      .map((piece) => ('text' in piece ? piece.text : `[${piece.label}]`))
      .join('')
    if (read !== SHOWN) throw new Error(`under Node, the line reads ${read}`)
    return {}
  })

/** What the sentence shows, each value its label in brackets. */
const shownIn = (box) =>
  box.evaluate((element) => {
    const read = (node) =>
      [...node.childNodes]
        .map((child) => (child instanceof Text ? child.data : child.dataset.letter === undefined ? read(child) : `[${child.textContent}]`))
        .join('')
    return read(element)
  })

/** The checks, in the builder shown, which `framework` names. */
export async function sentenceChecks(gate, page, framework) {
  const { check } = gate
  const editor = editorOf(page)
  await open(page, REPORT)
  await settled(page)
  const before = await addresses(page)
  await selectRow(editor, ROW)
  const name = said('field.text')
  /** The field, the properties shown first where a narrow screen shows another pane. */
  const inSight = () => showing(editor, 'Properties', editor.getByRole('textbox', { name, exact: true }))
  const box = await inSight()
  const reads = async (what, wanted) => {
    const shown = await shownIn(box)
    check(`${framework}: ${what}`, shown === wanted ? null : `it shows ${JSON.stringify(shown)}, not ${JSON.stringify(wanted)}`)
  }
  const { keyboard } = page

  await box.focus()
  await keyboard.press('ControlOrMeta+End')
  await keyboard.type(`${WORDS}`)
  await reads('words typed after a value stand after it', `${BEFORE}[${ORDER}]${WORDS}`)
  await editor.getByRole('button', { name: said('field.insertValue', { name }), exact: true }).press('Enter')
  const item = editor.getByRole('menuitem', { name: CUSTOMER, exact: true })
  check(`${framework}: the menu of values opens from the keyboard, the customer in it`, await present(item, 'customer'))
  // To it by the arrows, as a person without a mouse reaches it.
  for (let steps = await editor.getByRole('menuitem').count(); steps > 0; steps -= 1) {
    if (await item.evaluate((element) => element === document.activeElement)) break
    await keyboard.press('ArrowDown')
  }
  await keyboard.press('Enter')
  await reads('chosen by the arrows and Enter, the customer stands at the caret', `${BEFORE}[${ORDER}]${WORDS}[${CUSTOMER}]`)
  await keyboard.press('ArrowLeft')
  await keyboard.type('(')
  await reads('one press of the left arrow goes past the value', `${BEFORE}[${ORDER}]${WORDS}([${CUSTOMER}]`)

  await keyboard.press('ControlOrMeta+Home')
  for (let typed = BEFORE.length; typed > 0; typed -= 1) await keyboard.press('ArrowRight')
  await keyboard.press('Shift+ArrowRight')
  await keyboard.press('ControlOrMeta+x')
  await reads('the order, selected in one press, is cut whole', `${LINE}[${CUSTOMER}]`)
  await keyboard.press('ControlOrMeta+End')
  await keyboard.press('ControlOrMeta+v')
  await reads('and pasted at the end it is the order again, not its name', SHOWN)
  await keyboard.press('Backspace')
  await reads('Backspace takes a value whole', `${LINE}[${CUSTOMER}]`)
  await keyboard.press('ControlOrMeta+z')
  await reads('and Ctrl+Z gives it back', SHOWN)

  await keyboard.press('ControlOrMeta+Home')
  for (let typed = LINE.indexOf('m2') + 1; typed > 0; typed -= 1) await keyboard.press('ArrowRight')
  await keyboard.press('Shift+ArrowRight')
  await editor.getByRole('button', { name: said('action.superscriptOf', { name }), exact: true }).click()
  const raised = box.locator('sup')
  check(
    `${framework}: the digit selected is drawn above the line once Superscript is pressed`,
    (await raised.innerText()) === '2' ? null : await raised.innerText(),
  )

  const held = await heldTo(inNode(), await afterEdit(page, before))
  check(`${framework}: the Download PDF prints the line so, as the runtime resolves it`, held.pdf)
  check(`${framework}: and so does the Download Word`, held.word)
  await undone(page, editor)
  await undone(page, editor)
  await selectRow(editor, ROW)
  await inSight()
  await reads('undone, the digit first and then all that was typed, the line is as it was', `${BEFORE}[${ORDER}]`)
}

// The page edited on itself, in a real browser (0108), in each builder: a
// text of the order confirmation opened by a double click and written where
// it stands, the data in it a value among its words, and Escape giving
// back what was typed; and an edge of the equipment register's table drawn
// to another width by a real mouse, the width said beside it on the way.
// Each Download PDF is held by the corpus's `verify`, and each Download Word
// by `verifyDocx`, to the document the runtime resolves under Node of the
// same edit, and each is undone in one step.
//
// What it does not hold: that the words are set as they print, which they
// are not -- they are the editor's own fields over a box whose size is a
// rule of thumb.
//
// Found by role and accessible name, but for the boxes of what a mouse is
// moved between, which the accessibility tree does not have.

import { addresses, afterEdit, heldTo, undone } from './gate-chart.mjs'
import { audit } from './gate-measure.mjs'
import { measured } from './gate-page.mjs'
import { designViewOf, editedInNode, editorOf, open, present, rowsOf, said, settled, showing } from './gate-steps.mjs'

/** The report a text is written in, and the one whose table the corpus's `verify` reads at another width. */
const WRITTEN = 'order-confirmation'
const DRAWN = 'grouped-equipment'

/** The words typed, and how far the edge is drawn, in CSS pixels at 100 %. */
const WORDS = 'Bestellung vom '
const BY = 24

/** The edit under Node: the first text with a word before what it prints of the data, that word written anew. */
const writtenInNode = () =>
  editedInNode(WRITTEN, (node, done) => {
    const mixed = node.state().canvas.boxes.find((box) => {
      if (box.kind !== 'text' || !node.dispatch({ type: 'write', id: box.id }).ok) return false
      const [part] = node.state().canvas.writing?.parts ?? []
      const sentence = part?.field?.sentence
      return sentence?.values.length > 0 && part.field.value.indexOf(sentence.values[0].letter) > 0
    })
    if (mixed === undefined) throw new Error(`under Node, no text of the ${WRITTEN} has a word before what it prints of the data`)
    const { label, parts } = node.state().canvas.writing
    done(node.dispatch({ type: 'setProperty', key: parts[0].field.key, value: WORDS }))
    return { box: mixed.label, frame: label, word: parts[0].label, data: parts[0].field.sentence.values[0].label }
  })

/** The edit under Node: the first edge of the first table's first column drawn. */
const drawnInNode = () =>
  editedInNode(DRAWN, (node, done) => {
    const column = node.state().canvas.boxes.find((box) => box.column !== undefined)
    done(node.dispatch({ type: 'select', id: column.id, column: column.column }))
    const [edge] = node.state().canvas.edges
    done(node.dispatch({ type: 'resize', edge: edge.key, by: BY }))
    const said = node.state().canvas.edges[0].drawn
    done(node.dispatch({ type: 'endResize' }))
    return { column: column.label, edge: edge.label, width: said, row: rowsOf(node.state()).find((each) => each.selected)?.label ?? '' }
  })

/** The checks, in the builder shown, which `framework` names. */
export async function onPageChecks(gate, page, framework) {
  const { check } = gate
  const editor = editorOf(page)
  const box = (name) => showing(editor, 'Design view', designViewOf(page).getByRole('img', { name, exact: true }).first())

  await open(page, WRITTEN)
  await settled(page)
  const written = writtenInNode()
  const frame = designViewOf(page).getByRole('group', { name: written.given.frame, exact: true })
  const word = frame.getByRole('textbox', { name: written.given.word, exact: true })
  const focused = (locator) => locator.evaluate((element) => element === document.activeElement)
  let before = await addresses(page)
  await (await box(written.given.box)).dblclick()
  check(`${framework}: a double click on "${written.given.box}" opens its words where they stand`, await present(frame, 'words'))
  check(`${framework}: and the keyboard is on the first`, (await focused(word)) ? null : 'it is elsewhere')
  check(
    `${framework}: and ${written.given.data} stands among them, a value by its name`,
    await present(frame.getByText(written.given.data, { exact: true }), 'data'),
  )
  // Not `measured`, which takes the keyboard off what it stands on: the words would close. And the contrast of
  // what they are written in alone, since the labels of the boxes they stand over are covered, as they should be.
  const around = await audit(page)
  gate.axe(around.axe)
  check(
    `${framework}: with the words open, axe's default rules and target size find nothing`,
    around.violations.length === 0 ? null : around.violations.join('; '),
  )
  const within = await audit(page, await frame.elementHandle())
  check(
    `${framework}: and the contrast of every text in them is measured`,
    within.undecided.length === 0 && within.measured.includes('color-contrast') ? null : `undecided: ${within.undecided.join('; ') || 'all of it'}`,
  )
  await page.keyboard.press('ControlOrMeta+a')
  await page.keyboard.type('nothing')
  await page.keyboard.press('Escape')
  check(
    `${framework}: Escape closes them`,
    await frame.waitFor({ state: 'detached' }).then(
      () => null,
      () => 'they are open',
    ),
  )
  check(`${framework}: and writes nothing`, (await (await box(written.given.box)).count()) === 1 ? null : 'the text changed')
  await (await box(written.given.box)).dblclick()
  await word.waitFor()
  await page.keyboard.press('ControlOrMeta+a')
  await page.keyboard.type(WORDS)
  await page.keyboard.press('ControlOrMeta+Enter')
  let held = await heldTo(written, await afterEdit(page, before))
  check(`${framework}: written on the page, the Download PDF prints it, as the runtime resolves it`, held.pdf)
  check(`${framework}: and so does the Download Word`, held.word)
  await undone(page, editor)

  await open(page, DRAWN)
  await settled(page)
  const drawn = drawnInNode()
  before = await addresses(page)
  await (await box(drawn.given.column)).click()
  // A narrow screen's click shows the outline's row; the edge is the design view's.
  const edge = await showing(editor, 'Design view', designViewOf(page).getByRole('separator', { name: drawn.given.edge, exact: true }).first())
  // The click scrolled the column into sight, and the note at the sheet's start with it: measured as the view opens.
  await designViewOf(page).evaluate((view) => {
    for (let pane = view; pane !== null; pane = pane.parentElement) pane.scrollLeft = 0
  })
  await measured(gate, page, `${framework}: a column's edges drawn`)
  await edge.scrollIntoViewIfNeeded()
  const at = await edge.boundingBox()
  await page.mouse.move(at.x + at.width / 2, at.y + at.height / 2)
  await page.mouse.down()
  await page.mouse.move(at.x + at.width / 2 + BY / 2, at.y + at.height / 2, { steps: 4 })
  await page.mouse.move(at.x + at.width / 2 + BY, at.y + at.height / 2 + 3, { steps: 4 })
  check(`${framework}: "${drawn.given.edge}" drawn says ${drawn.given.width}`, await present(edge.getByText(drawn.given.width, { exact: true }), 'width'))
  await page.mouse.up()
  held = await heldTo(drawn, await afterEdit(page, before))
  check(`${framework}: let go of, the Download PDF prints the column as wide, as the runtime resolves it`, held.pdf)
  check(`${framework}: and so does the Download Word`, held.word)
  await undone(page, editor)
  // Waited for: Angular draws the toolbar after the click is over, and on a busy machine after this would have read it.
  const nothing = editor
    .getByRole('toolbar', { name: said('toolbar.label'), exact: true })
    .getByRole('button', { name: said('action.undo'), exact: true, disabled: true })
  check(`${framework}: and one undo gives the report back`, await present(nothing, 'Undo with nothing to undo'))
}

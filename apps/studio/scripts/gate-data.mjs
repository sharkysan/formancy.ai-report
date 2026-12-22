// The data a report reads, in a real browser (0106), in each builder: a
// field read once per report placed on the order confirmation's page by the
// keyboard, and one read once per row put between two columns of the
// equipment register's table, dragged there by a real pointer onto the outline's row of
// a column wherever the data and the outline stand together, and by the
// keyboard where a phone shows one pane at a time. Each Download PDF is held
// by the corpus's `verify`, and each Download Word by `verifyDocx`, to the
// document the runtime resolves under Node of the same edit; what was put in
// is the row selected; and each is undone.
//
// What it does not hold: where in the design view a pointer's drag is shown
// a place, which report-builder-core's data-fields.test.ts does from the
// layout both builders draw.
//
// Found by role and accessible name, but for the two rows' boxes a pointer
// is moved between, which the accessibility tree does not have.

import { addresses, afterEdit, heldTo, undone } from './gate-chart.mjs'
import { editedInNode, editorOf, open, present, rowsOf, rowThere, said, settled, showing } from './gate-steps.mjs'

/** The report a field is put on the page of, and the one whose table has room for a column the corpus's `verify` reads. */
const ON_PAGE = 'order-confirmation'
const IN_TABLE = 'grouped-equipment'

/** The edit under Node: `subject` put at the place `chosen` picks, and what a person calls the field, the place and what it became. */
const putInNode = (starter, subject, chosen) =>
  editedInNode(starter, (node, done) => {
    const field = node
      .state()
      .data.groups.flatMap((group) => group.fields)
      .find((each) => each.dataset === subject.dataset && each.field === subject.field)
    if (field === undefined) throw new Error(`under Node, the ${starter} reads no ${subject.dataset} field ${subject.field}`)
    done(node.dispatch({ type: 'startDrag', subject, via: 'keyboard' }))
    const place = chosen(node.state().dropTargets)
    if (place === undefined) throw new Error(`under Node, ${field.label} is offered no such place`)
    const beside = rowsOf(node.state()).find((row) => row.key === place.afterId)?.label ?? ''
    done(node.dispatch({ type: 'placeAt', index: place.index }))
    return {
      field: `${field.label} ${field.type}`,
      name: field.label,
      place: place.label,
      beside,
      row: rowsOf(node.state()).find((each) => each.selected)?.label ?? '',
    }
  })

/** The field's button, its pane shown. */
const fieldOf = (editor, name) => showing(editor, 'Data', editor.getByRole('button', { name, exact: true }))

/** `field` pressed with Enter and its place chosen with Enter, or what stood in the way. */
async function byKeyboard(page, editor, { field, name, place }) {
  await (await fieldOf(editor, field)).focus()
  await page.keyboard.press('Enter')
  const chooser = editor.getByRole('dialog', { name: said('places.insert', { kind: name }), exact: true })
  const opened = await present(chooser, 'place chooser')
  if (opened !== null) return opened
  await chooser.getByRole('button', { name: place, exact: true }).focus()
  await page.keyboard.press('Enter')
  return null
}

/** `field` dragged by a real pointer onto the lower half of the outline's row `beside`. */
async function byPointer(page, editor, { field, beside }) {
  const from = await fieldOf(editor, field)
  const onto = editor.getByRole('tree', { name: said('pane.outline'), exact: true }).getByRole('treeitem', { name: beside, exact: true })
  await from.scrollIntoViewIfNeeded()
  await onto.scrollIntoViewIfNeeded()
  const [start, end] = [await from.boundingBox(), await onto.boundingBox()]
  if (start === null || end === null) return 'the field or the column’s row has no box'
  await page.mouse.move(start.x + 24, start.y + start.height / 2)
  await page.mouse.down()
  await page.mouse.move(start.x + 40, start.y + start.height / 2 + 6, { steps: 4 })
  await page.mouse.move(end.x + 40, end.y + end.height * 0.75, { steps: 8 })
  await page.mouse.up()
  return null
}

/** The checks, in the builder shown, which `framework` names. */
export async function dataChecks(gate, page, framework) {
  const { check } = gate
  const editor = editorOf(page)
  await open(page, ON_PAGE)
  await settled(page)

  const onPage = putInNode(ON_PAGE, { dataset: 'header', field: 'customer' }, (places) => places.at(-1))
  let before = await addresses(page)
  check(`${framework}: Enter on ${onPage.given.field} opens the place chooser`, await byKeyboard(page, editor, onPage.given))
  let held = await heldTo(onPage, await afterEdit(page, before))
  check(`${framework}: ${onPage.given.name} placed at "${onPage.given.place}", the Download PDF prints its value, as the runtime resolves it`, held.pdf)
  check(`${framework}: and so does the Download Word`, held.word)
  check(`${framework}: and its row is selected, a text that reads the data`, await rowThere(editor, onPage.given.row, true))
  await undone(page, editor)

  const inTable = putInNode(IN_TABLE, { dataset: 'detail', field: 'category' }, (places) => places[1])
  await open(page, IN_TABLE)
  await settled(page)
  before = await addresses(page)
  const together = (page.viewportSize()?.width ?? 0) > 768
  check(
    `${framework}: ${inTable.given.field} is ${together ? `dragged onto the row of ${inTable.given.beside}` : 'placed by the keyboard'}`,
    await (together ? byPointer : byKeyboard)(page, editor, inTable.given),
  )
  held = await heldTo(inTable, await afterEdit(page, before))
  check(`${framework}: put at "${inTable.given.place}", the Download PDF prints it as a column, as the runtime resolves it`, held.pdf)
  check(`${framework}: and so does the Download Word`, held.word)
  check(`${framework}: and the column's row is selected`, await rowThere(editor, inTable.given.row, true))
  await undone(page, editor)
}

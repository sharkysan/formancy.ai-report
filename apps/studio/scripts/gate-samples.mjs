// The sample customers in a real browser (0119), in each builder: the flat
// handover's line of the address and the floor selected, what each of its
// three reads of it said under its words, and then the one who has no floor
// chosen for the Preview, whose Download PDF is held by the corpus's
// `verify`, and whose Download Word by the writer's refusal the starter
// always has, to the document the runtime resolves under Node of her data:
// what the line under the sentence says is what her page prints. Before it,
// her name typed into the line by hand is said to be, and exchanged for the
// value from the keyboard (0120), and undone. The first
// customer's page is printed again after it, so the journey goes on where
// the starters left off.
//
// Found by role and accessible name.

import { dataOf, expectation, readPdf, STARTER_CUSTOMERS, STARTERS, verify } from '@formancy/report-corpus'
import { readTexts, resolveReport } from '@formancy/report-runtime'
import { downloadAddress, offeredPdf } from './gate-download.mjs'
import { editorOf, images, open, present, previewInView, previewOf, printed, said, selectRow, settled, showing, WITHIN } from './gate-steps.mjs'

const STARTER = 'flat-handover'
const ROW = '[Adresse], [Stockwerk]'
const TEXT = 'flat'
/** The customer who lacks the floor. */
const LACKS = 'Mia Frei'
/** What the starter calls the tenant's name, whose label it shares with the agent's. */
const TENANT = 'Name (tenantName)'

/** The starter as the customer `name` has it, its texts and the document of a preview of it, under Node. */
function underNode(name) {
  const starter = STARTERS.find(({ id }) => id === STARTER)
  const customer = STARTER_CUSTOMERS[STARTER].find((each) => each.name === name)
  const data = dataOf(starter, customer)
  const options = { parameters: starter.parameters, images, creationDate: new Date().toISOString() }
  const texts = readTexts(starter.report, data, options)
  const resolved = resolveReport(starter.report, data, { ...options, mode: 'preview' })
  if (!texts.ok || !resolved.ok) throw new Error(`the runtime refuses ${STARTER} for ${name} under Node`)
  return { reads: texts.texts.get(TEXT), document: resolved.document }
}

/** The checks, in the builder shown, which `framework` names. */
export async function sampleChecks(gate, page, framework) {
  const { check } = gate
  const editor = editorOf(page)
  await open(page, STARTER)
  await settled(page)
  const before = await downloadAddress(previewOf(page))
  await selectRow(editor, ROW)
  const group = await showing(editor, 'Properties', editor.getByRole('group', { name: said('samples.label'), exact: true }))
  const lines = await group.getByRole('listitem').allInnerTexts()
  const wanted = STARTER_CUSTOMERS[STARTER].map(({ name }) => [name, underNode(name).reads.text])
  check(
    `${framework}: under the words of "${ROW}" stands what each sample customer reads, as the runtime reads it`,
    lines.length === wanted.length && wanted.every(([name, text], at) => lines[at].includes(name) && lines[at].includes(text)) ? null : JSON.stringify(lines),
  )
  const lacking = lines.find((line) => line.includes(LACKS)) ?? ''
  const note = said('sample.replaced', { missing: 'Stockwerk' })
  check(`${framework}: and that ${LACKS} lacks the floor`, lacking.includes(note) ? null : JSON.stringify(lacking))

  // A name typed by hand (0120), said and exchanged for the value from the keyboard, and undone.
  const name = said('field.text')
  const box = editor.getByRole('textbox', { name, exact: true })
  await box.focus()
  await page.keyboard.press('ControlOrMeta+End')
  await page.keyboard.type(` für ${LACKS}`)
  const undo = editor.getByRole('toolbar', { name: said('toolbar.label'), exact: true }).getByRole('button', { name: said('action.undo'), exact: true })
  await undo.focus()
  await group.getByText(said('typed.says', { text: LACKS }), { exact: true }).waitFor()
  const use = group.getByRole('button', { name: said('typed.use', { label: TENANT }), exact: true })
  check(`${framework}: "${LACKS}" typed by hand is said to be, with the value to use`, await present(use, 'button'))
  await use.press('Enter')
  await use.waitFor({ state: 'detached' })
  const after = await group.getByRole('listitem').allInnerTexts()
  // The one who lacks the floor reads the other text, which nobody typed into.
  const others = STARTER_CUSTOMERS[STARTER].filter((customer) => customer.name !== LACKS).map((customer) => customer.name)
  check(
    `${framework}: put in, each customer who reads the line reads their own name`,
    others.every((each) => after.some((line) => line.includes(` für ${each}`))) ? null : JSON.stringify(after),
  )
  check(
    `${framework}: and the keyboard is in the words again`,
    (await box.evaluate((element) => element === document.activeElement)) ? null : 'it is elsewhere',
  )
  await undo.click()
  await undo.click()
  await settled(page)

  await previewInView(page)
  const preview = previewOf(page)
  const choice = preview.getByRole('combobox', { name: 'Example', exact: true })
  await choice.selectOption({ label: LACKS })
  const deadline = Date.now() + WITHIN
  let now = await downloadAddress(preview)
  while ((now === null || now === before) && Date.now() < deadline) {
    await page.waitForTimeout(100)
    now = await downloadAddress(preview)
  }
  await printed(page)
  const { document, reads } = underNode(LACKS)
  const pdf = await offeredPdf(page, preview, { besides: before })
  const fixture = { id: STARTER, title: STARTER, document, maxPages: 99, expect: expectation(document, { maxPagesExpected: 99 }) }
  const read = pdf === null ? null : await readPdf(pdf.bytes)
  const problems = read === null ? ['the Preview offered no new Download PDF'] : verify(fixture, read)
  check(
    `${framework}: chosen in the Preview, her page is printed, held to the runtime's document of her data`,
    problems.length === 0 ? null : problems.slice(0, 3).join('; '),
  )
  const text = (read?.pages ?? []).flatMap((each) => each.items.map((item) => item.text)).join(' ')
  check(`${framework}: and it holds the line under the sentence word for word`, text.includes(reads.text) ? null : text.slice(0, 200))
  await choice.selectOption({ index: 0 })
  await settled(page)
}

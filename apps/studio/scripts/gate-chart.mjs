// A chart edited and added in a real browser (0093): what jsdom cannot show
// of it is the PDF the renderer draws of the chart a person made, laid out
// by ECharts in the page, and the Word file the writer writes of it there.
//
// In the builder `framework` names, at every pass of the journey: the
// sales report's bar chart selected from its outline row by its name and
// made a line from its Kind of chart field, its row then named by its new
// kind; and a chart inserted from the palette by the keyboard, through the
// place chooser, after the order confirmation's last line, its row then
// selected and named by its kind of chart and its category. After each,
// with the Preview brought into sight, the first render the paper settles
// on whose Download PDF is not the one it offered before the edit: that
// PDF read back with PDF.js and held by the corpus's `verify`, whose chart
// checks hold each word, line, bar and slice to the block the runtime
// resolves; and its Download Word read by the corpus's reader and held by
// `verifyDocx`, whose chart checks hold the chart's part to the same
// block. Both are held to
// the document resolved under Node of the report the page holds by then,
// which the gate makes by dispatching the same actions to builder-core's
// editor over the corpus's starter, at the instant the Word file says it
// was made. Each edit is undone, so the journey goes on where the starters
// left off. And nothing is sent: no request but `blob:` and `data:`
// addresses and GETs without a query of the files the build wrote, and no
// WebSocket, as gate-images.mjs holds of an image.
//
// Found by role and accessible name, but for the paper's busy state and the
// downloads' addresses, which the gate reads as the page draws them.

import { createReportEditor } from '@formancy/report-builder-core'
import { openReportSession } from '@formancy/report-core'
import { expectation, readDocx, readPdf, STARTER_IMAGES, STARTERS, verify, verifyDocx } from '@formancy/report-corpus'
import { resolveReport } from '@formancy/report-runtime'
import { downloadAddress, offeredPdf, offeredWord } from './gate-download.mjs'
import { builtFiles, sendsNothing } from './gate-images.mjs'
import { editorOf, open, present, previewInView, previewOf, printed, said, selectRow, settled, showing, WITHIN } from './gate-steps.mjs'

/** What a fixture states of its pages, which no check of a chart reads. */
const PAGES = 99

/** The sales report's bar chart by its row's name, and the same chart once it is a line. */
const BAR = said('label.kindDetail', { kind: said('chart.bar'), detail: 'Umsatz nach Sparte' })
const LINE = said('label.kindDetail', { kind: said('chart.line'), detail: 'Umsatz nach Sparte' })

/** The starters' approved images, as the page's lookup answers for them: by asset and digest together. */
const images = (ref) => STARTER_IMAGES.find((image) => image.asset === ref.asset && image.digest === ref.digest)

/** Every row of `state`'s outline, a region's after another's, each before the rows inside it: the sales report's charts stand in its columns. */
const rowsOf = (state) => {
  const walk = (nodes) => nodes.flatMap((node) => [node, ...walk(node.children)])
  return state.outline.flatMap((region) => walk(region.nodes))
}

/**
 * The starter `id`, and its report as the page holds it once `edit` has
 * dispatched its actions to an editor of builder-core's over it, in the
 * Studio's English, under Node: the actions a person's keys and clicks
 * send the page's editor, so the report the gate resolves is the one the
 * page printed. `edit` is handed the editor and a check that throws where
 * an action is refused, and what it returns comes back as `given`.
 */
function editedInNode(id, edit) {
  const starter = STARTERS.find((each) => each.id === id)
  if (starter === undefined) throw new Error(`the corpus has no starter ${id}`)
  const opening = openReportSession(starter.report)
  if (!opening.ok) throw new Error(`the starter ${id} does not open under Node`)
  const editor = createReportEditor(opening.session, { locale: 'en' })
  const done = (outcome) => {
    if (!outcome.ok) throw new Error(`under Node, ${id} refuses an edit: ${outcome.message}`)
  }
  const given = edit(editor, done)
  return { starter, report: opening.session.document(), given }
}

/**
 * Where the Preview's Download PDF and Download Word point now, read once
 * the paper has settled: what the render of a later edit is told from, the
 * Preview giving each file it offers an address of its own.
 */
const addresses = async (page) => ({ pdf: await downloadAddress(previewOf(page)), word: await downloadAddress(previewOf(page), 'Download Word') })

/**
 * After an edit: the Preview brought into sight, as a person looks at it
 * -- a builder of one pane shows the pane the edit was made in -- until
 * its Download PDF points elsewhere than `before`, the addresses read once
 * the paper had settled on the report before the edit, and the paper has
 * settled again; then the PDF and the Word file it offers, downloaded as a
 * person downloads them, neither one offered before. Told by the address
 * and not by the paper's busy state, which a render that lands before the
 * gate looks would pass by: no render was on its way once the paper had
 * settled, and the Preview, shown again, prints what the session holds
 * then, so a new address is a render of the edited report. Each null where
 * no new one was offered within WITHIN.
 */
async function afterEdit(page, before) {
  await previewInView(page)
  const preview = previewOf(page)
  const deadline = Date.now() + WITHIN
  for (let now = await downloadAddress(preview); now === null || now === before.pdf; now = await downloadAddress(preview)) {
    if (Date.now() > deadline) return { pdf: null, word: null }
    await page.waitForTimeout(100)
  }
  await printed(page)
  return { pdf: await offeredPdf(page, preview, { besides: before.pdf }), word: await offeredWord(page, preview, { besides: before.word }) }
}

/**
 * What the Download PDF and the Download Word in `files` fail to hold of
 * `edited`'s report, resolved under Node as the page resolves it, a
 * preview with the starter's own data and parameters, at the instant the
 * Word file says it was made: each null, or the first of its problems.
 */
async function heldTo(edited, files) {
  const word = files.word === null ? null : readDocx(files.word.bytes)
  const creationDate = word?.created ?? new Date().toISOString()
  const { starter, report } = edited
  const outcome = resolveReport(report, starter.data, { mode: 'preview', parameters: starter.parameters, images, creationDate })
  if (!outcome.ok) {
    const refused = `the runtime refuses the edited ${starter.id} under Node: ${outcome.errors.map((error) => `${error.code} at ${error.path}`).join('; ')}`
    return { pdf: refused, word: refused }
  }
  const { document } = outcome
  const fixture = { id: starter.id, title: starter.id, document, maxPages: PAGES, expect: expectation(document, { maxPagesExpected: PAGES }) }
  const pdf = files.pdf === null ? ['the Preview offered no new Download PDF after the edit'] : verify(fixture, await readPdf(files.pdf.bytes))
  // Waited for: the writer's chart is held by its part, read whole (0076).
  const docx = word === null ? ['the Preview offered no new Download Word after the edit'] : await verifyDocx(fixture, word)
  return {
    pdf: pdf.length === 0 ? null : pdf.slice(0, 4).join('; '),
    word: docx.length === 0 ? null : docx.slice(0, 4).join('; '),
  }
}

/** The outline shown, and null once its row named `name`, selected where `selected` says so, is there; or why not. */
async function rowThere(editor, name, selected) {
  const tree = await showing(editor, 'Outline', editor.getByRole('tree', { name: 'Outline', exact: true }))
  const row = tree.getByRole('treeitem', { name, exact: true, ...(selected ? { selected: true } : {}) })
  return present(row, `${selected ? 'selected ' : ''}outline row "${name}"`)
}

/** The toolbar's Undo pressed once, where it has a step to undo, and the paper settled on what it undid. */
async function undone(page, editor) {
  const undo = editor.getByRole('toolbar', { name: said('toolbar.label'), exact: true }).getByRole('button', { name: said('action.undo'), exact: true })
  if ((await undo.getAttribute('aria-disabled')) !== 'true') await undo.click()
  await settled(page)
}

/** The sales report's bar chart made a line from its Kind of chart field. */
async function madeALine(gate, page, framework) {
  const { check } = gate
  const editor = editorOf(page)
  await open(page, 'sales-report')
  await settled(page)
  const before = await addresses(page)
  const edited = editedInNode('sales-report', (node, done) => {
    const row = rowsOf(node.state()).find((each) => each.label === BAR)
    if (row === undefined) throw new Error(`under Node, the sales report has no row ${BAR}`)
    done(node.dispatch({ type: 'select', id: row.id }))
    done(node.dispatch({ type: 'setProperty', key: '/chart', value: 'line' }))
  })
  await selectRow(editor, BAR)
  const kind = await showing(editor, 'Properties', editor.getByRole('combobox', { name: said('field.chartKind'), exact: true }))
  const shown = await kind.inputValue()
  check(`${framework}: the sales report's bar chart, selected from its row by its name, says it is a bar`, shown === 'bar' ? null : `its field says ${shown}`)
  await kind.selectOption('line')
  const held = await heldTo(edited, await afterEdit(page, before))
  check(`${framework}: made a line, the Download PDF draws the line the runtime resolves, read back with PDF.js`, held.pdf)
  check(`${framework}: and the Download Word holds it as Word's own chart, its part held to the same block`, held.word)
  check(`${framework}: and its row is named by its new kind`, await rowThere(editor, LINE, false))
  await undone(page, editor)
}

/** A chart inserted from the palette by the keyboard after the order confirmation's last line. */
async function insertedByKeyboard(gate, page, framework) {
  const { check } = gate
  const editor = editorOf(page)
  await open(page, 'order-confirmation')
  await settled(page)
  const before = await addresses(page)
  const edited = editedInNode('order-confirmation', (node, done) => {
    done(node.dispatch({ type: 'startDrag', subject: { kind: 'chart' }, via: 'keyboard' }))
    const place = node.state().dropTargets.at(-1)
    if (place === undefined) throw new Error('under Node, the order confirmation offers a chart no place')
    done(node.dispatch({ type: 'cancelDrag' }))
    done(node.dispatch({ type: 'insert', kind: 'chart', target: place.location }))
    return { place: place.label, row: rowsOf(node.state()).find((each) => each.selected)?.label ?? '' }
  })
  const palette = editor.getByRole('group', { name: said('pane.palette'), exact: true })
  const entry = await showing(editor, 'Outline', palette.getByRole('button', { name: said('kind.chart'), exact: true }))
  await entry.focus()
  await page.keyboard.press('Enter')
  const chooser = editor.getByRole('dialog', { name: said('places.insert', { kind: said('kind.chart') }), exact: true })
  check(`${framework}: Enter on the palette's Chart opens the place chooser`, await present(chooser, 'place chooser'))
  await chooser.getByRole('button', { name: edited.given.place, exact: true }).focus()
  await page.keyboard.press('Enter')
  const held = await heldTo(edited, await afterEdit(page, before))
  check(`${framework}: inserted at "${edited.given.place}", the Download PDF draws the chart the runtime resolves, read back with PDF.js`, held.pdf)
  check(`${framework}: and the Download Word holds it as Word's own chart, its part held to the same block`, held.word)
  check(`${framework}: and its row is selected, named by its kind of chart and its category`, await rowThere(editor, edited.given.row, true))
  await undone(page, editor)
}

/** The checks, in the builder shown, which `framework` names. */
export async function chartChecks(gate, page, framework) {
  const studio = new URL('.', page.url())
  const built = builtFiles()
  const asked = []
  const listen = (request) => {
    if (!sendsNothing(request.method(), request.url(), studio, built)) asked.push(`${request.method()} ${request.url()}`)
  }
  const socket = (opened) => asked.push(`a WebSocket to ${opened.url()}`)
  page.on('request', listen)
  page.on('websocket', socket)
  try {
    await madeALine(gate, page, framework)
    await insertedByKeyboard(gate, page, framework)
  } finally {
    page.off('request', listen)
    page.off('websocket', socket)
  }
  gate.check(
    `${framework}: editing and adding the charts sent nothing: no request but blob: and data: addresses and GETs without a query of the files the build wrote, and no WebSocket`,
    asked.length === 0 ? null : asked.slice(0, 4).join(', '),
  )
}

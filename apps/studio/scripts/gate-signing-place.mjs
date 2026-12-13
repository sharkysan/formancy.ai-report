// A signing place edited and added in a real browser (0094): what jsdom
// cannot show of it is the PDF the renderer draws of the place a person
// made, its rule and its caption under it, and the Word file the writer
// will not write of it.
//
// In the builder `framework` names, at every pass of the journey, with the
// Preview's Final on, since a place names its signer in a final render
// alone (0071): the flat handover's date place selected from its outline
// row by its name, its caption typed and its box widened; and a place
// inserted from the palette by the keyboard, through the place chooser, at
// its last place in the order confirmation, which holds none, its row then
// selected and named by its mark, its role and its caption. After each
// edit, with the Preview brought into sight, the first final render the
// paper settles on whose Download PDF is not the one it offered before the
// edit: that PDF read back with PDF.js and held by the corpus's `verify`,
// whose `placesDrawn` finds each of the document's places by its rule and
// its caption under it, as many as it holds, each room empty, held to the
// document resolved under Node, in final mode, of the report the page
// holds by then, which the gate makes by dispatching the same actions to
// builder-core's editor over the corpus's starter, as gate-chart.mjs does;
// and no Download Word, a note in its place named "No Word file: " and the
// sentence the Word writer refuses that document with under Node, as
// gate-word.mjs holds a refusal. Each edit is undone -- the order
// confirmation's Download Word offered again once its place is gone --
// the report's own properties shown again and Final turned off, so the
// journey goes on where the starters left off.
// And nothing is sent: no request but `blob:` and `data:` addresses and
// GETs without a query of the files the build wrote, and no WebSocket, as
// gate-images.mjs holds of an image.
//
// Where each place landed, as `renderPdfWithPlaces` reports it, is not read
// here: the Studio draws with `renderPdf` and sends nothing (0071), and the
// renderer's own tests hold the places it reports to its PDF.
//
// Found by role and accessible name, but for the paper's busy state and the
// downloads' addresses, which the gate reads as the page draws them.

import { createReportEditor } from '@formancy/report-builder-core'
import { openReportSession } from '@formancy/report-core'
import { expectation, readPdf, STARTER_IMAGES, STARTERS, verify } from '@formancy/report-corpus'
import { renderDocx, RenderRefusal } from '@formancy/report-render-docx'
import { resolveReport } from '@formancy/report-runtime'
import { downloadAddress, offeredPdf } from './gate-download.mjs'
import { builtFiles, sendsNothing } from './gate-images.mjs'
import { editorOf, open, present, previewInView, previewOf, printed, said, selectRow, settled, showing, WITHIN } from './gate-steps.mjs'

/** What a fixture states of its pages, which no check of a place reads. */
const PAGES = 99

/** What the Preview says once a final render has printed. */
const FINAL = /^Final render: printed(, with \d+ warnings?)?\.$/

/** The flat handover's date place by its row's name, its caption as the starter has it and as the gate types it. */
const CAPTION = 'Datum der Übergabe'
const placeName = (caption) => said('label.signingPlace', { mark: said('mark.date'), signer: 'owner', caption })

/** The width the gate gives the date place, in millimetres, as typed. */
const WIDER = '80'

/** The starters' approved images, as the page's lookup answers for them: by asset and digest together. */
const images = (ref) => STARTER_IMAGES.find((image) => image.asset === ref.asset && image.digest === ref.digest)

/** Every row of `state`'s outline, each before the rows inside it: a place stands in a columns block. */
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
 * After an edit: the Preview brought into sight until its Download PDF
 * points elsewhere than `before`, read once the paper had settled on the
 * final render before the edit, and the paper has settled again on a
 * final render. Told by the address and not by the paper's busy state, as
 * gate-chart.mjs tells it: a render that lands before the gate looks
 * would pass the busy state by. False where no new one was offered
 * within WITHIN.
 */
async function rendered(page, before) {
  await previewInView(page)
  const preview = previewOf(page)
  const deadline = Date.now() + WITHIN
  for (let now = await downloadAddress(preview); now === null || now === before; now = await downloadAddress(preview)) {
    if (Date.now() > deadline) return false
    await page.waitForTimeout(100)
  }
  await printed(page, FINAL)
  await paperDone(page)
  return true
}

/** The final Download PDF of the first render after an edit, downloaded as a person downloads it; null where none was offered. */
async function afterEdit(page, before) {
  return (await rendered(page, before)) ? offeredPdf(page, previewOf(page), { besides: before }) : null
}

/**
 * What the Download PDF `pdf` fails to hold of `edited`'s report, resolved
 * under Node as the page resolves it, a final render with the starter's own
 * data and parameters, and the sentence the Word writer refuses that
 * document with there: `{ pdf, refused }`, `pdf` null or the first of its
 * problems, `refused` the sentence, or why there is none.
 */
async function heldTo(edited, pdf) {
  const { starter, report } = edited
  const outcome = resolveReport(report, starter.data, { mode: 'final', parameters: starter.parameters, images, creationDate: new Date().toISOString() })
  if (!outcome.ok) {
    const refused = `the runtime refuses the edited ${starter.id} under Node: ${outcome.errors.map((error) => `${error.code} at ${error.path}`).join('; ')}`
    return { pdf: refused, refused: null }
  }
  const { document } = outcome
  const fixture = { id: starter.id, title: starter.id, document, maxPages: PAGES, expect: expectation(document, { maxPagesExpected: PAGES }) }
  const problems = pdf === null ? ['the Preview offered no new final Download PDF after the edit'] : verify(fixture, await readPdf(pdf.bytes))
  return { pdf: problems.length === 0 ? null : problems.slice(0, 4).join('; '), refused: refusedUnderNode(document) }
}

/** The sentence the Word writer refuses `document` with under Node, or null where it writes a file. */
function refusedUnderNode(document) {
  try {
    renderDocx(document)
    return null
  } catch (error) {
    if (error instanceof RenderRefusal) return error.message
    throw error
  }
}

/** No Download Word, and a note in its place named by `refused`, the writer's sentence under Node; or why not. */
async function noWord(page, refused) {
  if (refused === null) return 'the Word writer writes the edited report under Node, so the Preview should offer its file'
  const preview = previewOf(page)
  const links = await preview.getByRole('link', { name: 'Download Word', exact: true }).count()
  if (links !== 0) return `the Preview offers ${String(links)} Download Word`
  const named = await preview.getByRole('note', { name: `No Word file: ${refused}`, exact: true }).count()
  return named === 1 ? null : `the Preview's notes say ${JSON.stringify(await preview.getByRole('note').allInnerTexts())}`
}

/** The outline shown, and null once its row named `name`, selected where `selected` says so, is there; or why not. */
async function rowThere(editor, name, selected) {
  const tree = await showing(editor, 'Outline', editor.getByRole('tree', { name: 'Outline', exact: true }))
  const row = tree.getByRole('treeitem', { name, exact: true, ...(selected ? { selected: true } : {}) })
  return present(row, `${selected ? 'selected ' : ''}outline row "${name}"`)
}

/**
 * Until the paper is no longer busy: `printed` waits for a final render by
 * its status alone, and between a render's status and its pages the
 * Preview still offers the files, or the note, of the render before
 * (pdf-view.tsx), as gate-word.mjs says. Busy from the status on, so read
 * after it.
 */
async function paperDone(page) {
  await page.waitForFunction(() => document.querySelector('.paper')?.getAttribute('aria-busy') === 'false', undefined, { timeout: WITHIN })
}

/** The toolbar's Undo pressed once, where it has a step to undo, and the paper settled on what it undid, a final render. */
async function undone(page, editor) {
  const undo = editor.getByRole('toolbar', { name: said('toolbar.label'), exact: true }).getByRole('button', { name: said('action.undo'), exact: true })
  if ((await undo.getAttribute('aria-disabled')) !== 'true') await undo.click()
  await settled(page, FINAL)
  await paperDone(page)
}

/** The selected component's field named `label`, of `role`, given `value` and left with Tab, as a person commits it; until the editor says `field` changed. */
async function typed(editor, role, label, field, value) {
  const control = await showing(editor, 'Properties', editor.getByRole(role, { name: label, exact: true }))
  await control.fill(value)
  await control.press('Tab')
  await editor
    .getByRole('status')
    .filter({ hasText: said('status.changed', { field }) })
    .waitFor()
}

/**
 * The report's own properties shown again, as a person leaves a place, so
 * that the starter's editor, which the other builder takes up, selects
 * nothing: the flat handover's date place, selected, draws over the label
 * of the columns it stands in, whose contrast axe then cannot decide, and
 * the journey's tall pass, which measures that starter after these
 * checks, said so.
 */
async function backToReport(editor) {
  const toReport = editor.getByRole('button', { name: said('properties.report'), exact: true })
  if ((await toReport.count()) === 1) await toReport.click()
}

/** The Preview's Final, checked or not, and the paper settled on what it prints then. */
async function final(page, on) {
  await previewInView(page)
  const box = previewOf(page).getByRole('checkbox', { name: 'Final', exact: true })
  await (on ? box.check() : box.uncheck())
  await settled(page, on ? FINAL : undefined)
  if (on) await paperDone(page)
}

/** The flat handover's date place: its caption typed, then its box widened, each held on the final PDF. */
async function dateEdited(gate, page, framework) {
  const { check } = gate
  const editor = editorOf(page)
  await open(page, 'flat-handover')
  await final(page, true)
  const owned = (node, done) => {
    const row = rowsOf(node.state()).find((each) => each.label === placeName('Datum'))
    if (row === undefined) throw new Error(`under Node, the flat handover has no row ${placeName('Datum')}`)
    done(node.dispatch({ type: 'select', id: row.id }))
  }
  const captioned = editedInNode('flat-handover', (node, done) => {
    owned(node, done)
    done(node.dispatch({ type: 'setProperty', key: '/caption/0/text', value: CAPTION }))
  })
  const widened = editedInNode('flat-handover', (node, done) => {
    owned(node, done)
    done(node.dispatch({ type: 'setProperty', key: '/caption/0/text', value: CAPTION }))
    done(node.dispatch({ type: 'setProperty', key: '/width', value: WIDER }))
  })
  await selectRow(editor, placeName('Datum'))
  const mark = await showing(editor, 'Properties', editor.getByRole('combobox', { name: said('field.mark'), exact: true }))
  const shown = await mark.inputValue()
  check(
    `${framework}: the flat handover's date place, selected from its row by its name, says it marks a date`,
    shown === 'date' ? null : `its field says ${shown}`,
  )

  let before = await downloadAddress(previewOf(page))
  await typed(editor, 'textbox', said('field.caption'), said('field.caption'), CAPTION)
  const pdf = await afterEdit(page, before)
  const held = await heldTo(captioned, pdf)
  check(`${framework}: its caption typed, the final Download PDF draws every place by its rule and its caption, read back with PDF.js`, held.pdf)
  check(`${framework}: and offers no Download Word, a note naming the writer's refusal in its place`, await noWord(page, held.refused))
  check(`${framework}: and its row is named by its new caption`, await rowThere(editor, placeName(CAPTION), true))

  before = pdf?.href ?? (await downloadAddress(previewOf(page)))
  const width = said('field.withUnit', { label: said('field.width'), unit: said('unit.mm') })
  await typed(editor, 'spinbutton', width, said('field.width'), WIDER)
  const wider = await heldTo(widened, await afterEdit(page, before))
  check(`${framework}: its box widened, the final Download PDF draws its rule as wide, read back with PDF.js`, wider.pdf)
  await undone(page, editor)
  await undone(page, editor)
  await backToReport(editor)
  await final(page, false)
}

/** A place inserted from the palette by the keyboard at the place chooser's last place in the order confirmation. */
async function insertedByKeyboard(gate, page, framework) {
  const { check } = gate
  const editor = editorOf(page)
  await open(page, 'order-confirmation')
  await final(page, true)
  const preview = previewOf(page)
  const word = await downloadAddress(preview, 'Download Word')
  check(`${framework}: the order confirmation, which holds no place, offers its Download Word`, word === null ? 'it offers none' : null)
  const before = await downloadAddress(preview)
  const edited = editedInNode('order-confirmation', (node, done) => {
    done(node.dispatch({ type: 'startDrag', subject: { kind: 'signingPlace' }, via: 'keyboard' }))
    const place = node.state().dropTargets.at(-1)
    if (place === undefined) throw new Error('under Node, the order confirmation offers a signing place no place')
    done(node.dispatch({ type: 'cancelDrag' }))
    done(node.dispatch({ type: 'insert', kind: 'signingPlace', target: place.location }))
    return { place: place.label, row: rowsOf(node.state()).find((each) => each.selected)?.label ?? '' }
  })
  const palette = editor.getByRole('group', { name: said('pane.palette'), exact: true })
  const entry = await showing(editor, 'Outline', palette.getByRole('button', { name: said('kind.signingPlace'), exact: true }))
  await entry.focus()
  await page.keyboard.press('Enter')
  const chooser = editor.getByRole('dialog', { name: said('places.insert', { kind: said('kind.signingPlace') }), exact: true })
  check(`${framework}: Enter on the palette's Signing place opens the place chooser`, await present(chooser, 'place chooser'))
  await chooser.getByRole('button', { name: edited.given.place, exact: true }).focus()
  await page.keyboard.press('Enter')
  const held = await heldTo(edited, await afterEdit(page, before))
  check(`${framework}: inserted at "${edited.given.place}", the final Download PDF draws its rule and its caption, read back with PDF.js`, held.pdf)
  check(`${framework}: and the Download Word is gone, a note naming the writer's refusal of the place in its place`, await noWord(page, held.refused))
  check(`${framework}: and its row is selected, named by its mark, its role and its caption`, await rowThere(editor, edited.given.row, true))
  const placed = await downloadAddress(preview)
  await undone(page, editor)
  const again = (await rendered(page, placed)) ? await downloadAddress(preview, 'Download Word') : null
  check(`${framework}: undone, the order confirmation offers its Download Word again`, again === null ? 'it offers none' : null)
  await backToReport(editor)
  await final(page, false)
}

/** The checks, in the builder shown, which `framework` names. */
export async function signingPlaceChecks(gate, page, framework) {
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
    await dateEdited(gate, page, framework)
    await insertedByKeyboard(gate, page, framework)
  } finally {
    page.off('request', listen)
    page.off('websocket', socket)
  }
  gate.check(
    `${framework}: editing and adding the signing places sent nothing: no request but blob: and data: addresses and GETs without a query of the files the build wrote, and no WebSocket`,
    asked.length === 0 ? null : asked.slice(0, 4).join(', '),
  )
}

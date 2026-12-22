// A problem's fix carried by hand in a real browser (0097): what jsdom
// cannot show of it is the clipboard, which only a browser's own takes and
// gives back, the PDF the renderer draws of the report the fix's accepted
// row leaves beside the runtime's refusal of the report as it stands, and
// the page asking no other site for anything while a visitor carries a
// problem and the report's layout to a chat of their own.
//
// On the invoice, in the builder `framework` names, at every pass of the
// journey: the title's Show only when typed with a field's name misspelt,
// which the compiler refuses, and the Preview refusing the invoice with no
// Download PDF; the problem listed in Problems with its Fix, the payment
// part's warning, SIX's example account, listed without one, and no other
// problem offered one, the state measured as the journey's are; the
// report's own properties shown, then the Fix
// pressed: the title selected again, its properties shown with the
// condition as typed, report-ai's description of the problem in the
// change's box, a model asked, the turn arriving inside the change's part
// with the keyboard on Copy, and the turn drawing the change's sentence of
// what leaves, which relay-turn.test.ts pins, so that a reword of it fails
// there and not here; Copy pressed and the clipboard read back, the
// request box's text, the change's briefing first, asking report-ai's
// description, which quotes report-core's sentence of the problem, with
// the title selected and its condition as typed, and none of the values
// of the invoice's data or the terms of its QR-bill, its account among
// them, nor any default its parameters give, as the invoice holds them
// when the gate runs: it declares no parameter, and report-ai's own tests
// hold a default withheld;
// an answer that enlarges the title's style and leaves the condition as
// it is pasted, said to leave the problem there and offered as no row,
// and the Fix available again; the Fix pressed again and the mend pasted,
// held for review with its one row, the part saying that with every step
// accepted the problem is gone; the row accepted, the part saying the
// accepted steps leave it gone; the Preview printing *With the accepted
// changes* first, said as not applied, its Download PDF held by the
// corpus's `verify` to the document resolved under Node of the report the
// row leaves, above its slip, the title printed once, while *As it is* is
// refused by the runtime and offers no Download PDF; the fix applied as
// one step, the editor saying so, the review gone and the box emptied,
// the problem gone from Problems and its Fix with it, and the Preview
// printing the mended invoice as it stands, held the same way; one undo
// bringing the problem back with its Fix and the Preview's refusal, and a
// second the invoice as it was, printed and held, nothing left to undo.
// The mend prints as the invoice did, whose header has a number, so those
// PDFs are held to be the report's print and are not told from the
// invoice's by what they print: what tells the mend from the typo is the
// runtime refusing the one and printing the other.
// From the first step to the last, nothing sent: no request by the page,
// or by a window it opened, but to `blob:` and `data:` addresses and GETs,
// without a query, of the files the build wrote, no window opened, no
// WebSocket, and no connection hint. Whatever a failure left is stopped,
// discarded or undone, and the change's part held idle, so the journey
// goes on from the invoice as it was.
//
// Found by role and accessible name, but for the clipboard, the downloads'
// addresses, the paper's busy state, each toggle's pressed state and
// whether the toolbar's Undo is unavailable, which gate-carry.mjs reads as
// the page draws them; the change's box's text and the condition's, the
// value of a textbox; whether Copy has the keyboard; the turn's text, read
// whole, for what it says leaves; and whether a Fix is unavailable,
// `aria-disabled`.

import { fixDescription, fixRefusal, modelBriefing } from '@formancy/report-ai'
import { diagnose } from '@formancy/report-core'
import {
  ACCOUNT,
  askedIn,
  carrying,
  changeAnswer,
  changePartOf,
  copiedRequest,
  INVOICE,
  invoiceWith,
  leftIdle,
  neverCarried,
  nextPdf,
  outcome,
  pressedAs,
  printedAs,
  TITLE,
  undoOf,
  WORDS,
} from './gate-carry.mjs'
import { downloadAddress } from './gate-download.mjs'
import { describeFocus } from './gate-measure.mjs'
import { editorOf, open, present, previewInView, previewOf, PRINTED, said, selectRow, setField, settled, showing } from './gate-steps.mjs'

/**
 * The condition a person means to give the title, shown while the invoice
 * has a number, and the typo they make of it: a field the invoice's header
 * does not have, which the compiler refuses, so the runtime refuses the
 * report. The README's picture of a Fix types the same typo (pictures.mjs).
 */
const MENDED = 'header.number != ""'
export const BROKEN = 'header.numbr != ""'

/** The step that gives the title `cel` as its condition: the person's edit, and the mend a model answers with. */
const conditioned = (cel) => ({ command: 'updateComponent', args: [TITLE?.id, 'text', { visibleWhen: { cel } }] })

/** An answer that is no fix: the title's style enlarged, its condition left as typed, which gives nothing new either. */
const ENLARGED = { command: 'putStyle', args: [TITLE?.style, { size: 22, bold: true }] }

/** What the Preview says of a render the runtime refused, and of the report a review's accepted rows leave, printed. */
const REFUSED = /^Preview: refused by the runtime, \d+ problems?\.$/
const SAYS_CHANGED = /^Preview with the accepted changes, not applied: printed(, with \d+ warnings?)?\.$/
/** The Preview's two reports while a review is held, by their options' names. */
const CHANGED = 'With the accepted changes'
const AS_IT_IS = 'As it is'

/** `text` as the start of a name: what a name with a part of its own after it is found by. */
const startingWith = (text) => new RegExp(`^${text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`)

/** A problem's entry in Problems, as the builder names it, by its severity and what it is about. */
const entry = (severity, where) => said('problem.item', { severity: said(severity), where })
/** The title's error, and the payment part's warning, SIX's example account. */
const ERROR = WORDS === undefined ? undefined : entry('severity.error', WORDS)
const WARNING = entry('severity.warning', said('canvas.paymentPart'))
/** A problem's Fix, by the name the builder gives it: the problem's own name after its words. */
const fixOf = (problem) => said('fix.askOne', { problem })

/**
 * What the gate holds the page to, made under Node before anything is
 * pressed: the invoice with the typo, report-core's problem of the title
 * in it, which report-ai offers a fix, report-ai's description of that
 * problem, which the Fix writes into the change's box and which quotes
 * report-core's sentence, and the invoice mended. A sentence where any of
 * it is not so.
 */
function premise() {
  if (INVOICE === undefined || TITLE === undefined || WORDS === undefined) return 'the corpus has no invoice whose title prints its words'
  try {
    const broken = invoiceWith([conditioned(BROKEN)])
    const problems = diagnose(broken).filter(({ componentId, severity }) => componentId === TITLE.id && severity === 'error')
    if (problems.length !== 1)
      return `report-core finds ${String(problems.length)} errors in the title's condition ${JSON.stringify(BROKEN)}, where the gate presses one Fix`
    const [problem] = problems
    const refused = fixRefusal(broken, problem)
    if (refused !== undefined) return `report-ai offers its problem no fix: ${JSON.stringify(refused)}`
    const description = fixDescription(problem)
    // What the page's request is held to is this description, so that it quotes report-core's sentence is said here, once.
    if (!description.includes(problem.message)) return `report-ai's description of the problem does not quote report-core's sentence of it`
    return { description, mended: invoiceWith([conditioned(BROKEN), conditioned(MENDED)]) }
  } catch (error) {
    return String(error?.message ?? error).split('\n')[0]
  }
}

/**
 * Null once `button` is available, within a few seconds, or that it is
 * not: a builder draws what a state made available once its framework
 * next renders, which zoneless Angular does a frame or two later.
 */
async function available(page, button) {
  const deadline = Date.now() + 5_000
  while ((await button.getAttribute('aria-disabled')) === 'true') {
    if (Date.now() > deadline) return 'it is unavailable'
    await page.waitForTimeout(100)
  }
  return null
}

/** The checks, in the builder shown, which `framework` names; `measured`, the journey's measure of a state. */
export async function fixChecks(gate, page, framework, { measured }) {
  const { check } = gate
  const editor = editorOf(page)
  const named = (what) => `${framework}: ${what}`
  const made = premise()
  if (typeof made === 'string') return check(named('the invoice’s title, its condition typed broken under Node, is a problem report-ai offers a fix'), made)
  const { description, mended } = made
  await open(page, 'invoice')
  await settled(page)
  const heard = await carrying(page)
  const preview = previewOf(page)
  const undo = undoOf(editor)
  const part = changePartOf(editor)
  const problems = editor.getByRole('list', { name: said('pane.problems'), exact: true })
  const fix = problems.getByRole('button', { name: fixOf(ERROR), exact: true })
  const fixes = problems.getByRole('button', { name: startingWith(fixOf('')) })
  const relay = part.getByRole('region', { name: said('relay.title'), exact: true })
  const box = part.getByRole('textbox', { name: said('change.describe'), exact: true })
  const status = part.getByRole('status', { name: said('change.label'), exact: true })
  const review = editor.getByRole('region', { name: said('change.heading', { count: 1 }), exact: true })
  const anyRow = editor.getByRole('button', { name: startingWith(said('change.acceptOne', { step: said('change.step', { n: 1 }), summary: '' })) })
  /** Null once the part's status says `words`, within a few seconds of the answer it says them of, or what it says. */
  const partSays = async (words) =>
    (await outcome(status.filter({ hasText: words }).waitFor({ timeout: 15_000 }))) === null
      ? null
      : `the part says ${JSON.stringify(await status.innerText().catch(() => 'nothing'))}`
  // The steps of the report's history the gate has made and not undone, which the cleanup takes back: counted before the
  // edit, which lands on Tab while the field's status is still waited for.
  let edits = 0
  try {
    // The title's condition typed with a misspelt field: the compiler refuses it, and so the runtime the report.
    await selectRow(editor, WORDS)
    edits += 1
    await setField(editor, said('field.visibleWhen'), BROKEN)
    const refused = await outcome(settled(page, REFUSED))
    check(
      named('the title’s condition typed broken, the Preview says the runtime refused the invoice, and offers no Download PDF'),
      refused ?? ((await downloadAddress(preview)) === null ? null : 'it still offers one'),
    )

    // Its problem listed with its Fix; the QR-bill's example account, a problem report-ai offers no fix, listed without one.
    await showing(editor, 'Problems', problems)
    check(
      named('its problem listed in Problems, named for the title, with its Fix named for the problem'),
      (await present(problems.getByRole('button', { name: ERROR, exact: true }), `problem "${ERROR}"`)) ?? (await present(fix, `Fix "${fixOf(ERROR)}"`)),
    )
    const warned = await problems.getByRole('button', { name: WARNING, exact: true }).count()
    const offered = await fixes.count()
    check(
      named('the QR-bill’s example account listed as a warning without a Fix, and no problem but the title’s offered one'),
      warned === 1 && offered === 1 ? null : `the warning is listed ${String(warned)} times, and ${String(offered)} problems offer a Fix`,
    )
    // No starter carries a problem a model may fix, so this is the one state in which axe meets a Fix in either builder.
    await measured(gate, page, named('a problem listed with its Fix'))

    // The report's own properties shown, so that the Fix is seen to select what its problem is about; then the Fix pressed.
    await (await showing(editor, 'Properties', editor.getByRole('button', { name: said('properties.report'), exact: true }))).click()
    await (await showing(editor, 'Problems', fix)).click()
    check(named('Fix asks a model, its turn drawn inside the change’s part'), await present(relay, 'turn to carry'))
    const copy = relay.getByRole('button', { name: said('relay.copy'), exact: true })
    check(
      named('the turn arriving puts the keyboard on Copy'),
      (await copy.evaluate((button) => button === document.activeElement)) ? null : `the keyboard is on ${await describeFocus(page)}`,
    )
    const written = await box.inputValue({ timeout: 5_000 }).catch(() => null)
    const condition = await editor
      .getByRole('textbox', { name: said('field.visibleWhen'), exact: true })
      .inputValue({ timeout: 5_000 })
      .catch(() => null)
    check(
      named(
        'and writes report-ai’s description of the problem into the change’s box, the title selected again, its properties shown with the condition as typed',
      ),
      written === description && condition === BROKEN
        ? null
        : `the box holds ${JSON.stringify(written)}, and the condition shown is ${JSON.stringify(condition)}`,
    )
    // The catalogue's sentence, the words the builder draws, so a reword of it cannot fail here: relay-turn.test.ts pins it
    // and holds it to a fix's request. What fails here is a fix's turn drawing another kind's sentence, or none.
    check(
      named('and the turn says what leaves with a change’s request, as the editor’s words say it'),
      (await relay.innerText()).includes(said('relay.leaves.change')) ? null : 'it says something else, or nothing',
    )

    // Copied, and read back from the clipboard as a visitor's paste would read it.
    const { request, copied } = await copiedRequest(page, relay)
    const briefing = modelBriefing('change')
    check(
      named('Copy puts the request box’s text on the clipboard, the change’s briefing, a blank line, and what is asked'),
      copied === request && copied.startsWith(`${briefing}\n\n{`) ? null : `the clipboard held ${JSON.stringify(copied.slice(0, 60))}…`,
    )
    const asking = askedIn(copied, briefing)
    // The description made under Node, which the premise holds to quote report-core's sentence.
    check(
      named('the request asks report-ai’s description of the problem, report-core’s sentence in it, the title selected and its condition as typed'),
      asking?.change === description && asking.selected?.component === TITLE.id && copied.includes(JSON.stringify(BROKEN))
        ? null
        : `it asks ${JSON.stringify(asking?.change)} of ${JSON.stringify(asking?.selected)}, ${copied.includes(JSON.stringify(BROKEN)) ? 'with' : 'without'} the condition as typed`,
    )
    const lookedFor = neverCarried(briefing, description)
    const carried = lookedFor.filter((value) => copied.includes(value))
    check(
      named('and none of the values of the invoice’s data or the terms of its QR-bill, its account among them'),
      !lookedFor.includes(ACCOUNT) ? 'the account was not looked for' : carried.length === 0 ? null : `it carries ${JSON.stringify(carried.slice(0, 4))}`,
    )

    // An answer that leaves the problem there: said so, no row offered, and the Fix offered again for a turn of its own.
    await relay.getByRole('textbox', { name: said('relay.answer'), exact: true }).fill(changeAnswer([ENLARGED]))
    await relay.getByRole('button', { name: said('relay.check'), exact: true }).click()
    const there = await partSays(said('fix.status.notFixed'))
    const rows = await anyRow.count()
    await showing(editor, 'Problems', fix)
    const again = await available(page, fix)
    check(
      named('an answer that leaves the problem there is said so and offered as no row, and the Fix is available again'),
      there ?? (rows === 0 ? again : `${String(rows)} rows are offered`),
    )

    // The Fix pressed again, and the mend pasted: one row, which with every step accepted leaves the problem gone.
    await fix.click()
    check(named('the Fix pressed again asks a model again, its turn drawn'), await present(relay, 'turn to carry'))
    await relay.getByRole('textbox', { name: said('relay.answer'), exact: true }).fill(changeAnswer([conditioned(MENDED)]))
    await relay.getByRole('button', { name: said('relay.check'), exact: true }).click()
    check(
      named('the mend pasted back is held for review, its one row, the part saying with every step accepted the problem is gone'),
      (await outcome(review.waitFor({ timeout: 15_000 }))) ?? (await partSays(said('fix.status.every'))),
    )
    const toggle = review.getByRole('button', {
      name: said('change.acceptOne', { step: said('change.step', { n: 1 }), summary: said('change.do.updateComponent', { name: WORDS }) }),
      exact: true,
    })
    await (await showing(editor, 'Properties', toggle)).click()
    const pressed = await pressedAs(page, review, ['true'])
    check(
      named('the title’s row accepted, the part saying the accepted steps leave the problem gone'),
      JSON.stringify(pressed) === '["true"]' ? await partSays(said('fix.status.gone')) : `the toggles are pressed ${JSON.stringify(pressed)}`,
    )

    // The Preview prints the report the accepted row leaves, said as not applied, while the report as it stands is refused.
    const changed = await nextPdf(page, null, SAYS_CHANGED)
    const first = await preview.getByRole('radio', { name: CHANGED, exact: true }).isChecked()
    check(
      named('the Preview prints With the accepted changes first, its Download PDF held to the report the mend leaves, its title printed'),
      first ? (await printedAs(mended, changed)).problem : `it offers ${CHANGED} unchosen`,
    )
    await previewInView(page)
    await preview.getByRole('radio', { name: AS_IT_IS, exact: true }).check()
    const asItIs = await outcome(settled(page, REFUSED))
    check(
      named('As it is says the runtime refused the invoice as it stands, and offers no Download PDF'),
      asItIs ?? ((await downloadAddress(preview)) === null ? null : 'it offers one'),
    )

    // Applied as one step: the review gone with the switch, the box emptied, the problem gone with its Fix, and the mend printed.
    await (await showing(editor, 'Properties', review.getByRole('button', { name: said('fix.apply', { count: 1 }), exact: true }))).click()
    edits += 1
    const applied = editor
      .getByRole('status')
      .filter({ hasText: said('fix.applied', { count: 1 }) })
      .first()
    check(
      named('applied as one step, the editor saying so, and the review gone'),
      (await outcome(review.waitFor({ state: 'detached', timeout: 15_000 }))) ?? (await present(applied, 'word that the fix was applied')),
    )
    check(named('and the box is emptied for the next change'), (await box.inputValue()) === '' ? null : `it holds ${JSON.stringify(await box.inputValue())}`)
    await showing(editor, 'Problems', problems)
    const gone = await outcome(problems.getByRole('button', { name: ERROR, exact: true }).waitFor({ state: 'detached', timeout: 5_000 }))
    check(
      named('the problem gone from Problems, and its Fix with it'),
      gone ?? ((await fixes.count()) === 0 ? null : `${String(await fixes.count())} problems still offer a Fix`),
    )
    // A PDF other than the change's, told by its address: the mend as it stands, printed anew once applied.
    const after = await nextPdf(page, changed?.href ?? null, PRINTED)
    check(
      named('and the Preview prints the mended invoice as it stands, with no switch, held to the report the fix leaves'),
      (await preview.getByRole('radio', { name: CHANGED, exact: true }).count()) === 0
        ? (await printedAs(mended, after)).problem
        : `it still offers ${CHANGED}`,
    )

    // Two undos: the problem back with its Fix and the Preview's refusal, then the invoice as it was.
    await undo.click()
    edits -= 1
    const back = await outcome(settled(page, REFUSED))
    await showing(editor, 'Problems', problems)
    check(
      named('one undo brings the problem back with its Fix, available, and the Preview’s refusal'),
      back ?? (await present(fix, `Fix "${fixOf(ERROR)}"`)) ?? (await available(page, fix)),
    )
    await undo.click()
    edits -= 1
    const before = await nextPdf(page, null, PRINTED)
    check(
      named('a second undo the invoice as it was, its Download PDF held to it, and nothing left to undo'),
      (await undo.getAttribute('aria-disabled')) === 'true' ? (await printedAs(INVOICE.report, before)).problem : 'Undo still offers a step',
    )
  } catch (error) {
    check(named('a problem’s fix carried by hand'), String(error?.message ?? error).split('\n')[0])
  } finally {
    check(
      named('whatever the fix left stopped, discarded or undone, its part idle and the Preview printing the invoice as it was'),
      await leftIdle(page, edits),
    )
    await heard.stop()
  }
  check(
    named(
      'carrying the fix sent nothing: no request, the page’s or a window’s, but blob: and data: addresses and GETs without a query of the files the build wrote, no window opened, no WebSocket and no connection hint',
    ),
    heard.asked.length === 0 ? null : heard.asked.slice(0, 4).join(', '),
  )
}

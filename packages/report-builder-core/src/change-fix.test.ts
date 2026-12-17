/**
 * A problem's fix, asked of a model as a described change and reviewed in
 * the editor, against the model alone
 * ([0097](../../../docs/decisions/0097-a-problem-report-core-finds-is-fixed-by-a-model-as-a-described-change-asked-only-where-its-place-is-shown-and-shown-only-where-its-rows-leave-it-gone-and-nothing-new.md)):
 * which problems the state offers Fix, named by their entry, how often
 * report-ai is asked which, and when it is unavailable; `askFix` writing
 * report-ai's description into the box in place of the words typed,
 * which no undo brings back, selecting the problem's subject, showing
 * the properties and asking the change with what the request selects,
 * or refusing; an answer whose rows together fix the problem reviewed
 * with the status saying what the rows accepted leave, and applied as
 * one undo step labelled for a fix; one whose rows do not, said with no
 * row, the description left in the box asked by Ask as a described
 * change; and the problem followed while the report moves under the fix,
 * the review ended where it is gone, an error edited into another
 * sentence among it. The model is a script that answers when the test
 * says so, and report-ai's `fixRefusal` is passed through a mock that
 * counts its calls.
 */
import { fixDescription, fixRefusal } from '@formancy/report-ai'
import type { AskModel, ModelPrompt, RequestKind } from '@formancy/report-ai'
import { diagnose } from '@formancy/report-core'
import type { Diagnostic } from '@formancy/report-core'
import { componentAt } from '@formancy/report-spec'
import type { ReportDefinition } from '@formancy/report-spec'
import { describe, expect, test, vi } from 'vitest'
import { fixOffers } from './change-fix.js'
import { createReportEditor } from './editor.js'
import type { ReportEditor } from './editor.js'
import type { DiagnosticEntry } from './model.js'
import type { ChangeState } from './model-change.js'
import { scenarioReport } from './scenario-report.js'
import { billedReport, sessionOver } from './test-support.js'
import { EDITOR_LOCALES } from './text.js'

// report-ai's rule, passed through and counted: how often the editor asks
// it is what one case holds.
vi.mock('@formancy/report-ai', async (original) => {
  const actual = await original<typeof import('@formancy/report-ai')>()
  return { ...actual, fixRefusal: vi.fn(actual.fixRefusal) }
})

/** One turn the model was asked, and how to answer it. */
interface Turn {
  readonly prompt: ModelPrompt<RequestKind>
  readonly answer: (text: string) => void
}

/** A model that answers when it is told to, and records each turn. */
function heldModel() {
  const turns: Turn[] = []
  const ask: AskModel<RequestKind> = (prompt) =>
    new Promise<string>((answer) => {
      turns.push({ prompt, answer })
    })
  return { model: { ask }, turns }
}

const CONDITION = 'params.draft'
const TYPO = 'params.draf'

/** The scenario report, its introduction shown for a draft alone, the condition holding `cel`. */
function draft(cel = TYPO): ReportDefinition {
  const report = scenarioReport()
  return {
    ...report,
    parameters: [{ id: 'draft', type: 'boolean', label: 'Draft', required: false, default: false }],
    regions: {
      ...report.regions,
      body: report.regions.body.map((component) => (component.id === 'intro' ? { ...component, visibleWhen: { cel } } : component)),
    },
  }
}

/** A step as the model writes it, and an answer of steps. */
const step = (command: string, ...args: unknown[]) => ({ command, args })
const answerOf = (...each: readonly unknown[]): string => JSON.stringify({ steps: each })
const MEND = step('updateComponent', 'intro', 'text', { visibleWhen: { cel: CONDITION } })
const RESTYLE = step('updateComponent', 'intro', 'text', { style: 'heading' })

/** An editor over a new session of `report`, given `model`. */
function editing(model: ReturnType<typeof heldModel>['model'] | undefined, report = draft()) {
  const session = sessionOver(report)
  const editor = createReportEditor(session, model === undefined ? {} : { model })
  return { session, editor }
}

const change = (editor: ReportEditor): ChangeState => editor.state().change as ChangeState
const typoEntry = (editor: ReportEditor): DiagnosticEntry =>
  editor
    .state()
    .diagnostics.find(({ code, target }) => code === 'expression-unknown-name' && target !== null && 'id' in target && target.id === 'intro') as DiagnosticEntry
const problemIn = (report: ReportDefinition): Diagnostic | undefined =>
  diagnose(report).find(({ code, componentId }) => code === 'expression-unknown-name' && componentId === 'intro')
const conditionOf = (report: ReportDefinition): unknown =>
  (componentAt(report, 'intro')?.component as { readonly visibleWhen?: { readonly cel?: unknown } }).visibleWhen?.cel

/** A translation's answer to `prompt`: every word asked written behind "fr", every expression as its source. */
function inFrench(prompt: ModelPrompt<RequestKind>): string {
  const asked = JSON.parse(prompt.user) as {
    readonly into: string
    readonly words: readonly { readonly key: string; readonly source: string }[]
    readonly expressions: readonly { readonly key: string; readonly source: string }[]
  }
  return JSON.stringify({
    into: asked.into,
    words: Object.fromEntries(asked.words.map(({ key, source }) => [key, `fr ${source}`])),
    expressions: Object.fromEntries(asked.expressions.map(({ key, source }) => [key, source])),
  })
}

/** Fixes the typo's problem, and answers its turn with `answer`. */
async function fixed(editor: ReportEditor, held: ReturnType<typeof heldModel>, answer: string) {
  const run = editor.askFix(typoEntry(editor).key)
  await vi.waitFor(() => expect(held.turns.length).toBeGreaterThan(0))
  ;(held.turns.at(-1) as Turn).answer(answer)
  return run
}

describe('a problem’s Fix, in the state', () => {
  // The entry's Fix is named for the problem as the entry is, so a
  // screen reader's list of buttons tells two Fixes apart, and the word it
  // shows is in its name in every language (WCAG 2.5.3): a Fix named
  // otherwise than it reads is one a voice cannot press.
  test('is offered beside a problem report-ai offers a fix for, named by its entry, the word it shows in its name', () => {
    for (const locale of EDITOR_LOCALES) {
      const editor = createReportEditor(sessionOver(draft()), { locale, model: heldModel().model })
      const entry = typoEntry(editor)
      expect(entry.fix?.available, locale).toBe(true)
      expect(entry.fix?.label.toLowerCase(), locale).toContain((entry.fix?.text ?? '?').toLowerCase())
      expect(entry.fix?.label, locale).toContain(entry.label)
    }
    const { editor } = editing(heldModel().model)
    expect(typoEntry(editor).fix).toEqual({ text: 'Fix', label: 'Ask a model to fix: Error: Introduction', available: true })
  })

  // A Fix with no model behind it would ask nobody; one beside a problem
  // report-ai offers none for -- the data's, the QR-bill's, a language's
  // -- would ask what 0097 decided is not a model's to fix.
  test('is offered in no editor without a model, and beside no problem report-ai offers none for', () => {
    expect(
      editing(undefined)
        .editor.state()
        .diagnostics.map(({ fix }) => fix),
    ).toEqual([null, null])
    const { editor } = editing(heldModel().model)
    expect(editor.state().diagnostics.map(({ code, fix }) => [code, fix !== null])).toEqual([
      ['expression-unknown-name', true],
      ['unused-parameter', false],
    ])
    const billed = createReportEditor(sessionOver(billedReport()), { model: heldModel().model }).state().diagnostics
    expect(billed.length).toBeGreaterThan(0)
    expect(billed.map(({ fix }) => fix)).toEqual(billed.map(() => null))
    const translated = { ...draft(), translations: [{ locale: 'fr-CH', words: [], expressions: [] }] }
    const languages = createReportEditor(sessionOver(translated), { model: heldModel().model })
      .state()
      .diagnostics.filter(({ language }) => language !== undefined)
    expect(languages.length).toBeGreaterThan(0)
    expect(languages.map(({ fix }) => fix)).toEqual(languages.map(() => null))
  })

  // One run and one held review in an editor, whatever their kind (0095's
  // decision 7): a Fix that looked pressable while another run waits
  // would be refused every time.
  test('is unavailable while a run waits or a review is held, of either kind', async () => {
    const held = heldModel()
    const { editor } = editing(held.model, { ...draft(), translations: [{ locale: 'fr-CH', words: [], expressions: [] }] })
    expect(editor.dispatch({ type: 'editChangeDescription', text: 'Make the note bold.' })).toEqual({ ok: true })
    void editor.askChange()
    expect(typoEntry(editor).fix?.available).toBe(false)
    expect(editor.dispatch({ type: 'stopChange' })).toEqual({ ok: true })
    await vi.waitFor(() => expect(typoEntry(editor).fix?.available).toBe(true))
    // A change's review held.
    const answered = editor.askChange()
    ;(held.turns[1] as Turn).answer(answerOf(RESTYLE))
    expect(await answered).toEqual({ ok: true })
    expect(change(editor).review).not.toBeNull()
    expect(typoEntry(editor).fix?.available).toBe(false)
    expect(editor.dispatch({ type: 'discardChange' })).toEqual({ ok: true })
    expect(typoEntry(editor).fix?.available).toBe(true)
    // A translation waiting, then its review held.
    expect(editor.dispatch({ type: 'setLanguage', locale: 'fr-CH' })).toEqual({ ok: true })
    const translated = editor.askTranslation()
    expect(typoEntry(editor).fix?.available).toBe(false)
    const turn = held.turns[2] as Turn
    turn.answer(inFrench(turn.prompt))
    expect(await translated).toEqual({ ok: true })
    expect(editor.state().translation?.review).not.toBeNull()
    expect(typoEntry(editor).fix?.available).toBe(false)
    expect(editor.dispatch({ type: 'discardTranslation' })).toEqual({ ok: true })
    expect(typoEntry(editor).fix?.available).toBe(true)
  })

  // report-ai's request is the change's, built whole for each problem
  // asked (0097 measured about 4.3 ms a problem): asked once a state, every
  // keystroke in the box, and every language switched to, would build it
  // again for every problem listed. Counted through the editor, and asked
  // again only once the report changed.
  test('asks report-ai which problems are offered once a report, whatever the state or the language', () => {
    const asked = vi.mocked(fixRefusal)
    const { editor } = editing(heldModel().model, { ...draft(), translations: [{ locale: 'fr-CH', words: [], expressions: [] }] })
    asked.mockClear()
    expect(typoEntry(editor).fix?.available).toBe(true)
    const once = asked.mock.calls.length
    expect(once).toBeGreaterThan(0)
    expect(editor.dispatch({ type: 'editChangeDescription', text: 'M' })).toEqual({ ok: true })
    expect(editor.dispatch({ type: 'editChangeDescription', text: 'Ma' })).toEqual({ ok: true })
    expect(editor.dispatch({ type: 'setLanguage', locale: 'fr-CH' })).toEqual({ ok: true })
    expect(typoEntry(editor).fix?.available).toBe(true)
    expect(asked.mock.calls.length).toBe(once)
    expect(editor.dispatch({ type: 'select', id: 'intro' })).toEqual({ ok: true })
    expect(editor.dispatch({ type: 'setProperty', key: '/visibleWhen', value: 'params.dra' })).toEqual({ ok: true })
    expect(typoEntry(editor).fix?.available).toBe(true)
    expect(asked.mock.calls.length).toBe(2 * once)

    const offers = fixOffers()
    const report = draft()
    const diagnostics = diagnose(report)
    const first = offers({ report, diagnostics })
    expect(offers({ report, diagnostics })).toBe(first)
    expect(first).toEqual([true, false])
    const other = draft(CONDITION)
    expect(offers({ report: other, diagnostics: diagnose(other) })).toEqual([])
  })
})

describe('askFix', () => {
  // The fix is a described change (0097): the box shows what the model is
  // asked, in place of what was typed, so a person reads it before the
  // answer and the relay's sentence about what leaves holds; the subject
  // is selected so the design view shows it; the properties are shown,
  // where the part stands, on a narrow screen and where they were hidden.
  test('writes report-ai’s description into the box, selects the problem’s subject, shows the properties, and asks the change', () => {
    const held = heldModel()
    const { editor } = editing(held.model)
    expect(editor.dispatch({ type: 'editChangeDescription', text: 'Something else.' })).toEqual({ ok: true })
    expect(editor.dispatch({ type: 'select', id: 'findings' })).toEqual({ ok: true })
    expect(editor.dispatch({ type: 'hidePanel', panel: 'properties' })).toEqual({ ok: true })
    expect(editor.dispatch({ type: 'openPanel', panel: 'diagnostics' })).toEqual({ ok: true })
    void editor.askFix(typoEntry(editor).key)
    const problem = problemIn(draft()) as Diagnostic
    expect(change(editor)).toMatchObject({
      description: { value: fixDescription(problem) },
      busy: true,
      status: 'Asking a model to fix the problem, and checking its answer.',
    })
    expect([editor.state().selection, editor.state().panel, editor.state().hidden]).toEqual([{ id: 'intro' }, 'properties', []])
    expect(held.turns.map(({ prompt }) => [prompt.kind, JSON.parse(prompt.user) as unknown])).toMatchObject([
      ['change', { change: fixDescription(problem), selected: { component: 'intro' } }],
    ])
  })

  // The description takes the place of what a person typed, and the box
  // is no edit of the report: no undo -- of an edit made before the fix,
  // or of the fix applied, whose Apply empties the box as a change's
  // does -- brings the words back (the limitation 0097 lists).
  test('replaces the words typed in the box, which no undo brings back', async () => {
    const held = heldModel()
    const { session, editor } = editing(held.model)
    expect(editor.dispatch({ type: 'select', id: 'intro' })).toEqual({ ok: true })
    expect(editor.dispatch({ type: 'moveDown' })).toEqual({ ok: true })
    const description = fixDescription(problemIn(session.document()) as Diagnostic)
    expect(editor.dispatch({ type: 'editChangeDescription', text: 'Make the note bold.' })).toEqual({ ok: true })
    const stopped = editor.askFix(typoEntry(editor).key)
    expect(editor.dispatch({ type: 'stopChange' })).toEqual({ ok: true })
    expect(await stopped).toMatchObject({ ok: false, code: 'not-answered' })
    expect(editor.dispatch({ type: 'undo' })).toEqual({ ok: true })
    expect(change(editor).description.value).toBe(description)
    expect(editor.dispatch({ type: 'editChangeDescription', text: 'Make the note bold.' })).toEqual({ ok: true })
    const run = editor.askFix(typoEntry(editor).key)
    await vi.waitFor(() => expect(held.turns).toHaveLength(2))
    ;(held.turns[1] as Turn).answer(answerOf(MEND))
    expect(await run).toEqual({ ok: true })
    expect(editor.dispatch({ type: 'acceptAllChanges' })).toEqual({ ok: true })
    expect(editor.dispatch({ type: 'applyChange' })).toEqual({ ok: true })
    expect(change(editor).description.value).toBe('')
    expect(editor.dispatch({ type: 'undo' })).toEqual({ ok: true })
    expect(change(editor).description.value).toBe('')
  })

  // A Fix refused changes nothing a person typed or chose, and says why
  // in the live region: a key a caller tsc never saw sends may be none,
  // and a problem the report no longer offers is no fix to ask.
  test('refuses with no model, a key no problem has, a problem offered none, and while a run waits, changing nothing', async () => {
    expect(await editing(undefined).editor.askFix('anything')).toEqual({ ok: false, code: 'unavailable', message: 'No model was given to this editor to ask.' })
    const held = heldModel()
    const { editor } = editing(held.model)
    expect(await editor.askFix('nothing here')).toEqual({ ok: false, code: 'not-found', message: 'Nothing is called nothing here.' })
    const unused = editor.state().diagnostics.find(({ code }) => code === 'unused-parameter') as DiagnosticEntry
    expect(await editor.askFix(unused.key)).toEqual({ ok: false, code: 'unavailable', message: 'No model can be asked to fix this problem.' })
    expect([change(editor).description.value, editor.state().selection, held.turns]).toEqual(['', null, []])
    expect(editor.dispatch({ type: 'editChangeDescription', text: 'Make the note bold.' })).toEqual({ ok: true })
    void editor.askChange()
    expect(await editor.askFix(typoEntry(editor).key)).toEqual({
      ok: false,
      code: 'busy',
      message: 'A model is still working out the change you described: stop it, or wait for its answer.',
    })
    expect([change(editor).description.value, held.turns.length]).toEqual(['Make the note bold.', 1])
  })

  // A review whose status said nothing of the problem would leave a
  // person to find out from the Problems list whether the rows they
  // accepted fix it; and an Apply labelled as any change would say, in
  // the undo history, nothing of what it was.
  test('reviews rows that together fix it, says what the rows accepted leave, and applies them as one step labelled for a fix', async () => {
    const held = heldModel()
    const { session, editor } = editing(held.model)
    const run = fixed(editor, held, answerOf(RESTYLE, MEND))
    expect(await run).toEqual({ ok: true })
    expect(change(editor).status).toBe('Steps ready to review: 2. Nothing has been applied. With every step accepted, the problem is gone.')
    expect(editor.dispatch({ type: 'acceptChange', key: 's1', accepted: true })).toEqual({ ok: true })
    expect(change(editor).status).toBe('Steps ready to review: 2. Nothing has been applied. With the accepted steps, the problem is still there.')
    expect(editor.dispatch({ type: 'acceptChange', key: 's2', accepted: true })).toEqual({ ok: true })
    expect(change(editor).status).toBe('Steps ready to review: 2. Nothing has been applied. With the accepted steps, the problem is gone.')
    expect(change(editor).review?.apply).toEqual({ label: 'Apply the fix: 2', available: true })
    expect(editor.dispatch({ type: 'applyChange' })).toEqual({ ok: true })
    expect(editor.state().status.text).toBe('Applied the fix, steps: 2. With the accepted steps, the problem is gone.')
    expect([problemIn(session.document()), editor.state().history.undoLabel, session.undoLabel()]).toEqual([
      undefined,
      'Fix a problem as a model proposed: 2',
      'Fix a problem as a model proposed: 2',
    ])
    expect(editor.dispatch({ type: 'undo' })).toEqual({ ok: true })
    expect(conditionOf(session.document())).toBe(TYPO)
    expect(held.turns).toHaveLength(1)
  })

  // An answer whose rows together leave the problem there is a change,
  // not a fix (0097): offered row by row, it would read as mending what
  // it does not. Said, with what reaches still said first, and asked
  // once: a run that asked again by itself would spend a person's model
  // on what they never pressed.
  test('lands no row where the rows together leave the problem there, saying so, what reaches and what was refused, asked once', async () => {
    const held = heldModel()
    const { editor } = editing(held.model)
    expect(await fixed(editor, held, answerOf(RESTYLE, step('setPaymentAccount', 'CH44 3199 9123 0008 8901 2'), step('removeComponent', 'nowhere')))).toEqual({
      ok: true,
    })
    expect(change(editor)).toMatchObject({
      status: 'Nothing has been applied. The model’s steps, taken together, leave the problem there, so none is offered.',
      review: null,
      reaching: [expect.stringContaining('Step 2 would change')],
      notes: ['Step 3 refused: no component is "nowhere"'],
      ask: { available: true },
    })
    expect(typoEntry(editor).fix?.available).toBe(true)
    expect(held.turns).toHaveLength(1)
  })

  // After a fix that lands no row, its description stays in the box and
  // the change's Ask is offered: Ask sends those words as a described
  // change, whose rows show with no verdict on the problem, where Fix asks
  // again as a fix (the cost 0097 lists). An Ask that judged them would be
  // a second Fix the person never pressed.
  test('asks the description left in the box as a described change, its rows with no verdict, where Fix asks it as a fix', async () => {
    const held = heldModel()
    const { editor } = editing(held.model)
    await fixed(editor, held, answerOf(RESTYLE))
    expect(change(editor)).toMatchObject({ review: null, ask: { available: true } })
    const description = change(editor).description.value
    const asked = editor.askChange()
    ;(held.turns[1] as Turn).answer(answerOf(RESTYLE))
    expect(await asked).toEqual({ ok: true })
    expect(JSON.parse(held.turns[1]?.prompt.user ?? '{}')).toMatchObject({ change: description })
    expect(change(editor).status).toBe('Steps ready to review: 1. Nothing has been applied.')
    expect(change(editor).review?.apply.label).toBe('Apply the accepted steps: 0')
  })

  // A problem is told from another by its identity, its sentence among
  // it, so a typo edited by hand into another error while the model
  // answers is a problem gone and another come (the cost 0097 lists): the
  // fix ends, and the new error stays listed.
  test('ends the fix as gone where the problem is edited into another error with another sentence, the new one still listed', async () => {
    const held = heldModel()
    const { editor } = editing(held.model)
    const run = editor.askFix(typoEntry(editor).key)
    expect(editor.dispatch({ type: 'setProperty', key: '/visibleWhen', value: 'params.dr' })).toEqual({ ok: true })
    ;(held.turns[0] as Turn).answer(answerOf(MEND))
    expect(await run).toEqual({ ok: false, code: 'not-answered', message: 'The problem is gone already, and nothing of the model’s fix has been applied.' })
    expect(typoEntry(editor)).toMatchObject({ code: 'expression-unknown-name', fix: { available: true } })
  })

  // A mend that trades the problem for another is no fix either: said,
  // in report-core's sentence of the problem it would give.
  test('lands no row where the rows together give another problem, said in report-core’s sentence', async () => {
    const held = heldModel()
    const { editor } = editing(held.model)
    await fixed(editor, held, answerOf(MEND, step('putStyle', 'spare', { size: 9 })))
    expect(change(editor).review).toBeNull()
    expect(change(editor).status).toMatch(
      /^Nothing has been applied\. The model’s steps, taken together, would give another problem, so none is offered: style "spare" .+/,
    )
  })

  // The report may move while the model answers, or under a review: a
  // problem held at its old path would be judged where it no longer is,
  // and one mended by hand in the meantime would have its fix judged
  // fixed against nothing.
  test('follows the problem into a report that moved, and ends the fix where the problem is gone', async () => {
    const held = heldModel()
    const { session, editor } = editing(held.model)
    const run = editor.askFix(typoEntry(editor).key)
    expect(editor.dispatch({ type: 'select', id: 'intro' })).toEqual({ ok: true })
    expect(editor.dispatch({ type: 'moveDown' })).toEqual({ ok: true })
    // A problem of its own made by hand while the model answers: judged
    // against the report the fix was asked of, the mend would give it.
    expect(editor.dispatch({ type: 'select', id: 'findings' })).toEqual({ ok: true })
    expect(editor.dispatch({ type: 'setProperty', key: '/visibleWhen', value: 'params.nope' })).toEqual({ ok: true })
    ;(held.turns[0] as Turn).answer(answerOf(MEND))
    expect(await run).toEqual({ ok: true })
    expect(change(editor).status).toBe('Steps ready to review: 1. Nothing has been applied. With every step accepted, the problem is gone.')
    expect(change(editor).review?.rows).toHaveLength(1)
    // Mended by hand under the review: stale, and Review again ends it.
    expect(editor.dispatch({ type: 'select', id: 'intro' })).toEqual({ ok: true })
    expect(editor.dispatch({ type: 'setProperty', key: '/visibleWhen', value: CONDITION })).toEqual({ ok: true })
    expect(editor.dispatch({ type: 'reviewChangeAgain' })).toEqual({ ok: true })
    expect([change(editor).review, change(editor).status, editor.state().status.text]).toEqual([
      null,
      '',
      'The problem is gone already, and nothing of the model’s fix has been applied.',
    ])
    // Mended by hand while the model answered: the answer lands nothing.
    expect(editor.dispatch({ type: 'undo' })).toEqual({ ok: true })
    const again = editor.askFix(typoEntry(editor).key)
    expect(editor.dispatch({ type: 'setProperty', key: '/visibleWhen', value: CONDITION })).toEqual({ ok: true })
    ;(held.turns[1] as Turn).answer(answerOf(MEND))
    expect(await again).toEqual({ ok: false, code: 'not-answered', message: 'The problem is gone already, and nothing of the model’s fix has been applied.' })
    expect([editor.state().change?.review, conditionOf(session.document())]).toEqual([null, CONDITION])
  })
})

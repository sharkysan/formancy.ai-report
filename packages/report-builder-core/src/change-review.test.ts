/**
 * A change a person describes in words, asked of a model and reviewed row
 * by row in the editor, against the model alone
 * ([0095](../../../docs/decisions/0095-a-change-a-person-describes-in-words-is-proposed-by-a-model-as-commands-each-held-in-order-and-reviewed-row-by-row-beside-the-pdf-it-would-print.md)):
 * the description held, one request a description, what reaches said
 * first and never a row, rows none accepted to begin with, accepted and
 * left out by report-ai's holder, a row that stands on another refused
 * its toggle and one left out taking with it what stood on it, Apply one
 * labelled undo step of what the holder kept, refused once the report
 * moved, Review again, Discard and Stop; and one run and one held review
 * in an editor whatever their kind. The model is a script that answers
 * when the test says so.
 */
import { createRelay } from '@formancy/report-ai'
import type { AskModel, ModelPrompt, RequestKind } from '@formancy/report-ai'
import { updateComponent } from '@formancy/report-core'
import { componentAt, MAX_TEXT_LENGTH } from '@formancy/report-spec'
import type { ReportDefinition, TextComponent, Translation } from '@formancy/report-spec'
import { describe, expect, test, vi } from 'vitest'
import { createReportEditor } from './editor.js'
import type { ReportEditor } from './editor.js'
import type { OutlineNode } from './model.js'
import type { ChangeReviewRow, ChangeState } from './model-change.js'
import type { TranslationState } from './model-translation.js'
import { billedReport, richReport, sessionOver } from './test-support.js'
import type { EditorLocale } from './text.js'

/** One turn the model was asked, and how to answer it. */
interface Turn {
  readonly prompt: ModelPrompt<RequestKind>
  readonly answer: (text: string) => void
}

/** A model that answers when it is told to, and records each turn and each time it was told to stop. */
function heldModel() {
  const turns: Turn[] = []
  const cancelled = vi.fn()
  const ask: AskModel<RequestKind> = (prompt, turn) =>
    new Promise<string>((answer) => {
      turns.push({ prompt, answer })
      turn.onCancel(cancelled)
    })
  return { model: { ask }, turns, cancelled }
}

/** What a change's request asked, as the model reads its user part. */
interface Asked {
  readonly change: string
  readonly selected?: { readonly component: string; readonly column?: string }
}

/** A step as the model writes it. */
const step = (command: string, ...args: unknown[]) => ({ command, args })

/** A model's answer of `steps`. */
const steps = (...each: readonly unknown[]): string => JSON.stringify({ steps: each })

/** A paragraph the model puts at the top of the body. */
const EXTRA: TextComponent = { id: 'extra', kind: 'text', content: [{ kind: 'text', text: 'Extra' }] }

/** `report` written in French too, with nothing written in it. */
const inFrench = (report: ReportDefinition = richReport()): ReportDefinition => ({
  ...report,
  translations: [{ locale: 'fr-CH', words: [], expressions: [] } satisfies Translation],
})

/** An editor over a new session of `report`, given `model`, with the change described. */
function editing(
  model: ReturnType<typeof heldModel>['model'] | undefined,
  report = richReport(),
  locale: EditorLocale = 'en',
  described = 'Make the title smaller.',
) {
  const session = sessionOver(report)
  const editor = createReportEditor(session, { locale, ...(model === undefined ? {} : { model }) })
  if (described !== '') expect(editor.dispatch({ type: 'editChangeDescription', text: described })).toEqual({ ok: true })
  return { session, editor }
}

const change = (editor: ReportEditor): ChangeState => editor.state().change as ChangeState
const translation = (editor: ReportEditor): TranslationState => editor.state().translation as TranslationState
const rows = (editor: ReportEditor): readonly ChangeReviewRow[] => change(editor).review?.rows ?? []
const row = (editor: ReportEditor, key: string): ChangeReviewRow => rows(editor).find((each) => each.key === key) as ChangeReviewRow

/** The outline's label of `id`, at any depth: what a sentence names a component by. */
function labelOf(editor: ReportEditor, id: string): string {
  const all = editor.state().outline.flatMap(function each({ nodes }: { readonly nodes: readonly OutlineNode[] }): readonly OutlineNode[] {
    return nodes.flatMap((node) => [node, ...each({ nodes: node.children })])
  })
  return all.find((node) => node.id === id && node.column === undefined)?.label as string
}

/** Asks, and answers the turn with `answer`: the editor holding it for review. */
async function answered(editor: ReportEditor, held: ReturnType<typeof heldModel>, answer: string) {
  const run = editor.askChange()
  await vi.waitFor(() => expect(held.turns.length).toBeGreaterThan(0))
  ;(held.turns.at(-1) as Turn).answer(answer)
  return run
}

/** What the part says while the report differs from the one the model answered, and what Apply says then. */
const STALE =
  'The report has changed since the model answered, and nothing of its change has been applied. Review again to read its answer against the report as it is now.'

/** The answer most cases review: a paragraph put in, then restyled, and the spacer made taller. */
const THREE = steps(
  step('insertComponent', { region: 'body', index: 0 }, EXTRA),
  step('updateComponent', 'extra', 'text', { style: 'small' }),
  step('updateComponent', 'gap', 'spacer', { height: 24 }),
)

describe('a described change, without a model', () => {
  // A host that gives no model gets builders that draw nothing of it: a
  // box that asks nobody would be a promise the editor cannot keep.
  test('is drawn as nothing, and asking or acting on it is refused', async () => {
    const { editor } = editing(undefined, richReport(), 'en', '')
    expect(editor.state().change).toBeNull()
    expect(await editor.askChange()).toEqual({ ok: false, code: 'unavailable', message: 'No model was given to this editor to ask.' })
    expect(editor.dispatch({ type: 'applyChange' })).toMatchObject({ ok: false, code: 'unavailable' })
  })
})

describe('asking a model for a change described in words', () => {
  // The description is the editor's to hold, so that a builder drawn
  // again, or the other builder, shows what was typed; Ask asks nobody
  // while it is blank.
  test('holds the description, and offers Ask once it is not blank', async () => {
    const held = heldModel()
    const { editor } = editing(held.model, richReport(), 'en', '')
    expect(change(editor)).toEqual({
      label: 'A described change',
      description: { label: 'Describe a change', value: '' },
      ask: { label: 'Ask a model', available: false },
      busy: false,
      stop: 'Stop asking',
      relay: null,
      discard: null,
      answered: false,
      status: '',
      reaching: [],
      reachingLabel: 'What a described change never changes',
      review: null,
      notes: [],
      notesLabel: 'Notes on the model’s answer',
    })
    expect(await editor.askChange()).toEqual({ ok: false, code: 'unavailable', message: 'Describe the change first.' })
    expect(editor.dispatch({ type: 'editChangeDescription', text: '  ' })).toEqual({ ok: true })
    expect(change(editor).ask.available).toBe(false)
    const told = vi.fn()
    editor.subscribe(told)
    expect(editor.dispatch({ type: 'editChangeDescription', text: 'Make the title smaller.' })).toEqual({ ok: true })
    expect(change(editor)).toMatchObject({ description: { value: 'Make the title smaller.' }, ask: { available: true } })
    // The same text again changes nothing, and tells no listener.
    expect(editor.dispatch({ type: 'editChangeDescription', text: 'Make the title smaller.' })).toEqual({ ok: true })
    expect(told).toHaveBeenCalledTimes(1)
    expect(held.turns).toHaveLength(0)
  })

  // One request a description (0095's decision 4): the person's words
  // and what they selected, so that "this" has a referent, asked once;
  // a part of the report's own level selected is no referent of a
  // component, and is not sent.
  test('asks once, with the description and what is selected, a column as its table and itself', async () => {
    const held = heldModel()
    const { editor } = editing(held.model)
    expect(editor.dispatch({ type: 'select', id: 'lines', column: 'amount' })).toEqual({ ok: true })
    const run = editor.askChange()
    const asked = held.turns.map(({ prompt }) => ({ kind: prompt.kind, ...(JSON.parse(prompt.user) as Asked) }))
    expect(asked).toMatchObject([{ kind: 'change', change: 'Make the title smaller.', selected: { component: 'lines', column: 'amount' } }])
    expect(change(editor)).toMatchObject({
      busy: true,
      status: 'Asking a model for the change you described, and checking its answer.',
      ask: { available: false },
    })
    ;(held.turns[0] as Turn).answer(THREE)
    expect(await run).toEqual({ ok: true })
    expect(held.turns).toHaveLength(1)
    const { editor: other } = editing(held.model, billedReport())
    expect(other.dispatch({ type: 'select', part: 'paymentPart' })).toEqual({ ok: true })
    void other.askChange()
    expect(Object.hasOwn(JSON.parse((held.turns[1] as Turn).prompt.user) as Asked, 'selected')).toBe(false)
  })

  // Stop ends the run as stopped, its model told, and nothing held.
  test('stops a run waiting, telling its model', async () => {
    const held = heldModel()
    const { editor } = editing(held.model)
    const run = editor.askChange()
    expect(editor.dispatch({ type: 'stopChange' })).toEqual({ ok: true })
    expect(await run).toEqual({ ok: false, code: 'not-answered', message: 'Stopped. Nothing has been applied.' })
    expect(held.cancelled).toHaveBeenCalledTimes(1)
    expect(change(editor)).toMatchObject({ busy: false, status: 'Stopped. Nothing has been applied.', review: null, ask: { available: true } })
    expect(editor.dispatch({ type: 'stopChange' })).toEqual({ ok: false, code: 'unavailable', message: 'No model is being asked for a change.' })
  })

  // A description past a report's longest literal is refused before
  // anything is asked, in the run's ending, never cut to fit.
  test('says a description too long was never asked', async () => {
    const held = heldModel()
    const { editor } = editing(held.model, richReport(), 'en', 'x'.repeat(MAX_TEXT_LENGTH + 1))
    expect(await editor.askChange()).toMatchObject({ ok: false, code: 'not-answered' })
    const [length, max] = [MAX_TEXT_LENGTH + 1, MAX_TEXT_LENGTH].map((count) => new Intl.NumberFormat('en').format(count))
    expect(change(editor).status).toBe(`Nothing was asked. The description has ${String(length)} characters, past the ${String(max)} a description may have.`)
    expect(held.turns).toHaveLength(0)
  })

  // A decline is the model's to say, with its reason, and ends the run.
  test('says a decline and its reason', async () => {
    const held = heldModel()
    const { editor } = editing(held.model)
    expect(await answered(editor, held, '{"declined": "The data has no VAT rate."}')).toMatchObject({ ok: false, code: 'not-answered' })
    expect(change(editor).status).toBe('Nothing has been applied. The model declined, and said why: The data has no VAT rate.')
    // Nothing is held, so nothing is drawn above the form: the sentence stands with the box.
    expect(change(editor).answered).toBe(false)
  })
})

describe('one run and one held review in an editor, whatever their kind', () => {
  // A second run, or a second review, would make the first stale the
  // moment the other is applied (0095's decision 7): while either kind
  // waits or is held, the other's Ask is said busy.
  test('a change waiting or held makes the translation’s Ask busy, and the other way round', async () => {
    const held = heldModel()
    const { editor } = editing(held.model, inFrench())
    editor.dispatch({ type: 'setLanguage', locale: 'fr-CH' })
    const waiting = 'A model is still working out the change you described: stop it, or wait for its answer.'
    const run = editor.askChange()
    expect(translation(editor).ask?.available).toBe(false)
    expect(await editor.askTranslation()).toEqual({ ok: false, code: 'busy', message: waiting })
    ;(held.turns[0] as Turn).answer(THREE)
    await run
    const waits = 'A model’s change is waiting for review: apply or discard it first.'
    expect(await editor.askTranslation()).toEqual({ ok: false, code: 'busy', message: waits })
    expect(editor.dispatch({ type: 'discardChange' })).toEqual({ ok: true })
    void editor.askTranslation()
    expect(change(editor).ask.available).toBe(false)
    expect(await editor.askChange()).toEqual({
      ok: false,
      code: 'busy',
      message: 'A model is still translating into French (Switzerland): stop it, or wait for its answer.',
    })
    expect(held.turns.map(({ prompt }) => prompt.kind)).toEqual(['change', 'translation'])
  })
})

describe('the review', () => {
  // Each row is a step that stands, in the answer's order, none accepted
  // to begin with (0095's decision 6): its summary names its subject as
  // the outline does, its changes each property before and after as its
  // field shows it, and a step's number is what every other sentence
  // names it by.
  test('holds each step that stands as a row, none accepted, saying what it changes', async () => {
    const held = heldModel()
    const { editor, session } = editing(held.model)
    expect(await answered(editor, held, THREE)).toEqual({ ok: true })
    expect(change(editor).status).toBe('Steps ready to review: 3. Nothing has been applied.')
    expect(change(editor).review).toMatchObject({ heading: 'A model’s change, steps to review: 3', accept: 'Accept', after: null })
    expect(change(editor).answered).toBe(true)
    expect(rows(editor).map(({ key, step, accepted, refused }) => [key, step, accepted, refused])).toEqual([
      ['s1', 'Step 1', false, null],
      ['s2', 'Step 2', false, null],
      ['s3', 'Step 3', false, null],
    ])
    expect(row(editor, 's2')).toMatchObject({
      summary: 'Change Extra',
      changes: [{ label: 'Style', before: 'None', after: 'small', text: 'Style: None → small' }],
    })
    expect(row(editor, 's3')).toMatchObject({
      summary: 'Change Spacer',
      changes: [{ label: 'Height (mm)', before: '4.23', after: '8.47', text: 'Height (mm): 4.23 → 8.47' }],
      toggle: 'Accept Step 3: Change Spacer',
    })
    expect(row(editor, 's1').changes).toEqual([])
    expect(session.revision()).toBe(0)
  })

  // A row's focus shows its subject; a subject this row or one before it
  // puts in is not in the report as it stands, and selecting it would be
  // refused, so such a row selects nothing (0095's review).
  test('selects each row’s subject as the report holds it, and nothing for one a row puts in', async () => {
    const held = heldModel()
    const { editor } = editing(held.model)
    await answered(editor, held, THREE)
    expect(rows(editor).map(({ select }) => select)).toEqual([null, null, { type: 'select', id: 'gap' }])
    for (const { select } of rows(editor)) if (select !== null) expect(editor.dispatch(select)).toEqual({ ok: true })
    expect(editor.state().selection).toEqual({ id: 'gap' })
  })

  // Accepting holds the accepted rows again by report-ai's holder, and
  // what they leave is what a host previews, never applied; none
  // accepted, there is nothing to preview.
  test('accepts a row, and carries the report the accepted rows leave', async () => {
    const held = heldModel()
    const { editor, session } = editing(held.model)
    await answered(editor, held, THREE)
    expect(editor.dispatch({ type: 'acceptChange', key: 's3', accepted: true })).toEqual({ ok: true })
    expect(rows(editor).map(({ accepted }) => accepted)).toEqual([false, false, true])
    const after = change(editor).review?.after as ReportDefinition
    expect(componentAt(after, 'gap')?.component).toMatchObject({ height: 24 })
    expect(componentAt(after, 'extra')).toBeUndefined()
    expect(componentAt(session.document(), 'gap')?.component).toMatchObject({ height: 12 })
    expect(change(editor).review?.apply).toEqual({ label: 'Apply the accepted steps: 1', available: true })
    expect(editor.dispatch({ type: 'acceptChange', key: 's3', accepted: false })).toEqual({ ok: true })
    expect(change(editor).review?.after).toBeNull()
    expect(editor.dispatch({ type: 'acceptAllChanges' })).toEqual({ ok: true })
    expect(rows(editor).every(({ accepted }) => accepted)).toBe(true)
    expect(change(editor).review?.acceptAll.available).toBe(false)
    expect(editor.dispatch({ type: 'acceptChange', key: 's9', accepted: true })).toMatchObject({ ok: false, code: 'not-found' })
  })

  // A row that stands on one not accepted would be refused in the batch,
  // or land on a report the person never reviewed it against: its toggle
  // is refused in report-core's sentence, which names what it lacks, and
  // nothing else changes (0095's decision 6). The editor's live region
  // says it, as every refusal of the editor's is said: a toggle pressed
  // that stays as it was, said nowhere live, leaves a person who hears the
  // page with nothing.
  test('refuses the toggle of a row that cannot stand without one left out, in report-core’s sentence', async () => {
    const held = heldModel()
    const { editor } = editing(held.model)
    await answered(editor, held, THREE)
    const before = change(editor).review?.after
    const reason = 'Step 2 cannot be accepted without a step it stands on: no component is "extra"'
    expect(editor.dispatch({ type: 'acceptChange', key: 's2', accepted: true })).toEqual({ ok: false, code: 'refused', message: reason })
    expect(editor.state().status.text).toBe(reason)
    expect(row(editor, 's2')).toMatchObject({ accepted: false, refused: 'no component is "extra"' })
    expect(change(editor).review?.after).toBe(before)
    expect(editor.dispatch({ type: 'acceptChange', key: 's1', accepted: true })).toEqual({ ok: true })
    expect(row(editor, 's2').refused).toBeNull()
    expect(editor.dispatch({ type: 'acceptChange', key: 's2', accepted: true })).toEqual({ ok: true })
    expect(componentAt(change(editor).review?.after as ReportDefinition, 'extra')?.component).toMatchObject({ style: 'small' })
  })

  // A row left out takes with it every accepted row that no longer
  // stands, and the status says which, so that what is accepted is never
  // a row that would be refused when applied (0095's decision 6).
  test('leaves out with a row every accepted row that stood on it, and says which', async () => {
    const held = heldModel()
    const { editor } = editing(held.model)
    await answered(editor, held, THREE)
    editor.dispatch({ type: 'acceptAllChanges' })
    expect(editor.dispatch({ type: 'acceptChange', key: 's1', accepted: false })).toEqual({ ok: true })
    expect(rows(editor).map(({ accepted }) => accepted)).toEqual([false, false, true])
    expect(change(editor).status).toBe('Steps ready to review: 3. Nothing has been applied. Left out with it, since they stood on it: Step 2.')
    expect(change(editor).review?.apply.label).toBe('Apply the accepted steps: 1')
  })

  // Apply is one undo step of the rows report-ai's holder kept, labelled
  // in the editor's words, and says what landed and what each language
  // now lacks; undone, all of it goes.
  test('applies the accepted rows as one labelled undo step, and says what each language now lacks', async () => {
    const held = heldModel()
    const { editor, session } = editing(held.model, inFrench())
    await answered(editor, held, THREE)
    expect(editor.dispatch({ type: 'applyChange' })).toEqual({ ok: false, code: 'unavailable', message: 'Nothing is accepted yet: accept a step to apply it.' })
    editor.dispatch({ type: 'acceptChange', key: 's1', accepted: true })
    editor.dispatch({ type: 'acceptChange', key: 's3', accepted: true })
    const lacks = change(editor).notes.find((note) => note.includes('French'))
    const missing = (): number => editor.state().languages.declared.find(({ locale }) => locale === 'fr-CH')?.missing ?? -1
    expect(editor.dispatch({ type: 'applyChange' })).toEqual({ ok: true })
    expect(lacks).toBe(`With the accepted steps applied, French (Switzerland) would lack words: ${String(missing())}.`)
    expect(editor.state().status.text).toBe(`Changed the report as described, steps: 2. French (Switzerland) lacks words: ${String(missing())}.`)
    expect(editor.state().history.undoLabel).toBe('Change the report as described: 2')
    expect(componentAt(session.document(), 'extra')).toBeDefined()
    expect(componentAt(session.document(), 'gap')?.component).toMatchObject({ height: 24 })
    expect(change(editor)).toMatchObject({ review: null, status: '', description: { value: '' } })
    expect(editor.dispatch({ type: 'undo' })).toEqual({ ok: true })
    expect(componentAt(session.document(), 'extra')).toBeUndefined()
    expect(componentAt(session.document(), 'gap')?.component).toMatchObject({ height: 12 })
  })

  // A report that moved since the model answered refuses Apply, nothing
  // changed; Review again reads the held answer against the report as it
  // stands, with no new turn, keeping what is accepted where it stands.
  test('is refused once the report moved, and reviewed again against it with no new turn', async () => {
    const held = heldModel()
    const { editor, session } = editing(held.model)
    await answered(editor, held, THREE)
    editor.dispatch({ type: 'acceptChange', key: 's3', accepted: true })
    editor.dispatch({ type: 'select', id: 'intro' })
    expect(editor.dispatch({ type: 'delete' })).toEqual({ ok: true })
    const moved = session.revision()
    expect(editor.dispatch({ type: 'applyChange' })).toMatchObject({ ok: false, code: 'refused', message: STALE })
    expect(session.revision()).toBe(moved)
    expect(change(editor)).toMatchObject({ status: STALE, review: { reviewAgain: { label: 'Review again', available: true } } })
    expect(editor.dispatch({ type: 'reviewChangeAgain' })).toEqual({ ok: true })
    expect(rows(editor).map(({ accepted }) => accepted)).toEqual([false, false, true])
    expect(change(editor).review).toMatchObject({ stale: false, reviewAgain: null })
    expect(editor.dispatch({ type: 'applyChange' })).toEqual({ ok: true })
    expect(componentAt(session.document(), 'gap')?.component).toMatchObject({ height: 24 })
    expect(held.turns).toHaveLength(1)
  })

  // A review held while the person edits the report is of the report the
  // model answered: its `after` lacks their edit, and a Preview drawing it
  // beside the PDF would show the edit undone. The review says so as
  // soon as the report differs from that one, Apply unavailable and
  // Review again offered, and is current again once the report is that
  // one again, by an undo or by an edit undone by hand.
  test('says the review is stale while the report differs from the one the model answered, and current once it is that one again', async () => {
    const held = heldModel()
    const { editor, session } = editing(held.model)
    await answered(editor, held, THREE)
    editor.dispatch({ type: 'acceptChange', key: 's3', accepted: true })
    const current = change(editor)
    expect(current).toMatchObject({
      status: 'Steps ready to review: 3. Nothing has been applied.',
      review: { stale: false, apply: { available: true }, reviewAgain: null },
    })
    editor.dispatch({ type: 'select', id: 'intro' })
    expect(editor.dispatch({ type: 'delete' })).toEqual({ ok: true })
    expect(change(editor)).toMatchObject({
      status: STALE,
      review: { stale: true, apply: { label: 'Apply the accepted steps: 1', available: false }, reviewAgain: { label: 'Review again', available: true } },
    })
    expect(editor.dispatch({ type: 'applyChange' })).toMatchObject({ ok: false, code: 'refused', message: STALE })
    expect(editor.dispatch({ type: 'undo' })).toEqual({ ok: true })
    expect(change(editor)).toEqual(current)
    expect(session.apply((report) => updateComponent(report, 'gap', 'spacer', { height: 30 })).ok).toBe(true)
    expect(change(editor).review?.stale).toBe(true)
    expect(session.apply((report) => updateComponent(report, 'gap', 'spacer', { height: 12 })).ok).toBe(true)
    expect(change(editor)).toEqual(current)
    expect(editor.dispatch({ type: 'applyChange' })).toEqual({ ok: true })
    expect(componentAt(session.document(), 'gap')?.component).toMatchObject({ height: 24 })
  })

  // Discarding a run waiting forgets it: its answer, when it comes, is
  // held for nobody, and the description stays for another try.
  test('discards a run waiting, its answer held for nobody', async () => {
    const held = heldModel()
    const { editor } = editing(held.model)
    const run = editor.askChange()
    expect(editor.dispatch({ type: 'discardChange' })).toEqual({ ok: true })
    expect(held.cancelled).toHaveBeenCalledTimes(1)
    ;(held.turns[0] as Turn).answer(THREE)
    expect(await run).toEqual({ ok: false, code: 'not-answered', message: 'The run was discarded before the model answered, and nothing it answers is held.' })
    expect(change(editor)).toMatchObject({ review: null, status: '', description: { value: 'Make the title smaller.' } })
    expect(editor.state().status.text).toBe('Discarded the model’s change. Nothing has been applied.')
  })
})

describe('what a proposal never changes, and what is said outside the rows', () => {
  // A step that would change whom a payment reaches or of whom a
  // signature is asked is said first, by its outline label, with where a
  // person changes it, and never offered as a row; one the account's
  // command makes, which report-ai refuses as not offered, is said there
  // too (0095's decision 2). A place handed to another signer changes
  // both roles, the one it leaves and the one it joins, and says both.
  test('says first each step that reaches, never as a row', async () => {
    const held = heldModel()
    const { editor } = editing(held.model)
    await answered(
      editor,
      held,
      steps(
        step('updateComponent', 'gap', 'spacer', { height: 24 }),
        step('removeComponent', 'pay-code'),
        step('setPaymentAccount', 'CH93 0076 2011 6238 5295 7'),
        step('updateComponent', 'customer-signs', 'signingPlace', { signer: 'owner' }),
      ),
    )
    const [epc, place] = [labelOf(editor, 'pay-code'), labelOf(editor, 'customer-signs')]
    expect(change(editor).reaching).toEqual([
      `Step 2 would change ${epc}, which a described change never does: a person changes it in its own fields.`,
      'Step 3 would change the account the QR-bill, the e-invoice and the payment codes share, which a described change never does: a person changes it in its own fields.',
      `Step 4 would change whom ${place} asks to sign, when the role “customer” is asked to sign or date, or how its places print, and when the role “owner” is asked to sign or date, or how its places print, which a described change never does: a person changes it in its own fields.`,
    ])
    expect(rows(editor).map(({ key }) => key)).toEqual(['s1'])
  })

  // A step refused for another reason is said under the rows with its
  // sentence, report-core's English in every editor language, and never
  // asked again (0095's decision 4); with no row to accept, nothing is
  // said of what a language would lack with the accepted rows applied.
  test('says under the rows each step refused for another reason, in report-core’s English, asking nothing again', async () => {
    const held = heldModel()
    const { editor } = editing(held.model, inFrench(), 'de-CH')
    await answered(editor, held, steps(step('updateComponent', 'nowhere', 'text', { style: 'small' }), step('putDataset', 'detail', {})))
    expect(change(editor).notes).toEqual([
      'Schritt 1 abgelehnt: no component is "nowhere"',
      expect.stringMatching(/^Schritt 2 abgelehnt: "putDataset" is not offered: /) as unknown as string,
    ])
    expect(change(editor).review).toBeNull()
    expect(change(editor).status).toBe(
      'Das Modell hat Schritte vorgeschlagen, und keiner davon lässt sich übernehmen: Jeder steht hier, mit dem Grund. Nichts wurde übernommen.',
    )
    expect(change(editor).ask.available).toBe(true)
    expect(held.turns).toHaveLength(1)
  })
})

describe('a turn a person carries', () => {
  // The relay carries a change's turn as it carries a translation's
  // (0087): drawn inside the change's part while its run waits, never
  // the translation's, and the answer pasted is read by the same run.
  test('shows the change’s turn in the change’s part, and the paste lands its review', async () => {
    const relay = createRelay<RequestKind>()
    const session = sessionOver(inFrench())
    const editor = createReportEditor(session, { model: { relay } })
    editor.dispatch({ type: 'setLanguage', locale: 'fr-CH' })
    editor.dispatch({ type: 'editChangeDescription', text: 'Make the spacer taller.' })
    const run = editor.askChange()
    await vi.waitFor(() => expect(change(editor).relay).not.toBeNull())
    expect(translation(editor).relay).toBeNull()
    expect(change(editor).relay?.request.value).toBe(relay.waiting()?.message)
    expect(editor.dispatch({ type: 'editRelayAnswer', text: steps(step('updateComponent', 'gap', 'spacer', { height: 24 })) })).toEqual({ ok: true })
    expect(editor.dispatch({ type: 'answerRelay' })).toEqual({ ok: true })
    expect(await run).toEqual({ ok: true })
    expect(rows(editor).map(({ summary }) => summary)).toEqual(['Change Spacer'])
    expect(change(editor).relay).toBeNull()
  })
})

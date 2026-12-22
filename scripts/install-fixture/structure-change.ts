/*
 * What both builders draw of a change a person describes in words (0095),
 * and of its turn where a person carries it through a relay (0087),
 * checked once, as structure.ts checks the rest of what
 * report-builder-core's README sets out: the editors a review is held in
 * and a run waits in, and what of them the markup a server renderer wrote
 * must hold. Apart from structure.ts, and from a model's translation, because
 * a described change's review changes for reasons of its own.
 */
import { BUILDER_SCENARIOS, CHANGE_REPORT_ID, createReportEditor, editorText, scenarioModel } from '@formancy/report-builder-core'
import type { EditorState, ReportEditor, ReportPart } from '@formancy/report-builder-core'
import { openReportSession } from '@formancy/report-core'
import { elementsIn, spokenText } from './markup.js'
import type { MarkupElement } from './markup.js'
import { relayProblems } from './structure-translation.js'

/** What a person describes: the scenario's model answers whatever it is asked. */
const DESCRIBED = 'Die Bemerkung kleiner setzen.'

/**
 * A described change held for review (0095): the shared scenario that ends
 * with a review held, its report written in French too, in a Swiss German
 * editor given that scenario's model -- every run of a model here is the
 * scenario's script, under Node, from the tarballs -- the change described
 * and asked for, the answer held, the spacer's step accepted, the note's
 * refused its toggle for the style it stands on, and the spacer's height
 * then edited by a person: the part at the foot of the properties, under a
 * model's translation, and above their form what the change never changes, the review's region
 * with a row a step, a refused toggle described by why, Accept all, Apply
 * unavailable, Review again, the notes under it, and Discard.
 */
export async function editorWithChange(): Promise<ReportEditor> {
  const scenario = BUILDER_SCENARIOS.find((candidate) => candidate.model !== undefined && candidate.report().id === CHANGE_REPORT_ID)
  const script = scenario === undefined ? undefined : scenarioModel(scenario)
  if (scenario === undefined || script === undefined) throw new Error('no shared scenario ends with a described change held')
  const opening = openReportSession(scenario.report())
  if (!opening.ok) throw new Error('the report the change is asked of did not open a session')
  const editor = createReportEditor(opening.session, { locale: 'de-CH', model: script.model })
  if (!editor.dispatch({ type: 'editChangeDescription', text: DESCRIBED }).ok) throw new Error('the change was not described')
  const asked = await editor.askChange()
  if (!asked.ok) throw new Error(`the model’s answer was not held for review: ${asked.message}`)
  const change = (): EditorState['change'] => editor.state().change
  const rows = change()?.review?.rows ?? []
  const spacer = rows.find((row) => row.select !== null && 'id' in row.select && row.select.id === 'gap')
  const standing = rows.find((row) => row.select !== null && 'id' in row.select && row.select.id === 'note')
  if (spacer === undefined || standing === undefined) throw new Error('the review holds no step of the spacer and none of the note')
  if (!editor.dispatch({ type: 'acceptChange', key: spacer.key, accepted: true }).ok) throw new Error('the spacer’s step was not accepted')
  if (editor.dispatch({ type: 'acceptChange', key: standing.key, accepted: true }).ok)
    throw new Error('the note’s step was accepted without the style it stands on')
  if (change()?.reaching.length === 0 || change()?.notes.length === 0)
    throw new Error('the review says nothing above or under its rows, so there is nothing of either to see drawn')
  // The spacer edited meanwhile, by a person: the review is stale, Apply unavailable and Review again drawn.
  if (!editor.dispatch({ type: 'select', id: 'gap' }).ok) throw new Error('the scenario report has no spacer to edit')
  const height = editor.state().properties.fields.find((field) => field.key === '/height')
  if (height === undefined || !editor.dispatch({ type: 'setProperty', key: height.key, value: '10' }).ok) throw new Error('the spacer’s height was not edited')
  if (change()?.review?.stale !== true || change()?.review?.reviewAgain == null)
    throw new Error('the review is not stale, so there is no Review again to see drawn')
  return editor
}

/**
 * A described change asked for and waiting on a person (0095, 0087): the
 * shared scenario that carries a turn by hand, in a Swiss German editor
 * whose model is that scenario's relay, with its chat, so that the
 * change's turn waits for good: the part with Ask unavailable, Stop, its
 * live region saying a model is being asked, and the turn inside it. The
 * run ends as the host disposes of the editor.
 */
export async function editorAskingChange(): Promise<ReportEditor> {
  const scenario = BUILDER_SCENARIOS.find((candidate) => candidate.model !== undefined && 'relay' in candidate.model)
  const script = scenario === undefined ? undefined : scenarioModel(scenario)
  if (scenario === undefined || script === undefined) throw new Error('no shared scenario has a relay to ask')
  const opening = openReportSession(scenario.report())
  if (!opening.ok) throw new Error('the report the change is asked of did not open a session')
  const editor = createReportEditor(opening.session, { locale: 'de-CH', model: script.model })
  if (!editor.dispatch({ type: 'editChangeDescription', text: DESCRIBED }).ok) throw new Error('the change was not described')
  // Never answered: the run waits until the editor is disposed, which ends it as disposed.
  void editor.askChange()
  // The run hands the relay its turn on its way, a few promises after Ask.
  for (let tick = 0; editor.state().change?.relay == null; tick += 1) {
    if (tick === 1000) throw new Error('the relay was handed no turn, so there is none to see drawn')
    await Promise.resolve()
  }
  if (editor.state().change?.busy !== true) throw new Error('the model is not being asked, so there is no Stop to see drawn')
  return editor
}

/**
 * Everything about a described change in `root` that is not as
 * report-builder-core's README says (0095): with a model and the
 * properties shown, one group named by the part's label, after the
 * properties' form and a model's translation; the box, named by its label;
 * Ask by its part, saying its label, unavailable where the state says; Stop
 * exactly while a run waits; the part's own live region, named by the
 * label, saying the status; above the form, exactly while an answer is
 * held (0104), what a proposal never changes, a list named by
 * the state, a sentence an item, before the review, and none where it
 * says nothing; the review, a region named by its heading, an ordered
 * list of the rows, each saying its step, its summary, its lines and its
 * warnings, its toggle named by the state, showing the word the state
 * gives, pressed as the row is accepted and described by the sentence a
 * refused toggle left on it, which is drawn exactly where the state holds
 * one; Accept all, Apply by its part and Review again exactly while the
 * state offers it, each unavailable where the state says; the notes after
 * the review, a list named by the state, an item a sentence; Discard
 * exactly while the state offers it; and the turn a person carries as a
 * translation's is (0087). Without a model, or with the properties hidden,
 * nothing of it.
 */
export function changeProblems(root: MarkupElement, state: EditorState, form: MarkupElement | undefined): string[] {
  const wrong: string[] = []
  const expect = (holds: boolean, what: string): void => {
    if (!holds) wrong.push(what)
  }
  const attribute = (element: MarkupElement | undefined, name: string): string | undefined => element?.attributes.get(name)
  const parts = (part: ReportPart, within: MarkupElement = root): MarkupElement[] =>
    elementsIn(within).filter((element) => attribute(element, 'data-report-part') === part)
  const tagged = (tag: string, within: MarkupElement): MarkupElement[] => elementsIn(within).filter((element) => element.tag === tag)
  const unavailable = (element: MarkupElement | undefined): boolean => attribute(element, 'aria-disabled') === 'true'
  /** The buttons in `within` saying `label`, a toggle aside. */
  const saying = (label: string, within: MarkupElement): MarkupElement[] =>
    tagged('button', within).filter((button) => attribute(button, 'aria-pressed') === undefined && spokenText(button) === label)
  /** Whether `label`'s buttons are one, unavailable as `button` says, where the state offers `button`, and none where it does not. */
  const offered = (button: { readonly label: string; readonly available: boolean } | null, label: string, within: MarkupElement): boolean => {
    const found = saying(label, within)
    return button === null ? found.length === 0 : found.length === 1 && unavailable(found[0]) === !button.available
  }
  /** The elements `element` holds directly, its text aside. */
  const childrenOf = (element: MarkupElement): MarkupElement[] => element.children.filter((child): child is MarkupElement => typeof child !== 'string')
  const t = editorText(state.locale)
  const change = state.hidden.includes('properties') ? null : state.change
  const drawn = parts('change')
  if (change === null) {
    expect(drawn.length === 0, 'a described change is drawn for an editor given no model, or beside hidden properties')
    return wrong
  }
  const [part] = drawn
  const everything = [root, ...elementsIn(root)]
  const before = (first: MarkupElement, second: MarkupElement | undefined): boolean =>
    second === undefined || everything.indexOf(first) < everything.indexOf(second)
  expect(
    drawn.length === 1 && attribute(part, 'role') === 'group' && attribute(part, 'aria-label') === change.label,
    `there is not one group named ${change.label}`,
  )
  if (part === undefined) return wrong
  const [translation] = parts('translation')
  // Asked with under the form, answered above it (0104): the answer drawn
  // exactly while one is held, and apart from the part.
  expect(
    form !== undefined && before(form, part) && (translation === undefined || before(translation, part)),
    'a described change is not asked for under the properties’ form and a model’s translation',
  )
  const answers = parts('change-answer')
  const [held] = answers
  expect(
    answers.length === (change.answered ? 1 : 0) && (held === undefined || (before(held, form) && !elementsIn(part).includes(held))),
    'the change’s answer is not drawn above the properties’ form exactly while one is held',
  )
  const answer = held ?? part
  const [box, ...moreBoxes] = parts('change-describe', part)
  const boxId = attribute(box, 'id')
  expect(
    moreBoxes.length === 0 &&
      box?.tag === 'textarea' &&
      boxId !== undefined &&
      tagged('label', part).some((label) => attribute(label, 'for') === boxId && spokenText(label) === change.description.label),
    `the description is not one box named ${change.description.label}`,
  )
  const asks = parts('change-ask', part)
  expect(
    asks.length === 1 && spokenText(asks[0] as MarkupElement) === change.ask.label && unavailable(asks[0]) === !change.ask.available,
    `Ask is not drawn as the state says, ${change.ask.label}`,
  )
  expect(saying(change.stop, part).length === (change.busy ? 1 : 0), 'Stop is not drawn exactly while a run waits')
  expect(offered(change.discard, t('change.discard'), answer), 'Discard is not drawn exactly as the state offers it')
  const statuses = parts('change-status', part)
  expect(
    statuses.length === 1 &&
      attribute(statuses[0], 'role') === 'status' &&
      attribute(statuses[0], 'aria-label') === change.label &&
      spokenText(statuses[0] as MarkupElement) === change.status,
    `the part's live region is not one status named ${change.label} saying ${change.status}`,
  )
  const reviews = parts('change-review', answer)
  const [drawnReview] = reviews
  /** Whether `list` is one list named `label`, an item a sentence of `sentences`, and none where there is no sentence. */
  const sentences = (lists: readonly MarkupElement[], label: string, said: readonly string[]): boolean => {
    if (said.length === 0) return lists.length === 0
    const items = lists[0] === undefined ? [] : childrenOf(lists[0]).filter((item) => item.tag === 'li')
    return (
      lists.length === 1 &&
      lists[0]?.tag === 'ul' &&
      attribute(lists[0], 'aria-label') === label &&
      items.length === said.length &&
      said.every((sentence, at) => spokenText(items[at] as MarkupElement) === sentence)
    )
  }
  const reaching = parts('change-reaching', answer)
  expect(
    sentences(reaching, change.reachingLabel, change.reaching) && (reaching[0] === undefined || drawnReview === undefined || before(reaching[0], drawnReview)),
    `what the change never changes is not a list named ${change.reachingLabel}, before the review, of the sentences the state says`,
  )
  const notes = parts('change-notes', answer)
  expect(
    sentences(notes, change.notesLabel, change.notes) && (notes[0] === undefined || drawnReview === undefined || before(drawnReview, notes[0])),
    `the notes are not a list named ${change.notesLabel}, after the review, of the sentences the state says`,
  )
  const { review } = change
  if (review === null) expect(reviews.length === 0, 'a review is drawn where the state holds none')
  else {
    expect(
      reviews.length === 1 && drawnReview?.tag === 'section' && attribute(drawnReview, 'aria-label') === review.heading,
      `the review is not one region named ${review.heading}`,
    )
    const within = drawnReview ?? answer
    const lists = childrenOf(within).filter((child) => child.tag === 'ol')
    const items = lists[0] === undefined ? [] : childrenOf(lists[0]).filter((item) => item.tag === 'li')
    expect(lists.length === 1 && items.length === review.rows.length, 'the review is not one ordered list with an item a row')
    const byId = (id: string): MarkupElement | undefined => everything.find((element) => attribute(element, 'id') === id)
    for (const [at, row] of review.rows.entries()) {
      const item = items[at]
      if (item === undefined) continue
      const said = spokenText(item)
      expect(
        [row.step, row.summary, ...row.changes.map((line) => line.text), ...row.warnings].every((sentence) => said.includes(sentence)),
        `${row.step} does not say its step, its summary, its lines and its warnings`,
      )
      const toggles = tagged('button', item).filter((button) => attribute(button, 'aria-pressed') !== undefined)
      const [toggle] = toggles
      expect(
        toggles.length === 1 &&
          attribute(toggle, 'aria-label') === row.toggle &&
          attribute(toggle, 'aria-pressed') === String(row.accepted) &&
          spokenText(toggle as MarkupElement) === review.accept,
        `${row.step} has not one toggle named ${row.toggle}, showing its word and pressed as the row is accepted`,
      )
      const refusals = parts('change-refused', item)
      const described = (attribute(toggle, 'aria-describedby') ?? '')
        .split(' ')
        .filter((id) => id !== '')
        .map((id) => (byId(id) === undefined ? '' : spokenText(byId(id) as MarkupElement)))
      expect(
        row.refused === null
          ? refusals.length === 0 && described.length === 0
          : refusals.length === 1 && spokenText(refusals[0] as MarkupElement) === row.refused && described.join('|') === row.refused,
        `${row.step}'s toggle is not described by the sentence its refusal left, drawn in the row, exactly where the state holds one`,
      )
    }
    expect(offered(review.acceptAll, review.acceptAll.label, within), `Accept all is not drawn as the state says, ${review.acceptAll.label}`)
    expect(offered(review.reviewAgain, t('change.reviewAgain'), within), 'Review again is not drawn exactly as the state offers it')
    const applies = parts('change-apply', within)
    expect(
      applies.length === 1 && spokenText(applies[0] as MarkupElement) === review.apply.label && unavailable(applies[0]) === !review.apply.available,
      `Apply is not drawn as the state says, ${review.apply.label}`,
    )
  }
  wrong.push(...relayProblems(part, change.relay, parts, tagged))
  return wrong
}

/*
 * What both builders draw of a model's translation (0086), and of a turn a
 * person carries through a relay (0087), checked once,
 * as structure.ts checks the rest of what report-builder-core's README
 * sets out: the editor a review is held in, and what of it the markup a
 * server renderer wrote must hold. Apart from structure.ts because a
 * model's review changes for reasons of its own.
 */
import { BUILDER_SCENARIOS, createReportEditor, editorText, scenarioModel, STAGE_REPORT_ID } from '@formancy/report-builder-core'
import type { EditorState, ReportEditor, ReportPart, TranslationRelay } from '@formancy/report-builder-core'
import { openReportSession } from '@formancy/report-core'
import { elementsIn, spokenText } from './markup.js'
import type { MarkupElement } from './markup.js'

/**
 * A model's translation held for review (0086): the shared scenarios'
 * report whose model writes an expression the compiler refuses, in a Swiss
 * German editor given that scenario's model, French chosen and asked for,
 * the answer held -- every run of a model here is the scenario's script,
 * under Node, from the tarballs -- its first row accepted, the note's word
 * written by a person and Apply refused for it: the part at the top of the
 * properties, Ask unavailable while the review is held, the part's live
 * region saying why, the review's region with a row a word, each toggle
 * named by both texts, Accept all, Apply, Review again, the notes under it
 * and Discard.
 */
export async function editorWithReview(): Promise<ReportEditor> {
  const scenario = BUILDER_SCENARIOS.find((candidate) => candidate.model !== undefined && candidate.report().id === STAGE_REPORT_ID)
  const script = scenario === undefined ? undefined : scenarioModel(scenario)
  if (scenario === undefined || script === undefined) throw new Error('no shared scenario has a model whose answer is refused in part')
  const opening = openReportSession(scenario.report())
  if (!opening.ok) throw new Error('the report the model translates did not open a session')
  const editor = createReportEditor(opening.session, { locale: 'de-CH', model: script.model })
  if (!editor.dispatch({ type: 'setLanguage', locale: 'fr-CH' }).ok) throw new Error('the editor did not show the French')
  const asked = await editor.askTranslation()
  if (!asked.ok) throw new Error(`the model’s answer was not held for review: ${asked.message}`)
  const [row] = editor.state().translation?.review?.rows ?? []
  if (row === undefined || !editor.dispatch({ type: 'acceptTranslation', key: row.key, accepted: true }).ok)
    throw new Error('the review holds no row to accept')
  if (editor.state().translation?.notes.length === 0) throw new Error('the review says nothing under its rows, so there are no notes to see drawn')
  // The note written meanwhile, by a person: Apply is refused for it, and Review again is drawn.
  if (!editor.dispatch({ type: 'select', id: 'note' }).ok) throw new Error('the scenario report has no note to write in French')
  const word = editor.state().properties.fields.find((field) => field.missing === true)
  if (word === undefined || !editor.dispatch({ type: 'setProperty', key: word.key, value: 'Remarque' }).ok) throw new Error('the note’s word was not written')
  if (editor.dispatch({ type: 'applyTranslation' }).ok || editor.state().translation?.review?.reviewAgain == null)
    throw new Error('Apply was not refused once the report moved, so there is no Review again to see drawn')
  return editor
}

/**
 * A model's translation asked for and waiting on a person (0086, 0087):
 * the shared scenario that carries a turn by hand, in a Swiss German
 * editor whose model is that scenario's relay, with its chat, so that its
 * first turn waits for good: the part with Ask unavailable, Stop, its live
 * region saying a model is being asked, and the turn -- the request box,
 * Copy, the chat's link, the answer box, Check this answer and its own live
 * region. The run ends as the host disposes of the editor.
 */
export async function editorAsking(): Promise<ReportEditor> {
  const scenario = BUILDER_SCENARIOS.find((candidate) => candidate.model !== undefined && 'relay' in candidate.model)
  const script = scenario === undefined ? undefined : scenarioModel(scenario)
  if (scenario === undefined || script === undefined) throw new Error('no shared scenario has a relay to ask')
  const opening = openReportSession(scenario.report())
  if (!opening.ok) throw new Error('the report the model translates did not open a session')
  const editor = createReportEditor(opening.session, { locale: 'de-CH', model: script.model })
  if (!editor.dispatch({ type: 'setLanguage', locale: 'fr-CH' }).ok) throw new Error('the editor did not show the French')
  // Never answered: the run waits until the editor is disposed, which ends it as disposed.
  void editor.askTranslation()
  // The run hands the relay its turn on its way, a few promises after Ask.
  for (let tick = 0; editor.state().translation?.relay == null; tick += 1) {
    if (tick === 1000) throw new Error('the relay was handed no turn, so there is none to see drawn')
    await Promise.resolve()
  }
  if (editor.state().translation?.busy !== true) throw new Error('the model is not being asked, so there is no Stop to see drawn')
  return editor
}

/**
 * Everything about a model's translation in `root` that is not as
 * report-builder-core's README says (0086): with a model and the
 * properties shown, one group named by the part's label, after the
 * properties' form; Ask by its part, saying its label, unavailable where
 * the state says; Stop exactly while a run waits; the part's own live
 * region, named by the label, saying the status; above the form, exactly
 * while an answer is held (0104), the review, a region
 * named by its heading, its columns' headers, a row header a source in
 * the report's own language, the text in the language edited, a toggle a
 * row named by both texts, showing the word the state gives and pressed as
 * the row is accepted, Accept all, Apply by its part and Review again
 * exactly while the state offers it, each unavailable where the state
 * says; the notes after the review, a list named by the state, an item a
 * sentence; and Discard exactly while the state offers it. While a turn
 * waits on a relay (0087), after the live region, one region named by the
 * turn's heading holding which turn it is and what to do, both of which
 * describe Copy, the request box read-only and named by its label, Copy
 * by its part saying its label, the chat's link opening in a new tab with
 * `noopener noreferrer` where the host names one, the answer box named by
 * its label, Check this answer unavailable as the state says, no Use it
 * anyway while the state offers none, and its own live region named by the
 * heading; and no such region while none waits. Without a model, or with
 * the properties hidden, nothing of it.
 */
export function translationProblems(root: MarkupElement, state: EditorState, form: MarkupElement | undefined): string[] {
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
  const t = editorText(state.locale)
  const translation = state.hidden.includes('properties') ? null : state.translation
  const drawn = parts('translation')
  if (translation === null) {
    expect(drawn.length === 0, 'a model’s translation is drawn for an editor given no model, or beside hidden properties')
    return wrong
  }
  const [part] = drawn
  const everything = [root, ...elementsIn(root)]
  expect(
    drawn.length === 1 && attribute(part, 'role') === 'group' && attribute(part, 'aria-label') === translation.label,
    `there is not one group named ${translation.label}`,
  )
  if (part === undefined) return wrong
  // Asked with under the form, answered above it (0104): the answer drawn
  // exactly while one is held, and apart from the part.
  expect(form !== undefined && everything.indexOf(form) < everything.indexOf(part), 'a model’s translation is not asked for under the properties’ form')
  const answers = parts('translation-answer')
  const [held] = answers
  expect(
    answers.length === (translation.answered ? 1 : 0) &&
      (held === undefined || (form !== undefined && everything.indexOf(held) < everything.indexOf(form) && !elementsIn(part).includes(held))),
    'the translation’s answer is not drawn above the properties’ form exactly while one is held',
  )
  const answer = held ?? part
  const asks = parts('translation-ask', part)
  expect(
    translation.ask === null
      ? asks.length === 0
      : asks.length === 1 && spokenText(asks[0] as MarkupElement) === translation.ask.label && unavailable(asks[0]) === !translation.ask.available,
    `Ask is not drawn as the state says, ${translation.ask?.label ?? 'none'}`,
  )
  expect(saying(translation.stop, part).length === (translation.busy ? 1 : 0), 'Stop is not drawn exactly while a run waits')
  expect(offered(translation.discard, t('translation.discard'), answer), 'Discard is not drawn exactly as the state offers it')
  const statuses = parts('translation-status', part)
  expect(
    statuses.length === 1 &&
      attribute(statuses[0], 'role') === 'status' &&
      attribute(statuses[0], 'aria-label') === translation.label &&
      spokenText(statuses[0] as MarkupElement) === translation.status,
    `the part's live region is not one status named ${translation.label} saying ${translation.status}`,
  )
  const reviews = parts('translation-review', answer)
  const { review } = translation
  if (review === null) expect(reviews.length === 0, 'a review is drawn where the state holds none')
  else {
    const [drawnReview] = reviews
    expect(
      reviews.length === 1 && drawnReview?.tag === 'section' && attribute(drawnReview, 'aria-label') === review.heading,
      `the review is not one region named ${review.heading}`,
    )
    const within = drawnReview ?? answer
    const columns = tagged('th', within).filter((header) => attribute(header, 'scope') === 'col')
    const sources = tagged('th', within).filter((header) => attribute(header, 'scope') === 'row')
    const toggles = tagged('button', within).filter((button) => attribute(button, 'aria-pressed') !== undefined)
    const own = state.languages.declared.find((language) => language.own)?.locale
    const texts = tagged('td', within).filter((cell) => attribute(cell, 'lang') !== undefined)
    expect(
      sources.every((source) => attribute(source, 'lang') === own) &&
        texts.length === review.rows.length &&
        review.rows.every((row, at) => attribute(texts[at], 'lang') === state.languages.edited && spokenText(texts[at] as MarkupElement) === row.text),
      `the review's sources are not marked ${String(own)} and its texts ${state.languages.edited}, the language each is written in`,
    )
    expect(offered(review.acceptAll, review.acceptAll.label, within), `Accept all is not drawn as the state says, ${review.acceptAll.label}`)
    expect(offered(review.reviewAgain, t('translation.reviewAgain'), within), 'Review again is not drawn exactly as the state offers it')
    expect(
      columns.map((header) => spokenText(header)).join('|') ===
        [review.columns.source, review.columns.where, review.columns.text, review.columns.accepted].join('|'),
      'the review’s columns are not headed as the state says',
    )
    expect(
      sources.length === review.rows.length && review.rows.every((row, at) => spokenText(sources[at] as MarkupElement) === row.source),
      'the review has not a row header per row, its source',
    )
    expect(
      toggles.length === review.rows.length &&
        review.rows.every((row, at) => {
          const toggle = toggles[at]
          return (
            attribute(toggle, 'aria-label') === row.toggle &&
            attribute(toggle, 'aria-pressed') === String(row.accepted) &&
            spokenText(toggle as MarkupElement) === review.accept
          )
        }),
      'the review has not a toggle per row, named by both texts, showing its word and pressed as the row is accepted',
    )
    const applies = parts('translation-apply', within)
    expect(
      applies.length === 1 && spokenText(applies[0] as MarkupElement) === review.apply.label && unavailable(applies[0]) === !review.apply.available,
      `Apply is not drawn as the state says, ${review.apply.label}`,
    )
  }
  wrong.push(...relayProblems(part, translation.relay, parts, tagged))
  const notes = parts('translation-notes', answer)
  const items = notes[0] === undefined ? [] : tagged('li', notes[0])
  const [drawnReview] = reviews
  expect(
    translation.notes.length === 0
      ? notes.length === 0
      : notes.length === 1 &&
          attribute(notes[0], 'aria-label') === translation.notesLabel &&
          (drawnReview === undefined || everything.indexOf(drawnReview) < everything.indexOf(notes[0] as MarkupElement)) &&
          items.length === translation.notes.length &&
          translation.notes.every((note, at) => spokenText(items[at] as MarkupElement) === note),
    `the notes are not a list named ${translation.notesLabel}, after the review, of the sentences the state says`,
  )
  return wrong
}

/**
 * Everything about a turn a person carries in the part `part` that is not
 * as report-builder-core's README says (0087), `relay` the state's turn:
 * the markup a server wrote, read for its names, its descriptions by id,
 * its link and its live region. A model's translation's part and a
 * described change's (0095) each draw their own run's turn.
 */
export function relayProblems(
  part: MarkupElement,
  relay: TranslationRelay | null,
  parts: (part: ReportPart, within?: MarkupElement) => MarkupElement[],
  tagged: (tag: string, within: MarkupElement) => MarkupElement[],
): string[] {
  const wrong: string[] = []
  const expect = (holds: boolean, what: string): void => {
    if (!holds) wrong.push(what)
  }
  const drawn = parts('relay', part)
  if (relay === null) {
    expect(drawn.length === 0, 'a turn to carry is drawn where no turn waits')
    return wrong
  }
  const [region] = drawn
  expect(
    drawn.length === 1 && region?.tag === 'section' && region.attributes.get('aria-label') === relay.heading,
    `the turn is not one region named ${relay.heading}`,
  )
  if (region === undefined) return wrong
  const everything = elementsIn(region)
  const byId = (id: string): MarkupElement | undefined => everything.find((element) => element.attributes.get('id') === id)
  const labelled = (box: MarkupElement | undefined, label: string): boolean => {
    const id = box?.attributes.get('id')
    return id !== undefined && tagged('label', region).some((each) => each.attributes.get('for') === id && spokenText(each) === label)
  }
  // HTML reads an attribute's name in any case, and React writes `readOnly` where Angular writes `readonly`.
  const readOnly = (box: MarkupElement | undefined): boolean =>
    box !== undefined && [...box.attributes.keys()].some((name) => name.toLowerCase() === 'readonly')
  const [request] = parts('relay-request', region)
  expect(
    request?.tag === 'textarea' && readOnly(request) && labelled(request, relay.request.label),
    `the request is not one read-only box named ${relay.request.label}`,
  )
  const [copy] = parts('relay-copy', region)
  const described = (copy?.attributes.get('aria-describedby') ?? '')
    .split(' ')
    .map((id) => (byId(id) === undefined ? '' : spokenText(byId(id) as MarkupElement)))
  expect(copy?.tag === 'button' && spokenText(copy) === relay.copy.label, `Copy is not drawn as the state says, ${relay.copy.label}`)
  expect(described.join('|') === [relay.attempt, relay.guide].join('|'), 'Copy is not described by which turn it is and what to do with it')
  const links = tagged('a', region)
  expect(
    relay.chat === null
      ? links.length === 0
      : links.length === 1 &&
          links[0]?.attributes.get('href') === relay.chat.href &&
          links[0].attributes.get('target') === '_blank' &&
          links[0].attributes.get('rel') === 'noopener noreferrer' &&
          spokenText(links[0]) === relay.chat.label,
    'the chat is not one link the state names, opened in a new tab with noopener noreferrer',
  )
  const [answer] = parts('relay-answer', region)
  expect(answer?.tag === 'textarea' && !readOnly(answer) && labelled(answer, relay.answer.label), `the answer is not one box named ${relay.answer.label}`)
  const buttons = tagged('button', region)
  const check = buttons.filter((button) => spokenText(button) === relay.check.label)
  expect(
    check.length === 1 && (check[0]?.attributes.get('aria-disabled') === 'true') === !relay.check.available,
    `Check this answer is not drawn as the state says, ${relay.check.label}`,
  )
  expect(buttons.length === 2 + (relay.copyAll === null ? 0 : 1) + (relay.anyway === null ? 0 : 1), 'the turn draws other buttons than the state offers')
  const statuses = parts('relay-status', region)
  expect(
    statuses.length === 1 &&
      statuses[0]?.attributes.get('role') === 'status' &&
      statuses[0].attributes.get('aria-label') === relay.heading &&
      spokenText(statuses[0]) === relay.status,
    `the turn's live region is not one status named ${relay.heading} saying ${relay.status}`,
  )
  expect(
    everything.some((element) => spokenText(element) === relay.leaves),
    'the turn does not say what leaves with it',
  )
  return wrong
}

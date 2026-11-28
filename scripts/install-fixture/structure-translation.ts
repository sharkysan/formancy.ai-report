/*
 * What both builders draw of a model's translation (0086), checked once,
 * as structure.ts checks the rest of what report-builder-core's README
 * sets out: the editor a review is held in, and what of it the markup a
 * server renderer wrote must hold. Apart from structure.ts because a
 * model's review changes for reasons of its own.
 */
import { BUILDER_SCENARIOS, createReportEditor, scenarioModel } from '@formancy/report-builder-core'
import type { EditorState, ReportEditor, ReportPart } from '@formancy/report-builder-core'
import { openReportSession } from '@formancy/report-core'
import { elementsIn, spokenText } from './markup.js'
import type { MarkupElement } from './markup.js'

/**
 * A model's translation held for review (0086): the shared scenarios'
 * report whose model writes an expression the compiler refuses, in a Swiss
 * German editor given that scenario's model, French chosen and asked for,
 * the answer held -- every run of a model here is the scenario's script,
 * under Node, from the tarballs -- and its first row accepted: the part at
 * the top of the properties, Ask unavailable while the review is held, the
 * part's live region, the review's region with a row a word, each toggle
 * named by both texts, Apply, and the notes under it.
 */
export async function editorWithReview(): Promise<ReportEditor> {
  const scenario = BUILDER_SCENARIOS.find((candidate) => candidate.model !== undefined && candidate.report().parameters.length > 0)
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
  return editor
}

/**
 * Everything about a model's translation in `root` that is not as
 * report-builder-core's README says (0086): with a model and the
 * properties shown, one group named by the part's label, before the
 * properties' form; Ask by its part, saying its label, unavailable where
 * the state says; the part's own live region, named by the label, saying
 * the status; the review, a region named by its heading, its columns'
 * headers, a row header a source, a toggle a row named by both texts,
 * showing the word the state gives and pressed as the row is accepted,
 * and Apply by its part, unavailable where the state says; and the notes,
 * an item a sentence. Without a model, or with the properties hidden,
 * nothing of it.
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
  expect(form !== undefined && everything.indexOf(part) < everything.indexOf(form), 'a model’s translation does not stand above the properties’ form')
  const asks = parts('translation-ask', part)
  expect(
    translation.ask === null
      ? asks.length === 0
      : asks.length === 1 && spokenText(asks[0] as MarkupElement) === translation.ask.label && unavailable(asks[0]) === !translation.ask.available,
    `Ask is not drawn as the state says, ${translation.ask?.label ?? 'none'}`,
  )
  const statuses = parts('translation-status', part)
  expect(
    statuses.length === 1 &&
      attribute(statuses[0], 'role') === 'status' &&
      attribute(statuses[0], 'aria-label') === translation.label &&
      spokenText(statuses[0] as MarkupElement) === translation.status,
    `the part's live region is not one status named ${translation.label} saying ${translation.status}`,
  )
  const reviews = parts('translation-review', part)
  const { review } = translation
  if (review === null) expect(reviews.length === 0, 'a review is drawn where the state holds none')
  else {
    const [drawnReview] = reviews
    expect(
      reviews.length === 1 && drawnReview?.tag === 'section' && attribute(drawnReview, 'aria-label') === review.heading,
      `the review is not one region named ${review.heading}`,
    )
    const within = drawnReview ?? part
    const columns = tagged('th', within).filter((header) => attribute(header, 'scope') === 'col')
    const sources = tagged('th', within).filter((header) => attribute(header, 'scope') === 'row')
    const toggles = tagged('button', within).filter((button) => attribute(button, 'aria-pressed') !== undefined)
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
  const notes = parts('translation-notes', part)
  const items = notes[0] === undefined ? [] : tagged('li', notes[0])
  expect(
    translation.notes.length === 0
      ? notes.length === 0
      : notes.length === 1 &&
          items.length === translation.notes.length &&
          translation.notes.every((note, at) => spokenText(items[at] as MarkupElement) === note),
    'the notes are not a list of the sentences the state says',
  )
  return wrong
}

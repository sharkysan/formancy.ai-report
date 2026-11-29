/**
 * A model's translation as the React builder draws it (0086): every name
 * it gives -- the part's group and its live region, the review's region,
 * each row's toggle and the word the toggle shows -- the catalogue's, in
 * each language the editor speaks, and none of the builder's own; and
 * nothing drawn for an editor given no model.
 *
 * The report and the model are the first scenario's that has one, so the
 * words are those both builders' scenarios review. Found by role and
 * accessible name, but for two reads of the DOM: the word a toggle shows,
 * which its name holds and Testing Library cannot tell apart from it, and
 * the form's first field, which has no name of its own to find it by.
 * Discard, and an undo that takes the review's language away, each send
 * the keyboard on rather than drop it on the page.
 */
import { BUILDER_SCENARIOS, editorText, EDITOR_LOCALES, scenarioModel, scenarioReport } from '@formancy/report-builder-core'
import type { BuilderScenario, EditorState, TranslationReview } from '@formancy/report-builder-core'
import { act, cleanup, fireEvent, screen, within } from '@testing-library/react'
import { afterEach, describe, expect, test } from 'vitest'
import { mount } from './test-support.js'

afterEach(cleanup)

const scenario = BUILDER_SCENARIOS.find((candidate) => candidate.model !== undefined) as BuilderScenario

/** A language's name as the editor says it, by Intl: no word of the catalogue's. */
const nameOf = (state: EditorState, tag: string): string => state.languages.declared.find(({ locale }) => locale === tag)?.name ?? tag

describe('a model’s translation, in React', () => {
  // A word the builder wrote itself is one the Swiss German and Swiss
  // French editors say in English, or not at all; the names are the
  // catalogue's, read here from the catalogue and not from the state the
  // builder draws, so a builder that drew the state's English would fail.
  for (const locale of EDITOR_LOCALES) {
    test(`${locale}: names the part, its review and each toggle in the catalogue’s words`, async () => {
      const t = editorText(locale)
      const { editor, user } = mount(scenario.report(), locale, undefined, undefined, scenarioModel(scenario))
      const language = nameOf(editor.state(), 'fr-CH')
      act(() => void editor.dispatch({ type: 'setLanguage', locale: 'fr-CH' }))
      const part = screen.getByRole('group', { name: t('translation.label') })
      expect(within(part).getByRole('status', { name: t('translation.label') }).textContent).toBe('')
      await user.click(within(part).getByRole('button', { name: t('translation.ask', { count: 4 }) }))
      const review = await screen.findByRole('region', { name: t('translation.heading', { language, count: 4 }) })
      const rows = (editor.state().translation?.review as TranslationReview).rows
      expect(rows.map((row) => row.source)).toEqual(['Site visit', 'Findings', 'Introduction', 'Note'])
      for (const row of rows) {
        const toggle = within(review).getByRole('button', { name: t('translation.acceptOne', { text: row.text, source: row.source }), pressed: false })
        expect(toggle.textContent).toBe(t('translation.acceptRow'))
      }
      expect(
        within(review)
          .getAllByRole('columnheader')
          .map((header) => header.textContent),
      ).toEqual([nameOf(editor.state(), 'en'), t('translation.where'), language, t('translation.accepted')])
      expect(within(part).getByRole('status', { name: t('translation.label') }).textContent).toBe(t('translation.status.ready', { count: 4 }))
    })
  }

  // A host that gives no model gets a builder that draws nothing of one:
  // an Ask that asks nobody is a promise the editor cannot keep.
  test('draws nothing of it for an editor given no model', () => {
    const t = editorText('en')
    const { editor } = mount(scenario.report())
    act(() => void editor.dispatch({ type: 'setLanguage', locale: 'fr-CH' }))
    expect(screen.queryByRole('group', { name: t('translation.label') })).toBeNull()
    expect(screen.queryByRole('button', { name: t('translation.ask', { count: 4 }) })).toBeNull()
  })

  // A toggle pressed says so, and Apply counts it: the state the builder
  // draws is the editor's, and the toggle's own state is never kept apart
  // from it.
  test('says a row accepted on its toggle, and counts it on Apply', async () => {
    const t = editorText('en')
    const { editor, user } = mount(scenario.report(), 'en', undefined, undefined, scenarioModel(scenario))
    act(() => void editor.dispatch({ type: 'setLanguage', locale: 'fr-CH' }))
    await user.click(screen.getByRole('button', { name: t('translation.ask', { count: 4 }) }))
    await screen.findByRole('region', { name: t('translation.heading', { language: nameOf(editor.state(), 'fr-CH'), count: 4 }) })
    const row = editor.state().translation?.review?.rows[0]
    if (row === undefined) throw new Error('no row is held for review')
    const name = t('translation.acceptOne', { text: row.text, source: row.source })
    await user.click(screen.getByRole('button', { name, pressed: false }))
    expect(screen.getByRole('button', { name, pressed: true })).toBe(document.activeElement)
    expect(screen.getByRole('button', { name: t('translation.apply', { count: 1 }) }).getAttribute('aria-disabled')).toBeNull()
  })

  // Safari, and Firefox on macOS, focus no button a pointer clicks: a
  // toggle that selected where its word stands on focus alone would show
  // a person who clicks it nothing of the place. A click with no focus
  // before it selects, and accepts.
  test('selects where a row’s word stands on a click that focuses nothing', async () => {
    const t = editorText('en')
    const { editor, user } = mount(scenario.report(), 'en', undefined, undefined, scenarioModel(scenario))
    act(() => void editor.dispatch({ type: 'setLanguage', locale: 'fr-CH' }))
    await user.click(screen.getByRole('button', { name: t('translation.ask', { count: 4 }) }))
    await screen.findByRole('region', { name: t('translation.heading', { language: nameOf(editor.state(), 'fr-CH'), count: 4 }) })
    const row = editor.state().translation?.review?.rows.find((candidate) => candidate.source === 'Introduction')
    if (row === undefined) throw new Error('no row of the introduction is held for review')
    const name = t('translation.acceptOne', { text: row.text, source: row.source })
    fireEvent.click(screen.getByRole('button', { name, pressed: false }))
    expect(screen.getByRole('treeitem', { name: 'Introduction', selected: true })).toBeTruthy()
    expect(screen.getByRole('button', { name, pressed: true })).toBeTruthy()
  })

  // Safari, and Firefox on macOS, take the focus from a field a person
  // clicks away from and give it to no button: the click's selection then
  // swapped the form under a field that had gone, and the properties' own
  // hand-off put the keyboard into the new form, away from the review the
  // person was working through. The toggle takes the focus itself as it is
  // clicked, so the keyboard stays on it.
  test('keeps the keyboard on a toggle clicked from a field, where the click focuses nothing', async () => {
    const t = editorText('en')
    const { editor, user } = mount(scenario.report(), 'en', undefined, undefined, scenarioModel(scenario))
    act(() => void editor.dispatch({ type: 'setLanguage', locale: 'fr-CH' }))
    await user.click(screen.getByRole('button', { name: t('translation.ask', { count: 4 }) }))
    await screen.findByRole('region', { name: t('translation.heading', { language: nameOf(editor.state(), 'fr-CH'), count: 4 }) })
    const row = editor.state().translation?.review?.rows.find((candidate) => candidate.source === 'Introduction')
    if (row === undefined) throw new Error('no row of the introduction is held for review')
    const title = screen.getByRole('textbox', { name: t('field.title') })
    act(() => title.focus())
    act(() => title.blur())
    const toggle = screen.getByRole('button', { name: t('translation.acceptOne', { text: row.text, source: row.source }) })
    fireEvent.click(toggle)
    expect(screen.getByRole('treeitem', { name: 'Introduction', selected: true })).toBeTruthy()
    expect(document.activeElement).toBe(toggle)
  })

  // Discard takes its own button away with the review: the keyboard,
  // dropped on the page, would leave the person nowhere; it goes to Ask,
  // which the language still offers, and nothing reached the report.
  test('forgets the review on Discard, the keyboard on Ask', async () => {
    const t = editorText('en')
    const { editor, user, session } = mount(scenario.report(), 'en', undefined, undefined, scenarioModel(scenario))
    act(() => void editor.dispatch({ type: 'setLanguage', locale: 'fr-CH' }))
    await user.click(screen.getByRole('button', { name: t('translation.ask', { count: 4 }) }))
    const heading = t('translation.heading', { language: nameOf(editor.state(), 'fr-CH'), count: 4 })
    await screen.findByRole('region', { name: heading })
    await user.click(screen.getByRole('button', { name: t('translation.discard') }))
    expect(screen.queryByRole('region', { name: heading })).toBeNull()
    expect(document.activeElement).toBe(screen.getByRole('button', { name: t('translation.ask', { count: 4 }) }))
    expect(session.revision()).toBe(0)
  })

  // An undo that takes the language away takes its review with it, the
  // toggle the keyboard stood on among it, and the report is back in its
  // own language, where there is no Ask, no Apply and no switch: the
  // keyboard goes to the first field, never the page, and the part says
  // what became of the review.
  test('sends the keyboard to the first field when an undo takes the language and its review', async () => {
    const t = editorText('en')
    const { editor, user } = mount(scenarioReport(), 'en', undefined, undefined, scenarioModel(scenario))
    act(() => void editor.dispatch({ type: 'setProperty', key: '/translations/-', value: 'fr-CH' }))
    act(() => void editor.dispatch({ type: 'setLanguage', locale: 'fr-CH' }))
    const language = nameOf(editor.state(), 'fr-CH')
    await user.click(screen.getByRole('button', { name: t('translation.ask', { count: 4 }) }))
    await screen.findByRole('region', { name: t('translation.heading', { language, count: 4 }) })
    const row = editor.state().translation?.review?.rows[0]
    if (row === undefined) throw new Error('no row is held for review')
    act(() => screen.getByRole('button', { name: t('translation.acceptOne', { text: row.text, source: row.source }) }).focus())
    await user.keyboard('{Control>}z{/Control}')
    expect(screen.queryByRole('combobox', { name: t('language.label') })).toBeNull()
    expect(screen.getByRole('status', { name: t('translation.label') }).textContent).toBe(t('translation.status.removed', { language }))
    const form = screen.getByRole('form', { name: editor.state().properties.heading })
    expect(document.activeElement).toBe(form.querySelector('input, select, textarea'))
  })
})

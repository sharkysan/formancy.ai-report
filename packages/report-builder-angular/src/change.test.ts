/**
 * A change a person describes in words as the Angular builder draws it
 * (0095): every name it gives -- the part's group and its live region, the
 * box, the review's region, what never changes and the notes, each row's
 * toggle and the word the toggle shows -- the catalogue's, in each
 * language the editor speaks, and none of the builder's own; each row's
 * step, summary, lines and warnings drawn in it; the part above the
 * translation's and the form, what never changes before the rows and the
 * notes after them; the turn of a relay drawn in it; a toggle's
 * focus selecting the row's subject only where it has one; and nothing
 * drawn for an editor given no model, nor by the part a host places over
 * one. The React builder's change.test.tsx holds the same.
 *
 * The report and the model are those of the shared scenario that ends
 * with a review held, so the words are those both builders' scenarios
 * review. Found by role and accessible name, but for four reads of the
 * DOM: the word a toggle shows, which its name holds and Testing Library
 * cannot tell apart from it; a row's own lines, which are no element a
 * role names apart from the row; the order the parts stand in, which the
 * accessibility tree does not say; and, where the part draws nothing, the
 * element it stands on, which then has no role to find it by.
 */
import { ChangeDetectionStrategy, Component, input, provideZonelessChangeDetection } from '@angular/core'
import { TestBed } from '@angular/core/testing'
import { BUILDER_SCENARIOS, CHANGE_REPORT_ID, createReportEditor, editorText, EDITOR_LOCALES, scenarioModel } from '@formancy/report-builder-core'
import type { BuilderScenario, ChangeReview, EditorLocale, ReportEditor } from '@formancy/report-builder-core'
import { fireEvent, render, screen, within } from '@testing-library/angular'
import { afterEach, describe, expect, test, vi } from 'vitest'
import { ReportChange, ReportChangeAnswer } from './change'
import { ReportEditorRoot } from './root'
import { mountBuilder } from './test-mount'
import type { Mounted } from './test-mount'
import { sessionOver } from './test-support'
import { click, fill } from './test-user'

afterEach(() => {
  TestBed.resetTestingModule()
})

const scenario = BUILDER_SCENARIOS.find((candidate) => candidate.model !== undefined && candidate.report().id === CHANGE_REPORT_ID) as BuilderScenario

/** A shared scenario whose model is a relay: its script hands the editor a relay of its own. */
const relayed = BUILDER_SCENARIOS.find((candidate) => candidate.model !== undefined && 'relay' in candidate.model) as BuilderScenario

/** What the scenario describes, as a person types it. */
const DESCRIBED = 'Set the note smaller.'

/** The scenario's report in a builder whose editor speaks `locale`, given `of`'s model, or none. */
async function mounted(locale: EditorLocale, of: BuilderScenario | undefined): Promise<Mounted> {
  const script = of === undefined ? undefined : scenarioModel(of)
  return mountBuilder(createReportEditor(sessionOver(scenario.report()), { locale, ...(script === undefined ? {} : { model: script.model }) }))
}

/** The builder given the scenario's model, the change described and asked for, its review drawn. */
async function reviewing(locale: EditorLocale = 'en') {
  const t = editorText(locale)
  const builder = await mounted(locale, scenario)
  fill(screen.getByRole('textbox', { name: t('change.describe') }), DESCRIBED)
  await builder.settle()
  click(screen.getByRole('button', { name: t('change.ask') }))
  const region = await screen.findByRole('region', { name: t('change.heading', { count: 3 }) })
  await builder.settle()
  return { ...builder, t, region, review: builder.editor.state().change?.review as ChangeReview }
}

/** A host's own arrangement: the editor's root, and the change's part alone in it. */
@Component({
  selector: 'test-change-host',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ReportEditorRoot, ReportChange, ReportChangeAnswer],
  template: '<div [reportEditor]="editor()"><div reportChangeAnswer></div><div reportChange></div></div>',
})
class ChangeHost {
  readonly editor = input.required<ReportEditor>()
}

describe('a described change, in Angular', () => {
  // A word the builder wrote itself is one the Swiss German and Swiss
  // French editors say in English, or not at all; the names are the
  // catalogue's, read here from the catalogue and not from the state the
  // builder draws, so a builder that drew the state's English would fail.
  for (const locale of EDITOR_LOCALES) {
    test(`${locale}: names the part, its box, its lists, its review and each toggle in the catalogue’s words`, async () => {
      const { t, region, review } = await reviewing(locale)
      const part = screen.getByRole('group', { name: t('change.label') })
      expect(within(part).getByRole('status', { name: t('change.label') }).textContent).toBe(t('change.status.ready', { count: 3 }))
      expect(within(part).getByRole('textbox', { name: t('change.describe') })).toBeTruthy()
      expect(screen.getByRole('list', { name: t('change.reachingLabel') })).toBeTruthy()
      expect(screen.getByRole('list', { name: t('change.notes') })).toBeTruthy()
      for (const [at, row] of review.rows.entries()) {
        const toggle = within(region).getByRole('button', {
          name: t('change.acceptOne', { step: t('change.step', { n: at + 1 }), summary: row.summary }),
          pressed: false,
        })
        expect(toggle.textContent).toBe(t('change.acceptRow'))
      }
    })
  }

  // A row says what its step does: its step's name, which every other
  // sentence names it by, its summary, each property before and after,
  // and the warnings it gives. A row drawn as its toggle alone would ask
  // a person to accept what they cannot read.
  test('draws each row’s step, summary, lines and warnings in the row', async () => {
    const { region, review } = await reviewing()
    const items = within(region)
      .getAllByRole('listitem')
      .filter((item) => item.parentElement?.parentElement === region)
    expect(items).toHaveLength(review.rows.length)
    for (const [at, row] of review.rows.entries()) {
      const text = items[at]?.textContent ?? ''
      for (const said of [row.step, row.summary, ...row.changes.map((line) => line.text), ...row.warnings]) expect(text).toContain(said)
    }
    expect(review.rows.some((row) => row.changes.length > 0) && review.rows.some((row) => row.warnings.length > 0)).toBe(true)
  })

  // What a change never changes is said before the rows, so that a person
  // reads it before accepting any, and the notes after them, as the
  // translation's are; the order is the DOM's, which no role says.
  test('says what never changes before the rows, and the notes after them', async () => {
    const { t, region } = await reviewing()
    const reaching = screen.getByRole('list', { name: t('change.reachingLabel') })
    const notes = screen.getByRole('list', { name: t('change.notes') })
    expect(reaching.compareDocumentPosition(region) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
    expect(region.compareDocumentPosition(notes) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
  })

  // The answer stands above the form, so that a row's focus, which changes
  // what is selected and so the form, moves nothing above the row and no
  // toggle away from the pointer pressing it; what it was asked with, under
  // the form, after the translation's, so that the fields come first
  // (0104). The order is the DOM's, which no role says.
  test('has its answer above the properties’ form, and its box under it', async () => {
    const { t, editor, region } = await reviewing()
    const part = screen.getByRole('group', { name: t('change.label') })
    const translation = screen.getByRole('group', { name: t('translation.label') })
    const form = screen.getByRole('form', { name: editor.state().properties.heading })
    expect(region.compareDocumentPosition(form) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
    expect(form.compareDocumentPosition(translation) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
    expect(translation.compareDocumentPosition(part) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
    expect(part.contains(region)).toBe(false)
  })

  // Whoever types the next change while the answer is on its way keeps the
  // box: an answer that took the keyboard would have the next words press
  // the review's buttons.
  test('leaves the keyboard in the box where a person types as the answer arrives', async () => {
    const t = editorText('en')
    const { settle } = await mounted('en', scenario)
    const box = screen.getByRole('textbox', { name: t('change.describe') })
    fill(box, DESCRIBED)
    await settle()
    click(screen.getByRole('button', { name: t('change.ask') }))
    box.focus()
    await screen.findByRole('region', { name: t('change.heading', { count: 3 }) })
    await settle()
    expect(document.activeElement).toBe(box)
  })

  // Safari, and Firefox on macOS, focus no button a pointer clicks: a
  // toggle that selected its subject on focus alone would show a person
  // who clicks it nothing of it. A click with no focus before it selects,
  // accepts, and keeps the keyboard on the toggle; a row whose subject the
  // report does not hold yet selects nothing.
  test('selects a row’s subject on a click that focuses nothing, and nothing for a row with none', async () => {
    const { t, editor, review, settle } = await reviewing()
    const spacer = review.rows.find((row) => row.select !== null && 'id' in row.select && row.select.id === 'gap')
    const style = review.rows.find((row) => row.select === null)
    if (spacer === undefined || style === undefined) throw new Error('the review holds no row of the spacer and none without a subject')
    fireEvent.click(screen.getByRole('button', { name: spacer.toggle, pressed: false }))
    await settle()
    expect(screen.getByRole('treeitem', { name: t('kind.spacer'), selected: true })).toBeTruthy()
    expect(screen.getByRole('button', { name: spacer.toggle, pressed: true })).toBe(document.activeElement)
    screen.getByRole('button', { name: style.toggle }).focus()
    await settle()
    expect(editor.state().selection).toEqual({ id: 'gap' })
  })

  // The box shows what the editor holds, typed into as it is written: Ask
  // asks once there are words, and is unavailable, and still there, while
  // the box is blank.
  test('holds what is typed into the box in the editor, Ask unavailable while it is blank', async () => {
    const t = editorText('en')
    const { editor, settle } = await mounted('en', scenario)
    expect(screen.getByRole('button', { name: t('change.ask') }).getAttribute('aria-disabled')).toBe('true')
    fill(screen.getByRole('textbox', { name: t('change.describe') }), 'Taller')
    await settle()
    expect(editor.state().change?.description.value).toBe('Taller')
    expect(screen.getByRole('button', { name: t('change.ask') }).getAttribute('aria-disabled')).toBeNull()
  })

  // A relay's turn for a change is the change's, drawn inside its part,
  // never the translation's, so that what a person carries stands by the
  // words they wrote.
  test('draws a change’s turn inside its part', async () => {
    const t = editorText('en')
    const { editor, settle } = await mounted('en', relayed)
    fill(screen.getByRole('textbox', { name: t('change.describe') }), DESCRIBED)
    await settle()
    click(screen.getByRole('button', { name: t('change.ask') }))
    await vi.waitFor(() => expect(editor.state().change?.relay).not.toBeNull())
    await settle()
    const turn = screen.getByRole('region', { name: t('relay.title') })
    expect(within(screen.getByRole('group', { name: t('change.label') })).getByRole('region', { name: t('relay.title') })).toBe(turn)
    expect(within(screen.getByRole('group', { name: t('translation.label') })).queryByRole('region', { name: t('relay.title') })).toBeNull()
  })

  // A host that gives no model gets a builder that draws nothing of one:
  // a box that asks nobody is a promise the editor cannot keep.
  test('draws nothing of it for an editor given no model', async () => {
    const t = editorText('en')
    await mounted('en', undefined)
    expect(screen.queryByRole('group', { name: t('change.label') })).toBeNull()
    expect(screen.queryByRole('textbox', { name: t('change.describe') })).toBeNull()
  })

  // A host that arranges the parts itself places ReportChange over its
  // editor whether or not it gave the editor a model: over one given none,
  // the part draws nothing, not even its group, rather than a named group
  // with nothing in it or a part that throws on a state it does not have.
  test('draws nothing, placed by a host over an editor given no model', async () => {
    const view = await render(ChangeHost, {
      componentInputs: { editor: createReportEditor(sessionOver(scenario.report())) },
      providers: [provideZonelessChangeDetection()],
    })
    await view.fixture.whenStable()
    const answer = (view.fixture.nativeElement as HTMLElement).querySelector('[reportChangeAnswer]')
    expect(answer?.hasAttribute('data-report-part')).toBe(false)
    expect(answer?.childElementCount).toBe(0)
    const part = (view.fixture.nativeElement as HTMLElement).querySelector('[reportChange]')
    expect(part?.hasAttribute('role')).toBe(false)
    expect(part?.hasAttribute('data-report-part')).toBe(false)
    expect(part?.childElementCount).toBe(0)
    expect(screen.queryAllByRole('group')).toEqual([])
  })
})

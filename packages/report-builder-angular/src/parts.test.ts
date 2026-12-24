/**
 * The hooks report-builder-core's stylesheet dresses the editor by: one
 * `data-report-part` per piece, the `data-*` states on them, and the
 * workbench's shell classes. Both builders render the same ones, from the
 * same lists, so one stylesheet dresses both identically (parts.ts).
 *
 * This reads the rendered hooks as a stylesheet does -- every element that
 * has one -- rather than finding an element to act on, which is done by
 * role and accessible name everywhere else.
 */
import { TestBed } from '@angular/core/testing'
import {
  BUILDER_SCENARIOS,
  CHANGE_REPORT_ID,
  createReportEditor,
  EDITOR_PANELS,
  editorText,
  FIX_REPORT_ID,
  REPORT_ATTRIBUTES,
  REPORT_PARTS,
  scenarioModel,
  scenarioReport,
  STAGE_REPORT_ID,
  WORKBENCH_CLASSES,
} from '@formancy/report-builder-core'
import type { SampleCustomer } from '@formancy/report-builder-core'
import { emptyReport } from '@formancy/report-spec'
import type { Component, ReportDefinition } from '@formancy/report-spec'
import { screen, within } from '@testing-library/angular'
import { computeAccessibleDescription } from 'dom-accessibility-api'
import { afterEach, describe, expect, test, vi } from 'vitest'
import { mountBuilder, mountWithHostView } from './test-mount'
import { sessionOver } from './test-support'
import { choose, click, fill } from './test-user'

afterEach(() => {
  TestBed.resetTestingModule()
})

/**
 * The scenario report with what the rarer hooks need: a condition on a
 * parameter nobody declared (a diagnostic, and its badge), a rectangle
 * wider than the column it stands in (an overflow), and a payment part (its
 * band), the one a scenario's report has, and a field of its data.
 */
function everythingReport(): ReportDefinition {
  const report = scenarioReport()
  const paymentPart = BUILDER_SCENARIOS.map((scenario) => scenario.report().paymentPart).find((bill) => bill !== undefined)
  if (paymentPart === undefined) throw new Error('no scenario has a report with a payment part')
  const body = report.regions.body.map((component) => (component.id === 'intro' ? { ...component, visibleWhen: { cel: 'params.missing' } } : component))
  return {
    ...report,
    paymentPart,
    datasets: { header: { id: 'visit', fields: [{ id: 'site', type: 'string', label: 'Site', nullable: false }] } },
    regions: {
      ...report.regions,
      body: [
        ...body,
        {
          id: 'side',
          kind: 'columns',
          columns: [
            { width: 100, components: [{ id: 'wide', kind: 'rectangle', width: 150, height: 20 }] },
            { width: 'fill', components: [] },
          ],
        },
      ],
    },
  }
}

/** The builder showing every hook at once: a refused field, a move being placed by keyboard, a place pointed at, a problem. */
async function everything(): Promise<HTMLElement> {
  const mounted = await mountBuilder(createReportEditor(sessionOver(everythingReport())))
  click(screen.getByRole('treeitem', { name: 'Spacer' }))
  await mounted.settle()
  fill(screen.getByRole('spinbutton', { name: 'Height (mm)' }), '400')
  await mounted.settle()
  click(screen.getByRole('button', { name: 'Move to…' }))
  await mounted.settle()
  within(screen.getByRole('dialog', { name: 'Move Spacer: choose a place' }))
    .getAllByRole('button')[0]
    ?.focus()
  await mounted.settle()
  return mounted.fixture.nativeElement as HTMLElement
}

/** The hooks of the builder over a report with nothing in it: the sentence beside an empty outline, which a report with rows never shows. */
async function emptyHooks(): Promise<Set<string | null>> {
  TestBed.resetTestingModule()
  const mounted = await mountBuilder(createReportEditor(sessionOver(emptyReport('blank', 'Blank', 'en'))))
  const root = mounted.fixture.nativeElement as HTMLElement
  return new Set([...root.querySelectorAll('[data-report-part]')].map((element) => element.getAttribute('data-report-part')))
}

/**
 * The hooks of the builder with the host's view in the design view's place:
 * the one part no other state draws, as the design view's are the parts it
 * does not.
 */
async function hostHooks(): Promise<Set<string | null>> {
  TestBed.resetTestingModule()
  const editor = createReportEditor(sessionOver(scenarioReport()), { hostView: { name: 'Preview', shown: true } })
  const mounted = await mountWithHostView(editor, 'Download PDF')
  const root = mounted.fixture.nativeElement as HTMLElement
  return new Set([...root.querySelectorAll('[data-report-part]')].map((element) => element.getAttribute('data-report-part')))
}

/**
 * The hooks, and the states, of the builder over a report written in a
 * second language with none of its words yet, showing that language with
 * a text selected (0063): the switch in the bar, the boxes marked missing,
 * and the text's field marked, with its note.
 */
async function languageHooks(): Promise<{ readonly parts: Set<string | null>; readonly states: Set<string> }> {
  TestBed.resetTestingModule()
  const report: ReportDefinition = { ...scenarioReport(), translations: [{ locale: 'fr-CH', words: [], expressions: [] }] }
  const mounted = await mountBuilder(createReportEditor(sessionOver(report)))
  choose(screen.getByRole('combobox', { name: 'Edited language' }), 'French (Switzerland), words missing: 4')
  await mounted.settle()
  click(screen.getByRole('treeitem', { name: 'Introduction' }))
  await mounted.settle()
  const root = mounted.fixture.nativeElement as HTMLElement
  // The field and the box of the word not written yet, each marked: the stylesheet dresses both (0063).
  expect(root.querySelector('[data-report-part="property"][data-missing="true"] textarea')).not.toBeNull()
  expect(root.querySelector('[data-report-part="box"][data-missing="true"]')).not.toBeNull()
  const elements = [root, ...root.querySelectorAll('*')]
  return {
    parts: new Set(elements.filter((element) => element.hasAttribute('data-report-part')).map((element) => element.getAttribute('data-report-part'))),
    states: new Set(elements.flatMap((element) => element.getAttributeNames().filter((name) => name.startsWith('data-')))),
  }
}

/**
 * The hooks of the builder given a model (0086), French chosen and the
 * answer held of the scenario whose model writes an expression the
 * compiler refuses: the part, its Ask, its live region, the review with
 * its Apply, and the notes under it, which only a model's translation
 * draws.
 */
async function translationHooks(): Promise<Set<string | null>> {
  TestBed.resetTestingModule()
  const scenario = BUILDER_SCENARIOS.find((candidate) => candidate.model !== undefined && candidate.report().id === STAGE_REPORT_ID)
  const script = scenario === undefined ? undefined : scenarioModel(scenario)
  if (scenario === undefined || script === undefined) throw new Error('no scenario has a model whose answer is refused in part')
  const mounted = await mountBuilder(createReportEditor(sessionOver(scenario.report()), { model: script.model }))
  mounted.editor.dispatch({ type: 'setLanguage', locale: 'fr-CH' })
  expect(await mounted.editor.askTranslation()).toEqual({ ok: true })
  await mounted.settle()
  const root = mounted.fixture.nativeElement as HTMLElement
  return new Set([...root.querySelectorAll('[data-report-part]')].map((element) => element.getAttribute('data-report-part')))
}

/**
 * The hooks of the builder whose model is a relay (0087), French asked for
 * and its turn waiting: the turn's region, its request box, Copy, its
 * answer box and its live region, which only a turn a person carries draws.
 */
async function relayHooks(): Promise<Set<string | null>> {
  TestBed.resetTestingModule()
  const scenario = BUILDER_SCENARIOS.find((candidate) => candidate.model !== undefined && 'relay' in candidate.model)
  const script = scenario === undefined ? undefined : scenarioModel(scenario)
  if (scenario === undefined || script === undefined) throw new Error('no scenario has a relay for its model')
  const mounted = await mountBuilder(createReportEditor(sessionOver(scenario.report()), { model: script.model }))
  mounted.editor.dispatch({ type: 'setLanguage', locale: 'fr-CH' })
  void mounted.editor.askTranslation()
  await vi.waitFor(() => expect(mounted.editor.state().translation?.relay).not.toBeNull())
  await mounted.settle()
  const root = mounted.fixture.nativeElement as HTMLElement
  return new Set([...root.querySelectorAll('[data-report-part]')].map((element) => element.getAttribute('data-report-part')))
}

/**
 * The hooks of the builder given a model (0095), a change described and
 * the answer held of the scenario that ends with a review held: what a
 * proposal never changes, the review with its Apply, a toggle refused and
 * why, and the notes under it, which only a change's review draws.
 */
async function changeHooks(): Promise<Set<string | null>> {
  TestBed.resetTestingModule()
  const scenario = BUILDER_SCENARIOS.find((candidate) => candidate.model !== undefined && candidate.report().id === CHANGE_REPORT_ID)
  const script = scenario === undefined ? undefined : scenarioModel(scenario)
  if (scenario === undefined || script === undefined) throw new Error('no scenario holds a change’s review as it ends')
  const mounted = await mountBuilder(createReportEditor(sessionOver(scenario.report()), { model: script.model }))
  mounted.editor.dispatch({ type: 'editChangeDescription', text: 'Set the note smaller.' })
  expect(await mounted.editor.askChange()).toEqual({ ok: true })
  // The note's step before the style it stands on: refused, and why drawn in its row.
  expect(mounted.editor.dispatch({ type: 'acceptChange', key: 's2', accepted: true })).toMatchObject({ ok: false, code: 'refused' })
  await mounted.settle()
  const root = mounted.fixture.nativeElement as HTMLElement
  return new Set([...root.querySelectorAll('[data-report-part]')].map((element) => element.getAttribute('data-report-part')))
}

/**
 * The hooks of the builder given a model, over the report of the shared
 * scenario that carries a fix's turn by hand, its introduction's condition
 * broken: a problem's Fix, which only an editor given a model draws beside
 * a problem a model may be asked to fix (0097).
 */
async function fixHooks(): Promise<Set<string | null>> {
  TestBed.resetTestingModule()
  const scenario = BUILDER_SCENARIOS.find((candidate) => candidate.model !== undefined && 'relay' in candidate.model && candidate.report().id === FIX_REPORT_ID)
  const script = scenario === undefined ? undefined : scenarioModel(scenario)
  if (scenario === undefined || script === undefined) throw new Error('no scenario has a problem to fix through a relay')
  const mounted = await mountBuilder(createReportEditor(sessionOver(scenario.report()), { model: script.model }))
  await mounted.settle()
  const root = mounted.fixture.nativeElement as HTMLElement
  return new Set([...root.querySelectorAll('[data-report-part]')].map((element) => element.getAttribute('data-report-part')))
}

const SITE = { kind: 'field', field: { dataset: 'header', field: 'site' } } as const

/** A host's sample customers: one who reads the text whole and one who lacks a value, whose line has a note (0119). */
const SAMPLES: readonly SampleCustomer[] = [
  {
    name: 'Ada',
    read: () => ({ ok: true, texts: new Map([['visit', { kind: 'printed', text: 'Visit to Bern', missing: [] }]]), values: [{ run: SITE, text: 'Visit to' }] }),
  },
  { name: 'Bo', read: () => ({ ok: true, texts: new Map([['visit', { kind: 'gap', text: 'Visit to ', missing: ['Site'] }]]) }) },
]

/**
 * The hooks, and the states, of the builder while the page is edited on
 * itself (0108), and the insert menu open (0109): a text's words open where they stand, data after them,
 * and then a rectangle's edge drawn to another width.
 */
async function onPageHooks(): Promise<{ readonly parts: Set<string | null>; readonly states: Set<string> }> {
  TestBed.resetTestingModule()
  const report = everythingReport()
  const visit: Component = {
    id: 'visit',
    kind: 'text',
    content: [
      { kind: 'text', text: 'Visit to ' },
      { kind: 'field', field: { dataset: 'header', field: 'site' } },
    ],
  }
  const mounted = await mountBuilder(
    createReportEditor(
      sessionOver({
        ...report,
        translations: [{ locale: 'fr-CH', words: [], expressions: [] }],
        regions: { ...report.regions, body: [...report.regions.body, visit] },
      }),
      { samples: SAMPLES },
    ),
  )
  const root = mounted.fixture.nativeElement as HTMLElement
  const parts = new Set<string | null>()
  const states = new Set<string>()
  const gather = async (): Promise<void> => {
    await mounted.settle()
    for (const element of root.querySelectorAll('*')) {
      if (element.hasAttribute('data-report-part')) parts.add(element.getAttribute('data-report-part'))
      for (const name of element.getAttributeNames()) if (name.startsWith('data-')) states.add(name)
    }
  }
  // The insert menu, which closes as something is selected (0109).
  mounted.editor.dispatch({ type: 'openInsert' })
  await gather()
  expect(mounted.editor.dispatch({ type: 'write', id: 'visit' })).toEqual({ ok: true })
  await gather()
  // The menu of the values its words may hold (0118), and, in another language, what prints data between them.
  click(within(screen.getByRole('group', { name: /^Write in/ })).getByRole('button', { name: /^Insert a value/ }))
  await gather()
  mounted.editor.dispatch({ type: 'setLanguage', locale: 'fr-CH' })
  expect(mounted.editor.dispatch({ type: 'write', id: 'visit' })).toEqual({ ok: true })
  await gather()
  mounted.editor.dispatch({ type: 'setLanguage', locale: report.locale })
  mounted.editor.dispatch({ type: 'select', id: 'wide' })
  expect(mounted.editor.dispatch({ type: 'resize', edge: mounted.editor.state().canvas.edges[0]?.key ?? '', by: 40 })).toEqual({ ok: true })
  await gather()
  return { parts, states }
}

/** The data attributes of the root of a builder whose outline the person hid. */
async function hiddenRoot(): Promise<string[]> {
  TestBed.resetTestingModule()
  const mounted = await mountBuilder(createReportEditor(sessionOver(scenarioReport())))
  click(screen.getByRole('button', { name: 'Hide Outline' }))
  await mounted.settle()
  const root = mounted.fixture.nativeElement as HTMLElement
  expect(root.getAttribute('data-hidden')).toBe('outline')
  return root.getAttributeNames().filter((name) => name.startsWith('data-'))
}

describe('the stylesheet’s hooks', () => {
  // A part report-builder.css dresses that this builder does not render is
  // a piece drawn unstyled here and styled in React; a part it renders that
  // the list does not have is one the stylesheet's own test does not know.
  test('are every part report-builder-core lists, and no other', async () => {
    const root = await everything()
    const rendered = new Set([root, ...root.querySelectorAll('[data-report-part]')].map((element) => element.getAttribute('data-report-part')))
    expect(rendered.has('outline-empty')).toBe(false)
    expect(rendered.has('view')).toBe(false)
    for (const part of await emptyHooks()) rendered.add(part)
    // The host's view and the design view are never drawn together.
    const host = await hostHooks()
    expect(host.has('view')).toBe(true)
    expect(host.has('canvas')).toBe(false)
    for (const part of host) rendered.add(part)
    // The switch between languages, and a field's note, are drawn only for a report written in more than one.
    const languages = await languageHooks()
    expect(rendered.has('language')).toBe(false)
    for (const part of languages.parts) rendered.add(part)
    // A model's translation is drawn only for an editor given a model (0086).
    expect(rendered.has('translation')).toBe(false)
    for (const part of await translationHooks()) rendered.add(part)
    // A turn a person carries is drawn only while a run waits on a relay (0087).
    expect(rendered.has('relay')).toBe(false)
    for (const part of await relayHooks()) rendered.add(part)
    // What never changes, a change's review, a refused toggle and the notes are drawn only while a change's review is held (0095).
    expect(rendered.has('change-review')).toBe(false)
    for (const part of await changeHooks()) rendered.add(part)
    // A problem's Fix is drawn only beside a problem a model may be asked to fix (0097).
    expect(rendered.has('diagnostic-fix')).toBe(false)
    for (const part of await fixHooks()) rendered.add(part)
    // The words open on the page, and an edge, are drawn only while the page is edited on itself (0108).
    expect(rendered.has('writing')).toBe(false)
    for (const part of (await onPageHooks()).parts) rendered.add(part)
    expect(rendered).toEqual(new Set(REPORT_PARTS))
  })

  // A state set under a name the stylesheet does not select by -- a
  // `data-active` where it reads `data-selected` -- draws nothing.
  test('set only the states the stylesheet selects by, and all of them', async () => {
    const root = await everything()
    const used = new Set([root, ...root.querySelectorAll('*')].flatMap((element) => element.getAttributeNames().filter((name) => name.startsWith('data-'))))
    // The panes the person hid are on the root, which `everything` has none of.
    for (const name of await hiddenRoot()) used.add(name)
    // A word missing in the language edited is marked only in a report written in more than one.
    for (const name of (await languageHooks()).states) used.add(name)
    // An edge is marked only while it is drawn to another width.
    for (const name of (await onPageHooks()).states) used.add(name)
    const listed = REPORT_ATTRIBUTES.filter((name) => name.startsWith('data-'))
    expect(used).toEqual(new Set(listed))
  })

  // The panes are the workbench's, recoloured only through its variables;
  // a class of this builder's own would be one the React builder does not
  // have, and the narrow layout finds each pane by data-pane: every panel
  // the editor can show has one.
  test('use the workbench’s classes and no others, with a pane for each of the editor’s panels', async () => {
    const root = await everything()
    const classes = new Set([root, ...root.querySelectorAll('[class]')].flatMap((element) => [...element.classList]))
    expect(classes).toEqual(new Set(Object.values(WORKBENCH_CLASSES)))
    expect(new Set([...root.querySelectorAll('[data-pane]')].map((pane) => pane.getAttribute('data-pane')))).toEqual(new Set(EDITOR_PANELS))
    expect(root.getAttribute('data-panel')).toBe('outline')
  })
})

describe('a payment part’s band in another language', () => {
  // A QR-bill's message is a word too, printed on the slip: its band is
  // marked by `data-missing` and described as missing as a box is, and a
  // builder that left either off would draw the slip in the French view
  // as though its message were French (0063). The mark read from the DOM,
  // as the stylesheet reads it; the description as assistive technology
  // computes it.
  test('is marked missing, described so, and no longer once its message is written', async () => {
    const t = editorText('en')
    const paymentPart = BUILDER_SCENARIOS.map((scenario) => scenario.report().paymentPart).find((bill) => bill !== undefined)
    if (paymentPart === undefined) throw new Error('no scenario has a report with a payment part')
    const report: ReportDefinition = { ...scenarioReport(), paymentPart, translations: [{ locale: 'fr-CH', words: [], expressions: [] }] }
    const mounted = await mountBuilder(createReportEditor(sessionOver(report)))
    const band = (): HTMLElement => screen.getByRole('img', { name: t('canvas.paymentPart') })
    expect(band().hasAttribute('data-missing')).toBe(false)
    expect(computeAccessibleDescription(band())).toBe('')
    const switcher = screen.getByRole<HTMLSelectElement>('combobox', { name: t('language.label') })
    const french = [...switcher.options].find((option) => option.value === 'fr-CH')
    choose(switcher, french?.text ?? 'fr-CH')
    await mounted.settle()
    expect(band().getAttribute('data-missing')).toBe('true')
    expect(computeAccessibleDescription(band())).toBe(t('canvas.missing', { language: 'French (Switzerland)' }))
    click(band())
    await mounted.settle()
    fill(screen.getByRole('textbox', { name: t('field.message') }), 'Visite')
    await mounted.settle()
    expect(band().hasAttribute('data-missing')).toBe(false)
    expect(computeAccessibleDescription(band())).toBe('')
  })
})

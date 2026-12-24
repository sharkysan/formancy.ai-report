/**
 * Every scenario report-builder-core lists for a native builder, run
 * against this one, in each of the editor's languages: the same user-visible
 * behaviour the React builder runs, found by role and accessible name and
 * nothing else (plan 21).
 *
 * Each scenario ends with axe over the page as the scenario left it, so a
 * dialog, an error or a moved row is audited in the state a person meets
 * it, not only the state the builder starts in.
 *
 * But for one element: the file input Add image… opens, hidden and with
 * no role, which an `upload` step finds beside the button in the DOM to
 * hand it the file (0033). A scenario about images makes its editor with
 * the store `scenarioStore` gives it. And one write: a `selectText` step
 * selects characters with the field's own `setSelectionRange`, as this
 * runner's keys move no caret, and the selection is what a run's button
 * sends (0061). A scenario about a model's translation makes its editor
 * with the model `scenarioModel` gives it, and each step it does waits
 * until no run waits, or one waits on a turn the model holds (0086).
 */
import { TestBed } from '@angular/core/testing'
import {
  BUILDER_SCENARIOS,
  builderScenarios,
  createReportEditor,
  EDITOR_LOCALES,
  SCENARIO_ACTIONS,
  SCENARIO_EXPECTATIONS,
  scenarioModel,
  scenarioStore,
} from '@formancy/report-builder-core'
import type { AddedImage, BuilderScenario, ReportEditor, ScenarioFile, ScenarioQuery, ScenarioScript, ScenarioStep } from '@formancy/report-builder-core'
import type { ReportSession } from '@formancy/report-core'
import { screen, waitFor } from '@testing-library/angular'
import { computeAccessibleDescription } from 'dom-accessibility-api'
import { afterAll, afterEach, describe, expect, test } from 'vitest'
import { mountBuilder, mountWithHostView } from './test-mount'
import type { Mounted } from './test-mount'
import { audit, sessionOver } from './test-support'
import { choose, click, fileInputOf, fill, pick, press, selectText, valueOf } from './test-user'

afterEach(() => {
  TestBed.resetTestingModule()
})

/** What Testing Library finds an element by: its name, and the selected and pressed states where the query names them. */
function options(query: ScenarioQuery): { readonly name: string; readonly selected?: boolean; readonly pressed?: boolean } {
  return {
    name: query.name,
    ...(query.selected === undefined ? {} : { selected: query.selected }),
    ...(query.pressed === undefined ? {} : { pressed: query.pressed }),
  }
}

/** The element a step names, by its role and accessible name, in the states the step names. */
function find(query: ScenarioQuery): HTMLElement {
  return screen.getByRole(query.role, options(query))
}

function absent(query: ScenarioQuery): boolean {
  return screen.queryByRole(query.role, options(query)) === null
}

/**
 * Add image… clicked, and `file` handed to the input it opened. Done once
 * the editor has said what became of the file: it says it is adding it,
 * then how that ended. A click that opened no chooser, or a file the
 * editor never took, fails the step.
 */
async function upload(button: HTMLElement, file: ScenarioFile, mounted: Mounted<unknown>): Promise<void> {
  const input = fileInputOf(button)
  let opened = 0
  const open = (): void => {
    opened += 1
  }
  input.addEventListener('click', open)
  try {
    click(button)
  } finally {
    input.removeEventListener('click', open)
  }
  expect(opened, `${button.textContent ?? ''} opened no file chooser`).toBe(1)
  const editor: ReportEditor = mounted.editor
  const before = editor.state().status.sequence
  pick(input, new File([Uint8Array.from(file.bytes)], file.name, { type: file.type }))
  await waitFor(() => {
    const now = editor.state()
    expect(now.images.adding === null && now.status.sequence >= before + 2, `the editor never took ${file.name}, or is adding it still`).toBe(true)
  })
}

/** The kinds of step this runner has done, across every scenario. */
const done = new Set<string>()
/** The English scenarios run, by name: none may be skipped. */
const ran = new Set<string>()

async function run(
  step: ScenarioStep,
  mounted: Mounted<unknown>,
  session: ReportSession,
  kept: readonly AddedImage[],
  script: ScenarioScript | undefined,
): Promise<void> {
  done.add('do' in step ? step.do : step.expect)
  if ('do' in step) {
    switch (step.do) {
      case 'click':
        click(find(step))
        break
      case 'focus':
        find(step).focus()
        break
      case 'press':
        press(step.key, step.modifiers)
        break
      case 'fill':
        fill(find(step), step.text)
        break
      case 'selectText':
        selectText(find(step), step.start, step.end)
        break
      case 'choose':
        choose(find(step), step.option)
        break
      case 'host':
        // What the host's own control does -- the Studio's Preview, in its bar -- through the editor.
        mounted.editor.dispatch(step.action)
        break
      case 'upload':
        await upload(find(step), step.file, mounted)
        break
    }
    await mounted.settle()
    // The model's run, where the step started or ended one: what it came to is drawn, and the keyboard moved after it, before the next step looks.
    if (script !== undefined) {
      await waitFor(() => expect(script.settled(mounted.editor.state()), 'the model’s run is still on its way').toBe(true))
      await mounted.settle()
    }
    return
  }
  switch (step.expect) {
    case 'present':
      return void find(step)
    case 'absent':
      return void expect(absent(step), `${step.role} ${step.name} is still there`).toBe(true)
    case 'focused':
      return void expect(document.activeElement).toBe(find(step))
    case 'value':
      return void expect(valueOf(find(step))).toBe(step.value)
    case 'text':
      return void expect(find(step).textContent).toContain(step.text)
    case 'invalid': {
      const field = find(step)
      expect(field.getAttribute('aria-invalid')).toBe('true')
      return void expect(computeAccessibleDescription(field)).not.toBe('')
    }
    case 'described':
      return void expect(computeAccessibleDescription(find(step))).toContain(step.text)
    case 'document':
      return void expect(step.check(session.document()), step.says).toBe(true)
    case 'kept':
      return void expect(step.check(kept), step.says).toBe(true)
  }
}

async function play(scenario: BuilderScenario): Promise<void> {
  const session = sessionOver(scenario.report())
  const { host } = scenario
  const images = scenarioStore(scenario)
  const script = scenarioModel(scenario)
  const editor = createReportEditor(session, {
    locale: scenario.locale,
    ...(host === undefined ? {} : { hostView: host }),
    ...(images === undefined ? {} : { images: images.store }),
    ...(script === undefined ? {} : { model: script.model }),
    ...(scenario.samples === undefined ? {} : { samples: scenario.samples }),
  })
  const mounted = host === undefined ? await mountBuilder(editor) : await mountWithHostView(editor, host.control)
  for (const step of scenario.steps) await run(step, mounted, session, images?.kept ?? [], script)
  expect(await audit()).toEqual([])
}

describe('the builder scenarios', () => {
  for (const scenario of BUILDER_SCENARIOS) {
    test(scenario.name, async () => {
      await play(scenario)
      ran.add(scenario.name)
    })
  }

  // The names are the catalogue's, so a scenario passing in English and
  // failing in German is a word the builder hard-coded.
  for (const locale of EDITOR_LOCALES.filter((locale) => locale !== 'en')) {
    for (const scenario of builderScenarios(locale)) {
      test(`${locale}: ${scenario.name}`, async () => {
        await play(scenario)
      })
    }
  }

  // The guard on the guard: an audit that could not fail would pass every
  // scenario above for having looked at nothing.
  test('audit with an axe that finds what it is for', async () => {
    document.body.innerHTML = '<button type="button"></button>'
    expect((await audit()).join()).toMatch(/^button-name: /)
    document.body.innerHTML = ''
  })

  // A scenario this file stopped running, or a kind of step this runner
  // stopped doing, would leave the builder short of the React one without
  // any test going red.
  afterAll(() => {
    expect([...ran]).toEqual(BUILDER_SCENARIOS.map((scenario) => scenario.name))
    expect(done).toEqual(new Set([...SCENARIO_ACTIONS, ...SCENARIO_EXPECTATIONS]))
  })
})

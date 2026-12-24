/**
 * The scenarios, run against the editor model by a headless driver that
 * reads the state the way the builder contract in the README says a builder
 * renders it: a toolbar of buttons, the palette's buttons and, where the
 * host keeps images, Add image… after them, a dialog of places while a
 * keyboard chooses one, a tree of the outline whose focus is its
 * selection, the payment part's row after the regions, a field per
 * property with a button back to the report's own, a group per group of
 * fields with its button, and, under the report's own, a Remove for each
 * of its images, a button per diagnostic and a status counting them, a
 * button hiding each side pane, nothing of a pane that is hidden, a
 * picture of each box and of the payment part's band on the canvas, each
 * selecting what it draws when clicked, the switch between the report's
 * languages in the bar while it is written in more than one, and the live
 * region; and, while
 * the state's `view` is the host's, a region named by the host's view in
 * the design view's place, holding the host's one button, taking none of
 * the builder's keys, and taking the keyboard from the middle pane it
 * swapped. A run's button is pressed as its action says, and sends the
 * characters a `selectText` step selected in its group's field, while that
 * field still shows the text they were selected in (0061). With a model,
 * a model's translation at the foot of the properties: a group named by its
 * label holding Ask, which calls `askTranslation`, Stop and its own status
 * named by the label; and above the properties' form, while an answer is
 * held (0104), the review -- a region named by its heading, a
 * toggle a row, whose focus, or click, selects where its word stands,
 * Accept all, Apply and Review again -- the notes, a list named by the
 * state, and Discard; the
 * keyboard staying on a button of the part as its words change, and
 * going, once the button it stood on is gone, or an answer arrived while
 * it stood on Ask, to Apply, else Ask, else
 * the language switch, else the first field. Under it, a described change
 * (0095): a group named by its label holding the box the change is
 * described in, whose `fill` hands the editor the words, Ask, which calls
 * `askChange`, Stop and its own status; and above the form, while an answer
 * is held, what a proposal never changes and the
 * notes, each a list named by the state, the review -- a region named by
 * its heading, a toggle a row, whose focus, or click, selects the row's
 * subject where it has one and which is described by why it was refused,
 * Accept all, Apply and Review again -- and Discard; the keyboard going,
 * once the button it stood on there is gone, to Apply, else an Ask that
 * asks, else the box. Beside each problem report-ai offers a fix for, its
 * Fix (0097), described by the problem's sentence, which calls `askFix`
 * and leaves the keyboard on the change's Ask once a run started, on Fix
 * where it was refused. After each step the driver waits for the scenario's
 * model, as a framework's runner does (0086). Where the model is a relay,
 * its turn inside the part whose run waits on it: a
 * region named by its heading, the request box, Copy -- pressed, the
 * clipboard taking what it copies -- the chat's link, the answer box,
 * whose `fill` hands the editor what was pasted, Check this answer and Use
 * it anyway, and its own status named by the heading; a turn arriving
 * puts the keyboard on Copy, which is described by which turn it is
 * (0087).
 *
 * It is the third reading of that contract, on purpose and only here: it
 * shows that every name a scenario looks for is one the state gives, and that
 * every step can be done with the state alone, before either framework runs
 * the scenarios with Testing Library. What it cannot show -- focus, roles,
 * what a person sees, a file chooser -- is what the framework runs are for:
 * an `upload` here hands the file straight to `addImage`.
 */
import type { ReportSession } from '@formancy/report-core'
import { componentAt } from '@formancy/report-spec'
import { describe, expect, test } from 'vitest'
import { createReportEditor } from './editor.js'
import type { ReportEditor } from './editor.js'
import { actionForKey } from './keys.js'
import type { DiagnosticEntry, EditorState, HideablePanel, OutlineNode, Selection } from './model.js'
import type { ChangeState } from './model-change.js'
import type { TranslationRelay, TranslationState } from './model-translation.js'
import type { EditorAction, EditorOutcome } from './model-actions.js'
import type { PropertyField, PropertyGroup, SentenceParts } from './model-properties.js'
import { HIDEABLE_PANELS } from './model.js'
import { PROPERTY_ROLES } from './model-properties.js'
import { madeAgain, putInto, selectedIn, sentenceDraft, sentencePieces, takenBack } from './sentence-draft.js'
import type { SentenceDraft } from './sentence-draft.js'
import { scenarioStore } from './scenario-images.js'
import type { ScenarioStore } from './scenario-images.js'
import { scenarioModel } from './scenario-translation.js'
import type { ScenarioScript } from './scenario-translation.js'
import { relayTurnArrived } from './relay-turn.js'
import { scenarioReport } from './scenario-report.js'
import { SCENARIO_ACTIONS, SCENARIO_EXPECTATIONS } from './scenario-steps.js'
import type { BuilderScenario, ScenarioFile, ScenarioHost, ScenarioQuery, ScenarioStep } from './scenario-steps.js'
import { BUILDER_SCENARIOS, builderScenarios } from './scenarios.js'
import { EDITOR_LOCALES, editorText } from './text.js'
import type { EditorLocale, EditorText } from './text.js'
import { sessionOver } from './test-support.js'
import { toolGroups } from './toolbar.js'
import type { Tool } from './toolbar.js'

function nodes(state: EditorState): OutlineNode[] {
  const all: OutlineNode[] = []
  const visit = (list: readonly OutlineNode[]): void => {
    for (const node of list) {
      all.push(node)
      visit(node.children)
    }
  }
  for (const region of state.outline) visit(region.nodes)
  return all
}

/** Every row of the tree, by its name: the regions' rows, then the parts', each with what selecting it selects. */
function rows(state: EditorState): { readonly label: string; readonly selected: boolean; readonly selection: Selection }[] {
  return [
    ...nodes(state).map((node) => ({
      label: node.label,
      selected: node.selected,
      selection: node.column === undefined ? { id: node.id } : { id: node.id, column: node.column },
    })),
    ...state.outlineParts.map((row) => ({ label: row.label, selected: row.selected, selection: { part: row.part } })),
  ]
}

/** The fields of the words open on the page, each by the name it has there (0108). */
function openWords(state: EditorState): { readonly label: string; readonly field: PropertyField }[] {
  return state.view === 'design' ? (state.canvas.writing?.parts ?? []).flatMap((part) => ('field' in part ? [part] : [])) : []
}

/** What the host's sample customers read of the text selected, while the properties are drawn (0119). */
const samplesOf = (state: EditorState) => (shown(state, 'properties') ? state.properties.samples : undefined)

/** The groups the properties draw. */
function propertyGroups(state: EditorState): PropertyGroup[] {
  return state.properties.rows.flatMap((row) => ('group' in row ? [row.group] : []))
}

/** Whether the view's tool or the group's button named `name` is pressed, as `aria-pressed` says: undefined for a button that is neither. */
function pressedOf(state: EditorState, name: string): boolean | undefined {
  const view = tools(state).find((tool) => tool.label === name && tool.pressed !== null)
  return (
    view?.pressed ??
    propertyGroups(state)
      .flatMap((group) => group.actions)
      .find((action) => action.label === name)?.pressed
  )
}

/** The toolbar's tools: the groups a builder draws, in a window that shows its panes beside each other, as the scenarios' runners are. */
const tools = (state: EditorState): readonly Tool[] => toolGroups(state, false).flatMap((group) => group.tools)

/** The toolbar's buttons, by name, and what each dispatches. */
function toolbar(state: EditorState): Map<string, EditorAction | undefined> {
  const sent = ({ use }: Tool): EditorAction | undefined => {
    if ('action' in use) return use.action
    if ('pane' in use) return { type: 'openPanel', panel: use.pane }
    return use.place === null ? undefined : { type: 'startDrag', subject: use.place, via: 'keyboard' }
  }
  return new Map(tools(state).map((tool) => [tool.label, sent(tool)]))
}

/** A side pane's name, as its tool in the toolbar and its Hide say it. */
const paneName = (t: EditorText, panel: HideablePanel): string =>
  t(({ outline: 'pane.outline', data: 'pane.data', properties: 'pane.properties', diagnostics: 'pane.problems' } as const)[panel])

/** Whether the state draws the pane: every pane, but those hidden. */
const shown = (state: EditorState, panel: HideablePanel): boolean => !state.hidden.includes(panel)

/** A model's translation as the properties draw it, at their top: none without a model, or while they are hidden (0086). */
const partOf = (state: EditorState): TranslationState | null => (shown(state, 'properties') ? state.translation : null)

/** A described change as the properties draw it, under a model's translation: none without a model, or while they are hidden (0095). */
const changeOf = (state: EditorState): ChangeState | null => (shown(state, 'properties') ? state.change : null)

/**
 * A button of a model's part: which part it stands in, and which of them
 * it is, which a builder keeps the keyboard on as its words change -- Ask,
 * Stop, a row's toggle by its key, Accept all, Apply, Review again,
 * Discard, and a turn's buttons -- its name, and what pressing it does:
 * Ask has no action, and calls `askTranslation` or `askChange`. A toggle's
 * focus selects what its row is about: where a word stands, or a step's
 * subject, where it has one.
 */
interface PartButton {
  readonly part: 'translation' | 'change'
  readonly slot: string
  readonly name: string
  readonly action?: EditorAction
  readonly select?: EditorAction | null
  readonly pressed?: boolean
  /** Why the row's toggle was refused, which describes it. */
  readonly refused?: string | null
}

/** The turn's buttons, in the part `part` whose run waits on it. */
function relayButtons(part: 'translation' | 'change', relay: TranslationRelay | null): PartButton[] {
  if (relay === null) return []
  // Copy, as a builder presses it: the clipboard takes the text, and the editor is told so.
  const found: PartButton[] = [{ part, slot: 'copy', name: relay.copy.label, action: { type: 'copyRelay', text: relay.copy.text, copied: true } }]
  if (relay.copyAll !== null)
    found.push({ part, slot: 'copyAll', name: relay.copyAll.label, action: { type: 'copyRelay', text: relay.copyAll.text, copied: true } })
  found.push({ part, slot: 'check', name: relay.check.label, action: { type: 'answerRelay' } })
  if (relay.anyway !== null) found.push({ part, slot: 'anyway', name: relay.anyway.label, action: { type: 'answerRelay', anyway: true } })
  return found
}

/** A described change's buttons, in the order a builder draws them (0095). */
function changeButtons(state: EditorState): PartButton[] {
  const part = changeOf(state)
  if (part === null) return []
  const found: PartButton[] = [{ part: 'change', slot: 'ask', name: part.ask.label }]
  if (part.busy) found.push({ part: 'change', slot: 'stop', name: part.stop, action: { type: 'stopChange' } })
  found.push(...relayButtons('change', part.relay))
  const { review } = part
  if (review !== null) {
    for (const row of review.rows)
      found.push({
        part: 'change',
        slot: `row ${row.key}`,
        name: row.toggle,
        action: { type: 'acceptChange', key: row.key, accepted: !row.accepted },
        select: row.select,
        pressed: row.accepted,
        refused: row.refused,
      })
    found.push({ part: 'change', slot: 'acceptAll', name: review.acceptAll.label, action: { type: 'acceptAllChanges' } })
    found.push({ part: 'change', slot: 'apply', name: review.apply.label, action: { type: 'applyChange' } })
    if (review.reviewAgain !== null) found.push({ part: 'change', slot: 'reviewAgain', name: review.reviewAgain.label, action: { type: 'reviewChangeAgain' } })
  }
  if (part.discard !== null) found.push({ part: 'change', slot: 'discard', name: part.discard.label, action: { type: 'discardChange' } })
  return found
}

/** The problems that have a Fix, while the problems pane shows them (0097). */
const fixesOf = (state: EditorState): DiagnosticEntry[] => (shown(state, 'diagnostics') ? state.diagnostics.filter((entry) => entry.fix !== null) : [])

/** What selecting `target` dispatches: a component or a column, or nothing, the report's own, for the title. */
const selectOf = (target: Selection | null): EditorAction => (target === null ? { type: 'select', id: null } : { type: 'select', ...target })

/** The buttons of both of a model's parts, a described change's first, which stands above, in the order a builder draws them. */
function partButtons(state: EditorState): PartButton[] {
  const found = changeButtons(state)
  const part = partOf(state)
  if (part === null) return found
  if (part.ask !== null) found.push({ part: 'translation', slot: 'ask', name: part.ask.label })
  if (part.busy) found.push({ part: 'translation', slot: 'stop', name: part.stop, action: { type: 'stopTranslation' } })
  found.push(...relayButtons('translation', part.relay))
  const { review } = part
  if (review !== null) {
    for (const row of review.rows)
      found.push({
        part: 'translation',
        slot: `row ${row.key}`,
        name: row.toggle,
        action: { type: 'acceptTranslation', key: row.key, accepted: !row.accepted },
        select: selectOf(row.target),
        pressed: row.accepted,
      })
    found.push({ part: 'translation', slot: 'acceptAll', name: review.acceptAll.label, action: { type: 'acceptAllTranslations' } })
    found.push({ part: 'translation', slot: 'apply', name: review.apply.label, action: { type: 'applyTranslation' } })
    if (review.reviewAgain !== null)
      found.push({ part: 'translation', slot: 'reviewAgain', name: review.reviewAgain.label, action: { type: 'reviewTranslationAgain' } })
  }
  if (part.discard !== null) found.push({ part: 'translation', slot: 'discard', name: part.discard.label, action: { type: 'discardTranslation' } })
  return found
}

/** Everything the part says, as its text content holds it: its buttons, its status, its review's heading, columns and rows, and its notes. */
function partText(part: TranslationState): string {
  const { review } = part
  const table =
    review === null
      ? []
      : [
          review.heading,
          ...Object.values(review.columns),
          ...review.rows.flatMap((row) => [row.source, row.where, row.text, review.accept]),
          review.acceptAll.label,
          review.apply.label,
          review.reviewAgain?.label,
        ]
  const { relay } = part
  return [
    part.ask?.label,
    part.busy ? part.stop : undefined,
    part.status,
    ...(relay === null ? [] : [relayText(relay)]),
    ...table,
    ...part.notes,
    part.discard?.label,
  ]
    .filter((said) => said !== undefined && said !== '')
    .join(' ')
}

/** Everything a turn a person carries says, as its region's text content holds it: its sentences, its boxes' labels, its buttons and its link. */
function relayText(relay: TranslationRelay): string {
  return [
    relay.attempt,
    relay.guide,
    relay.leaves,
    relay.request.label,
    relay.copy.label,
    relay.copyAll?.label,
    relay.chat?.label,
    relay.answer.label,
    relay.check.label,
    relay.anyway?.label,
    relay.status,
  ]
    .filter((said) => said !== undefined && said !== '')
    .join(' ')
}

/** The turn a person is to carry, as the properties draw it, in the part whose run waits on it: none while they are hidden. */
const relayOf = (state: EditorState): TranslationRelay | null => changeOf(state)?.relay ?? partOf(state)?.relay ?? null

/** A box of the turn: the request's, read-only, or the answer's, by its label. */
function relayBox(state: EditorState, query: ScenarioQuery): { readonly label: string; readonly value: string } | undefined {
  const relay = relayOf(state)
  if (relay === null || query.role !== 'textbox') return undefined
  return [relay.request, relay.answer].find((box) => box.label === query.name)
}

/** The box a change is described in, by its label, while the part is drawn (0095). */
function describeBox(state: EditorState, query: ScenarioQuery): { readonly label: string; readonly value: string } | undefined {
  const box = changeOf(state)?.description
  return box !== undefined && query.role === 'textbox' && box.label === query.name ? box : undefined
}

/** Everything a described change says, as its group's text content holds it: its box's label, its buttons, its status, its turn, its lists and its rows. */
function changeText(part: ChangeState): string {
  const { review } = part
  const rows =
    review === null
      ? []
      : [
          review.heading,
          ...review.rows.flatMap((row) => [row.step, row.summary, ...row.changes.map((line) => line.text), ...row.warnings, review.accept, row.refused ?? '']),
          review.acceptAll.label,
          review.apply.label,
          review.reviewAgain?.label,
        ]
  return [
    part.description.label,
    part.ask.label,
    part.busy ? part.stop : undefined,
    part.status,
    ...(part.relay === null ? [] : [relayText(part.relay)]),
    ...part.reaching,
    ...rows,
    ...part.notes,
    part.discard?.label,
  ]
    .filter((said) => said !== undefined && said !== '')
    .join(' ')
}

/** Every button the state shows, by name, and what activating it dispatches. */
function buttons(t: EditorText, state: EditorState): Map<string, EditorAction | undefined> {
  const found = toolbar(state)
  for (const panel of HIDEABLE_PANELS) if (shown(state, panel)) found.set(t('action.hidePane', { pane: paneName(t, panel) }), { type: 'hidePanel', panel })
  const choosing = state.drag?.via === 'keyboard' ? state.drag : null
  if (choosing !== null) {
    for (const target of state.dropTargets) found.set(target.label, { type: 'placeAt', index: target.index })
    found.set(t('places.cancel'), { type: 'cancelDrag' })
  }
  if (shown(state, 'outline')) found.set(state.insert.label, { type: state.insert.open ? 'closeInsert' : 'openInsert' })
  if (choosing === null && shown(state, 'data')) {
    for (const field of state.data.groups.flatMap((group) => group.fields))
      found.set(`${field.label} ${field.type}`, { type: 'startDrag', subject: { dataset: field.dataset, field: field.field }, via: 'keyboard' })
  }
  if (shown(state, 'diagnostics'))
    for (const entry of state.diagnostics) found.set(entry.label, entry.target === null ? { type: 'select', id: null } : { type: 'select', ...entry.target })
  // Back to the report's own properties, shown while something else is selected.
  if (state.selection !== null && shown(state, 'properties')) found.set(t('properties.report'), { type: 'select', id: null })
  // A group's buttons: a party's Add or Remove, the report's Add of a QR-bill, a list's Add and each item's moves and Remove.
  if (shown(state, 'properties')) for (const group of propertyGroups(state)) for (const action of group.actions) found.set(action.label, action.action)
  // Under the report's own properties, a Remove for each of its images.
  if (state.selection === null && shown(state, 'properties'))
    for (const image of state.images.assets) found.set(image.removeLabel, { type: 'removeImage', asset: image.id })
  return found
}

/** The items of the insert menu while it is open, in its order, by name, and what activating each dispatches (0109). */
function menuItems(t: EditorText, state: EditorState): Map<string, EditorAction> {
  const found = new Map<string, EditorAction>()
  if (!state.insert.open || !shown(state, 'outline')) return found
  for (const { entries, addsImage } of state.insert.groups) {
    for (const entry of entries) found.set(entry.label, { type: 'startDrag', subject: { kind: entry.kind }, via: 'keyboard' })
    if (addsImage) found.set(t('images.add'), { type: 'chooseImage' })
  }
  return found
}

/** What a status says: the zoom's readout, the problems' count, or -- the one with no name -- the live region. */
function statusText(t: EditorText, state: EditorState, name: string): string | undefined {
  if (name === t('zoom.label')) return state.zoomLabel
  if (name === t('pane.problems'))
    return !shown(state, 'diagnostics') ? undefined : state.diagnostics.length === 0 ? name : `${name} ${state.diagnostics.length}`
  const part = partOf(state)
  if (part !== null && name === part.label) return part.status
  const change = changeOf(state)
  if (change !== null && name === change.label) return change.status
  const relay = relayOf(state)
  if (relay !== null && name === relay.heading) return relay.status
  return name === '' ? state.status.text : undefined
}

/** A sentence's text as a person reads it, each value its label in brackets (0118). */
const readOut = (text: string, parts: SentenceParts): string =>
  sentencePieces(text, parts)
    .map((piece) => ('text' in piece ? piece.text : `[${piece.label}]`))
    .join('')

class Driver {
  readonly session: ReportSession
  readonly editor: ReportEditor
  readonly host: ScenarioHost | undefined
  readonly images: ScenarioStore | undefined
  readonly script: ScenarioScript | undefined
  private where: { readonly role: string; readonly name: string } | null = null
  /** The button of a model's translation the keyboard is on, by which it is: it stays there as its words change, Ask's count among them. */
  private onPart: string | null = null
  /** The last turn a person carries that the part drew, kept across a gap with none, as a builder keeps it (0087). */
  private lastTurn: number | undefined
  /** The group whose button the keyboard is on, and which of its buttons: the button stays where it is as its words change, Add to Remove and back. */
  private onGroup: { readonly key: string; readonly button: number } | null = null
  /** The characters a `selectText` step selected in a field, by its name, and what the field showed: a browser keeps them until the field's value changes. */
  private selections = new Map<string, { readonly start: number; readonly end: number; readonly value: string | boolean }>()
  /** The sentence the keyboard is in, what was typed into it and not yet left, and whether its menu of values is open: a builder's own, no state's (0118). */
  private writing: { readonly key: string; readonly label: string; readonly draft: SentenceDraft; readonly menu: boolean } | null = null
  constructor(scenario: BuilderScenario, madeIn: EditorLocale = scenario.locale) {
    this.session = sessionOver(scenario.report())
    this.host = scenario.host
    this.images = scenarioStore(scenario)
    this.script = scenarioModel(scenario)
    const images = this.images === undefined ? {} : { images: this.images.store }
    const model = this.script === undefined ? {} : { model: this.script.model }
    this.editor = createReportEditor(this.session, {
      locale: madeIn,
      ...(scenario.host === undefined ? {} : { hostView: scenario.host }),
      ...images,
      ...model,
      ...(scenario.samples === undefined ? {} : { samples: scenario.samples }),
    })
    // Made in another language, the editor is told the scenario's before its first step (0114).
    if (madeIn !== scenario.locale) this.editor.dispatch({ type: 'setEditorLocale', locale: scenario.locale })
  }

  /** The words a builder names its own elements by: those of the language the state says, which a host may change (0114). */
  get t(): EditorText {
    return editorText(this.state.locale)
  }

  get state(): EditorState {
    return this.editor.state()
  }

  /** Where the keyboard is: a group's button by what it says now, else where it was put. */
  get focused(): { readonly role: string; readonly name: string } | null {
    const slot = this.onPart
    if (slot !== null) {
      const button = partButtons(this.state).find((candidate) => `${candidate.part} ${candidate.slot}` === slot)
      return button === undefined ? this.where : { role: 'button', name: button.name }
    }
    const on = this.onGroup
    const label = on === null ? undefined : propertyGroups(this.state).find((group) => group.key === on.key)?.actions[on.button]?.label
    return label === undefined ? this.where : { role: 'button', name: label }
  }

  set focused(next: { readonly role: string; readonly name: string } | null) {
    this.onGroup = null
    this.onPart = null
    this.where = next
  }

  /** Whose answer was held after the last step, or null. */
  private lastAnswered: 'change' | 'translation' | null = null

  /** The keyboard on the part's `button`. */
  private onPartButton(button: PartButton): void {
    this.focused = { role: 'button', name: button.name }
    this.onPart = `${button.part} ${button.slot}`
  }

  /** The keyboard on the part's `button`, as a focus or a click puts it there: a row's toggle selects what its row is about first, where it says. */
  private focusPart(button: PartButton): void {
    if (button.select !== undefined && button.select !== null) this.dispatch(button.select, button.name)
    this.onPartButton(button)
  }

  /**
   * Where the keyboard goes once the part's button it stood on is gone --
   * pressed, or a run that ended taking Stop away. In a model's
   * translation: Apply, else Ask, else the language switch, else the first
   * field (0086). In a described change: Apply, else Ask where it asks,
   * the description still there, else the box the change is described in
   * (0095). Never the page.
   */
  private followPart(): void {
    const slot = this.onPart
    const buttons = partButtons(this.state)
    // An answer that arrives while the keyboard stands on the Ask that asked for it takes it to its Apply, above the form (0104).
    const answered = changeOf(this.state)?.answered === true ? 'change' : partOf(this.state)?.answered === true ? 'translation' : null
    const arrived = answered !== null && this.lastAnswered === null
    this.lastAnswered = answered
    const read = buttons.find((button) => button.part === answered && button.slot === 'apply')
    if (arrived && slot !== null && slot.endsWith(' ask') && read !== undefined) return this.onPartButton(read)
    if (slot === null || buttons.some((button) => `${button.part} ${button.slot}` === slot)) return
    const part = slot.split(' ')[0]
    const own = buttons.filter((button) => button.part === part)
    const apply = own.find((button) => button.slot === 'apply')
    if (part === 'change') {
      if (apply !== undefined) return this.onPartButton(apply)
      const ask = own.find((button) => button.slot === 'ask')
      if (ask !== undefined && changeOf(this.state)?.ask.available === true) return this.onPartButton(ask)
      this.focused = { role: 'textbox', name: changeOf(this.state)?.description.label ?? '' }
      return
    }
    const next = apply ?? own.find((button) => button.slot === 'ask')
    if (next !== undefined) return this.onPartButton(next)
    if (this.state.languages.declared.length > 1) this.focused = { role: 'combobox', name: this.t('language.label') }
    else this.focusFirstField()
  }

  /**
   * Waits until the scenario's model has come to rest: no run waits, or one
   * waits on a turn the model holds. The script answers on the microtask
   * queue and nothing in a run waits on a timer, so yielding a microtask at
   * a time reaches the end; this package has no timers to wait on anyway.
   */
  private async settle(): Promise<void> {
    for (let tick = 0; this.script !== undefined && !this.script.settled(this.state); tick += 1) {
      if (tick === 1000) throw new Error('the model’s run never came to rest')
      await Promise.resolve()
    }
  }

  /** Whether `query` is the bar's switch between the report's languages, which stands there while it is written in more than one. */
  private switcher(query: ScenarioQuery): boolean {
    return query.role === 'combobox' && query.name === this.t('language.label')
  }

  /** The sentence of the properties whose own name, or whose menu's, is `name`. */
  private sentence(name: string): (PropertyField & { readonly sentence: SentenceParts }) | undefined {
    const found = this.state.properties.fields.find((field) => field.sentence !== undefined && (field.label === name || field.sentence.insert?.label === name))
    return found?.sentence === undefined || !shown(this.state, 'properties') ? undefined : { ...found, sentence: found.sentence }
  }

  /** What stands typed in `field`, or what the report holds. */
  private draftOf(field: PropertyField): SentenceDraft {
    return this.writing?.key === field.key ? this.writing.draft : sentenceDraft(String(field.value))
  }

  /** The values the open menu holds, by name. */
  private valuesOffered(): ReadonlyMap<string, string> {
    const insert = this.writing?.menu === true ? this.sentence(this.writing.label)?.sentence.insert : undefined
    return new Map((insert?.offered ?? []).map(({ label, letter }) => [label, letter]))
  }

  /** The keyboard in the sentence, `draft` typed in it, its menu closed. */
  private intoSentence(field: PropertyField, draft: SentenceDraft): void {
    this.writing = { key: field.key, label: field.label, draft, menu: false }
    this.focused = { role: 'textbox', name: field.label }
  }

  /** Writes what was typed in the sentence the keyboard leaves, but for its own menu, for the element `name`. */
  private leaveSentence(name: string): void {
    const { writing } = this
    if (writing === null || name === writing.label || this.sentence(name)?.key === writing.key || this.valuesOffered().has(name)) return
    this.writing = null
    const held = this.state.properties.fields.find((field) => field.key === writing.key)?.value
    if (writing.draft.text !== held) this.editor.dispatch({ type: 'setProperty', key: writing.key, value: writing.draft.text })
  }

  /** A sentence's menu opened or closed by its button, or a value of it put in: whether `query` was either. */
  private activateValues(query: ScenarioQuery): boolean {
    const field = query.role === 'button' ? this.sentence(query.name) : undefined
    if (field !== undefined) {
      const menu = !(this.writing?.key === field.key && this.writing.menu)
      this.writing = { key: field.key, label: field.label, draft: this.draftOf(field), menu }
      this.focused = menu ? { role: 'menuitem', name: field.sentence.insert?.offered[0]?.label ?? '' } : { role: 'button', name: query.name }
      return true
    }
    const letter = query.role === 'menuitem' ? this.valuesOffered().get(query.name) : undefined
    const into = this.writing === null ? undefined : this.sentence(this.writing.label)
    if (letter === undefined || into === undefined) return false
    this.intoSentence(into, putInto(this.draftOf(into), letter))
    return true
  }

  /** A key in a sentence, or in its menu, that a builder keeps to itself: whether it did. */
  private pressInSentence(key: string, control: boolean): boolean {
    const { writing } = this
    const field = writing === null ? undefined : this.sentence(writing.label)
    if (writing === null || field === undefined) return false
    if (writing.menu && key === 'Escape') this.intoSentence(field, writing.draft)
    else if (this.focused?.role !== 'textbox' || this.focused.name !== writing.label) return false
    else if (control && key === 'z') this.intoSentence(field, takenBack(writing.draft))
    else if (control && key === 'y') this.intoSentence(field, madeAgain(writing.draft))
    else return false
    return true
  }

  /** The region in the middle pane: the design view, or the host's view while the state says it stands there. */
  private middle(): string {
    return this.state.view === 'host' ? (this.state.hostView?.name ?? '') : this.t('canvas.label')
  }

  /** Whether `name` is the host's one button, drawn while its view is. */
  private hostControl(name: string): boolean {
    return this.state.view === 'host' && this.host?.control === name
  }

  /** The selected row's tree item, which focus follows in the outline; the tree itself when nothing is selected. */
  private focusSelection(): void {
    const selected = rows(this.state).find((row) => row.selected)
    this.focused = selected === undefined ? { role: 'tree', name: this.t('pane.outline') } : { role: 'treeitem', name: selected.label }
  }

  private dispatch(action: EditorAction | undefined, what: string): EditorOutcome {
    if (action === undefined) throw new Error(`${what} does nothing here`)
    return this.editor.dispatch(action)
  }

  /** Selects the outline row named `name`, which focus follows. */
  private selectRow(name: string): void {
    const row = rows(this.state).find((candidate) => candidate.label === name)
    if (row === undefined) throw new Error(`no tree item ${name}`)
    if (!row.selected) this.dispatch({ type: 'select', ...row.selection }, name)
    this.focusSelection()
  }

  /** A click on a picture of the canvas: a box, or the payment part's band, selected, the keyboard on its outline row. */
  private clickPicture(name: string): void {
    const { canvas } = this.state
    const box = canvas.boxes.find((candidate) => candidate.label === name)
    const action: EditorAction | undefined =
      canvas.paymentPart?.label === name
        ? { type: 'select', part: 'paymentPart' }
        : box === undefined
          ? undefined
          : { type: 'select', id: box.id, ...(box.column === undefined ? {} : { column: box.column }) }
    this.dispatch(action, `the picture ${name}`)
    this.focusSelection()
  }

  /** The group a button named `name` is one of, and which of its buttons it is, where it is a group's. */
  private groupButton(name: string): { readonly group: PropertyGroup; readonly index: number } | undefined {
    if (!shown(this.state, 'properties')) return undefined
    for (const group of propertyGroups(this.state)) {
      const index = group.actions.findIndex((action) => action.label === name)
      if (index !== -1) return { group, index }
    }
    return undefined
  }

  /**
   * Where a group's button leaves the keyboard: where the action's `then`
   * says, once it is done -- the same button of the group a list's item
   * moved to, the list's Add once one is removed, a new item's first field
   * -- else on the button, whatever it says now.
   */
  private afterGroupButton({ group, index }: { readonly group: PropertyGroup; readonly index: number }, outcome: EditorOutcome): void {
    // Where the action itself decided it once done -- a run's button, whose run a split moved -- the outcome says.
    const then = outcome.ok ? (outcome.then ?? group.actions[index]?.then) : undefined
    if (then === undefined) this.onGroup = { key: group.key, button: index }
    else if (then.button !== undefined) this.onGroup = { key: then.group, button: then.button }
    else {
      const first = propertyGroups(this.state).find((candidate) => candidate.key === then.group)?.fields[0]
      this.focused = first === undefined ? null : { role: PROPERTY_ROLES[first.kind], name: first.label }
    }
  }

  private activate(query: ScenarioQuery): EditorOutcome | undefined {
    if (this.activateValues(query)) return undefined
    const use = query.role === 'button' ? samplesOf(this.state)?.typed.find((typed) => typed.use.label === query.name)?.use : undefined
    if (use !== undefined) {
      const outcome = this.dispatch(use.action, query.name)
      // The button goes with what it exchanged, and the keyboard to the sentence, its group's first field.
      this.focused = { role: 'textbox', name: this.t('field.text') }
      return outcome
    }
    if (query.role === 'treeitem') return void this.selectRow(query.name)
    if (query.role === 'img') return void this.clickPicture(query.name)
    if (query.role !== 'button' && query.role !== 'menuitem') throw new Error(`nothing to activate in a ${query.role}`)
    const part = query.role === 'menuitem' ? undefined : partButtons(this.state).find((button) => button.name === query.name)
    if (part !== undefined) {
      this.focusPart(part)
      if (part.action !== undefined) return this.dispatch(part.action, part.name)
      // Ask takes time and is no action: the step waits for the model once it is pressed.
      void (part.part === 'change' ? this.editor.askChange() : this.editor.askTranslation())
      return undefined
    }
    const fixing = fixesOf(this.state).find((entry) => entry.fix?.label === query.name)
    if (fixing !== undefined) return void this.fix(fixing)
    const items = menuItems(this.t, this.state)
    const shown = query.role === 'menuitem' ? items : buttons(this.t, this.state)
    // The menu closes as the keyboard leaves it for something else (0109); its own button closes it by what it dispatches.
    if (items.size > 0 && query.role !== 'menuitem' && query.name !== this.state.insert.label) this.editor.dispatch({ type: 'closeInsert' })
    if (!shown.has(query.name))
      throw new Error(`no button ${query.name} among ${[...shown.keys(), ...partButtons(this.state).map((button) => button.name)].join(' | ')}`)
    const fromGroup = this.groupButton(query.name)
    const action = this.withSelection(shown.get(query.name), fromGroup?.group)
    const choosing = this.state.drag?.via === 'keyboard'
    const outcome = this.dispatch(action, query.name)
    const selects = action?.type === 'placeAt' || action?.type === 'select'
    // Back at the report's properties, focus is on the first of them; so it is once a Remove took its own button away,
    // and once Add QR-bill gave the properties the bill's, its IBAN first.
    const back = query.name === this.t('properties.report') || ((action?.type === 'removeImage' || action?.type === 'addPart') && outcome.ok)
    if (back && this.state.properties.fields.length > 0) this.focusFirstField()
    // A pane hidden takes its Hide with it; focus goes to what took its room in the middle.
    else if (action?.type === 'hidePanel') this.focused = { role: 'region', name: this.middle() }
    // A pane shown from the toolbar takes the keyboard: the design view is a region; in another pane the driver does not follow it.
    else if (action?.type === 'openPanel') this.focused = action.panel === 'canvas' ? { role: 'region', name: this.middle() } : null
    else if (selects || (choosing && action?.type === 'cancelDrag')) this.focusSelection()
    else if (action?.type === 'startDrag') this.focused = outcome.ok ? null : { role: query.role, name: query.name }
    else if (action?.type === 'openInsert') this.focused = { role: 'menuitem', name: [...menuItems(this.t, this.state).keys()][0] ?? '' }
    else if (action?.type === 'chooseImage') this.focused = { role: 'menuitem', name: query.name }
    else if (fromGroup !== undefined) this.afterGroupButton(fromGroup, outcome)
    else this.focused = { role: 'button', name: query.name }
    return outcome
  }

  /**
   * A problem's Fix pressed (0097): `askFix`, which takes time and is no
   * action. A run started takes the keyboard where 0095's Ask leaves it,
   * on Ask, in the part the Fix showed, a turn arriving taking it on to
   * Copy; a Fix refused leaves it on the Fix, the live region saying why.
   */
  private fix(entry: DiagnosticEntry): void {
    const waited = this.state.change?.busy === true
    void this.editor.askFix(entry.key)
    const after = this.editor.state()
    const ask = partButtons(after).find((button) => button.part === 'change' && button.slot === 'ask')
    if (!waited && after.change?.busy === true && ask !== undefined) this.onPartButton(ask)
    else this.focused = { role: 'button', name: entry.fix?.label ?? '' }
  }

  /**
   * A run's button's action with what its group's field has selected, as a
   * builder reads it from the field when the button is pressed (0061): the
   * selection a `selectText` step made, while the field shows the text it
   * was made in. Any other action as it is.
   */
  private withSelection(action: EditorAction | undefined, group: PropertyGroup | undefined): EditorAction | undefined {
    const field = group?.fields[0]
    const selection = field === undefined ? undefined : this.selections.get(field.label)
    if (action?.type !== 'setBaseline' || field === undefined || selection === undefined || typeof field.value !== 'string') return action
    return { ...action, selected: { start: selection.start, end: selection.end, text: field.value } }
  }

  /** Forgets each selection whose field shows other text now: a browser collapses a field's selection when its value is set. */
  private forgetChangedSelections(): void {
    const fields = this.state.properties.fields
    for (const [name, selection] of this.selections) if (fields.find((field) => field.label === name)?.value !== selection.value) this.selections.delete(name)
  }

  /** The report's first field, where the way back to its properties leaves the keyboard. */
  private focusFirstField(): void {
    const first = this.state.properties.fields[0]
    if (first !== undefined) this.focused = { role: PROPERTY_ROLES[first.kind], name: first.label }
  }

  /**
   * Add image…, and the file chosen handed to `addImage`, as a builder
   * hands it on from its input. The editor took it when it said so: it
   * says the file is being added, then what became of it.
   */
  private async upload(query: ScenarioQuery, file: ScenarioFile): Promise<void> {
    if (menuItems(this.t, this.state).get(query.name)?.type !== 'chooseImage') throw new Error(`${query.name} opens no file chooser`)
    const chosen = this.activate(query)
    if (chosen?.ok !== true) throw new Error(`${query.name} opened no file chooser`)
    const before = this.state.status.sequence
    await this.editor.addImage({ name: file.name, size: file.bytes.length, arrayBuffer: async () => Uint8Array.from(file.bytes).buffer })
    if (this.state.status.sequence < before + 2) throw new Error(`the editor never took ${file.name}`)
  }

  /**
   * What describes an element, as a builder describes it: a picture of the
   * canvas by its running over and the word it lacks in the language
   * edited, a field by its error and its note.
   */
  private description(query: ScenarioQuery): string {
    // Copy, by which turn of how many it is and what to do with it.
    const relay = relayOf(this.state)
    if (query.role === 'button' && relay !== null && relay.copy.label === query.name) return `${relay.attempt} ${relay.guide}`
    // A change's row's toggle, by why it was refused (0095).
    const row = query.role === 'button' ? changeButtons(this.state).find((button) => button.name === query.name && button.refused !== undefined) : undefined
    if (row !== undefined) return row.refused ?? ''
    // A problem's Fix, by the problem's sentence, as its entry's own button is (0097).
    const fixing = query.role === 'button' ? fixesOf(this.state).find((entry) => entry.fix?.label === query.name) : undefined
    if (fixing !== undefined) return fixing.message
    // An outline row, by its kind where its label does not name it (0110).
    if (query.role === 'treeitem') return nodes(this.state).find((node) => node.label === query.name)?.kindLabel ?? ''
    if (query.role !== 'img') {
      const { error, note } = this.field(query)
      return [error, note].filter((said) => said !== undefined).join(' ')
    }
    const { canvas } = this.state
    if (canvas.paymentPart?.label === query.name) return canvas.paymentPart.missing ?? ''
    const box = canvas.boxes.find((candidate) => candidate.label === query.name)
    if (box === undefined) throw new Error(`no picture ${query.name}`)
    return [box.overflows ? this.t('canvas.overflow') : undefined, box.missing].filter((said) => said !== undefined).join('. ')
  }

  /** What an element's text content holds: a status's, or the whole of a model's translation, its notes among it. */
  private textOf(query: ScenarioQuery): string | undefined {
    if (query.role === 'status') return statusText(this.t, this.state, query.name)
    const samples = samplesOf(this.state)
    if (query.role === 'group' && samples?.label === query.name)
      return [samples.unread, ...samples.lines.flatMap(({ name, text, note }) => [name, text, note]), ...samples.typed.map(({ says }) => says)]
        .filter((said) => said !== null && said !== '')
        .join(' ')
    const part = partOf(this.state)
    if (query.role === 'group' && part !== null && part.label === query.name) return partText(part)
    const change = changeOf(this.state)
    if (query.role === 'group' && change !== null && change.label === query.name) return changeText(change)
    const relay = relayOf(this.state)
    if (query.role === 'region' && relay !== null && relay.heading === query.name) return relayText(relay)
    const notes = this.notesOf(query)
    if (notes !== undefined) return notes
    throw new Error(`no text read of the ${query.role} ${query.name}`)
  }

  /**
   * A list of a model's part, named by the state, drawn while it holds any
   * sentence: the notes beside a translation's rows or a change's, or what
   * a change never changes. What its text holds, or undefined where it is
   * not drawn.
   */
  private notesOf(query: ScenarioQuery): string | undefined {
    if (query.role !== 'list') return undefined
    const part = partOf(this.state)
    const change = changeOf(this.state)
    const lists = [
      { label: part?.notesLabel, items: part?.notes ?? [] },
      { label: change?.notesLabel, items: change?.notes ?? [] },
      { label: change?.reachingLabel, items: change?.reaching ?? [] },
    ]
    const found = lists.find((list) => list.items.length > 0 && list.label === query.name)
    return found?.items.join(' ')
  }

  private field(query: ScenarioQuery) {
    const found =
      openWords(this.state).find((word) => word.label === query.name && query.role === 'textbox')?.field ??
      this.state.properties.fields.find((field) => field.label === query.name && PROPERTY_ROLES[field.kind] === query.role)
    if (found === undefined) throw new Error(`no ${query.role} ${query.name} among ${this.state.properties.fields.map((field) => field.label).join(' | ')}`)
    return found
  }

  private present(query: ScenarioQuery): boolean {
    const state = this.state
    switch (query.role) {
      case 'tree':
        return query.name === this.t('pane.outline') && shown(state, 'outline')
      case 'treeitem':
        return (
          shown(state, 'outline') && rows(state).some((row) => row.label === query.name && (query.selected === undefined || row.selected === query.selected))
        )
      case 'group':
        return (
          (shown(state, 'outline') && state.outline.some((region) => region.label === query.name)) ||
          (shown(state, 'properties') && propertyGroups(state).some((group) => group.label === query.name)) ||
          partOf(state)?.label === query.name ||
          changeOf(state)?.label === query.name ||
          (state.view === 'design' && state.canvas.writing?.label === query.name) ||
          samplesOf(state)?.label === query.name
        )
      case 'region':
        return (
          query.name === this.middle() ||
          partOf(state)?.review?.heading === query.name ||
          changeOf(state)?.review?.heading === query.name ||
          relayOf(state)?.heading === query.name
        )
      case 'menuitem':
        return menuItems(this.t, state).has(query.name) || this.valuesOffered().has(query.name)
      case 'link':
        return relayOf(state)?.chat?.label === query.name
      case 'textbox':
        return (
          relayBox(state, query) !== undefined ||
          describeBox(state, query) !== undefined ||
          openWords(state).some((word) => word.label === query.name) ||
          (shown(state, 'properties') && state.properties.fields.some((field) => field.label === query.name && PROPERTY_ROLES[field.kind] === query.role))
        )
      case 'img':
        return state.view === 'design' && [state.canvas.paymentPart?.label, ...state.canvas.boxes.map((box) => box.label)].includes(query.name)
      case 'dialog':
        return state.drag?.via === 'keyboard' && state.drag.title === query.name
      case 'button':
        return (
          (buttons(this.t, state).has(query.name) && (query.pressed === undefined || pressedOf(state, query.name) === query.pressed)) ||
          partButtons(state).some((button) => button.name === query.name && (query.pressed === undefined || button.pressed === query.pressed)) ||
          (query.pressed === undefined && fixesOf(state).some((entry) => entry.fix?.label === query.name)) ||
          this.hostControl(query.name) ||
          this.sentence(query.name)?.sentence.insert?.label === query.name ||
          samplesOf(state)?.typed.some(({ use }) => use.label === query.name) === true
        )
      case 'status':
        return statusText(this.t, state, query.name) !== undefined
      case 'list':
        return this.notesOf(query) !== undefined
      case 'combobox':
        if (this.switcher(query)) return state.languages.declared.length > 1
        return shown(state, 'properties') && state.properties.fields.some((field) => field.label === query.name && PROPERTY_ROLES[field.kind] === query.role)
      default:
        return shown(state, 'properties') && state.properties.fields.some((field) => field.label === query.name && PROPERTY_ROLES[field.kind] === query.role)
    }
  }

  async step(step: ScenarioStep): Promise<void> {
    if ('do' in step) {
      await this.act(step)
      await this.settle()
      // A turn the part has not drawn takes the keyboard to Copy; one drawn before, found again, does not (0087).
      const turn = relayOf(this.state)?.turn
      if (relayTurnArrived(this.lastTurn, turn)) {
        this.lastTurn = turn
        this.focusPart(partButtons(this.state).find((button) => button.slot === 'copy') as PartButton)
      }
      this.followPart()
      return this.forgetChangedSelections()
    }
    this.check(step)
  }

  private async act(step: Extract<ScenarioStep, { readonly do: string }>): Promise<void> {
    if ('name' in step) this.leaveSentence(step.name)
    switch (step.do) {
      case 'click':
        return void this.activate(step)
      case 'focus':
        if (!this.present(step)) throw new Error(`nothing to focus: ${step.role} ${step.name}`)
        // The words open on the page close as the keyboard leaves them (0108).
        if (openWords(this.state).length > 0 && !openWords(this.state).some((word) => word.label === step.name)) this.editor.dispatch({ type: 'stopWriting' })
        if (step.role !== 'menuitem' && this.state.insert.open) this.editor.dispatch({ type: 'closeInsert' })
        if (step.role === 'treeitem') return this.selectRow(step.name)
        if (step.role === 'button') {
          const part = partButtons(this.state).find((button) => button.name === step.name)
          if (part !== undefined) return this.focusPart(part)
        }
        this.focused = { role: step.role, name: step.name }
        return
      case 'press': {
        const modifiers = new Set(step.modifiers ?? [])
        if (this.pressInSentence(step.key, modifiers.has('Control'))) return
        // The host's view keeps its keys: the builder passes none of them on.
        if (this.focused !== null && this.focused.role === 'button' && this.hostControl(this.focused.name)) return
        // A word is written as its field is left, and Ctrl+Enter leaves it for the selection's row (0108).
        if (step.key === 'Enter' && openWords(this.state).some((word) => word.label === this.focused?.name)) {
          this.editor.dispatch({ type: 'stopWriting' })
          return this.focusSelection()
        }
        if (step.key === 'Enter' && this.focused !== null) return void this.activate(this.focused)
        const where = this.focused?.role === 'treeitem' || this.focused?.role === 'tree' ? 'outline' : 'editor'
        const press = {
          key: step.key,
          altKey: modifiers.has('Alt'),
          ctrlKey: modifiers.has('Control'),
          metaKey: modifiers.has('Meta'),
          shiftKey: modifiers.has('Shift'),
        }
        const onRemove = this.focused?.role === 'button' && this.state.images.assets.some((image) => image.removeLabel === this.focused?.name)
        this.dispatch(actionForKey(press, where, this.state.drag !== null), `the key ${step.key}`)
        const [word] = openWords(this.state)
        if (word !== undefined) this.focused = { role: 'textbox', name: word.label }
        else if (where === 'outline') this.focusSelection()
        // A key that took away the image row the keyboard stood on -- an undo of the add, a redo of the remove -- leaves it on the first field, as a Remove that worked does.
        else if (onRemove && this.focused !== null && !this.present(this.focused)) this.focusFirstField()
        return
      }
      case 'fill': {
        // The answer box hands the editor what was pasted into it, as it is typed; a field commits as it is left.
        const box = relayBox(this.state, step)
        if (box !== undefined && box === relayOf(this.state)?.answer) this.editor.dispatch({ type: 'editRelayAnswer', text: step.text })
        else if (describeBox(this.state, step) !== undefined) this.editor.dispatch({ type: 'editChangeDescription', text: step.text })
        else this.editor.dispatch({ type: 'setProperty', key: this.field(step).key, value: step.text })
        return
      }
      case 'selectText': {
        const field = this.field(step)
        this.selections.set(field.label, { start: step.start, end: step.end, value: field.value })
        if (field.sentence !== undefined) return this.intoSentence(field, selectedIn(this.draftOf(field), step))
        this.focused = { role: step.role, name: step.name }
        return
      }
      case 'choose': {
        if (this.switcher(step)) {
          const language = this.present(step) ? this.state.languages.declared.find((candidate) => candidate.label === step.option) : undefined
          if (language === undefined) throw new Error(`no language ${step.option} in ${step.name}`)
          this.editor.dispatch({ type: 'setLanguage', locale: language.locale })
          return
        }
        const field = this.field(step)
        const option = field.options?.find((candidate) => candidate.label === step.option)
        if (option === undefined) throw new Error(`no option ${step.option} in ${step.name}`)
        this.editor.dispatch({ type: 'setProperty', key: field.key, value: option.value })
        return
      }
      case 'host': {
        const was = this.state.view
        const focused = this.focused
        const inTheMiddle =
          focused !== null && ((focused.role === 'region' && focused.name === this.middle()) || (focused.role === 'button' && this.hostControl(focused.name)))
        // What the host asks of its own view is meant to be done: one refused is a scenario that says what never happened.
        const outcome = this.editor.dispatch(step.action)
        if (!outcome.ok) throw new Error(`the host's ${step.action.type} was refused: ${outcome.message}`)
        // The middle pane swapped under the keyboard hands it to what stands there now.
        if (inTheMiddle && this.state.view !== was) this.focused = { role: 'region', name: this.middle() }
        return
      }
      case 'upload':
        return this.upload(step, step.file)
    }
  }

  private check(expectation: Extract<ScenarioStep, { readonly expect: string }>): void {
    switch (expectation.expect) {
      case 'present':
        return void expect(this.present(expectation), `${expectation.role} ${expectation.name}`).toBe(true)
      case 'absent':
        return void expect(this.present(expectation), `${expectation.role} ${expectation.name}`).toBe(false)
      case 'focused':
        expect(this.focused).toEqual({ role: expectation.role, name: expectation.name })
        return void expect(this.present(expectation)).toBe(true)
      case 'value': {
        if (this.switcher(expectation)) return void expect(this.state.languages.edited).toBe(expectation.value)
        const box = relayBox(this.state, expectation) ?? describeBox(this.state, expectation)
        if (box !== undefined) return void expect(box.value).toBe(expectation.value)
        const field = this.field(expectation)
        return void expect(field.sentence === undefined ? field.value : readOut(this.draftOf(field).text, field.sentence)).toBe(expectation.value)
      }
      case 'text':
        return void expect(this.textOf(expectation)).toContain(expectation.text)
      case 'invalid':
        return void expect(this.field(expectation).error ?? '').not.toBe('')
      case 'described':
        return void expect(this.description(expectation)).toContain(expectation.text)
      case 'document':
        return void expect(expectation.check(this.session.document()), expectation.says).toBe(true)
      case 'kept':
        return void expect(expectation.check(this.images?.kept ?? []), expectation.says).toBe(true)
    }
  }
}

/** All a state says, but for the change of language itself: which announcement this one is, and the sentence that announced it, while nothing has been said since. */
const told = ({ status, ...state }: EditorState): unknown => ({
  ...state,
  status: status.text === editorText(state.locale)('status.editorLocale') ? '' : status.text,
})

describe('the builder scenarios', () => {
  // Each scenario, every step, against the model in every language: a name
  // a scenario looks for that the state never gives would fail a framework
  // run for a reason no builder could fix.
  for (const locale of EDITOR_LOCALES) {
    for (const scenario of builderScenarios(locale)) {
      test(`${locale}: ${scenario.name}`, async () => {
        const driver = new Driver(scenario)
        for (const step of scenario.steps) await driver.step(step)
      })
      // The same steps over an editor made in the language after this one and told this one (0114), held after each to
      // one made in this: an action that kept the words, the numbers or the names of the language it was made in
      // says at that step what the other does not.
      test(`${locale}, chosen while the editor is open: ${scenario.name}`, async () => {
        const other = EDITOR_LOCALES[(EDITOR_LOCALES.indexOf(locale) + 1) % EDITOR_LOCALES.length] as EditorLocale
        const [changed, made] = [new Driver(scenario, other), new Driver(scenario)]
        for (const step of scenario.steps) {
          await changed.step(step)
          await made.step(step)
          expect(told(changed.state), JSON.stringify(step)).toEqual(told(made.state))
        }
      })
    }
  }

  // The list the framework tests run is the English one, and every
  // language has the same scenarios, step for step.
  test('are the same scenarios in every language', () => {
    // A check is a function, so the lists are compared as the data they are.
    expect(JSON.stringify(BUILDER_SCENARIOS)).toBe(JSON.stringify(builderScenarios('en')))
    const shape = (scenarios: readonly BuilderScenario[]) =>
      scenarios.map((scenario) => [scenario.name, scenario.steps.map((step) => ('do' in step ? step.do : step.expect))])
    for (const locale of EDITOR_LOCALES) expect(shape(builderScenarios(locale)), locale).toEqual(shape(BUILDER_SCENARIOS))
  })

  // A document check that already holds before any step passes whether the
  // builder did anything or not; the first one of each scenario must not,
  // unless it says it checks that something stayed as it was.
  test('check, first, something the steps change', () => {
    for (const scenario of BUILDER_SCENARIOS) {
      const first = scenario.steps.find((step) => 'expect' in step && step.expect === 'document')
      if (first === undefined || !('expect' in first) || first.expect !== 'document') continue
      expect(first.check(scenario.report()), `${scenario.name}: ${first.says}`).toBe(first.unchanged === true)
    }
  })

  // A framework's runner implements every kind of step; one no scenario
  // uses is one no runner is ever made to implement correctly.
  test('use every kind of step', () => {
    const used = new Set(BUILDER_SCENARIOS.flatMap((scenario) => scenario.steps.map((step) => ('do' in step ? step.do : step.expect))))
    expect(used).toEqual(new Set([...SCENARIO_ACTIONS, ...SCENARIO_EXPECTATIONS]))
  })

  // The task list plan 21 names: insert by keyboard, select in the
  // outline, edit the title, refuse an invalid property, move, delete with
  // focus, duplicate, undo and redo, a diagnostic linked to its component,
  // zoom -- each is a scenario.
  test('cover what plan 21 asks of every builder', () => {
    const names = BUILDER_SCENARIOS.map((scenario) => scenario.name)
    for (const required of ['insert', 'outline', 'title', 'invalid', 'move', 'delete', 'duplicate', 'undo', 'diagnostic', 'zoom']) {
      expect(
        names.some((name) => name.includes(required)),
        required,
      ).toBe(true)
    }
  })

  // The scenarios' report is valid, and diagnoses clean, so an error a
  // scenario looks for is the one it put there.
  test('start from a valid report that a scenario breaks on purpose', () => {
    const editor = createReportEditor(sessionOver(scenarioReport()))
    expect(editor.state().diagnostics).toEqual([])
    expect(componentAt(scenarioReport(), 'intro')).toBeDefined()
  })
})

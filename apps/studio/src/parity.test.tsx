import { provideZonelessChangeDetection } from '@angular/core'
import type { ApplicationRef } from '@angular/core'
import { createApplication } from '@angular/platform-browser'
import { createReportEditor, EDITOR_LOCALES, editorText, SCENARIO_PNG } from '@formancy/report-builder-core'
import { createRelay } from '@formancy/report-ai'
import type { RequestKind } from '@formancy/report-ai'
import type { EditorAction, EditorLocale, EditorState, KeptImage, OutlineNode, ReportEditor } from '@formancy/report-builder-core'
import { ReportBuilder } from '@formancy/report-builder-react'
import { openReportSession } from '@formancy/report-core'
import type { ReportSession } from '@formancy/report-core'
import { STARTER_IMAGES, STARTERS } from '@formancy/report-corpus'
import { act, cleanup, render, waitFor } from '@testing-library/react'
import { computeAccessibleDescription, computeAccessibleName, getRole } from 'dom-accessibility-api'
import { afterEach, describe, expect, test } from 'vitest'
import { StudioAngularBuilder } from './builder/angular-builder.js'
import { STUDIO_EDITOR, STUDIO_SLOT } from './builder/angular-editor.js'
import { PREVIEW_NAME } from './layout.js'
import { decodeStarters, encodeStarters } from './starters/codec.js'
import { changeExamples, exampleActions } from './starters/examples.js'
import { studioStarters } from './starters/starters.js'
import { STUDIO_CHAT } from './workspace.js'

/**
 * The two builders' accessible trees, compared in jsdom: React's and
 * Angular's mounted side by side over one editor, and the editor taken
 * through its states by its own actions, in each of its languages. At every
 * state both trees are written the same way -- each element's role, name,
 * description and states, and the text, as dom-accessibility-api reads them
 * -- and must be the same.
 *
 * What it adds to the browser gate's comparison (scripts/gate-parity.mjs),
 * which walks the starters in English in Chromium: the editor's other two
 * languages, so a word one builder says in English, or not at all, is found;
 * every kind of component the palette offers, placed, and a row of each kind
 * in every starter selected, so every kind of property form, and the
 * report's own fields, are compared, where the gate selects a text and the
 * report; and the place chooser for every kind. What it cannot see, and the gate does: a
 * name a stylesheet changes -- jsdom applies none -- focus, which the steps
 * here do not move, and the panes a narrow screen hides.
 *
 * The editor is made as the Studio makes it, with its Preview shown in the
 * design view's place (0029); a button the Studio's Preview has stands in
 * for it, the same in both -- React's builder is given it as its view, and
 * the Studio's Angular builder lends its slot for it, as it lends it to
 * the real Preview -- so the region each builder draws it in is compared,
 * and not the Preview, which is one React component in both.
 *
 * The editor keeps images as the Studio's does (0033), so both builders
 * draw Add image… and the report's images; its store answers only when the
 * walk lets it, so the state while an image is being added is compared.
 * And it is given a model as the Studio's own are, a relay with the
 * Studio's chat, so that both draw a model's translation of the language
 * the walk adds (0086) and the turn a person carries for it (0087): the
 * walk carries the turn by the editor's own actions, so the states while
 * it waits, a copy the browser refused and a paste with no object are
 * compared too. And each example change the Studio's bar offers for the
 * starter is described as the bar's press describes it, by the actions
 * `exampleActions` gives, so both boxes are compared holding its words
 * (0095).
 *
 * The normalisation is the gate's, for the same reasons
 * (apps/studio/scripts/accessible-tree.mjs): a relation by id is left out,
 * and the name and the description it gives kept; an element with no role
 * and nothing said of it -- the Angular builder's component hosts -- is
 * passed through; what is hidden from the tree is left out. Whitespace in a
 * text is one space, and a text of nothing but whitespace is none: a
 * template's line breaks, never a word.
 */

const { starters } = decodeStarters(encodeStarters(STARTERS, STARTER_IMAGES))

/** Attributes that point by id, or say the name again: what the name and the description already hold. */
const RELATIONS = new Set([
  'aria-label',
  'aria-labelledby',
  'aria-describedby',
  'aria-controls',
  'aria-owns',
  'aria-activedescendant',
  'aria-details',
  'aria-errormessage',
  'aria-flowto',
])
/** Roles that say nothing of their own. */
const ROLELESS = new Set(['generic', 'none', 'presentation'])
/** What can give an element with no role of its own a name or a description; without one, it has neither, and nothing is computed. */
const NAMING = ['aria-label', 'aria-labelledby', 'aria-describedby', 'title']

/**
 * Hidden from the tree: by `hidden` or `aria-hidden`, or never drawn. jsdom
 * applies no stylesheet here, so nothing else hides an element, and asking
 * jsdom for each element's computed style, as dom-accessibility-api's own
 * check does, made one comparison of the two trees take seconds.
 */
const hidden = (element: Element): boolean =>
  element.hasAttribute('hidden') || element.getAttribute('aria-hidden') === 'true' || ['script', 'style', 'template'].includes(element.localName)

/** A form control's value and checked state, as a person reads them. */
function control(element: Element): string[] {
  if (element instanceof HTMLInputElement && element.type === 'checkbox') return [`checked=${String(element.checked)}`]
  if (element instanceof HTMLInputElement || element instanceof HTMLTextAreaElement || element instanceof HTMLSelectElement)
    return [`value=${JSON.stringify(element.value)}`]
  return []
}

/**
 * jsdom's computed style, asked once for each kind of element. The suite
 * loads no stylesheet, and the builders set nothing but a box's geometry
 * inline, so an element's display and visibility here -- all that
 * dom-accessibility-api reads -- are its tag's, its `hidden`'s and its own
 * inline display's. Asked of jsdom for every element, as a name's
 * computation asks for each element under it, they were most of the time
 * the comparisons took: about 70 ms a reading.
 */
const styles = new Map<string, CSSStyleDeclaration>()
function getComputedStyle(element: Element, pseudo?: string | null): CSSStyleDeclaration {
  const key = [element.localName, element.hasAttribute('hidden'), element instanceof HTMLElement ? element.style.display : '', pseudo ?? ''].join('|')
  const known = styles.get(key) ?? window.getComputedStyle(element, pseudo)
  styles.set(key, known)
  return known
}
const options = { getComputedStyle, computedStyleSupportsPseudoElements: false }

/** The accessible tree under `root`, a line a node, indented two spaces a level. */
function tree(root: Element): string[] {
  const lines: string[] = []
  const visit = (node: Node, depth: number): void => {
    if (node.nodeType === Node.TEXT_NODE) {
      const text = (node.textContent ?? '').replace(/\s+/g, ' ').trim()
      if (text !== '') lines.push(`${'  '.repeat(depth)}text ${JSON.stringify(text)}`)
      return
    }
    if (!(node instanceof Element) || hidden(node)) return
    const role = getRole(node)
    const roleless = role === null || ROLELESS.has(role)
    const said = !roleless || NAMING.some((attribute) => node.hasAttribute(attribute))
    const name = said ? computeAccessibleName(node, options) : ''
    const description = said ? computeAccessibleDescription(node, options) : ''
    const kept = !roleless || name !== '' || description !== ''
    if (kept) {
      const states = [...node.attributes]
        .filter((attribute) => attribute.name.startsWith('aria-') && !RELATIONS.has(attribute.name))
        .map((attribute) => `${attribute.name}=${JSON.stringify(attribute.value)}`)
      const native = ['disabled', 'required'].filter((attribute) => node.hasAttribute(attribute))
      const focus = node instanceof HTMLElement && (node.tabIndex >= 0 || node.hasAttribute('tabindex')) ? [`tabindex=${String(node.tabIndex)}`] : []
      lines.push(
        [
          `${'  '.repeat(depth)}${role ?? node.localName} ${JSON.stringify(name)}`,
          ...(description === '' ? [] : [`description=${JSON.stringify(description)}`]),
          ...states,
          ...native,
          ...control(node),
          ...focus,
        ].join(' '),
      )
    }
    // A textarea's text is its default value, which the tree reads as its value, said above, and never as text: React writes it there and Angular does not.
    if (node instanceof HTMLTextAreaElement) return
    for (const child of node.childNodes) visit(child, kept ? depth + 1 : depth)
  }
  visit(root, 0)
  return lines
}

interface Mounted {
  readonly editor: ReportEditor
  readonly react: HTMLElement
  readonly angular: HTMLElement
  readonly app: ApplicationRef
  /** Lets the store answer for the image being added. */
  readonly release: () => void
  /** The session the editor is over, whose document a state the walk names is checked against. */
  readonly session: ReportSession
}

/** How many of the words it is asked the walk's model writes: the rest it leaves, so the review is short and its notes say so. */
const WRITTEN = 3

/**
 * What a model writes for the request `text` asks, pasted back: the first
 * `WRITTEN` words it asks written as their source behind "fr", their
 * spaces at either end kept, and nothing else.
 */
function answerTo(text: string): string {
  // The request is the briefing, a blank line, and what the run asks, which is JSON and stands last.
  const asked = JSON.parse(text.slice(text.lastIndexOf('\n\n{') + 2)) as {
    readonly into: string
    readonly words: readonly { readonly key: string; readonly source: string }[]
  }
  const words = asked.words.slice(0, WRITTEN).map(({ key, source }): [string, string] => [key, source.replace(/\S(?:[\s\S]*\S)?/, (core) => `fr ${core}`)])
  return JSON.stringify({ into: asked.into, words: Object.fromEntries(words), expressions: {} })
}

let mounted: Mounted | undefined

afterEach(() => {
  cleanup()
  mounted?.app.destroy()
  mounted?.editor.dispose()
  mounted = undefined
  document.body.replaceChildren()
})

/** What stands in for the Studio's Preview in both builders' middle: one of its controls. */
const STAND_IN = 'Download PDF'

/** The two builders, React's and the Studio's Angular one, side by side over one editor of `report` in `locale`, its Preview shown in the middle. */
async function mountBoth(report: unknown, locale: EditorLocale): Promise<Mounted> {
  const opening = openReportSession(report)
  if (!opening.ok) throw new Error('the starter did not open')
  let answer = (): void => undefined
  const images = { keep: () => new Promise<KeptImage>((resolve) => (answer = () => resolve({ ok: true }))) }
  const editor = createReportEditor(opening.session, {
    locale,
    hostView: { name: PREVIEW_NAME, shown: true, place: 'middle' },
    images,
    model: { relay: createRelay<RequestKind>(), chat: STUDIO_CHAT },
  })
  const react = document.body.appendChild(document.createElement('div'))
  render(<ReportBuilder editor={editor} hostView={<button type="button">{STAND_IN}</button>} />, { container: react })
  const angular = document.body.appendChild(document.createElement('div'))
  const lend = (slot: HTMLElement | null): void =>
    slot?.replaceChildren(Object.assign(document.createElement('button'), { type: 'button', textContent: STAND_IN }))
  const app = await createApplication({
    providers: [provideZonelessChangeDetection(), { provide: STUDIO_EDITOR, useValue: editor }, { provide: STUDIO_SLOT, useValue: lend }],
  })
  app.bootstrap(StudioAngularBuilder, angular.appendChild(document.createElement('report-studio-builder')))
  await app.whenStable()
  mounted = { editor, react, angular, app, release: () => answer(), session: opening.session }
  return mounted
}

/** Every outline row, in the outline's order. */
function rows(state: EditorState): OutlineNode[] {
  const all: OutlineNode[] = []
  const visit = (nodes: readonly OutlineNode[]): void => {
    for (const node of nodes) {
      all.push(node)
      visit(node.children)
    }
  }
  for (const region of state.outline) visit(region.nodes)
  return all
}

const select = (node: OutlineNode | null): EditorAction =>
  node === null
    ? { type: 'select', id: null }
    : node.column === undefined
      ? { type: 'select', id: node.id }
      : { type: 'select', id: node.id, column: node.column }

/**
 * Takes the editor through its states, comparing the two trees at each: as
 * opened, with the Preview in the design view's place; each of `examples`,
 * the Studio's example changes for the starter, described as the bar's
 * press describes it (0095); the design view
 * given its place back; the insert menu open (0109); the place chooser for
 * every kind it offers, each kind that has a place then placed there; every row
 * selected; a move's chooser; a condition naming no parameter, with its
 * problem, asked to be fixed, its turn waiting to be carried and every
 * Fix unavailable, then stopped (0097); a chart's series added to, a pie refused on its Kind, and its
 * colours chosen, given back and undone (0093); the signing place the
 * palette placed, a role refused on its field, Date chosen and bringing
 * its word, a side under the least refused, and the mark undone (0094);
 * page 1 given a header of its own, a text put in it from the place
 * chooser, and the page header given back (0060); a top margin the page
 * cannot hold, refused; the QR-bill --
 * the invoice's, or one added from SIX's example to a starter without one
 * -- selected, an IBAN its rules refuse refused on its field, its debtor
 * taken away and given back, the bill deleted and brought back (0039); the
 * e-invoice, where the starter has one, selected, its seller's name typed,
 * a rate refused on its field, a VAT category taken away, added, moved and
 * the three undone, its IBAN typed once for every payment code and undone,
 * and the e-invoice deleted and brought back (0044); a language the
 * report is not written in added at the report's level, chosen in the
 * bar, a row of each kind selected in it, a word written in it, and the
 * language removed (0063) -- before it is, a model asked for the words it
 * lacks, its turn waiting to be carried, a copy of it the browser refused,
 * a paste with no object and Use it anyway, its answer pasted and held
 * for review (0087), said under the report's own language, a row of it
 * accepted, Apply refused once the report moved, the answer reviewed again
 * and applied (0086); a change described in words, its turn waiting to be
 * carried, its answer pasted and held for review, what it never changes
 * said, a step refused for the step it stands on, every step accepted, the
 * review made stale by an edit, reviewed again and applied (0095); an image
 * being added, Add image… pressed while it is, and the image listed, then
 * removed; undo and redo; each pane; the
 * zoom; and the Preview shown in the middle again, a pane hidden and shown
 * beside it, the Preview placed beside the builder and back, and hidden.
 */
async function walk({ editor, react, angular, app, release, session }: Mounted, examples: readonly string[]): Promise<string[]> {
  const states: string[] = []
  const same = async (state: string): Promise<void> => {
    await app.whenStable()
    expect(tree(angular), `${state}: the Angular builder's tree, against the React builder's`).toEqual(tree(react))
    states.push(state)
  }
  /**
   * `action` dispatched, and the two trees compared under `state`'s name;
   * with `reached`, only once it holds of the editor, so that a state the
   * walk names and never reached is not compared under that name.
   */
  const dispatch = async (action: EditorAction, state: string, reached?: () => boolean): Promise<void> => {
    act(() => void editor.dispatch(action))
    if (reached !== undefined && !reached()) throw new Error(`${state}: the walk did not reach it`)
    await same(state)
  }
  /** The selected component's field at `key`, as its properties show it. */
  const field = (key: string) => editor.state().properties.fields.find((each) => each.key === key)
  /** How many items of the list at `list` its properties show, a group each: a chart's series or its colours. */
  const items = (list: string): number =>
    editor.state().properties.rows.filter((row) => 'group' in row && row.group.key.startsWith(`${list}/`) && /^\d+$/.test(row.group.key.slice(list.length + 1)))
      .length
  /** The id of the component selected, if one is. */
  const selectedId = (): string | undefined => {
    const selection = editor.state().selection
    return selection !== null && 'id' in selection ? selection.id : undefined
  }

  await same('opened, the Preview in the design view’s place')
  // Each example change the Studio's bar offers, pressed as the bar presses
  // it: its words in the change's box, the properties shown.
  for (const words of examples) {
    act(() => {
      for (const action of exampleActions(words)) editor.dispatch(action)
    })
    if (editor.state().change?.description.value !== words || editor.state().panel !== 'properties')
      throw new Error(`the example change “${words}” was not described`)
    await same(`the example change “${words}” described`)
  }
  await dispatch({ type: 'openPanel', panel: 'canvas' }, 'the design view given its place back')
  await dispatch({ type: 'openInsert' }, 'the insert menu open')
  let placedPlace: string | undefined
  for (const entry of editor.state().palette) {
    await dispatch({ type: 'startDrag', subject: { kind: entry.kind }, via: 'keyboard' }, `the place chooser for ${entry.kind}`)
    if (editor.state().drag === null || editor.state().dropTargets.length === 0) {
      await dispatch({ type: 'cancelDrag' }, `${entry.kind}: no place`)
      continue
    }
    await dispatch({ type: 'placeAt', index: 0 }, `${entry.kind} placed`)
    if (entry.kind === 'signingPlace') placedPlace = selectedId()
  }
  // The words of a text and of a column's heading, open on the page (0108):
  // a group with a field a word, and what prints data between them.
  const { boxes } = editor.state().canvas
  for (const box of [boxes.find((each) => each.kind === 'text'), boxes.find((each) => each.column !== undefined)]) {
    if (box === undefined) continue
    await dispatch({ type: 'write', id: box.id, ...(box.column === undefined ? {} : { column: box.column }) }, `the words of ${box.label} open on the page`)
    await dispatch({ type: 'stopWriting' }, `the words of ${box.label} closed`)
  }
  // One row of each kind, and one table column: each kind's property form,
  // which is what a selection changes; a second row of a kind is the same
  // form over other values.
  const kinds = new Map<string, OutlineNode>()
  for (const node of rows(editor.state()))
    if (!kinds.has(node.column === undefined ? node.kind : 'column')) kinds.set(node.column === undefined ? node.kind : 'column', node)
  for (const node of kinds.values()) await dispatch(select(node), `${node.label} selected`)

  const text = rows(editor.state()).find((node) => node.kind === 'text' && node.column === undefined)
  if (text === undefined) throw new Error('no text was placed')
  await dispatch(select(text), 'a text selected')
  await dispatch({ type: 'startDrag', subject: { id: text.id }, via: 'keyboard' }, 'the place chooser for a move')
  await dispatch({ type: 'cancelDrag' }, 'the move cancelled')
  const condition = editor.state().properties.fields.find((field) => field.kind === 'expression')
  if (condition === undefined) throw new Error('a text has no condition field')
  await dispatch({ type: 'setProperty', key: condition.key, value: 'params.missing' }, 'a condition naming no parameter')
  // A problem's Fix (0097): the condition's problem, offered one, asked
  // as a described change, whose turn waits to be carried while every Fix
  // is unavailable, and the run stopped, the condition left as it is.
  const broken = editor.state().diagnostics.find(({ fix, target }) => fix !== null && target !== null && 'id' in target && target.id === text.id)
  if (broken === undefined) throw new Error('the condition’s problem is offered no Fix')
  let fixing: Promise<unknown> = Promise.resolve()
  act(() => void (fixing = editor.askFix(broken.key)))
  await waitFor(() => expect(editor.state().change?.relay).not.toBeNull())
  if (editor.state().diagnostics.some(({ fix }) => fix?.available === true)) throw new Error('a Fix is available while the fix’s run waits')
  await same('a problem asked to be fixed, its turn waiting')
  await act(async () => {
    editor.dispatch({ type: 'stopChange' })
    await fixing
  })
  await same('the fix stopped')
  // A chart's lists (0093), where the report holds one -- a report with
  // no detail rows has nothing to chart, and the palette places none: the
  // first chart's series added to and its colours chosen, a list of groups
  // each, and a pie refused on its Kind while it has two series.
  const chart = rows(editor.state()).find((node) => node.kind === 'chart')
  if (chart !== undefined) {
    await dispatch(select(chart), 'a chart selected', () => selectedId() === chart.id && field('/chart') !== undefined)
    const series = items('/series')
    await dispatch({ type: 'addItem', key: '/series' }, 'a series added to the chart', () => items('/series') === series + 1)
    await dispatch({ type: 'setProperty', key: '/chart', value: 'pie' }, 'a pie of two series, refused on its Kind', () => field('/chart')?.error !== undefined)
    await dispatch({ type: 'addGroup', key: '/palette' }, 'the chart’s own colours chosen', () => items('/palette') > 0)
    await dispatch({ type: 'removeGroup', key: '/palette' }, 'the standard colours given back', () => items('/palette') === 0)
    await dispatch({ type: 'undo' }, 'the colours chosen again', () => items('/palette') > 0)
    await dispatch({ type: 'undo' }, "the chart's colours undone", () => items('/palette') === 0)
    await dispatch({ type: 'undo' }, "the chart's series undone", () => items('/series') === series)
  }
  // A signing place's fields (0094), where the report takes one -- a
  // report that carries an e-invoice holds none, and the palette placed
  // none: the palette's place, whose caption is the palette's word, a
  // starter's own being a person's words, which Date keeps; a role that is
  // no field key refused on its field, Date chosen, the caption following
  // it, and a side under the least refused on its field.
  const place = rows(editor.state()).find((node) => node.id === placedPlace)
  if (place !== undefined) {
    await dispatch(select(place), 'a signing place selected', () => selectedId() === place.id && field('/signer') !== undefined)
    const word = field('/caption/0/text')?.value
    await dispatch(
      { type: 'setProperty', key: '/signer', value: 'the tenant' },
      'a role that is no field key, refused on its field',
      () => field('/signer')?.error !== undefined,
    )
    await dispatch(
      { type: 'setProperty', key: '/mark', value: 'date' },
      'Date chosen for the place',
      () => field('/mark')?.value === 'date' && word !== undefined && field('/caption/0/text')?.value !== word,
    )
    await dispatch(
      { type: 'setProperty', key: '/height', value: '3' },
      'a side under the least, refused on its field',
      () => field('/height')?.error !== undefined,
    )
    await dispatch({ type: 'undo' }, 'the place’s mark undone', () => field('/mark')?.value === 'signature' && field('/caption/0/text')?.value === word)
  }
  await dispatch(select(null), 'the report selected')
  // Page 1 given a header of its own from the report's properties, which
  // no starter has (0060): its group in the outline and its band in the
  // design view, before the page header's, a place in it in the chooser, a
  // text put there, and the page header given back, taking both away.
  const choice = '/regions/firstPageHeader'
  await dispatch({ type: 'setProperty', key: choice, value: 'firstPageHeader' }, 'page 1 given a header of its own')
  await dispatch({ type: 'startDrag', subject: { kind: 'text' }, via: 'keyboard' }, 'the place chooser with page 1’s own header')
  const own = editor.state().dropTargets.findIndex(({ location }) => 'region' in location && location.region === 'firstPageHeader')
  if (own === -1) throw new Error('page 1’s own header offers a text no place')
  await dispatch({ type: 'placeAt', index: own }, 'a text in page 1’s own header')
  await dispatch(select(null), 'the report selected, page 1 printing its own header')
  await dispatch({ type: 'setProperty', key: choice, value: 'pageHeader' }, 'page 1 given the page header back')
  const margin = editor.state().properties.fields.find((field) => field.kind === 'length')
  if (margin === undefined) throw new Error('the report has no length field')
  await dispatch({ type: 'setProperty', key: margin.key, value: '400' }, 'a margin the page cannot hold, refused')
  // The invoice's bill selected from its row, or one added to a starter
  // that has none, which selects it: either way the bill's form, its row
  // and its band, in both builders.
  const billed = editor.state().outlineParts.length > 0
  await dispatch(billed ? { type: 'select', part: 'paymentPart' } : { type: 'addPart', part: 'paymentPart' }, 'the QR-bill selected')
  await dispatch({ type: 'setProperty', key: '/account/0/text', value: 'CH44 3199 9123 0008 8901 3' }, 'an IBAN SIX’s rules refuse, refused on its field')
  const debtor = editor.state().properties.rows.some((row) => 'group' in row && row.group.key === '/debtor' && row.group.fields.length > 0)
  await dispatch({ type: debtor ? 'removeGroup' : 'addGroup', key: '/debtor' }, 'the debtor taken away or given')
  await dispatch({ type: debtor ? 'addGroup' : 'removeGroup', key: '/debtor' }, 'the debtor given back or taken away')
  await dispatch({ type: 'delete' }, 'the QR-bill deleted')
  await dispatch({ type: 'undo' }, 'the QR-bill brought back')
  // An e-invoice is edited and never added (0044): the walk edits one
  // where the starter has one.
  if (editor.state().outlineParts.some((row) => row.part === 'eInvoice')) {
    await dispatch({ type: 'select', part: 'eInvoice' }, 'the e-invoice selected')
    await dispatch({ type: 'setProperty', key: '/seller/name/0/text', value: 'Muster Haustechnik GmbH' }, 'the seller’s name typed')
    await dispatch({ type: 'setProperty', key: '/vat/0/rate', value: '0.4' }, 'a rate EN 16931 refuses, refused on its field')
    const last = (editor.state().properties.rows.filter((row) => 'group' in row && /^\/vat\/\d+$/.test(row.group.key)).length - 1).toString()
    await dispatch({ type: 'removeItem', key: `/vat/${last}` }, 'a VAT category taken away')
    await dispatch({ type: 'addItem', key: '/vat' }, 'a VAT category added')
    await dispatch({ type: 'moveItem', key: `/vat/${last}`, to: 0 }, 'a VAT category moved first')
    for (const step of ['move', 'addition', 'removal'] as const) await dispatch({ type: 'undo' }, `the ${step} undone`)
    await dispatch({ type: 'setProperty', key: '/payment/iban/0/text', value: 'DE89 3704 0044 0532 0130 00' }, 'the IBAN typed once, for every payment code')
    await dispatch({ type: 'undo' }, 'the IBAN undone')
    await dispatch({ type: 'delete' }, 'the e-invoice deleted')
    await dispatch({ type: 'undo' }, 'the e-invoice brought back')
  }
  // A language added and chosen: the switch in the bar, the boxes marked
  // missing and described so, and the fields at words with their notes,
  // in a form of each kind (0063). French where the report is not written
  // in it, and Romansh where it is, as the product data sheet is (0064):
  // added to a report that declares it, the language would be refused,
  // and the walk would compare a refusal it names an addition.
  await dispatch(select(null), 'the report selected for its languages')
  const declared = new Set(editor.state().languages.declared.map(({ locale }) => locale))
  const language = ['fr-CH', 'rm-CH'].find((locale) => !declared.has(locale))
  if (language === undefined) throw new Error('the report is written in every language the walk adds')
  await dispatch({ type: 'setProperty', key: '/translations/-', value: language }, 'a language added')
  if (editor.state().languages.declared.length !== declared.size + 1) throw new Error(`${language} was not added`)
  await dispatch({ type: 'setLanguage', locale: language }, 'the language added shown')
  for (const node of kinds.values()) await dispatch(select(node), `${node.label} selected in the language added`)
  await dispatch(select(text), 'a text selected in the language added')
  const word = editor.state().properties.fields.find((field) => field.missing === true)
  if (word === undefined) throw new Error('a text in the language added shows no word to write')
  await dispatch({ type: 'setProperty', key: word.key, value: 'Mot' }, 'a word written in the language added')
  // A model's translation of the rest, asked at the foot of the properties
  // (0086), each state the walk names held of the editor before both trees
  // are compared at it: a walk that compared another state under its name
  // would pass two builders that differ where it says they agree.
  let asking: Promise<unknown> = Promise.resolve()
  act(() => void (asking = editor.askTranslation()))
  await waitFor(() => expect(editor.state().translation?.relay).not.toBeNull())
  await same('a model’s turn waiting to be carried')
  const request = editor.state().translation?.relay?.copy.text ?? ''
  await dispatch(
    { type: 'copyRelay', text: request, copied: false },
    'a copy of the request the browser refused',
    () => editor.state().translation?.relay?.status !== '',
  )
  await dispatch({ type: 'editRelayAnswer', text: 'Here is the French.' }, 'a paste with no object in it')
  await dispatch({ type: 'answerRelay' }, 'the paste checked, Use it anyway offered', () => editor.state().translation?.relay?.anyway != null)
  await dispatch({ type: 'editRelayAnswer', text: answerTo(request) }, 'the answer pasted')
  await act(async () => {
    editor.dispatch({ type: 'answerRelay' })
    await asking
  })
  const row = editor.state().translation?.review?.rows[0]
  if (row === undefined) throw new Error('the model’s answer holds no row to review')
  await same('a model’s translation held for review')
  const ownLanguage = editor.state().languages.declared.find((each) => each.own)?.locale ?? ''
  const languageName = editor.state().languages.declared.find((each) => each.locale === language)?.name ?? language
  await dispatch({ type: 'setLanguage', locale: ownLanguage }, 'the review held, said under the report’s own language', () => {
    const now = editor.state()
    return (
      now.languages.edited === ownLanguage && now.translation?.status === editorText(now.locale)('translation.status.elsewhereHeld', { language: languageName })
    )
  })
  await dispatch({ type: 'setLanguage', locale: language }, 'the review held, back in its language')
  await dispatch({ type: 'acceptTranslation', key: row.key, accepted: true }, 'a row of it accepted')
  await dispatch({ type: 'setProperty', key: word.key, value: 'Autre mot' }, 'the report moved under the review')
  await dispatch({ type: 'applyTranslation' }, 'Apply refused, the report having moved', () => editor.state().translation?.review?.reviewAgain != null)
  await dispatch({ type: 'reviewTranslationAgain' }, 'the answer reviewed again')
  const written = (): string | undefined =>
    session
      .document()
      .translations?.find((each) => each.locale === language)
      ?.words.find((entry) => entry.word === row.source)?.text
  await dispatch({ type: 'applyTranslation' }, 'the accepted word applied', () => editor.state().translation?.review == null && written() === row.text)
  await dispatch({ type: 'removeLanguage', locale: language }, 'the language removed')
  await dispatch(select(null), 'the report selected again')
  // A change a person describes in words, above the translation (0095),
  // carried by hand as the Studio carries every turn: the answer declares
  // a style, gives the text the walk placed that style, which stands on the
  // first, sets the account every payment code shares, which no described
  // change may, and changes a component no report holds, which the
  // proposal refuses into its notes.
  const change = () => editor.state().change
  await dispatch({ type: 'editChangeDescription', text: 'Set the text smaller.' }, 'a change described', () => change()?.ask.available === true)
  let changing: Promise<unknown> = Promise.resolve()
  act(() => void (changing = editor.askChange()))
  await waitFor(() => expect(change()?.relay).not.toBeNull())
  await same('a described change’s turn waiting to be carried')
  const steps = [
    { command: 'putStyle', args: ['walk-small', { size: 9 }] },
    { command: 'updateComponent', args: [text.id, 'text', { style: 'walk-small' }] },
    { command: 'setPaymentAccount', args: ['CH44 3199 9123 0008 8901 2'] },
    { command: 'updateComponent', args: ['nowhere', 'text', { style: 'walk-small' }] },
  ]
  await dispatch({ type: 'editRelayAnswer', text: JSON.stringify({ steps }) }, 'a change’s answer pasted')
  await act(async () => {
    editor.dispatch({ type: 'answerRelay' })
    await changing
  })
  const [, standing] = change()?.review?.rows ?? []
  if (standing === undefined || change()?.reaching.length === 0 || change()?.notes.length === 0)
    throw new Error('the change’s answer holds no step standing on another, or nothing never changed, or no note')
  await same('a described change held for review')
  await dispatch(
    { type: 'acceptChange', key: standing.key, accepted: true },
    'a step refused, the one it stands on left out',
    () => change()?.review?.rows.some((row) => row.refused !== null) === true,
  )
  await dispatch({ type: 'acceptAllChanges' }, 'every step of the change accepted')
  await dispatch({ type: 'setProperty', key: '/title', value: 'Moved' }, 'the change’s review made stale by an edit', () => change()?.review?.stale === true)
  await dispatch({ type: 'reviewChangeAgain' }, 'the change reviewed again', () => change()?.review?.stale === false)
  await dispatch(
    { type: 'applyChange' },
    'the accepted steps applied',
    () => change()?.review == null && session.document().styles.some((style) => style.id === 'walk-small'),
  )
  const file = { name: 'logo.png', size: SCENARIO_PNG.length, arrayBuffer: async () => Uint8Array.from(SCENARIO_PNG).buffer }
  let adding: Promise<unknown> = Promise.resolve()
  act(() => void (adding = editor.addImage(file)))
  await waitFor(() => expect(editor.state().images.adding).toBe('logo.png'))
  await same('an image being added')
  await dispatch({ type: 'chooseImage' }, 'Add image… pressed while an image is being added')
  await act(async () => {
    release()
    await adding
  })
  const added = editor.state().images.assets.at(-1)
  if (added === undefined || editor.state().images.adding !== null) throw new Error('the image was not added')
  await same('an image added, listed under the report’s properties')
  await dispatch({ type: 'removeImage', asset: added.id }, 'the image removed')
  await dispatch({ type: 'undo' }, 'undone')
  await dispatch({ type: 'redo' }, 'redone')
  for (const panel of ['canvas', 'data', 'properties', 'diagnostics', 'outline'] as const) await dispatch({ type: 'openPanel', panel }, `the ${panel} pane`)
  await dispatch({ type: 'zoomIn' }, 'zoomed in')
  await dispatch({ type: 'showHostView' }, 'the Preview shown in the middle again')
  await dispatch({ type: 'hidePanel', panel: 'outline' }, 'the outline hidden beside the Preview')
  await dispatch({ type: 'openPanel', panel: 'outline' }, 'the outline shown beside it again')
  await dispatch({ type: 'placeHostView', place: 'beside' }, 'the Preview placed beside the builder')
  await dispatch({ type: 'placeHostView', place: 'middle' }, 'the Preview placed back in the middle')
  await dispatch({ type: 'hideHostView' }, 'the Preview hidden')
  return states
}

describe('the two builders, side by side over one editor', () => {
  // A builder that names, describes or marks anything otherwise than the
  // other -- in any language, at any state the editor reaches -- fails
  // here, with the state and the lines that differ.
  for (const locale of EDITOR_LOCALES) {
    for (const starter of studioStarters(starters)) {
      test(`${locale}, ${starter.id}: draw one accessible tree at every state`, async () => {
        const states = await walk(await mountBoth(starter.report, locale), changeExamples(starter.id))
        // Each of the starter's example changes described, so that both builders' boxes are compared holding its words (0095).
        expect(states).toEqual(expect.arrayContaining(changeExamples(starter.id).map((words) => `the example change “${words}” described`)))
        // The guard on the guard: a walk that stopped early compared fewer states than it names.
        expect(states).toEqual(
          expect.arrayContaining([
            'opened, the Preview in the design view’s place',
            'a condition naming no parameter',
            'a problem asked to be fixed, its turn waiting',
            'the fix stopped',
            'page 1 given a header of its own',
            'a text in page 1’s own header',
            'page 1 given the page header back',
            'a margin the page cannot hold, refused',
            'the QR-bill selected',
            'the QR-bill deleted',
            'the language added shown',
            'a word written in the language added',
            'a model’s turn waiting to be carried',
            'the paste checked, Use it anyway offered',
            'a model’s translation held for review',
            'Apply refused, the report having moved',
            'the accepted word applied',
            'a described change’s turn waiting to be carried',
            'a described change held for review',
            'a step refused, the one it stands on left out',
            'the change’s review made stale by an edit',
            'the accepted steps applied',
            'an image being added',
            'the image removed',
            'zoomed in',
            'the Preview hidden',
          ]),
        )
        // A further table has a place in every starter with detail rows but an e-invoice, whose one table is its lines (0062), and none
        // in a starter without them: a walk that found none where there is one would compare the place chooser and never a second
        // table's rows, its columns or its condition.
        const invoice = starter.report.eInvoice !== undefined
        expect(states).toContain(starter.report.datasets.detail !== undefined && !invoice ? 'table placed' : 'table: no place')
        // A signing place has a place in every starter but an e-invoice, which none of its parties signs (0094): a walk that found
        // none where there is one would compare the palette's entry and never a place's fields.
        expect(states).toEqual(
          expect.arrayContaining(invoice ? ['signingPlace: no place'] : ['signingPlace placed', 'a signing place selected', 'Date chosen for the place']),
        )
        // The bill the walk selected is the one the starter has, or SIX's example added to it, and the e-invoice the one it has, edited:
        // an e-invoice in euro takes no bill of SIX's example, which asks for francs.
        expect(mounted?.editor.state().outlineParts.map((row) => row.part)).toEqual(
          invoice ? [...(starter.report.paymentPart === undefined ? [] : ['paymentPart']), 'eInvoice'] : ['paymentPart'],
        )
        if (invoice)
          expect(states).toEqual(
            expect.arrayContaining([
              'the e-invoice selected',
              'a VAT category moved first',
              'the IBAN typed once, for every payment code',
              'the e-invoice brought back',
            ]),
          )
      })
    }
  }

  // The serialisation is the comparison: one that wrote nothing, or lost
  // the names, would pass two builders that differed.
  test('write a tree with every control in it, named', async () => {
    const both = await mountBoth(studioStarters(starters)[0]?.report, 'en')
    const lines = tree(both.react)
    expect(lines[0]).toBe('region "Report editor"')
    expect(lines).toEqual(
      expect.arrayContaining([
        expect.stringMatching(/^ +toolbar "Report tools"/),
        expect.stringMatching(/^ +tree "Outline"/),
        // The title that names an icon is given again as its description by
        // dom-accessibility-api, and not by Chromium.
        expect.stringMatching(/^ +button "Undo" .*aria-disabled="true"/),
      ]),
    )
    // and the host's view, in both: a builder that drew the region and not
    // what the host gave it -- Angular's slot never filled -- fails here.
    await both.app.whenStable()
    for (const drawn of [lines, tree(both.angular)])
      expect(drawn).toEqual(
        expect.arrayContaining([
          expect.stringMatching(/^ +region "Preview" tabindex=-1$/),
          expect.stringMatching(new RegExp(`^ +button "${STAND_IN}" tabindex=0$`)),
        ]),
      )
  })
})

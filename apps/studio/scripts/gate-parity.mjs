// The two builders' accessible trees, compared in Chromium: what makes
// "equivalent accessible controls", plan 25.1's middle clause of release
// gate G3, fail when it stops being true. Until this, the shared scenarios
// held the builders to each other only where a scenario finds a control by
// role and name (0012); a control no scenario names, a description, a
// state, or a name the browser computes otherwise than jsdom was held by
// nothing, and the review that found the builders apart found it by reading
// both.
//
// For every starter the picker offers, each builder is opened on a page of
// its own -- so nothing done in one builder is in the editor the other is
// shown -- and walked through the same states by the same steps, every
// element found by role and accessible name (STATES below). At each state
// the editor's region is read twice, and each reading must be the same in
// React and in Angular:
//
//   - Playwright's accessibility snapshot, `locator.ariaSnapshot()`, as the
//     README's pictures record it: each role and name, the states it prints
//     ([disabled], [selected], [level], [invalid], [checked], [expanded]),
//     and the text. It holds no id, and is compared as it is.
//   - Chromium's own tree, read over the DevTools protocol and written by
//     accessible-tree.mjs, whose header says its normalisation: what the
//     snapshot leaves out -- each description, a field's value, whether it
//     is required, what can take focus and what has it -- and each name as
//     Chromium computes it rather than as Playwright does. Chromium puts a
//     stylesheet's text-transform into a name it takes from text on the
//     page and Playwright does not: that is how the React builder's outline
//     groups, named after report-builder.css's capitals, were "BODY" where
//     the Angular builder's were "Body", which Playwright's snapshot alone
//     never showed.
//
// And at each state, in both builders, Chromium's tree is the same with the
// page's text-transform switched off: a name is the builder's words, never
// its host's typography. The count of problems, named after the Studio's
// capitals in both builders alike, was "PROBLEMS" -- equal, and wrong.
//
// Where the Preview stands in the builder's middle (0029) -- every starter
// opens with it there in both passes -- the region it stands in is the
// builder's, and is compared by its role, name and states; what is in it is
// the Studio's one Preview in both builders, whose status and pages move
// while it prints, and is left out of both readings (accessible-tree.mjs's
// `prune`). The next state takes the design view back from the toolbar, so
// the states after it compare the design view as they did before.
//
// Since the Studio's editors carry a model's turn through a relay (0087),
// the walk asks one for the words of a language it adds, and compares the
// turn waiting, the report's own language chosen and the added one again
// from the keyboard on the switch -- which the turn, found again, leaves
// there in both -- a paste with no object and Use it anyway, and the
// review the answer pasted brings.
//
// Since a person may describe a change in words (0095), the walk first
// describes one of the text it placed and compares the turn waiting
// inside the change's part, the answer pasted -- a style declared, the
// text given it, the account set and a component the report does not
// hold -- held for review with what a described change never changes,
// its rows and its notes, the step that stands on the first accepted
// alone and refused its toggle, every step accepted, and the steps
// applied. The Preview's switch between the report as it is and with the
// accepted changes is the Studio's, in its one Preview, which neither
// reading holds.
//
// Since a model may be asked to fix a problem (0097), the walk presses the
// Fix beside the problem of the condition it typed and compares the fix's
// turn waiting inside the change's part, then the run stopped, before the
// condition is undone.
//
// Run in the first pass of each layout report-builder.css draws the builder
// in (gate-page.mjs's `passes()`): one pane at a time, where a step shows
// the pane it needs from the toolbar as a person would, and every pane side
// by side. Chromium only, as the gate is: the protocol is Chromium's, and a
// browser added to scripts/browsers.mjs brings this half of the parity
// checks to write for it.

import { modelBriefing } from '@formancy/report-ai'
import { decode } from '../../../scripts/pictures/aria-text.mjs'
import { FONT_FILE } from '../../../scripts/web-fonts.mjs'
import { difference, pruned, treeLines } from './accessible-tree.mjs'
import { changeAnswer } from './gate-carry.mjs'
import { builder, designViewOf, editorOf, frames, insertItem, open, said, showing, view } from './gate-steps.mjs'
import { answerTo } from './gate-translate.mjs'

const FRAMEWORKS = ['React', 'Angular']

/** How long a reading may take to settle, after the step that brought its state: zoneless Angular draws a frame or two later. */
const SETTLE = 5_000

const tools = (editor) => editor.getByRole('toolbar', { name: 'Report tools', exact: true })
const treeOf = (editor) => editor.getByRole('tree', { name: 'Outline', exact: true })
const changePart = (editor) => editor.getByRole('group', { name: said('change.label'), exact: true })

/** What the walk describes of the text it placed. */
const DESCRIBED = 'Make this text smaller.'
/** A style no starter declares, which the answer's first step declares and its second stands on. */
const SMALL = 'walk-small'
/** An account no step of a described change may set: SIX's other example, a valid IBAN that is not the bills'. */
const ELSEWHERE = 'CH93 0076 2011 6238 5295 7'

/**
 * The steps the walk answers `request` with, the request box's text: a
 * style declared, the text selected -- the one the walk placed, by the id
 * the request names -- given it, which stands on the first, the account
 * set, which a described change never does, and a component the report
 * does not hold, refused among the notes. Two rows in every starter.
 */
function walkSteps(request) {
  const selected = JSON.parse(request.slice(modelBriefing('change').length + 2)).selected?.component
  return [
    { command: 'putStyle', args: [SMALL, { size: 9 }] },
    { command: 'updateComponent', args: [selected, 'text', { style: SMALL }] },
    { command: 'setPaymentAccount', args: [ELSEWHERE] },
    { command: 'updateComponent', args: ['nowhere', 'text', { style: SMALL }] },
  ]
}

/** The toggle of the review's `n`th step, whatever its summary: the catalogue's sentence up to the summary. */
function toggleOf(n) {
  const start = said('change.acceptOne', { step: said('change.step', { n }), summary: '' })
  return new RegExp(`^${start.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`)
}

/**
 * The states, in the order each builder is walked through them, each with
 * the step that brings it from the one before. `walk.placed` is the name of
 * the text the place chooser places: "New text", or the report's own words
 * for it in a starter written in German.
 */
const STATES = [
  {
    state: 'the starter opened',
    step: async ({ page, url, id, framework, editor }) => {
      await page.goto(url, { waitUntil: 'load' })
      await view(page, 'Build the template')
      await open(page, id)
      await builder(page, framework)
      await tools(editor).waitFor()
    },
  },
  {
    state: 'the design view shown from the toolbar, in the Preview’s place',
    step: async ({ page, editor }) => {
      await tools(editor).getByRole('button', { name: 'Design view', exact: true }).click()
      await designViewOf(page).waitFor()
    },
  },
  {
    state: 'the insert menu open',
    step: async ({ editor }) => void (await insertItem(editor, 'Text')),
  },
  {
    state: 'the place chooser open from the insert menu',
    step: async ({ page, editor }) => {
      const text = await insertItem(editor, 'Text')
      await text.focus()
      await page.keyboard.press('Enter')
      await editor.getByRole('dialog', { name: 'Insert Text: choose a place', exact: true }).waitFor()
    },
  },
  {
    state: 'a text placed at the first place, by the keyboard, selected',
    step: async (walk) => {
      await walk.page.keyboard.press('Enter')
      await walk.editor.getByRole('dialog').waitFor({ state: 'detached' })
      const row = treeOf(walk.editor).getByRole('treeitem', { selected: true })
      await row.waitFor()
      walk.placed = decode(await row.ariaSnapshot())[0]?.name
    },
  },
  { state: 'the first row selected with Home', step: ({ page }) => page.keyboard.press('Home') },
  {
    state: 'the placed text selected again with a click',
    step: async ({ editor, placed }) => {
      await (await showing(editor, 'Outline', treeOf(editor))).getByRole('treeitem', { name: placed, exact: true }).click()
      await treeOf(editor).getByRole('treeitem', { name: placed, exact: true, selected: true }).waitFor()
    },
  },
  {
    state: 'Move to… open for it',
    step: async ({ editor, placed }) => {
      await tools(editor).getByRole('button', { name: 'Move to…', exact: true }).click()
      await editor.getByRole('dialog', { name: `Move ${String(placed)}: choose a place`, exact: true }).waitFor()
    },
  },
  {
    state: 'a condition naming no parameter, its problem listed',
    step: async ({ page, editor, placed }) => {
      await page.keyboard.press('Escape')
      await editor.getByRole('dialog').waitFor({ state: 'detached' })
      const condition = await showing(editor, 'Properties', editor.getByRole('textbox', { name: 'Show only when', exact: true }))
      await condition.fill('params.missing')
      await condition.press('Tab')
      await showing(
        editor,
        'Problems',
        editor.getByRole('list', { name: 'Problems', exact: true }).getByRole('button', { name: `Error: ${String(placed)}`, exact: true }),
      )
    },
  },
  {
    state: 'that problem followed to its component',
    step: ({ editor, placed }) =>
      editor
        .getByRole('list', { name: 'Problems', exact: true })
        .getByRole('button', { name: `Error: ${String(placed)}`, exact: true })
        .click(),
  },
  {
    state: 'that problem asked to be fixed from its Fix, its turn waiting inside the change’s part',
    step: async ({ editor, placed }) => {
      const fix = editor
        .getByRole('list', { name: 'Problems', exact: true })
        .getByRole('button', { name: said('fix.askOne', { problem: `Error: ${String(placed)}` }), exact: true })
      await (await showing(editor, 'Problems', fix)).click()
      await changePart(editor)
        .getByRole('region', { name: said('relay.title'), exact: true })
        .waitFor()
    },
  },
  {
    state: 'the fix stopped',
    step: async ({ editor }) => {
      const part = changePart(editor)
      await (await showing(editor, 'Properties', part.getByRole('button', { name: said('change.stop'), exact: true }))).click()
      await part.getByRole('region', { name: said('relay.title'), exact: true }).waitFor({ state: 'detached' })
    },
  },
  {
    state: 'the condition undone',
    step: async ({ editor, placed }) => {
      await tools(editor).getByRole('button', { name: 'Undo', exact: true }).click()
      await editor.getByRole('button', { name: `Error: ${String(placed)}`, exact: true }).waitFor({ state: 'detached' })
    },
  },
  {
    state: 'a top margin too large for the page, refused with its error',
    step: async ({ editor }) => {
      await (await showing(editor, 'Properties', editor.getByRole('button', { name: 'Report', exact: true }))).click()
      const margin = editor.getByRole('spinbutton', { name: 'Top margin (mm)', exact: true })
      await margin.fill('400')
      await margin.press('Tab')
      // The live region says why, in the field's words, once the editor has refused it.
      await editor
        .getByRole('status')
        .filter({ hasText: /^Top margin \(mm\): / })
        .waitFor()
    },
  },
  {
    // The invoice's bill from its row after the regions; the e-invoice's e-invoice from its row, an e-invoice in euro taking no bill of SIX's example, which asks for francs (0044); any other starter given SIX's example from its own properties, which selects it, the keyboard on its IBAN (0039).
    state: 'a payment part selected, its row after the regions: the QR-bill, or the e-invoice',
    step: async ({ editor }) => {
      const tree = await showing(editor, 'Outline', treeOf(editor))
      const row = tree.getByRole('treeitem', { name: 'Payment part', exact: true })
      const invoice = tree.getByRole('treeitem', { name: 'E-invoice', exact: true })
      if ((await row.count()) === 1) await row.click()
      else if ((await invoice.count()) === 1) await invoice.click()
      else {
        // The outline shown from the toolbar put the keyboard on a row, which selected it: the report's own properties are a button away.
        await showing(editor, 'Properties', editor.getByRole('form'))
        const report = editor.getByRole('button', { name: 'Report', exact: true })
        if ((await report.count()) === 1) await report.click()
        await (await showing(editor, 'Properties', editor.getByRole('button', { name: 'Add QR-bill', exact: true }))).click()
      }
      await showing(editor, 'Properties', editor.getByRole('textbox', { name: 'IBAN', exact: true }))
    },
  },
  {
    state: 'an IBAN with a wrong check digit refused on its field',
    step: async ({ editor }) => {
      const iban = await showing(editor, 'Properties', editor.getByRole('textbox', { name: 'IBAN', exact: true }))
      await iban.fill('CH44 3199 9123 0008 8901 3')
      await iban.press('Tab')
      // The live region says why, in the field's words, once the editor has refused it.
      await editor
        .getByRole('status')
        .filter({ hasText: /^IBAN: / })
        .waitFor()
    },
  },
  {
    // The e-invoice's VAT categories a list (0044): its last taken away, the keyboard on the list's Add, which the starter's four breakdowns
    // had left unavailable; then one added, the keyboard on its identifier. Walked where the starter has an e-invoice.
    state: 'a VAT category taken away from the e-invoice',
    only: async ({ editor }) =>
      (await (await showing(editor, 'Outline', treeOf(editor))).getByRole('treeitem', { name: 'E-invoice', exact: true }).count()) === 1,
    step: async ({ editor }) => {
      await (await showing(editor, 'Outline', treeOf(editor))).getByRole('treeitem', { name: 'E-invoice', exact: true }).click()
      const removed = (await showing(editor, 'Properties', editor.getByRole('form'))).getByRole('button', { name: /^Remove VAT category \d+$/ }).last()
      await removed.click()
      await editor
        .getByRole('status')
        .filter({ hasText: /^Removed VAT category \d+\.$/ })
        .waitFor()
    },
  },
  {
    state: 'a VAT category added to the e-invoice',
    only: async ({ editor }) => (await editor.getByRole('button', { name: 'Add VAT category', exact: true }).count()) === 1,
    step: async ({ editor }) => {
      await (await showing(editor, 'Properties', editor.getByRole('button', { name: 'Add VAT category', exact: true }))).click()
      await editor
        .getByRole('status')
        .filter({ hasText: /^Added VAT category \d+\.$/ })
        .waitFor()
    },
  },
  {
    state: 'a rate EN 16931 refuses, refused on its field',
    only: async ({ editor }) => (await editor.getByRole('textbox', { name: 'VAT category 1: rate in per cent', exact: true }).count()) === 1,
    step: async ({ editor }) => {
      const rate = await showing(editor, 'Properties', editor.getByRole('textbox', { name: 'VAT category 1: rate in per cent', exact: true }))
      await rate.fill('0.4')
      await rate.press('Tab')
      // The live region says why, in the field's words, once the editor has refused it.
      await editor
        .getByRole('status')
        .filter({ hasText: /^VAT category 1: rate in per cent: / })
        .waitFor()
    },
  },
  {
    // The placed text selected again and a change of it described, before the translation's: an editor holds one model's run and one review at a time.
    state: 'a change of the placed text described, its turn waiting to be carried inside the change’s part',
    step: async ({ editor, placed }) => {
      await (await showing(editor, 'Outline', treeOf(editor))).getByRole('treeitem', { name: placed, exact: true }).click()
      await treeOf(editor).getByRole('treeitem', { name: placed, exact: true, selected: true }).waitFor()
      const part = changePart(editor)
      await (await showing(editor, 'Properties', part.getByRole('textbox', { name: said('change.describe'), exact: true }))).fill(DESCRIBED)
      await part.getByRole('button', { name: said('change.ask'), exact: true }).click()
      await part.getByRole('region', { name: said('relay.title'), exact: true }).waitFor()
    },
  },
  {
    state: 'the change’s answer pasted and checked, held for review: what it never changes, its rows and its notes',
    step: async ({ editor }) => {
      const relay = changePart(editor).getByRole('region', { name: said('relay.title'), exact: true })
      const request = await relay.getByRole('textbox', { name: said('relay.request'), exact: true }).inputValue()
      await relay.getByRole('textbox', { name: said('relay.answer'), exact: true }).fill(changeAnswer(walkSteps(request)))
      await relay.getByRole('button', { name: said('relay.check'), exact: true }).click()
      await editor.getByRole('region', { name: said('change.heading', { count: 2 }), exact: true }).waitFor()
    },
  },
  {
    state: 'the step that stands on another accepted alone, refused its toggle in report-core’s sentence',
    step: async ({ editor }) => {
      const review = editor.getByRole('region', { name: said('change.heading', { count: 2 }), exact: true })
      await (await showing(editor, 'Properties', review.getByRole('button', { name: toggleOf(2) }))).click()
      await editor
        .getByRole('status')
        .filter({ hasText: said('change.cannotStand', { step: said('change.step', { n: 2 }), reason: '' }).trimEnd() })
        .waitFor()
    },
  },
  {
    state: 'every step of the change accepted',
    step: async ({ editor }) => {
      const review = editor.getByRole('region', { name: said('change.heading', { count: 2 }), exact: true })
      await review.getByRole('button', { name: said('change.acceptAll'), exact: true }).click()
      await review.getByRole('button', { name: toggleOf(2), pressed: true }).waitFor()
    },
  },
  {
    state: 'the accepted steps applied, the review gone',
    step: async ({ editor }) => {
      const review = editor.getByRole('region', { name: said('change.heading', { count: 2 }), exact: true })
      await review.getByRole('button', { name: said('change.apply', { count: 2 }), exact: true }).click()
      await review.waitFor({ state: 'detached' })
    },
  },
  {
    // French where the starter is not written in it, Romansh where it is, as the jsdom walk adds one (parity.test.tsx).
    state: 'a model asked for the words of a language added, its turn waiting to be carried',
    step: async (walk) => {
      const { editor } = walk
      const add = editor.getByRole('textbox', { name: said('field.addLanguage'), exact: true })
      const toReport = editor.getByRole('button', { name: said('properties.report'), exact: true })
      await showing(editor, 'Properties', add.or(toReport).first())
      if ((await toReport.count()) === 1) await toReport.click()
      const switcher = editor.getByRole('combobox', { name: said('language.label'), exact: true })
      const declared = (await switcher.count()) === 1 ? await switcher.locator('option').evaluateAll((options) => options.map((option) => option.value)) : []
      const language = declared.includes('fr-CH') ? 'rm-CH' : 'fr-CH'
      await add.fill(language)
      await add.press('Tab')
      await switcher.selectOption(language)
      const part = await showing(editor, 'Properties', editor.getByRole('group', { name: said('translation.label'), exact: true }))
      await part.getByRole('button', { name: /^Ask a model for the missing words: \d+$/ }).click()
      await editor.getByRole('region', { name: said('relay.title'), exact: true }).waitFor()
    },
  },
  {
    state: 'the report’s own language and the one added again while the turn waits, the keyboard left on the switch',
    step: async ({ editor }) => {
      const switcher = editor.getByRole('combobox', { name: said('language.label'), exact: true })
      const relay = editor.getByRole('region', { name: said('relay.title'), exact: true })
      const [own] = await switcher.locator('option').evaluateAll((options) => options.map((option) => option.value))
      const added = await switcher.inputValue()
      await switcher.focus()
      await switcher.selectOption(own ?? '')
      await relay.waitFor({ state: 'detached' })
      await switcher.selectOption(added)
      await relay.waitFor()
    },
  },
  {
    state: 'a paste with no object in it checked, Use it anyway offered',
    step: async ({ editor }) => {
      const relay = editor.getByRole('region', { name: said('relay.title'), exact: true })
      await relay.getByRole('textbox', { name: said('relay.answer'), exact: true }).fill('Here is the translation.')
      await relay.getByRole('button', { name: said('relay.check'), exact: true }).click()
      await relay.getByRole('button', { name: said('relay.anyway'), exact: true }).waitFor()
    },
  },
  {
    state: 'the answer pasted and checked, a model’s translation held for review',
    step: async ({ editor }) => {
      const relay = editor.getByRole('region', { name: said('relay.title'), exact: true })
      const request = await relay.getByRole('textbox', { name: said('relay.request'), exact: true }).inputValue()
      await relay.getByRole('textbox', { name: said('relay.answer'), exact: true }).fill(answerTo(request, new Map()))
      await relay.getByRole('button', { name: said('relay.check'), exact: true }).click()
      await editor.getByRole('region', { name: /: a model’s translation, words to review: \d+$/ }).waitFor()
    },
  },
  ...['Outline', 'Design view', 'Properties', 'Problems'].map((pane) => ({
    state: `the ${pane} pane shown from the toolbar`,
    step: ({ editor }) => tools(editor).getByRole('button', { name: pane, exact: true }).click(),
  })),
]

/** The host's view a builder draws in its middle: the region the Preview stands in, whose content is the Studio's. */
const HOST_VIEW = { role: 'region', name: 'Preview' }

/** Chromium's own tree of the editor, as accessible-tree.mjs writes it. */
async function chromiumTree(cdp) {
  const { nodes } = await cdp.send('Accessibility.getFullAXTree')
  return treeLines(nodes, { role: 'region', name: 'Report editor', prune: HOST_VIEW })
}

/** Both readings of the editor as the page stands. */
async function readings(page, cdp) {
  return { snapshot: pruned((await editorOf(page).ariaSnapshot()).split('\n'), HOST_VIEW), chromium: await chromiumTree(cdp) }
}

/**
 * Every text-transform on the page switched off, until the returned handle
 * is let go of: a constructed stylesheet, which the demo's policy does not
 * govern, where a `<style>` added to the page is refused by it (0051) and
 * would switch nothing off. A rule that did not take throws, rather than
 * comparing the tree as styled with itself.
 */
async function untransformed(page) {
  return page.evaluateHandle(() => {
    const sheet = new CSSStyleSheet()
    sheet.replaceSync('*, *::before, *::after { text-transform: none !important; }')
    document.adoptedStyleSheets = [...document.adoptedStyleSheets, sheet]
    const still = [...document.querySelectorAll('*')].find((element) => getComputedStyle(element).textTransform !== 'none')
    if (still !== undefined) throw new Error(`text-transform is still ${getComputedStyle(still).textTransform} on a ${still.localName} with it switched off`)
    return sheet
  })
}

/**
 * The readings once two in a row, 100 ms apart, are the same, within
 * SETTLE; then Chromium's tree again with every text-transform on the page
 * switched off, which a builder's names must not notice. A state that never
 * settles is compared as it last stood, and a reading that fails throws.
 */
async function settled(page, cdp) {
  const deadline = Date.now() + SETTLE
  let before = await readings(page, cdp)
  for (;;) {
    await page.waitForTimeout(100)
    const now = await readings(page, cdp)
    if (JSON.stringify(now) === JSON.stringify(before) || Date.now() > deadline) {
      const sheet = await untransformed(page)
      try {
        await frames(page)
        return { ...now, untransformed: await chromiumTree(cdp) }
      } finally {
        await sheet.evaluate((added) => {
          document.adoptedStyleSheets = document.adoptedStyleSheets.filter((each) => each !== added)
        })
        await frames(page)
      }
    }
    before = now
  }
}

/**
 * One builder walked through STATES on a page of its own, over the starter
 * `id`: the readings at each state it reached, and what stopped it, if
 * anything did.
 */
async function walked(browser, url, { id, framework, viewport, refuseFonts }) {
  const page = await browser.newPage({ viewport })
  page.setDefaultTimeout(30_000)
  if (refuseFonts) await page.route(FONT_FILE, (route) => route.abort())
  const cdp = await page.context().newCDPSession(page)
  const reached = new Map()
  try {
    const walk = { page, url, id, framework, editor: editorOf(page), placed: undefined }
    for (const { state, step, only } of STATES) {
      try {
        if (only !== undefined && !(await only(walk))) continue
        await step(walk)
        reached.set(state, await settled(page, cdp))
      } catch (error) {
        return { reached, stopped: { state, why: error instanceof Error ? error.message.split('\n')[0] : String(error) } }
      }
    }
    return { reached, stopped: null }
  } finally {
    await cdp.detach().catch(() => undefined)
    await page.close()
  }
}

/**
 * The parity checks of one pass, for each of `starters` ({ id, label }, as
 * the picker offers them): each builder walked, then each state compared.
 */
export async function builderParity(gate, browser, url, { starters, viewport, refuseFonts = false }) {
  for (const { id, label } of starters) {
    const walks = {}
    for (const framework of FRAMEWORKS) walks[framework] = await walked(browser, url, { id, framework, viewport, refuseFonts })
    const stopped = FRAMEWORKS.filter((framework) => walks[framework].stopped !== null).map(
      (framework) => `${framework} stopped at "${walks[framework].stopped.state}": ${walks[framework].stopped.why}`,
    )
    gate.check(`parity, ${label}: each builder reached every state of the walk`, stopped.length === 0 ? null : stopped.join('; '))
    for (const { state } of STATES) {
      const [react, angular] = FRAMEWORKS.map((framework) => walks[framework].reached.get(state))
      if (react === undefined || angular === undefined) continue
      const names = { names: FRAMEWORKS }
      gate.check(
        `parity, ${label}, ${state}: Playwright's snapshot of the editor is the same in React and in Angular`,
        difference(react.snapshot, angular.snapshot, names),
      )
      // A guard on the guard: two readings with no toolbar in them are two that agreed about nothing.
      const vacuous = FRAMEWORKS.filter(
        (framework) => !walks[framework].reached.get(state).chromium.some((line) => line.trimStart().startsWith('toolbar "Report tools"')),
      )
      gate.check(
        `parity, ${label}, ${state}: Chromium's tree of the editor -- every role, name, description, value and state -- is the same in React and in Angular`,
        vacuous.length > 0
          ? `${vacuous.join(' and ')}'s tree holds no toolbar, so it was read before the editor was drawn`
          : difference(react.chromium, angular.chromium, names),
      )
      const transformed = FRAMEWORKS.map((framework) => [
        framework,
        difference(walks[framework].reached.get(state).chromium, walks[framework].reached.get(state).untransformed, {
          names: ['as styled', 'with text-transform off'],
        }),
      ]).filter(([, found]) => found !== null)
      gate.check(
        `parity, ${label}, ${state}: no name in either builder's tree changes with the page's text-transform switched off`,
        transformed.length === 0 ? null : transformed.map(([framework, found]) => `${framework}: ${found}`).join('; '),
      )
    }
  }
}

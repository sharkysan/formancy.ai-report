// What jsdom cannot see in the Studio, measured in the browser it is given.
//
// formancy.ai-data's apps/studio/scripts/browser-test.mjs, applied to this
// Studio as CLAUDE.md asks. The suite in src/ runs in jsdom, which applies no
// CSS, resolves no media queries, lays nothing out, has no canvas for PDF.js
// and no streams for pdfmake, so these claims the Studio makes could only be
// checked by hand:
//
//   - nothing scrolls sideways and nothing is past either edge, in every
//     state, from the side-by-side layout down to a 320px phone;
//   - the keyboard path: from the top of the page the first Tab reaches the
//     skip link, on screen, where axe finds nothing on it and measured its
//     contrast, and Enter on it -- given the focus where the first Tab went
//     elsewhere -- puts the keyboard on <main>, where the next Tab reaches
//     its first control; and Enter on a refusal's
//     "Select …" button puts the keyboard on its component's outline row,
//     selected, in the React builder and in the Angular one;
//   - axe's default rules and its target-size rule find nothing, and
//     contrast and target size were measured, in each state: every starter
//     in React and in Angular with its preview printed, an e-invoice's
//     final render with its Download XML, a refusal by the runtime and one
//     by the renderer;
//   - the preview really prints in the page: the renderer's browser entry
//     and PDF.js, and nothing fetched, nor a connection hinted, outside the
//     built Studio: its faces are its own files (0023), so the page tells
//     no other site who opened it;
//     every page of each starter drawn on white paper with ink on it, its
//     text layer holding every line docs/images/pictures.json says that
//     page prints, and the Download PDF link a PDF whose page draws the
//     drawings pictures.json records there, path by path -- the firm's
//     mark, a code -- and no other; an e-invoice's with Final on, since its
//     preview says on every page that it is no e-invoice (0044), and
//     there its Download XML, the Factur-X's the very bytes its Download
//     PDF embeds and the XRechnung's beside a copy that embeds nothing,
//     the keyboard's next stop after Download PDF, and that state
//     measured as every other is (0065); every
//     Download PDF downloaded as a person downloads it, and read again
//     where the Preview printed anew between the read of the link and the
//     download, each pass measuring how often it did (gate-download.mjs);
//   - at every starter's preview, in each builder, the Word file of the
//     render on the paper (0068): where the writer writes the report,
//     Download Word, the keyboard's next stop after Download PDF,
//     downloaded as a person downloads it, saved as the starter's .docx,
//     read whole by the corpus's reader in Node, held to the document
//     resolved there and byte for byte the file the writer writes of it
//     under Node; where it refuses the report, no link and a note named
//     by the writer's sentence, at an e-invoice's final render too; each
//     state measured with the link, or the note, on screen
//     (gate-word.mjs);
//   - the framework switch keeps the document and its history: an edit made
//     in React is in the Angular builder with its Undo, undone there the PDF
//     follows, and back in React the Redo is offered; and the first moment
//     the paper says it is no longer busy after the edit, its text layer and
//     the Download PDF -- read back with PDF.js in Node -- both hold the edit,
//     and so does the Download Word, read back by the corpus's reader
//     (gate-switch.mjs);
//   - in each builder: a pointer drags a palette entry onto an outline row
//     and the component is inserted there, selected and focused; Enter on a
//     palette entry opens the place chooser with the keyboard on its first
//     place, and Escape puts the keyboard back on the entry; Final renders a
//     final PDF and back; and the Preview's Zoom in redraws every page
//     larger, on white, with ink (gate-interactions.mjs);
//   - the Preview stands where the window has room for it (0029): in the
//     builder's middle, in the design view's place, with the outline and
//     the properties beside it, up to the Studio's widest breakpoint, and
//     beside the builder past it; at each pass gate-page.mjs's `passes()`
//     marks a first viewport -- the laptop's, the screens 0029 names and
//     1280 by 720 -- the window holds the Studio whole as it opens, and
//     the Preview's first view the invoice's QR-bill whole, at half size
//     or more (0090); the toolbar's Design view and the bar's
//     Preview swap the two, the window crossing the breakpoint moves it,
//     and the paper resized as an edit prints is redrawn (gate-place.mjs);
//   - the design view's note is never cut by its pane, nor a control of the
//     Preview by a pane that does not scroll to it;
//   - no rule of the page's stylesheets selects an element on the paper but
//     the paper's own, so what is shown is what prints -- and, where the
//     Preview stands in the builder's middle, the workbench's `.wb *`,
//     which turns transitions off and nothing else; nor any rule of the
//     builder's an element of the Preview there, but that one;
//   - every web font the built page asks for had loaded by the end of each
//     pass, and in the pass that refuses them, none had;
//   - in each builder, an image added from the keyboard through the
//     platform's file chooser, placed, printed, undone and redone, an SVG
//     refused and one cleaned, and nothing sent (gate-images.mjs, 0033);
//   - in each builder, the invoice's QR-bill selected from its outline
//     row, an IBAN with a wrong check digit refused on its field, and one
//     SIX's rules take typed: the Swiss QR Code the Download PDF draws,
//     decoded from its pixels with ZXing, pays it, and once undone pays the
//     starter's account again (gate-payment-part.mjs, 0039);
//   - in each builder, the e-invoice's e-invoice selected from its outline
//     row, its buyer's electronic address, a VAT rate and its IBAN typed,
//     each read back from the XML the final Download PDF embeds and held to
//     the page it prints, the IBAN to the EPC QR code its page draws too,
//     decoded from its pixels, and each undone (gate-e-invoice.mjs, 0044);
//   - in each builder, French added to the invoice from the keyboard and
//     chosen in the bar's switch, the Preview refusing it while its words
//     are missing, the title's French typed where the German is the
//     field's placeholder, the report's own printed again, and both undone,
//     the switch gone with the language (gate-languages.mjs, 0063);
//   - in each builder, the sales report's bar chart made a line and a chart
//     inserted into the order confirmation, each Download PDF and Word file
//     held to the block the runtime resolves under Node (gate-chart.mjs,
//     0093); with Final on, the flat handover's date place edited and a
//     place inserted into the order confirmation, each final PDF's places
//     found by `verify` and the Word file's refusal noted in its place
//     (gate-signing-place.mjs, 0094); each undone, and nothing sent;
//   - in each builder, a model's turn carried by hand on the invoice:
//     French added, the bill's message written by hand, a model asked for
//     the rest and the keyboard on Copy, the request copied and read back
//     from the clipboard, holding the heading and none of the values of
//     the invoice's data or its QR-bill, the chat's link opening Claude's
//     front door in a new tab, an answer pasted, the review applied, French
//     lacking no word, and undone, nothing sent, no window opened, no
//     WebSocket and no connection hint (gate-translate.mjs, 0087);
//   - the page wears the released room: every variable the installed
//     @formancy/themes/room.css sets, and its colour scheme, computed on
//     the page as room.css gives it, at every pass (0034);
//   - the two builders' accessible trees are the same, in every starter and
//     in each state the same steps bring each builder to, as Playwright's
//     snapshot reads them and as Chromium's own tree does, once in each
//     layout the builder is drawn in; and no name in either changes with
//     the page's text-transform (gate-parity.mjs);
//   - in every pass, the demo's content security policy refuses the page
//     nothing, and wherever the journey prints, PDF.js prints in its
//     worker, the build's own file, and not on the page's thread (0051).
//
// Against the page `vite build` writes, served by `vite preview` on the port
// vite.config.ts fixes, which fails rather than wander when the port is
// taken, under the path the demo on formancy.ai is served at (scripts/demo.mjs,
// 0018) and with the headers the deploy writes for it, for this address
// (scripts/demo-headers.mjs, 0051). Asserted as numbers and computed results,
// never screenshots.
// Chromium only, the browser installed for this repository's gates: Data's
// gate also runs Firefox and WebKit, and nothing here has.
//
// `pnpm --filter @formancy/report-studio test:browser`, after `pnpm build`
// has built the packages the Studio imports. Each check is printed and kept
// in test-results/browser-chromium.json (gate-results.mjs), with the passes
// planned, which the release report reads (collect.mjs --job browser).

import { existsSync, readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { join } from 'node:path'
import { STARTERS } from '@formancy/report-corpus'
import { chromium } from 'playwright'
import { build, preview, resolveConfig } from 'vite'
import { LAUNCH_OPTIONS } from '../../../scripts/browsers.mjs'
import { headersFor } from '../../../scripts/demo-headers.mjs'
import { demoBase, readDemoConfig } from '../../../scripts/demo.mjs'
import { FONT_FILE } from '../../../scripts/web-fonts.mjs'
import { offeredPdf, rereadsOn } from './gate-download.mjs'
import { downloadXmlChecks } from './gate-e-invoice.mjs'
import { interactions } from './gate-interactions.mjs'
import { audit, connectionHints, describeFocus, fontProblem, fromTheTop, listenForRefusals, measureWidth, paletteProblem, refusalsOf } from './gate-measure.mjs'
import { app, cutControls, downloaded, drawnPages, passes, rulesOnThePaper } from './gate-page.mjs'
import { builderParity } from './gate-parity.mjs'
import { placeChecks } from './gate-place.mjs'
import { gateRecorder } from './gate-results.mjs'
import { translateChecks } from './gate-translate.mjs'
import { builder, editorOf, open, previewInView, previewOf, selectRow, setField, settled, WITHIN } from './gate-steps.mjs'
import { frameworkSwitch } from './gate-switch.mjs'
import { wordChecks } from './gate-word.mjs'

const dist = join(app, 'dist')
const repo = join(app, '..', '..')

/**
 * What each starter's pictured page prints, as report-render-pdf's
 * pictures.test.ts holds it to the PDF the renderer writes in Node: the
 * lines PDF.js read on that page, top to bottom.
 */
const PICTURED = JSON.parse(readFileSync(join(repo, 'docs', 'images', 'pictures.json'), 'utf8'))

/**
 * The starters that are e-invoices, by id, with their kind: a preview of
 * one is no e-invoice and says so on every page (0027), so its paper is
 * held to its picture, drawn from its final render, with Final on (0044),
 * where its Download XML is read too (0065).
 */
const INVOICED = new Map(STARTERS.flatMap((starter) => (starter.report.eInvoice === undefined ? [] : [[starter.id, starter.report.eInvoice.kind]])))

/** What the Preview says once a final render printed. */
const FINAL = /^Final render: printed(, with \d+ warnings?)?\.$/

/**
 * Enter on `pressed`, as a keyboard user presses it; then whether
 * `expected` has the focus once the Studio has drawn what the press asked
 * for, which `focusWhenDrawn` waits up to 30 frames for. In a browser
 * because where focus goes when a framework redraws is the browser's to say.
 */
async function focusAfterEnter(page, pressed, expected) {
  await pressed.focus()
  await page.keyboard.press('Enter')
  const deadline = Date.now() + 2_000
  for (;;) {
    if ((await expected.count()) === 1 && (await expected.evaluate((element) => element === document.activeElement))) return null
    if (Date.now() > deadline) return `the focus is on ${await describeFocus(page)}`
    await page.waitForTimeout(50)
  }
}

/**
 * The design view's note, which says the view is not the PDF, as the page
 * paints it: how much of its width an ancestor that scrolls cuts off. Null
 * when the design view is not shown (one pane at a time, below 48rem).
 */
function noteCut(page) {
  return page.evaluate(() => {
    const note = document.querySelector("[data-report-part='canvas-note']")
    if (note === null || note.getClientRects().length === 0) return null
    const own = note.getBoundingClientRect()
    let [left, right] = [own.left, own.right]
    for (let ancestor = note.parentElement; ancestor !== null && ancestor !== document.documentElement; ancestor = ancestor.parentElement) {
      if (getComputedStyle(ancestor).overflowX === 'visible') continue
      const box = ancestor.getBoundingClientRect()
      ;[left, right] = [Math.max(left, box.left), Math.min(right, box.right)]
    }
    return Math.max(0, Math.round(own.width - Math.max(0, right - left)))
  })
}

/** The layout, the colours and the targets of the state the page is in, said under `state`. */
async function measured(gate, page, state) {
  const { check } = gate
  const width = await measureWidth(page)
  check(`${state}: no sideways scroll`, width.overflow > 0 ? `${String(width.overflow)}px of horizontal overflow` : null)
  check(`${state}: nothing past either edge`, width.past.length === 0 ? null : width.past.join('; '))
  // The pane scrolls the sheet, and the gate's edges count what it paints;
  // a sentence it cuts is read by nobody, so it wraps to the pane instead.
  const cut = await noteCut(page)
  check(`${state}: the design view's note is not cut by its pane`, cut === null || cut === 0 ? null : `${String(cut)}px of it is cut off`)
  // The Preview in a middle pane narrower than its tools scrolls to them
  // (0029); one that clipped them would leave them out of a pointer's reach.
  const controls = await cutControls(page)
  check(
    `${state}: no control of the Preview is cut off by a pane that does not scroll to it`,
    controls.cut.length === 0 ? null : controls.cut.slice(0, 4).join('; '),
  )
  const { width: wide, height: high } = page.viewportSize() ?? { width: 0, height: 0 }
  gate.measure({
    name: `${state}, ${String(wide)} by ${String(high)}: controls of the Preview its pane scrolls to`,
    value: controls.scrolled,
    unit: `of ${String(controls.controls)} controls`,
  })
  await page.evaluate(() => (document.activeElement instanceof HTMLElement ? document.activeElement.blur() : undefined))
  const result = await audit(page)
  gate.axe(result.axe)
  check(`${state}: axe's default rules and target size find nothing`, result.violations.length === 0 ? null : result.violations.join('; '))
  check(`${state}: contrast and target size measured, over something`, result.measured.length === 2 ? null : `only ${result.measured.join(', ') || 'nothing'}`)
  check(
    `${state}: the contrast of every text in view decided, but PDF.js's text over the PDF`,
    result.undecided.length === 0 ? null : `undecided: ${result.undecided.join('; ')}`,
  )
  gate.measure({
    name: `${state}: texts whose contrast axe could not decide because their pane had scrolled them out of view`,
    value: result.hidden,
    unit: 'texts',
  })
}

/** The printed preview of a pictured starter, held to what its picture's page prints. */
async function paperChecks(gate, page, state, picture) {
  const { check } = gate
  const pages = await drawnPages(page, { within: WITHIN })
  const said = await previewOf(page).getByRole('group', { name: 'Pages', exact: true }).innerText()
  check(
    `${state}: PDF.js laid out every page the viewer counts`,
    said.includes(`of ${String(pages.length)}`) ? null : `${String(pages.length)} pages drawn, and the viewer says "${said.replaceAll(/\s+/g, ' ')}"`,
  )
  const poor = pages
    .filter((sheet) => !(sheet.white > 0.5 && sheet.ink > 0.001))
    .map((sheet) => `page ${String(sheet.number)}: ${(sheet.white * 100).toFixed(1)}% white, ${(sheet.ink * 100).toFixed(2)}% ink`)
  check(`${state}: every page drawn on white paper, with ink on it`, pages.length > 0 && poor.length === 0 ? null : poor.join('; ') || 'no page was drawn')
  const lines = pages.find((sheet) => sheet.number === picture.page)?.lines ?? []
  const missing = picture.lines.filter((line) => !lines.includes(line))
  const extra = lines.filter((line) => !picture.lines.includes(line))
  check(
    `${state}: page ${String(picture.page)}'s text layer holds the ${String(picture.lines.length)} lines pictures.json says it prints, and no other`,
    missing.length === 0 && extra.length === 0 ? null : `missing ${JSON.stringify(missing.slice(0, 4))}, extra ${JSON.stringify(extra.slice(0, 4))}`,
  )
  const pdf = await offeredPdf(page, previewOf(page))
  const { head, drawings } = await downloaded(pdf?.bytes ?? new Uint8Array(), picture.page)
  check(`${state}: Download PDF is a PDF`, pdf === null ? 'the Preview offers no Download PDF' : head === '%PDF-' ? null : `it begins ${JSON.stringify(head)}`)
  // A manifest written before it recorded drawings records none, and fails here rather than passing a page it never pictured.
  const recorded = Array.isArray(picture.drawings) ? JSON.stringify(picture.drawings) : 'no drawings at all'
  check(
    `${state}: its page ${String(picture.page)} draws the drawings pictures.json records there, and no other`,
    JSON.stringify(drawings) === recorded ? null : `it draws ${JSON.stringify(drawings)}, and pictures.json records ${recorded}`,
  )
}

/**
 * The paper's own rules reach it, and nothing else's but the workbench's
 * inert `.wb *` where the Preview stands in the builder's middle (0029):
 * checked once per pass, on a page PDF.js has drawn.
 */
async function paperRules(gate, page) {
  const paper = await rulesOnThePaper(page)
  gate.check(
    'the paper: no rule of the page selects anything on it but the paper’s own, and the workbench’s .wb *, which declares transitions alone',
    paper.reached.length === 0 && paper.broken.length === 0
      ? null
      : [...paper.reached, ...paper.broken.map((selector) => `${selector} could not be matched`)].slice(0, 6).join('; '),
  )
  const missing = ['canvas', 'span', 'div'].filter((tag) => !paper.tags.includes(tag))
  gate.check(
    'which matched every rule against a drawn page and its text layer',
    paper.rules > 100 && paper.own > 0 && missing.length === 0
      ? null
      : `${String(paper.rules)} rules, ${String(paper.own)} of the paper's own, and no ${missing.join(', ')} on the paper`,
  )
  gate.check('and read every stylesheet of the page', paper.unread.length === 0 ? null : `could not read ${paper.unread.join(', ')}`)
}

/**
 * From the top of the page: the skip link, on screen and as axe finds it
 * shown, then <main>, then its first control, each a check of its own: a
 * first Tab that went elsewhere fails the first alone. The pages' gate's
 * keyboard path (apps/pages/scripts/browser-test.mjs, 0053), from the
 * Studio's `fromTheTop`.
 */
async function keyboard(gate, page) {
  const { check } = gate
  await fromTheTop(page)
  const skip = page.getByRole('link', { name: 'Skip to the builder', exact: true })
  const links = await skip.count()
  await page.keyboard.press('Tab')
  if (links !== 1) {
    check('the first Tab reaches the skip link', `the page has ${String(links)} links named "Skip to the builder", where it has one skip link`)
    return
  }
  const focused = await skip.evaluate((link) => link === document.activeElement)
  check('the first Tab reaches the skip link', focused ? null : `focus went to ${await describeFocus(page)} first`)
  // What follows is of the skip link itself. Where the first Tab went
  // elsewhere, the link is given the focus, so that Enter is pressed on it
  // and never on whatever had the focus: a control there -- the starter
  // picker, the bar's Preview -- would change the page every check after
  // it measures, and a link would take the page away.
  if (!focused) await skip.focus()
  const onScreen = await skip.evaluate((link) => {
    const box = link.getBoundingClientRect()
    return box.top >= 0 && box.left >= 0 && box.right <= document.documentElement.clientWidth
  })
  check('which is on screen while it has focus', onScreen ? null : 'it stayed off screen')
  // Off screen, axe leaves the link's contrast out, so shown is where it is measured, or by nobody.
  const skipAudit = await audit(page, skip)
  check(
    'the skip link, shown: axe finds nothing, and measured its contrast',
    skipAudit.violations.length > 0
      ? skipAudit.violations.join('; ')
      : skipAudit.measured.includes('color-contrast')
        ? null
        : 'axe measured no contrast on it, so its colours were read by nobody',
  )
  await page.keyboard.press('Enter')
  const main = page.getByRole('main')
  check(
    'Enter on it puts the keyboard on <main>',
    (await main.evaluate((element) => element === document.activeElement)) ? null : `the focus is on ${await describeFocus(page)}`,
  )
  await page.keyboard.press('Tab')
  const into = await main.evaluate((element) => {
    const tabbable = [...element.querySelectorAll('*')].filter((each) => each.tabIndex >= 0 && !each.disabled && each.getClientRects().length > 0)
    return tabbable[0] === document.activeElement
  })
  check('and the next Tab reaches the first control in it', into ? null : `the focus is on ${await describeFocus(page)}`)
}

/**
 * A refusal in the state the page is in, measured, and its "Select …"
 * button pressed with Enter: `edit` brings the refusal, `outcome` is what
 * the status then says, `away` a row selected before the press so the
 * button has somewhere to take the builder, `target` the row it should.
 */
async function refusal(gate, page, { state, edit, outcome, away, button, target }) {
  const editor = editorOf(page)
  await open(page, 'grouped-equipment')
  await settled(page)
  await edit(editor)
  await settled(page, outcome)
  await selectRow(editor, away)
  await measured(gate, page, state)
  // Where the builder shows one pane at a time, the outline was the pane
  // measured; the Preview, brought back into sight, is measured too.
  if (await previewInView(page)) await measured(gate, page, `${state}, the Preview brought into sight`)
  const pressed = previewOf(page).getByRole('list', { name: 'Why the preview was not printed', exact: true }).getByRole('button', { name: button, exact: true })
  const row = editor.getByRole('treeitem', { name: target, exact: true, selected: true })
  gate.check(`${state}: Enter on "${button}" puts the keyboard on its outline row, selected`, await focusAfterEnter(page, pressed, row))
  await editor.getByRole('button', { name: 'Undo', exact: true }).click()
  await settled(page)
}

/**
 * The journey, on the page `pass` opened: the keyboard from the top, every
 * starter printed and measured in each builder, what a person does with a
 * pointer and the keyboard, the framework switch, two refusals and the
 * fonts. Returns the starters the picker offers.
 */
async function journey(gate, page, picker, { refuseFonts }) {
  await keyboard(gate, page)
  const starters = await picker.locator('option').evaluateAll((options) => options.map((option) => ({ id: option.value, label: option.textContent })))
  const unlisted = PICTURED.filter((picture) => !starters.some((starter) => starter.id === picture.starter))
  gate.check(
    'the picker offers every starter pictures.json pictures',
    unlisted.length === 0 ? null : `no ${unlisted.map((picture) => picture.starter).join(', ')}`,
  )
  let ruled = false
  // What became of each render's Word file: written and read, or refused and said (gate-word.mjs).
  const words = new Set()
  for (const framework of ['React', 'Angular']) {
    await builder(page, framework)
    for (const { id, label: name } of starters) {
      await open(page, id)
      await settled(page)
      const state = `${name}, ${framework}`
      const picture = PICTURED.find((each) => each.starter === id)
      const final = INVOICED.has(id) ? previewOf(page).getByRole('checkbox', { name: 'Final', exact: true }) : null
      if (final !== null) {
        await final.check()
        await settled(page, FINAL)
      }
      if (picture !== undefined) await paperChecks(gate, page, final === null ? state : `${state}, its final render`, picture)
      if (final !== null) {
        await downloadXmlChecks(gate, page, `${state}, its final render`, { id, kind: INVOICED.get(id) })
        // Measured with Download XML on screen, which a preview never shows: its layout, its contrast and its target size (0065).
        await measured(gate, page, `${state}, its final render`)
        words.add(await wordChecks(gate, page, `${state}, its final render`, { id, mode: 'final' }))
      }
      if (final !== null) {
        await final.uncheck()
        await settled(page)
      }
      if (picture !== undefined && !ruled) {
        await paperRules(gate, page)
        ruled = true
      }
      // Measured with Download Word, or the note of why there is none, on screen (0068); then the file itself.
      await measured(gate, page, state)
      words.add(await wordChecks(gate, page, state, { id }))
    }
    await interactions(gate, page, framework)
    await translateChecks(gate, page, framework)
    if (framework === 'React') await frameworkSwitch(gate, page)
  }
  await refusal(gate, page, {
    state: 'refused by the runtime, Angular',
    edit: async (editor) => {
      await selectRow(editor, 'Book value')
      await setField(editor, 'Show only when', 'row.value > 1000')
    },
    outcome: /^Preview: refused by the runtime, 1 problem\.$/,
    away: 'Tag',
    button: 'Select Book value',
    target: 'Book value',
  })
  await builder(page, 'React')
  await refusal(gate, page, {
    state: 'not drawn by the renderer, React',
    edit: async (editor) => {
      // A word wider than its column: the renderer refuses it rather than break it or let it run over.
      await selectRow(editor, 'Tag')
      await setField(editor, 'Heading', 'Inventarnummernkennzeichnung')
    },
    outcome: /^Preview: not drawn by the renderer\.$/,
    away: 'Description',
    button: 'Select Table',
    target: 'Table',
  })
  // Every check of a Word file is of what the writer does under Node: a pass in which it wrote none, or refused none, held half of them to nothing.
  gate.check(
    'a Word file was downloaded and read at a starter the writer writes, and its refusal read at one it does not',
    words.has('written') && words.has('refused') ? null : `the journey saw ${[...words].map(String).join(', ') || 'neither'}`,
  )
  gate.check(
    refuseFonts ? 'with the web fonts refused, none loaded' : 'every web font the page asks for loaded',
    await fontProblem(page, { dist, refused: refuseFonts }),
  )
  return starters
}

/**
 * One pass at one viewport: where the Preview stands as the Studio opens,
 * in each builder (gate-place.mjs); then, but in a `light` pass, the whole
 * journey; what the page asked of any other origin; and, where `parity`
 * marks it, the two builders compared (gate-parity.mjs).
 */
async function pass(gate, browser, url, entry) {
  const { label, width, height, refuseFonts = false, parity = false, light = false } = entry
  gate.pass({ label, width, height })
  const page = await browser.newPage({ viewport: { width, height } })
  page.setDefaultTimeout(WITHIN)
  // Every request outside the built Studio, its faces included: they are
  // its own files (0023), so a font from anywhere else is named here too.
  const elsewhere = new Set()
  page.on('request', (request) => {
    const address = request.url()
    if (!address.startsWith(url) && !/^(blob|data):/.test(address)) elsewhere.add(address)
  })
  // Whatever the demo's policy refuses the page, listened for before any
  // script of the page runs (0051).
  await listenForRefusals(page)
  // Every worker the page starts, by its address: PDF.js's, where the
  // policy lets it start one.
  const workers = new Set()
  page.on('worker', (worker) => workers.add(worker.url()))
  // The fallback stack's pass: every font file refused, wherever it is from.
  if (refuseFonts) await page.route(FONT_FILE, (route) => route.abort())
  let starters = []
  try {
    await page.goto(url, { waitUntil: 'load' })
    const picker = page.getByRole('combobox', { name: 'Starter', exact: true })
    await picker.waitFor()
    gate.check('the page wears the released room, every variable and the colour scheme of the installed room.css as it has them', await paletteProblem(page))
    for (const framework of ['React', 'Angular']) {
      await builder(page, framework)
      await placeChecks(gate, page, framework, entry, { measured })
    }
    if (!light) starters = await journey(gate, page, picker, { refuseFonts })
    // The connection hints, which no request listener hears: read from the page as it ends.
    for (const address of await connectionHints(page)) if (!address.startsWith(url)) elsewhere.add(`${address} (a hint)`)
    gate.check(
      'the page fetched nothing and hinted no connection outside the built Studio, its faces included: the PDFs were printed in it',
      elsewhere.size === 0 ? null : [...elsewhere].slice(0, 4).join(', '),
    )
    const refused = await refusalsOf(page)
    gate.check(
      "the demo's content security policy refused the page nothing: no script, style, face, picture, worker or request of the Studio's is outside it",
      refused.length === 0 ? null : [...new Set(refused)].slice(0, 4).join('; '),
    )
    // Refused its worker, PDF.js does not fail: it runs the worker's code on
    // the page's thread, and every check above would pass all the same.
    if (!light)
      gate.check(
        "PDF.js printed in its worker, the build's own file, which the policy lets it start: not on the page's own thread",
        [...workers].some((address) => address.startsWith(`${url}assets/pdf.worker`))
          ? null
          : `the page started ${workers.size === 0 ? 'no worker' : [...workers].join(', ')}`,
      )
  } finally {
    // A green run would hide a race lost and read again; the pass says how often it was (gate-download.mjs).
    gate.measure({
      name: `${label}: Download PDFs read again, the Preview having replaced the address read before the download`,
      value: rereadsOn(page),
      unit: 'rereads',
    })
    await page.close()
  }
  if (parity) {
    gate.check('the picker offers starters for the two builders to be compared in', starters.length > 0 ? null : 'it offers none, so no tree would be compared')
    await builderParity(gate, browser, url, { starters, viewport: { width, height }, refuseFonts })
  }
}

async function main() {
  const gate = gateRecorder('apps/studio', { browser: 'chromium', playwright: createRequire(import.meta.url)('playwright/package.json').version })
  let server
  let browser
  try {
    const list = passes()
    gate.plan(list)
    await build({ root: app, logLevel: 'warn' })
    if (!existsSync(join(dist, 'index.html'))) throw new Error('vite build wrote no apps/studio/dist/index.html')
    // Under the path formancy.ai serves the demo at (0018), with the headers
    // the deploy writes for it, for this address (0051), so every check
    // below is of the build as the demo is served: a file asked for by an
    // absolute path is outside it, and the check on what the page fetched
    // names it; whatever the policy refuses, the check on what it refused
    // names.
    const base = demoBase(readDemoConfig())
    const { port } = (await resolveConfig({ root: app, logLevel: 'error' }, 'serve', 'production', 'production', true)).preview
    const served = `http://localhost:${String(port)}${base}`
    server = await preview({ root: app, base, preview: { headers: headersFor(served) }, logLevel: 'warn' })
    const [url] = server.resolvedUrls?.local ?? []
    if (url !== served) throw new Error(`vite preview serves the Studio at ${String(url)}, not ${served}, the address its headers were written for`)
    console.log(`the built Studio, served by vite preview at ${url}`)
    const options = { ...LAUNCH_OPTIONS }
    browser = await chromium.launch(options)
    gate.launched(browser, options)
    for (const each of list) await pass(gate, browser, url, each)
    const failures = gate.failures()
    if (failures.length > 0) throw new Error(`${String(failures.length)} browser check(s) failed:\n  ${failures.join('\n  ')}`)
    console.log(
      `\nbrowser checks passed: the Studio's whole journey in ${String(list.filter((each) => each.light !== true).length)} of ${String(list.length)} passes and the Preview's place in all of them, from ${String(Math.min(...list.map((each) => each.width)))} to ${String(Math.max(...list.map((each) => each.width)))}px wide, for the layout, focus, colour and printing facts jsdom cannot represent`,
    )
  } catch (error) {
    gate.error(error)
    throw error
  } finally {
    await browser?.close()
    await server?.close()
    gate.write(app)
  }
}

try {
  await main()
} catch (error) {
  console.error(`\nthe Studio's browser gate failed: ${error instanceof Error ? error.message : String(error)}`)
  process.exitCode = 1
}

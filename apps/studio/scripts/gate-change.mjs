// A change a person describes in words, carried by hand in a real browser
// (0095): what jsdom cannot show of it is the clipboard, which only a
// browser's own takes and gives back, the PDF the renderer draws of the
// report the accepted steps leave and of the report as it is, the width
// the Preview's switch between them takes, and the page asking no other
// site for anything while a visitor carries a report's layout to a chat of
// their own.
//
// On the invoice, in the builder `framework` names, at every pass of the
// journey: the title selected from its outline row and the invoice's
// example change pressed in the list the bar's Example changes opens --
// the list, open, putting nothing past either edge of the window, on an
// opaque ground, and axe finding nothing in it -- its words written into
// the change part's box, the list closed, the properties shown and the
// keyboard on the box, which jsdom, laying nothing out, cannot show of a
// phone's one pane; a model asked, the turn arriving inside the part
// with the keyboard on Copy; Copy pressed and the clipboard read
// back, the request box's text, the change's briefing first, holding the
// example's words, the title selected and the title's words, and none of the
// values of the invoice's data, the terms of its QR-bill, its account
// among them, or any default its parameters give, as the invoice holds
// them when the gate runs, report-ai's own tests holding a default
// withheld; an answer pasted as a chat gives one, in a code block after a
// sentence, with a step that enlarges the title's style, one that sets the
// payment terms in the report's bold and a `setPaymentAccount`, the last
// said first among what a described change never changes and offered as
// no row; the title's row accepted, the other left out; the Preview then
// printing *With the accepted changes*, said as not applied, and *As it
// is* one press away, each Download PDF read back with PDF.js, its title
// and its terms at the sizes the report shown gives them, the terms in
// the title's bold face or another, and held by the corpus's `verify` to
// the document resolved under Node of that report, above its slip, as the
// renderer's own tests read a bill's pages; the switch holding both its
// options inside its track, and the state measured with the PDF's pages
// brought into sight and with the review in sight -- at every pass, so at
// 320 pixels too -- as the journey measures its states; every row then
// accepted and applied as one step, the box emptied and the switch gone,
// the Preview printing the title larger and the terms in bold; and one
// undo taking both back, nothing left to undo. From the first step to the
// last, nothing sent: no request by the page, or by a window it opened,
// but to `blob:` and `data:` addresses and GETs, without a query, of the
// files the build wrote, no window opened, no WebSocket, and no
// connection hint. Whatever a failure left is stopped, discarded or
// undone, and the change's part held idle, so the journey goes on from
// the invoice as it was.
//
// The clipboard is granted to the Studio's own origin alone, as a browser
// grants it to the site a visitor is on. Found by role and accessible
// name, but for the clipboard, read by the page's own `readText`, the
// downloads' addresses and the paper's busy state, which the gate reads
// as the page draws them, the change's box's text and whether it has the
// keyboard, whether the toolbar's Undo is unavailable,
// `aria-disabled`, the boxes of the switch and its options, which
// Playwright measures of the elements found by role and name, and, with
// the list of example changes open, every element's painted box, which
// `measureWidth` reads as the journey's measure does, the list's ground,
// and the main element hidden while axe reads the list; and the PDF's
// pages, found by role and name, are scrolled into sight by the DOM's
// `scrollIntoView`, which the accessibility tree has no action for.

import { modelBriefing } from '@formancy/report-ai'
import { openReportSession } from '@formancy/report-core'
import { expectation, readPdf, STARTERS, verify } from '@formancy/report-corpus'
import { QR_BILL_TOP, resolveReport } from '@formancy/report-runtime'
import { reportWords, walkComponents } from '@formancy/report-spec'
import { changeExamples } from '../src/starters/examples.ts'
import { downloadAddress, offeredPdf } from './gate-download.mjs'
import { builtFiles, sendsNothing } from './gate-images.mjs'
import { audit, connectionHints, describeFocus, measureWidth } from './gate-measure.mjs'
import { editorOf, frames, images, open, present, previewInView, previewOf, said, selectRow, settled, showing, WITHIN } from './gate-steps.mjs'

const INVOICE = STARTERS.find((starter) => starter.id === 'invoice')
/** The invoice's title: its component, the words it prints, and its style's size. */
const TITLE = INVOICE === undefined ? undefined : walkComponents(INVOICE.report).find(({ component }) => component.id === 'title')?.component
const WORDS = TITLE?.kind === 'text' && TITLE.content.length === 1 && TITLE.content[0].kind === 'text' ? TITLE.content[0].text : undefined
const SIZE = INVOICE?.report.styles.find((style) => style.id === TITLE?.style)?.size
/** The size the answer gives the title's style: larger by more than a reading could mistake. */
const LARGER = SIZE === undefined ? undefined : SIZE + 6
/** The payment terms, by their first word, which page 1 prints nowhere else, and the report's bold style the answer gives them, by its size. */
const TERMS = INVOICE === undefined ? undefined : walkComponents(INVOICE.report).find(({ component }) => component.id === 'terms')?.component
const TERMS_WORD = TERMS?.kind === 'text' && TERMS.content[0]?.kind === 'text' ? TERMS.content[0].text.trim().split(' ')[0] : undefined
const BOLD = 'grand'
const GRAND = INVOICE?.report.styles.find((style) => style.id === BOLD)?.size

/** What the person describes: the invoice's example change the bar offers first, pressed, which the answer below carries out. */
const DESCRIPTION = 'Make the title larger and the payment terms bold'
/** An account no step of a described change may set: SIX's other example, a valid IBAN that is not the bill's. */
const ELSEWHERE = 'CH93 0076 2011 6238 5295 7'
/** The answer's steps: the title's style enlarged, the terms in the report's bold, and the account the bill pays. */
const STEPS = [
  { command: 'putStyle', args: [TITLE?.style, { size: LARGER, bold: true }] },
  { command: 'updateComponent', args: [TERMS?.id, 'text', { style: BOLD }] },
  { command: 'setPaymentAccount', args: [ELSEWHERE] },
]

/** The Preview's two reports, by their options' names, and what its status says of each once printed. */
const CHANGED = 'With the accepted changes'
const AS_IT_IS = 'As it is'
const SAYS_CHANGED = /^Preview with the accepted changes, not applied: printed(, with \d+ warnings?)?\.$/
const SAYS_AS_IT_IS = /^Preview: printed(, with \d+ warnings?)?\.$/

/** What a fixture states of its pages, which no check of a title reads. */
const PAGES = 99
/** How far a run's height may be from its size, in points: the reader rounds a box to the hundredth. */
const SIZE_TOLERANCE = 0.05
/** How far past its track an option may reach before it is outside, in pixels: half of one, past what a box's rounding moves it. */
const EDGE = 0.5
/** How far over the slip the instruction to separate it stands, in points: the renderer's `ABOVE_SLIP` (slip.ts), its gap and Liberation Sans' ascender at 8 pt. */
const ABOVE_SLIP = 10.24

/**
 * `read` with every run of the slip and of the instruction over it taken
 * off its last page, as the renderer's own tests read a bill's pages:
 * the slip is drawn across the paper, past the margins (0022), and is
 * proved by its own checks, never the corpus's layout.
 */
const aboveSlip = (read) => ({
  ...read,
  pages: read.pages.map((page, index) =>
    index < read.pages.length - 1 ? page : { ...page, items: page.items.filter((item) => item.bottom < QR_BILL_TOP - ABOVE_SLIP) },
  ),
})

/** Every string under `value`. */
function stringsIn(value, into = new Set()) {
  if (typeof value === 'string') into.add(value)
  else if (typeof value === 'object' && value !== null) for (const child of Object.values(value)) stringsIn(child, into)
  return into
}

/** Every literal run of text under `value`: what the bill prints of its own, a field it reads being a name and no value. */
function textRuns(value, into = new Set()) {
  if (Array.isArray(value)) for (const each of value) textRuns(each, into)
  else if (typeof value === 'object' && value !== null) {
    if (value.kind === 'text' && typeof value.text === 'string') into.add(value.text)
    for (const child of Object.values(value)) textRuns(child, into)
  }
  return into
}

/** The account the invoice's QR-bill pays, as the bill writes it. */
const ACCOUNT = INVOICE === undefined ? undefined : [...textRuns(INVOICE.report.paymentPart?.account)].join('')

/**
 * The values a request must not carry: the invoice's data, the terms of its
 * QR-bill, its account among them, and every default its parameters give,
 * each long enough to be told from a word, and none inside a word the
 * invoice prints of its own outside the bill -- its sender's line holds the
 * creditor's name -- which the request carries as that word, inside the
 * description, or inside the briefing.
 */
function neverCarried() {
  const printed = reportWords(INVOICE.report).flatMap(({ path, text }) => (path.startsWith('/paymentPart') ? [] : [text]))
  const briefing = modelBriefing('change')
  const defaults = (INVOICE.report.parameters ?? []).flatMap((parameter) => (typeof parameter.default === 'string' ? [parameter.default] : []))
  const values = [...stringsIn(INVOICE.data), ...textRuns(INVOICE.report.paymentPart), ...defaults].map((text) => text.trim())
  return [...new Set(values)].filter(
    (text) => text.length >= 6 && !briefing.includes(text) && !DESCRIPTION.includes(text) && !printed.some((word) => word.includes(text)),
  )
}

/**
 * What a chat answers with `steps`: the steps in a code block after a
 * sentence of the chat's own, as a chat gives an answer to copy. Exported
 * for the parity walk, which pastes a change into every starter.
 */
export function changeAnswer(steps) {
  return `Here is the change:\n\n\`\`\`json\n${JSON.stringify({ steps })}\n\`\`\``
}

/**
 * What the bar's list of example changes, `list`, open over the builder,
 * fails to hold: anything past either edge of the window, each example's
 * words wrapped inside it; a ground of its own that the builder under it
 * shows through, the list or the bar drawn less than opaque, or anything
 * standing over an example's middle, which hiding main would otherwise
 * mask; and what axe finds in it, its contrast and its targets
 * measured. Each null, or what is wrong. Its ground opaque, axe is asked
 * with the builder out of sight, `visibility: hidden` on the page's main
 * element, which nothing under the list can change: axe compares what
 * stands under each line of a text, and leaves undecided an example
 * wrapped over two parts of the builder (axe-core 4.14.0's
 * `elmPartiallyObscuring`, the invoice's first at 320 and 360 pixels in
 * Chromium on 17 December 2026). Exported so that a measurement by hand
 * runs the gate's own.
 */
export async function openListProblems(page, list) {
  const { overflow, past } = await measureWidth(page)
  const ground = await list.evaluate((element) => getComputedStyle(element).backgroundColor)
  // What hiding main would mask: a list or a bar drawn less than opaque, and anything of the page standing over an example's middle.
  const { faint, covered } = await list.evaluate((element) => {
    const faint = []
    for (let at = element; at !== null; at = at.parentElement) if (getComputedStyle(at).opacity !== '1') faint.push(at.tagName.toLowerCase())
    const covered = [...element.querySelectorAll('button')]
      .filter((button) => {
        const box = button.getBoundingClientRect()
        return !button.contains(document.elementFromPoint(box.left + box.width / 2, box.top + box.height / 2))
      })
      .map((button) => button.textContent)
    return { faint, covered }
  })
  // Held by its handle: hidden, it leaves the accessibility tree, where its role would find it again.
  const main = await page.getByRole('main').elementHandle()
  await main.evaluate((element) => {
    element.style.visibility = 'hidden'
  })
  const found = await audit(page, list).finally(() =>
    main.evaluate((element) => {
      element.style.visibility = ''
    }),
  )
  await main.dispose()
  return {
    width: overflow <= 0 && past.length === 0 ? null : `${String(overflow)}px of sideways scroll; ${past.join('; ')}`,
    // Chromium writes a colour less than opaque as rgba() or with its alpha after a slash, `transparent` as rgba() too.
    ground:
      [
        ground.startsWith('rgba(') || ground.includes('/') ? `its ground is ${ground}` : '',
        faint.length > 0 ? `drawn less than opaque: ${faint.join(', ')}` : '',
        covered.length > 0 ? `something stands over the middle of ${covered.join(', ')}` : '',
      ]
        .filter(Boolean)
        .join('; ') || null,
    axe:
      found.violations.length > 0
        ? found.violations.join('; ')
        : found.measured.length === 2 && found.undecided.length === 0
          ? null
          : `measured ${found.measured.join(', ') || 'nothing'}; undecided: ${found.undecided.join('; ') || 'none'}`,
  }
}

/** The invoice with `steps` applied under Node, through report-core's session, as the review holds them. */
function invoiceWith(steps) {
  const opening = openReportSession(INVOICE.report)
  if (!opening.ok) throw new Error('the invoice does not open under Node')
  for (const step of steps) {
    const outcome = opening.session.apply(step)
    if (!outcome.ok) throw new Error(`under Node, the invoice refuses ${step.command}: ${outcome.message}`)
  }
  return opening.session.document()
}

/**
 * What the Download PDF `pdf` fails to hold of `report`, resolved under
 * Node as the page resolves it, a preview with the invoice's own data,
 * above its slip, of the title at `size`, and of the terms in the
 * report's bold or not, as `inBold` says, read back with PDF.js: null, or
 * the first of its problems.
 */
async function heldTo(report, pdf, size, inBold) {
  if (pdf === null) return 'the Preview offered no new Download PDF'
  const outcome = resolveReport(report, INVOICE.data, { mode: 'preview', parameters: INVOICE.parameters, images, creationDate: new Date().toISOString() })
  if (!outcome.ok) return `the runtime refuses the report under Node: ${outcome.errors.map((error) => `${error.code} at ${error.path}`).join('; ')}`
  const { document } = outcome
  const read = await readPdf(pdf.bytes)
  const fixture = { id: INVOICE.id, title: INVOICE.id, document, maxPages: PAGES, expect: expectation(document, { maxPagesExpected: PAGES }) }
  const problems = verify(fixture, aboveSlip(read))
  if (problems.length > 0) return problems.slice(0, 4).join('; ')
  const titles = read.pages[0]?.items.filter((item) => item.text === WORDS) ?? []
  if (titles.length !== 1) return `page 1 holds ${String(titles.length)} runs "${String(WORDS)}"`
  const [title] = titles
  if (Math.abs(title.height - size) > SIZE_TOLERANCE) return `the title is ${title.height.toFixed(2)} pt high, where its style gives it ${String(size)}`
  const terms = read.pages[0]?.items.filter((item) => item.text.startsWith(String(TERMS_WORD))) ?? []
  if (terms.length === 0) return `page 1 holds no run beginning "${String(TERMS_WORD)}"`
  // The title's style and the answer's are both bold in the body's family, so the title's face is the bold one.
  const bold = terms.every((item) => Math.abs(item.height - GRAND) <= SIZE_TOLERANCE && item.font === title.font)
  const plain = terms.every((item) => Math.abs(item.height - GRAND) > SIZE_TOLERANCE && item.font !== title.font)
  if (inBold ? bold : plain) return null
  const drawn = terms.map((item) => `${item.height.toFixed(2)} pt in ${item.font === title.font ? 'the title’s face' : 'another face'}`)
  return `the terms are drawn ${drawn.join(', ')}, where ${inBold ? `the answer's style gives them ${String(GRAND)} pt in the title's bold` : 'the report gives them its body text'}`
}

/**
 * What of the Preview's switch stands outside its track, in `preview`:
 * null, or each option past it. An option's box is its radio's, laid over
 * it; the track's is the group's, the fieldset it fills to the edge
 * wherever it is too narrow for its options, which is when one could
 * stand outside it. The window's edges, which the journey's measure
 * holds, are no bound here: an option past its track and inside the
 * window prints over the Preview's head.
 */
async function outsideSwitch(preview) {
  const group = preview.getByRole('group', { name: 'Report shown', exact: true })
  const track = await group.boundingBox()
  if (track === null) return 'the switch is not drawn'
  const right = track.x + track.width
  const outside = []
  for (const name of [AS_IT_IS, CHANGED]) {
    const option = await group.getByRole('radio', { name, exact: true }).boundingBox()
    if (option === null) outside.push(`${name} is not drawn`)
    else if (option.x < track.x - EDGE || option.x + option.width > right + EDGE)
      outside.push(`${name} spans ${option.x.toFixed(2)} to ${(option.x + option.width).toFixed(2)} px, its track ${track.x.toFixed(2)} to ${right.toFixed(2)}`)
  }
  return outside.length === 0 ? null : outside.join('; ')
}

/**
 * The Preview brought into sight until its Download PDF points elsewhere
 * than `before` and its status says `says` of a render whose pages are
 * laid out; then that PDF, downloaded as a person downloads it. Told by
 * the address, as gate-chart.mjs tells a render after an edit. Null where
 * no new one was offered within WITHIN.
 */
async function nextPdf(page, before, says) {
  await previewInView(page)
  const preview = previewOf(page)
  const deadline = Date.now() + WITHIN
  for (let now = await downloadAddress(preview); now === null || now === before; now = await downloadAddress(preview)) {
    if (Date.now() > deadline) return null
    await page.waitForTimeout(100)
  }
  await preview.getByRole('status').filter({ hasText: says }).waitFor()
  await page.waitForFunction(() => document.querySelector('.paper')?.getAttribute('aria-busy') === 'false', undefined, { timeout: WITHIN })
  return offeredPdf(page, preview, { besides: before })
}

/** The change's box as the page holds it: its text, and whether the keyboard is on it. */
const readBox = (box) => ({ value: box.value, focused: box === document.activeElement })

/**
 * Null once `box`, found by role and name and so only while its pane is
 * shown, holds `words` with the keyboard on it, or, past WITHIN, what it
 * holds and where the keyboard is, or that it is out of sight: the Studio
 * puts the keyboard there once the builder has drawn the words and the box
 * is in sight.
 */
async function describedThere(page, box, words) {
  const read = () => box.evaluate(readBox, undefined, { timeout: 1_000 }).catch(() => null)
  const there = (now) => now !== null && now.value === words && now.focused
  const deadline = Date.now() + WITHIN
  let now = await read()
  while (!there(now) && Date.now() < deadline) {
    await page.waitForTimeout(100)
    now = await read()
  }
  if (there(now)) return null
  if (now === null) return `the box is out of sight, and the keyboard is on ${await describeFocus(page)}`
  return `the box holds ${JSON.stringify(now.value)}, and the keyboard is ${now.focused ? 'on it' : `on ${await describeFocus(page)}`}`
}

/** Null once `promise` settles, or the first line of why it failed. */
const outcome = (promise) =>
  promise.then(
    () => null,
    (error) => String(error?.message ?? error).split('\n')[0],
  )

/**
 * Each row's toggle, pressed or not, once they read `expected`, or as they
 * stand when they have not within `WITHIN`: a builder draws a toggle's
 * state once its framework next renders, which may be after the click
 * that changed it has returned.
 */
async function pressedAs(page, review, expected) {
  const toggles = review.getByRole('button', { name: /^Accept Step \d+: / })
  const read = () => toggles.evaluateAll((buttons) => buttons.map((button) => button.getAttribute('aria-pressed')))
  const deadline = Date.now() + WITHIN
  let now = await read()
  while (JSON.stringify(now) !== JSON.stringify(expected) && Date.now() < deadline) {
    await page.waitForTimeout(100)
    now = await read()
  }
  return now
}

/** The checks, in the builder shown, which `framework` names; `measured`, the journey's measure of a state. */
export async function changeChecks(gate, page, framework, { measured }) {
  const { check } = gate
  const editor = editorOf(page)
  const named = (what) => `${framework}: ${what}`
  if (INVOICE === undefined || WORDS === undefined || SIZE === undefined || TERMS_WORD === undefined || GRAND === undefined)
    return check(named('the corpus has an invoice whose title prints its words in a style of a size, and its terms and a bold style'), 'it has none')
  await open(page, 'invoice')
  await settled(page)
  const studio = new URL('.', page.url())
  // The page's own origin only, as a browser grants it to the site a visitor is on.
  await page.context().grantPermissions(['clipboard-read', 'clipboard-write'], { origin: studio.origin })
  const built = builtFiles()
  const asked = []
  const listen = (request) => {
    if (!sendsNothing(request.method(), request.url(), studio, built)) asked.push(`${request.method()} ${request.url()}`)
  }
  const socket = (opened) => asked.push(`a WebSocket to ${opened.url()}`)
  // A window the page opened is a page of the context, whose requests the page's own listener never hears.
  const opened = (other) => asked.push(`a window opened at ${other.url()}`)
  page.context().on('request', listen)
  page.context().on('page', opened)
  page.on('websocket', socket)
  const preview = previewOf(page)
  const undo = editor.getByRole('toolbar', { name: said('toolbar.label'), exact: true }).getByRole('button', { name: said('action.undo'), exact: true })
  const part = editor.getByRole('group', { name: said('change.label'), exact: true })
  // What the part holds, by role and name, found in a pane a narrow builder hides too.
  const hiddenPart = editor.getByRole('group', { name: said('change.label'), exact: true, includeHidden: true })
  const inPart = (role, name) => hiddenPart.getByRole(role, { ...(name === undefined ? {} : { name, exact: true }), includeHidden: true })
  const review = editor.getByRole('region', { name: said('change.heading', { count: 2 }), exact: true })
  let applied = false
  try {
    const asItIs = await downloadAddress(preview)
    // The title selected, so "the title" in the description has a referent; then the example change pressed in the list the
    // bar's button opens, which the Studio writes into the part's box, showing the properties a phone's builder hides and
    // putting the keyboard there.
    await selectRow(editor, WORDS)
    const examples = changeExamples('invoice')
    check(
      named('the bar offers the invoice’s example change the answer carries out'),
      examples.includes(DESCRIPTION) ? null : `it offers ${JSON.stringify(examples)}`,
    )
    const opens = page.getByRole('button', { name: 'Example changes', exact: true })
    await opens.click()
    // The list open over the builder, at every pass, so at 320 pixels too. Not the journey's measure of a state, which
    // would hold every text of the builder under the list to a contrast axe cannot decide there.
    const list = page.getByRole('group', { name: 'Example changes', exact: true })
    await list.waitFor({ timeout: 5_000 })
    const open = await openListProblems(page, list)
    check(named('the list of example changes, open, puts nothing past either edge of the window'), open.width)
    check(named('and stands on a ground of its own, on top, which nothing of the builder under it shows through or covers'), open.ground)
    check(named('and axe finds nothing in it, its contrast and its targets measured'), open.axe)
    await list.getByRole('button', { name: DESCRIPTION, exact: true }).click()
    const box = part.getByRole('textbox', { name: said('change.describe'), exact: true })
    check(
      named('the example pressed writes its words into the change’s box, in sight, and puts the keyboard there'),
      await describedThere(page, box, DESCRIPTION),
    )
    check(
      named('and closes the list of example changes, which would otherwise stand over the builder'),
      (await opens.getAttribute('aria-expanded')) === 'false' && (await page.getByRole('group', { name: 'Example changes', exact: true }).count()) === 0
        ? null
        : 'the list is still open',
    )
    await part.getByRole('button', { name: said('change.ask'), exact: true }).click()
    const relay = part.getByRole('region', { name: said('relay.title'), exact: true })
    check(named('a model asked for the change described, its turn drawn inside the change’s part'), await present(relay, 'turn to carry'))
    const copy = relay.getByRole('button', { name: said('relay.copy'), exact: true })
    check(
      named('the turn arriving puts the keyboard on Copy'),
      (await copy.evaluate((button) => button === document.activeElement)) ? null : `the keyboard is on ${await describeFocus(page)}`,
    )

    // Copied, and read back from the clipboard as a visitor's paste would read it.
    const request = await relay.getByRole('textbox', { name: said('relay.request'), exact: true }).inputValue()
    await copy.click()
    await relay
      .getByRole('status')
      .filter({ hasText: said('relay.copied') })
      .waitFor({ timeout: 5_000 })
    // Windows' clipboard writes a line break as CR LF, whatever was written to it: read back, it is the platform's.
    const copied = (await page.evaluate(() => navigator.clipboard.readText())).replaceAll('\r\n', '\n')
    const briefing = modelBriefing('change')
    check(
      named('Copy puts the request box’s text on the clipboard, the change’s briefing, a blank line, and what is asked'),
      copied === request && copied.startsWith(`${briefing}\n\n{`) ? null : `the clipboard held ${JSON.stringify(copied.slice(0, 60))}…`,
    )
    const asking = (() => {
      try {
        return JSON.parse(copied.slice(briefing.length + 2))
      } catch {
        return null
      }
    })()
    check(
      named('the request holds the example’s words as pressed, the title selected and the title’s words'),
      asking?.change === DESCRIPTION && asking?.selected?.component === TITLE.id && copied.includes(JSON.stringify(WORDS))
        ? null
        : `it asks ${JSON.stringify(asking?.change)} of ${JSON.stringify(asking?.selected)}, ${copied.includes(JSON.stringify(WORDS)) ? 'with' : 'without'} the title's words`,
    )
    const lookedFor = neverCarried()
    const carried = lookedFor.filter((value) => copied.includes(value))
    check(
      named('and none of the values of the invoice’s data or the terms of its QR-bill, its account among them'),
      !lookedFor.includes(ACCOUNT) ? 'the account was not looked for' : carried.length === 0 ? null : `it carries ${JSON.stringify(carried.slice(0, 4))}`,
    )

    // The answer pasted as a chat gives it, and checked: two rows, the account said first and offered as none.
    await relay.getByRole('textbox', { name: said('relay.answer'), exact: true }).fill(changeAnswer(STEPS))
    await relay.getByRole('button', { name: said('relay.check'), exact: true }).click()
    check(named('the answer pasted back is held for review, a row a step it may take'), await outcome(review.waitFor({ timeout: 15_000 })))
    const reaching = await part
      .getByRole('list', { name: said('change.reachingLabel'), exact: true })
      .getByRole('listitem')
      .allInnerTexts()
    const sentence = said('change.reaching', { step: said('change.step', { n: 3 }), what: said('change.what.paymentAccount') })
    const toggles = await review
      .getByRole('button', { name: /^Accept Step \d+: / })
      .evaluateAll((buttons) => buttons.map((button) => button.getAttribute('aria-label')))
    check(
      named('the step that sets the account is said first, among what a described change never changes, and offered as no row'),
      reaching.includes(sentence) && !toggles.some((name) => String(name).startsWith(`Accept ${said('change.step', { n: 3 })}:`))
        ? null
        : `the part says ${JSON.stringify(reaching)}, and its toggles are ${JSON.stringify(toggles)}`,
    )
    const enlarge = review.getByRole('button', {
      name: said('change.acceptOne', {
        step: said('change.step', { n: 1 }),
        summary: said('change.do.putStyle', { id: said('change.quoted', { text: TITLE.style }) }),
      }),
      exact: true,
    })
    await enlarge.click()
    const pressed = await pressedAs(page, review, ['true', 'false'])
    check(
      named('the title’s row accepted, the other left out'),
      JSON.stringify(pressed) === '["true","false"]' ? null : `the toggles are pressed ${JSON.stringify(pressed)}`,
    )

    // The Preview prints the report the accepted row leaves, said as not applied, and offers the report as it is.
    const changed = await nextPdf(page, asItIs, SAYS_CHANGED)
    const offered = await preview.getByRole('radio', { name: CHANGED, exact: true }).isChecked()
    check(
      named('the Preview prints With the accepted changes first, its Download PDF the title larger, held to the report the row leaves'),
      offered ? await heldTo(invoiceWith(STEPS.slice(0, 1)), changed, LARGER, false) : `it offers ${CHANGED} unchosen`,
    )
    // Measured as the journey measures a state: the Preview in sight, then the review, where a builder of one pane shows the one or the other.
    check(named('the Preview’s switch holds both its options inside its track'), await outsideSwitch(preview))
    // Its pages brought into sight first, as a person who looks at the change scrolls to them: in the builder's middle
    // at 769 pixels the Preview's tools stand them below the window, and axe's contrast rule, finding PDF.js's text
    // scrolled above pages out of sight, stops with an error and measures nothing (axe 4.14, 16 December 2026).
    await preview.getByRole('region', { name: 'PDF pages', exact: true }).evaluate((pages) => pages.scrollIntoView({ block: 'nearest', inline: 'nearest' }))
    await measured(gate, page, named('a described change held for review, the Preview printing it'))
    if (!(await review.isVisible())) {
      await showing(editor, 'Properties', review)
      await measured(gate, page, named('a described change held for review, the review in sight'))
    }
    await previewInView(page)
    await preview.getByRole('radio', { name: AS_IT_IS, exact: true }).check()
    const before = await nextPdf(page, changed?.href ?? null, SAYS_AS_IT_IS)
    check(named('As it is prints the report as it stands, its Download PDF the title as it was'), await heldTo(INVOICE.report, before, SIZE, false))

    // Every row accepted, then applied as one step: the review gone with the switch, the box emptied, and the Preview printing both.
    await (await showing(editor, 'Properties', review.getByRole('button', { name: said('change.acceptAll'), exact: true }))).click()
    const every = await pressedAs(page, review, ['true', 'true'])
    check(
      named('Accept all accepts the row left out too'),
      JSON.stringify(every) === '["true","true"]' ? null : `the toggles are pressed ${JSON.stringify(every)}`,
    )
    const apply = await showing(editor, 'Properties', review.getByRole('button', { name: said('change.apply', { count: 2 }), exact: true }))
    await apply.click()
    applied = true
    check(named('applied, the review goes'), await outcome(review.waitFor({ state: 'detached', timeout: 15_000 })))
    check(named('and the box is emptied for the next change'), (await box.inputValue()) === '' ? null : `it holds ${JSON.stringify(await box.inputValue())}`)
    const after = await nextPdf(page, before?.href ?? null, SAYS_AS_IT_IS)
    const switches = await preview.getByRole('radio', { name: CHANGED, exact: true }).count()
    check(
      named('and the Preview prints the title larger and the terms in bold as the report as it stands, with no switch'),
      switches === 0 ? await heldTo(invoiceWith(STEPS.slice(0, 2)), after, LARGER, true) : `it still offers ${CHANGED}`,
    )
    await undo.click()
    applied = false
    const undone = await nextPdf(page, after?.href ?? null, SAYS_AS_IT_IS)
    check(
      named('one undo takes both steps back, the title and the terms as they were and nothing left to undo'),
      (await undo.getAttribute('aria-disabled')) === 'true' ? await heldTo(INVOICE.report, undone, SIZE, false) : 'Undo still offers a step',
    )
  } catch (error) {
    check(named('a described change carried by hand'), String(error?.message ?? error).split('\n')[0])
  } finally {
    // Whatever was left stopped, discarded or undone, so the journey goes on from the invoice as it was: a run still
    // asking stopped, then a change still held discarded, each found in a pane a narrow builder hides too and pressed
    // in its part brought into sight, each read once the builder has drawn what came before; then the part idle,
    // which the Preview printing says nothing of.
    const left = await outcome(
      (async () => {
        await frames(page)
        for (const id of ['change.stop', 'change.discard']) {
          if ((await inPart('button', said(id)).count()) === 0) continue
          await (await showing(editor, 'Properties', part.getByRole('button', { name: said(id), exact: true }))).click()
          await inPart('button', said(id)).waitFor({ state: 'detached', timeout: 15_000 })
          await frames(page)
        }
        if (applied && (await undo.getAttribute('aria-disabled')) !== 'true') await undo.click()
        await previewInView(page)
        await settled(page)
        const still = [
          ...((await inPart('button', said('change.stop')).count()) > 0 ? [`${said('change.stop')} offered`] : []),
          ...((await inPart('button', said('change.discard')).count()) > 0 ? [`${said('change.discard')} offered`] : []),
          ...((await inPart('region').count()) > 0 ? ['a turn to carry or a review in the part'] : []),
        ]
        if (still.length > 0) throw new Error(`the change's part is not idle: ${still.join(', ')}`)
      })(),
    )
    check(named('whatever the change left stopped, discarded or undone, its part idle and the Preview printing the invoice as it was'), left)
    for (const address of await connectionHints(page)) if (!address.startsWith(studio.href)) asked.push(`${address} (a hint)`)
    page.context().off('request', listen)
    page.context().off('page', opened)
    page.off('websocket', socket)
  }
  check(
    named(
      'carrying the change sent nothing: no request, the page’s or a window’s, but blob: and data: addresses and GETs without a query of the files the build wrote, no window opened, no WebSocket and no connection hint',
    ),
    asked.length === 0 ? null : asked.slice(0, 4).join(', '),
  )
}

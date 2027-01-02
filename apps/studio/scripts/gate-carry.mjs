// What the gates that carry a model's change by hand on the invoice share:
// a change described in words (gate-change.mjs, 0095) and a problem's fix
// (gate-fix.mjs, 0097), and, for the values no request may carry, a
// language's missing words (gate-translate.mjs, 0087). The clipboard
// granted and everything the page sends heard; the request copied and
// read back; the values a request must not carry; an answer as a chat
// gives one; the invoice as a review's steps leave it, made under Node,
// and each Download PDF the Preview offers held to it; and whatever a
// failure left stopped, discarded or undone, the change's part idle.
//
// Found by role and accessible name, but for the clipboard, read by the
// page's own `readText`, the downloads' addresses and the paper's busy
// state, which the gates read as the page draws them, each toggle's
// `aria-pressed`, read once its builder has drawn it, and whether the
// toolbar's Undo is unavailable, `aria-disabled`.

import { openReportSession } from '@formancy/report-core'
import { expectation, readPdf, verify } from '@formancy/report-corpus'
import { QR_BILL_TOP, resolveReport } from '@formancy/report-runtime'
import { reportIn, reportWords, walkComponents } from '@formancy/report-spec'
import { openedStarter } from './opened.mjs'
import { downloadAddress, offeredPdf } from './gate-download.mjs'
import { builtFiles, sendsNothing } from './gate-images.mjs'
import { connectionHints } from './gate-measure.mjs'
import { editorOf, frames, images, previewInView, previewOf, said, settled, showing, WITHIN } from './gate-steps.mjs'

export const INVOICE = openedStarter('invoice')
/** The invoice as the English browser prints it: its title's words are the outline row's name. */
const PRINTED = INVOICE === undefined ? undefined : reportIn(INVOICE.report, INVOICE.printed)
/** The invoice's title, which both a change and a fix edit, and the words it prints: its outline row's name and its problem's. */
export const TITLE = PRINTED === undefined ? undefined : walkComponents(PRINTED).find(({ component }) => component.id === 'title')?.component
export const WORDS = TITLE?.kind === 'text' && TITLE.content.length === 1 && TITLE.content[0].kind === 'text' ? TITLE.content[0].text : undefined
/** The title as the report holds it, in its own language: a change request shows that, and never a translation's word. */
const HELD = INVOICE === undefined ? undefined : walkComponents(INVOICE.report).find(({ component }) => component.id === 'title')?.component
export const HELD_WORDS = HELD?.kind === 'text' && HELD.content.length === 1 && HELD.content[0].kind === 'text' ? HELD.content[0].text : undefined

/** What a fixture states of its pages, which no check of a title reads. */
const PAGES = 99
/** How far over the slip the instruction to separate it stands, in points: the renderer's `ABOVE_SLIP` (slip.ts), its gap and Liberation Sans' ascender at 8 pt. */
const ABOVE_SLIP = 10.24

/** The change's part, by its name, in `editor`: where a change is described, a fix's description written, and either's turn and review drawn. */
export const changePartOf = (editor) => editor.getByRole('group', { name: said('change.label'), exact: true })

/** The toolbar's Undo, in `editor`. */
export const undoOf = (editor) =>
  editor.getByRole('toolbar', { name: said('toolbar.label'), exact: true }).getByRole('button', { name: said('action.undo'), exact: true })

/** Null once `promise` settles, or the first line of why it failed. */
export const outcome = (promise) =>
  promise.then(
    () => null,
    (error) => String(error?.message ?? error).split('\n')[0],
  )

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
export const ACCOUNT = INVOICE === undefined ? undefined : [...textRuns(INVOICE.report.paymentPart?.account)].join('')

/**
 * The values a request under `briefing` must not carry: the invoice's
 * data, the terms of its QR-bill, its account among them, and every
 * default its parameters give, each long enough to be told from a word,
 * and none inside a word the invoice prints of its own outside the bill --
 * its sender's line holds the creditor's name -- which the request carries
 * as that word, inside `described`, the words a person described or a fix
 * wrote into the change's box, or inside the briefing.
 */
export function neverCarried(briefing, described = '') {
  const printed = reportWords(PRINTED ?? INVOICE.report).flatMap(({ path, text }) => (path.startsWith('/paymentPart') ? [] : [text]))
  const defaults = (INVOICE.report.parameters ?? []).flatMap((parameter) => (typeof parameter.default === 'string' ? [parameter.default] : []))
  const values = [...stringsIn(INVOICE.data), ...textRuns((PRINTED ?? INVOICE.report).paymentPart), ...defaults].map((text) => text.trim())
  return [...new Set(values)].filter(
    (text) => text.length >= 6 && !briefing.includes(text) && !described.includes(text) && !printed.some((word) => word.includes(text)),
  )
}

/**
 * What a chat answers with `steps`: the steps in a code block after a
 * sentence of the chat's own, as a chat gives an answer to copy. The
 * parity walk pastes one into every starter.
 */
export function changeAnswer(steps) {
  return `Here is the change:\n\n\`\`\`json\n${JSON.stringify({ steps })}\n\`\`\``
}

/**
 * The clipboard granted to the Studio's own origin alone, as a browser
 * grants it to the site a visitor is on, and everything the page sends
 * heard from now on: `{ studio, asked, stop }`, `asked` each request, the
 * page's or a window's, but to `blob:` and `data:` addresses and GETs,
 * without a query, of the files the build wrote, each window opened and
 * each WebSocket; `stop` adds every connection hint to another origin and
 * stops hearing.
 */
export async function carrying(page) {
  const studio = new URL('.', page.url())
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
  return {
    studio,
    asked,
    async stop() {
      for (const address of await connectionHints(page)) if (!address.startsWith(studio.href)) asked.push(`${address} (a hint)`)
      page.context().off('request', listen)
      page.context().off('page', opened)
      page.off('websocket', socket)
    },
  }
}

/**
 * The turn drawn in `relay` copied as a visitor copies it, Copy pressed,
 * and read back from the clipboard as their paste would read it:
 * `{ request, copied }`, the request box's text and the clipboard's.
 */
export async function copiedRequest(page, relay) {
  const request = await relay.getByRole('textbox', { name: said('relay.request'), exact: true }).inputValue()
  await relay.getByRole('button', { name: said('relay.copy'), exact: true }).click()
  await relay
    .getByRole('status')
    .filter({ hasText: said('relay.copied') })
    .waitFor({ timeout: 5_000 })
  // Windows' clipboard writes a line break as CR LF, whatever was written to it: read back, it is the platform's.
  const copied = (await page.evaluate(() => navigator.clipboard.readText())).replaceAll('\r\n', '\n')
  return { request, copied }
}

/** What the request `copied` asks, the JSON after `briefing` and a blank line, or null where it is not that. */
export function askedIn(copied, briefing) {
  try {
    return JSON.parse(copied.slice(briefing.length + 2))
  } catch {
    return null
  }
}

/** The invoice with `steps` applied under Node, through report-core's session, as the review holds them. */
export function invoiceWith(steps) {
  const opening = openReportSession(INVOICE.report)
  if (!opening.ok) throw new Error('the invoice does not open under Node')
  for (const step of steps) {
    const applied = opening.session.apply(step)
    if (!applied.ok) throw new Error(`under Node, the invoice refuses ${step.command}: ${applied.message}`)
  }
  return opening.session.document()
}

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

/**
 * The Download PDF `pdf` held to `report`, resolved under Node as the page
 * resolves it, a preview with the invoice's own data, and read back with
 * PDF.js: held by the corpus's `verify` above its slip, and its title
 * printed once on page 1. `{ problem, read, title }`: `problem` null where
 * it holds, else the first of its problems; `read`, the PDF as read, and
 * `title`, that run, where it holds.
 */
export async function printedAs(report, pdf) {
  if (pdf === null) return { problem: 'the Preview offered no new Download PDF' }
  const resolved = resolveReport(report, INVOICE.data, {
    mode: 'preview',
    parameters: INVOICE.parameters,
    images,
    creationDate: new Date().toISOString(),
    locale: INVOICE.printed,
  })
  if (!resolved.ok)
    return { problem: `the runtime refuses the report under Node: ${resolved.errors.map((error) => `${error.code} at ${error.path}`).join('; ')}` }
  const { document } = resolved
  const read = await readPdf(pdf.bytes)
  const fixture = { id: INVOICE.id, title: INVOICE.id, document, maxPages: PAGES, expect: expectation(document, { maxPagesExpected: PAGES }) }
  const problems = verify(fixture, aboveSlip(read))
  if (problems.length > 0) return { problem: problems.slice(0, 4).join('; ') }
  const titles = read.pages[0]?.items.filter((item) => item.text === WORDS) ?? []
  if (titles.length !== 1) return { problem: `page 1 holds ${String(titles.length)} runs "${String(WORDS)}"` }
  return { problem: null, read, title: titles[0] }
}

/**
 * The Preview brought into sight until its Download PDF points elsewhere
 * than `before` and its status says `says` of a render whose pages are
 * laid out; then that PDF, downloaded as a person downloads it. Told by
 * the address, as gate-chart.mjs tells a render after an edit. Null where
 * no new one was offered within WITHIN.
 */
export async function nextPdf(page, before, says) {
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

/**
 * Each row's toggle, pressed or not, once they read `expected`, or as they
 * stand when they have not within `WITHIN`: a builder draws a toggle's
 * state once its framework next renders, which may be after the click
 * that changed it has returned.
 */
export async function pressedAs(page, review, expected) {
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

/**
 * Whatever a change or a fix left stopped, discarded or undone, so the
 * journey goes on from the invoice as it was: a run still asking stopped,
 * then a change still held discarded, each found in a pane a narrow
 * builder hides too and pressed in its part brought into sight, each read
 * once the builder has drawn what came before; then up to `undos` steps
 * undone, while Undo is offered; then the part idle, which the Preview
 * printing says nothing of, and the Preview printing. Null, or what was
 * left.
 */
export function leftIdle(page, undos) {
  const editor = editorOf(page)
  // What the part holds, by role and name, found in a pane a narrow builder hides too.
  const hidden = editor.getByRole('group', { name: said('change.label'), exact: true, includeHidden: true })
  const inPart = (role, name) => hidden.getByRole(role, { ...(name === undefined ? {} : { name, exact: true }), includeHidden: true })
  const undo = undoOf(editor)
  return outcome(
    (async () => {
      await frames(page)
      // Stop stands in the part, and Discard with the answer it discards, above the form (0104).
      for (const id of ['change.stop', 'change.discard']) {
        const button = { name: said(id), exact: true }
        if ((await editor.getByRole('button', { ...button, includeHidden: true }).count()) === 0) continue
        await (await showing(editor, 'Properties', editor.getByRole('button', button))).click()
        await editor.getByRole('button', { ...button, includeHidden: true }).waitFor({ state: 'detached', timeout: 15_000 })
        await frames(page)
      }
      for (let left = undos; left > 0 && (await undo.getAttribute('aria-disabled')) !== 'true'; left -= 1) {
        await undo.click()
        await frames(page)
      }
      await previewInView(page)
      await settled(page)
      const still = [
        ...((await inPart('button', said('change.stop')).count()) > 0 ? [`${said('change.stop')} offered`] : []),
        ...((await editor.getByRole('button', { name: said('change.discard'), exact: true, includeHidden: true }).count()) > 0
          ? [`${said('change.discard')} offered`]
          : []),
        ...((await inPart('region').count()) > 0 ? ['a turn to carry or a review in the part'] : []),
      ]
      if (still.length > 0) throw new Error(`the change's part is not idle: ${still.join(', ')}`)
    })(),
  )
}

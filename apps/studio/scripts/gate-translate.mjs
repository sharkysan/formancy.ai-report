// A model's turn carried by hand in a real browser (0087): what jsdom
// cannot show of it is the clipboard, which only a browser's own takes and
// gives back, the focus a turn arriving moves, and the page asking no
// other site for anything while a visitor carries a report's words to a
// chat of their own.
//
// On the invoice, in the builder `framework` names, at every pass of the
// journey: French added from the report's properties and chosen in the
// bar's switch; the QR-bill's message written in French by hand, since a
// word of the payment part is a person's and never asked (0085); a model
// asked for the rest, the turn arriving with the keyboard on Copy; Copy
// pressed and the clipboard read back, the request box's text, the
// briefing first, holding the invoice's heading and none of the values of
// its data or of its QR-bill; the chat's link at its front door, opening
// in a new tab with noopener noreferrer, looked at and never followed; an
// answer pasted as a chat gives one, in a code block after a sentence,
// checked, reviewed and applied as one step; French lacking no word, as
// the bar's switch names it; the Preview printing the French heading and
// the invoice's total, grouped, on its paper; and the three steps undone from the toolbar, the switch gone
// with the language. From the first step to the last,
// nothing sent: no request by the page, or by a window it opened, but to
// `blob:` and `data:` addresses and GETs, without a query, of the files the
// build wrote, no window opened, no WebSocket, and no connection hint.
// Everything is undone, so the journey goes on from the invoice as it was.
//
// The French heading is what this gate found Chromium could not print:
// its ICU groups fr-CH's digits with U+202F, where Node's writes an
// apostrophe, and the Studio's Roboto has no glyph for it, so the renderer
// refused the French invoice's amounts of a thousand or more. The runtime
// prints every U+202F Intl writes as U+00A0 since 0092, and the checks
// hold the Preview to it: the heading, and the invoice's total, a
// thousand francs or more, its thousands grouped.
//
// The clipboard is granted to the Studio's own origin alone, as a browser
// grants it to the site a visitor is on. Found by role and accessible
// name, but for the clipboard, read by the page's own `readText`, the
// link's `target` and `rel`, which no role says, the paper's lines, from
// PDF.js's text layer (`untilLine`), and whether the toolbar's Undo is
// unavailable, `aria-disabled`.

import { modelBriefing } from '@formancy/report-ai'
import { STARTERS } from '@formancy/report-corpus'
import { reportWords } from '@formancy/report-spec'
import { builtFiles, sendsNothing } from './gate-images.mjs'
import { connectionHints, describeFocus } from './gate-measure.mjs'
import { editorOf, open, present, previewOf, said, settled, showing, untilLine } from './gate-steps.mjs'

const INVOICE = STARTERS.find((starter) => starter.id === 'invoice')
/** The language added: the invoice is Swiss German. */
const ADDED = 'fr-CH'
/** The chat the Studio names, the owner's choice of 28 November 2026 (0087): workspace.ts's `STUDIO_CHAT`, held to the built page here. */
const CHAT = { name: 'Claude', href: 'https://claude.ai/new' }
/** The invoice's heading in its own language, a line of its paper, and the French a chat writes for it. */
const HEADING = 'Rechnung'
const FRENCH_HEADING = 'Facture'
/** French as the bar's switch names it in the builder's English, once it lacks no word. */
const FRENCH = new Intl.DisplayNames('en', { type: 'language', languageDisplay: 'standard' }).of(ADDED)
/** `text`, an amount the data writes with a point, `1416.5`, in centimes. */
function centimes(text) {
  const [whole = '', fraction = ''] = String(text).split('.')
  return BigInt(whole + fraction.padEnd(2, '0'))
}

/**
 * The invoice's total in centimes, as invoice.ts declares it and a person
 * reckons it: the sum of its lines' amounts, times 1.081, rounded half
 * away from zero to the centime. A thousand francs or more, so that its
 * French total prints a grouping mark.
 */
const TOTAL = ((INVOICE?.data.detail ?? []).reduce((sum, line) => sum + centimes(line.amount), 0n) * 1081n + 500n) / 1000n
/** `TOTAL` as the digits Intl is handed: `1416.52`. */
const TOTAL_DIGITS = `${String(TOTAL / 100n)}.${String(TOTAL % 100n).padStart(2, '0')}`

/** The French a person writes for the bill's message, before the invoice's number: a word of the payment part, never asked. */
const FRENCH_MESSAGE = 'Facture '

/** Every string under `value`. */
function stringsIn(value, into = new Set()) {
  if (typeof value === 'string') into.add(value)
  else if (typeof value === 'object' && value !== null) for (const child of Object.values(value)) stringsIn(child, into)
  return into
}

/** Every literal run of text under `value`: what the bill prints of its own. */
function textRuns(value, into = new Set()) {
  if (Array.isArray(value)) for (const each of value) textRuns(each, into)
  else if (typeof value === 'object' && value !== null) {
    if (value.kind === 'text' && typeof value.text === 'string') into.add(value.text)
    for (const child of Object.values(value)) textRuns(child, into)
  }
  return into
}

/**
 * The values a request must not carry: the invoice's data, and the texts
 * of its QR-bill, each long enough to be told from a word, and none inside
 * a word the invoice prints of its own elsewhere -- its sender's line
 * holds the creditor's name -- which the request carries as that word, nor
 * inside the briefing.
 */
function neverCarried() {
  const printed = reportWords(INVOICE.report).flatMap(({ path, text }) => (path.startsWith('/paymentPart') ? [] : [text]))
  const briefing = modelBriefing('translation')
  const values = [...stringsIn(INVOICE.data), ...textRuns(INVOICE.report.paymentPart)].map((text) => text.trim())
  return [...new Set(values)].filter((text) => text.length >= 6 && !briefing.includes(text) && !printed.some((word) => word.includes(text)))
}

/**
 * What a chat answers to the request `text`: every word the request asks
 * written as itself, but the invoice's heading, in French, and every
 * expression as its own source, in a code block after a sentence of the
 * chat's own, as a chat gives an answer to copy. Exported for the parity
 * walk, which pastes the same kind of answer in every starter.
 */
export function answerTo(text, written = new Map([[HEADING, FRENCH_HEADING]])) {
  // The request is the briefing, a blank line, and what the run asks, which is JSON and stands last.
  const asked = JSON.parse(text.slice(text.lastIndexOf('\n\n{') + 2))
  const words = Object.fromEntries(asked.words.map(({ key, source }) => [key, written.get(source) ?? source]))
  const expressions = Object.fromEntries(asked.expressions.map(({ key, source }) => [key, source]))
  return `Here it is:\n\n\`\`\`json\n${JSON.stringify({ into: asked.into, words, expressions })}\n\`\`\``
}

/** Null once `promise` settles, or the first line of why it failed. */
const outcome = (promise) =>
  promise.then(
    () => null,
    (error) => String(error?.message ?? error).split('\n')[0],
  )

/** The checks, in the builder shown, which `framework` names. */
export async function translateChecks(gate, page, framework) {
  const { check } = gate
  const editor = editorOf(page)
  const named = (what) => `${framework}: ${what}`
  if (INVOICE === undefined) return check(named('the corpus has an invoice to carry a turn on'), 'it has none')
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
  // A window the page opened -- a Copy that opened the chat itself -- is a page of the context, whose requests the page's own listener never hears.
  const opened = (other) => asked.push(`a window opened at ${other.url()}`)
  page.context().on('request', listen)
  page.context().on('page', opened)
  page.on('websocket', socket)
  const undo = editor.getByRole('toolbar', { name: said('toolbar.label'), exact: true }).getByRole('button', { name: said('action.undo'), exact: true })
  const switcher = editor.getByRole('combobox', { name: said('language.label'), exact: true })
  let steps = 0
  try {
    // French added at the report's level and chosen, as gate-languages.mjs adds it.
    const add = editor.getByRole('textbox', { name: said('field.addLanguage'), exact: true })
    const toReport = editor.getByRole('button', { name: said('properties.report'), exact: true })
    await showing(editor, 'Properties', add.or(toReport).first())
    if ((await toReport.count()) === 1) await toReport.click()
    await add.waitFor()
    await add.fill(ADDED)
    await add.press('Tab')
    check(named('French added from the report’s properties'), await present(switcher, 'switch'))
    steps += 1
    await switcher.selectOption(ADDED)

    // The bill's message is a word of the payment part: a person writes it, and the model is never asked for it.
    const tree = await showing(editor, 'Outline', editor.getByRole('tree', { name: said('pane.outline'), exact: true }))
    await tree.getByRole('treeitem', { name: said('canvas.paymentPart'), exact: true }).click()
    // The message is its literal run and the invoice's number: the run's field is the message's first part.
    const first = said('field.textPart', { name: said('field.message'), n: 1, kind: said('run.text') })
    const message = await showing(editor, 'Properties', editor.getByRole('textbox', { name: first, exact: true }))
    await message.fill(FRENCH_MESSAGE)
    await message.press('Tab')
    const changed = editor
      .getByRole('status')
      .filter({ hasText: said('status.changed', { field: first }) })
      .first()
    check(named('the bill’s message written in French by hand'), await present(changed, 'word that it changed'))
    steps += 1

    // A model asked for the rest: the turn arrives with the keyboard on Copy.
    const part = await showing(editor, 'Properties', editor.getByRole('group', { name: said('translation.label'), exact: true }))
    await part.getByRole('button', { name: /^Ask a model for the missing words: \d+$/ }).click()
    const relay = editor.getByRole('region', { name: said('relay.title'), exact: true })
    check(named('a model asked for the words French lacks, its turn drawn'), await present(relay, 'turn to carry'))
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
    check(
      named('Copy puts the request box’s text on the clipboard, the briefing, a blank line, and what is asked'),
      copied === request && copied.startsWith(`${modelBriefing('translation')}\n\n{`)
        ? null
        : `the clipboard held ${JSON.stringify(copied.slice(0, 60))}…${JSON.stringify(copied.slice(-60))}`,
    )
    check(named('the request holds the invoice’s heading'), copied.includes(JSON.stringify(HEADING)) ? null : `no ${JSON.stringify(HEADING)} in it`)
    const carried = neverCarried().filter((value) => copied.includes(value))
    check(
      named('and none of the values of the invoice’s data or of its QR-bill'),
      neverCarried().length === 0 ? 'nothing was looked for' : carried.length === 0 ? null : `it carries ${JSON.stringify(carried.slice(0, 4))}`,
    )

    // The chat the Studio names, looked at and never followed.
    const link = relay.getByRole('link', { name: said('relay.open', { name: CHAT.name }), exact: true })
    const opens = (await link.count()) === 1 ? await link.evaluate((anchor) => ({ href: anchor.href, target: anchor.target, rel: anchor.rel })) : null
    check(
      named('the chat’s link opens its front door in a new tab, noopener noreferrer, carrying nothing of the request'),
      opens !== null && opens.href === CHAT.href && opens.target === '_blank' && opens.rel === 'noopener noreferrer'
        ? null
        : `the link is ${JSON.stringify(opens)}`,
    )

    // The answer pasted as a chat gives it, checked, reviewed and applied as one step.
    await relay.getByRole('textbox', { name: said('relay.answer'), exact: true }).fill(answerTo(request))
    await relay.getByRole('button', { name: said('relay.check'), exact: true }).click()
    const review = editor.getByRole('region', { name: /: a model’s translation, words to review: \d+$/ })
    check(named('the answer pasted back is held for review'), await outcome(review.waitFor({ timeout: 15_000 })))
    await review.getByRole('button', { name: said('translation.acceptAll'), exact: true }).click()
    await review.getByRole('button', { name: /^Apply the accepted words: \d+$/ }).click()
    check(named('applied, the review goes'), await outcome(review.waitFor({ state: 'detached', timeout: 15_000 })))
    steps += 1
    // French lacks no word now: the bar's switch names it without a count of what it lacks.
    const options = await switcher.locator('option').allInnerTexts()
    check(
      named('and French lacks no word, the switch naming it without a count'),
      options.includes(FRENCH) ? null : `the switch offers ${JSON.stringify(options)}`,
    )
    // The Preview prints the French heading: the French invoice's amounts, which Chromium groups with U+202F, print (see the header).
    const printed = await outcome(untilLine(page, FRENCH_HEADING))
    const says =
      printed === null
        ? ''
        : await previewOf(page)
            .innerText()
            .catch(() => 'nothing')
    check(named('and the Preview prints the French heading'), printed === null ? null : `${printed}; the Preview says ${JSON.stringify(says)}`)
    // And an amount of a thousand or more: the invoice's total, on its
    // total row's line, as Chromium's Intl writes it for fr-CH -- U+202F
    // between its thousands, which the runtime prints as U+00A0 -- every
    // space read as one, as the text layer reads each.
    const total = await page.evaluate(
      (digits) =>
        new Intl.NumberFormat('fr-CH', { minimumFractionDigits: 2, maximumFractionDigits: 2, style: 'currency', currency: 'CHF' })
          .format(digits)
          .replace(/\s+/g, ' '),
      TOTAL_DIGITS,
    )
    check(
      named('and the Preview prints the French total, an amount of a thousand or more, its thousands grouped'),
      TOTAL < 100_000n
        ? `the invoice totals ${TOTAL_DIGITS} francs, under a thousand, and its total shows no grouping: give it lines of more`
        : /\d\D\d{3}\D\d{2}/.test(total)
          ? await outcome(untilLine(page, `Total ${total}`))
          : `Chromium writes the total as ${JSON.stringify(total)}, with no mark between its thousands`,
    )
  } catch (error) {
    check(named('a model’s turn carried by hand'), String(error?.message ?? error).split('\n')[0])
  } finally {
    // Every step undone, the language with them, so the journey goes on from the invoice as it was.
    for (let step = 0; step < steps; step += 1) if ((await undo.getAttribute('aria-disabled')) !== 'true') await undo.click()
    check(named('undone, the language is gone with its switch'), await outcome(switcher.waitFor({ state: 'detached', timeout: 5_000 })))
    await settled(page)
    for (const address of await connectionHints(page)) if (!address.startsWith(studio.href)) asked.push(`${address} (a hint)`)
    page.context().off('request', listen)
    page.context().off('page', opened)
    page.off('websocket', socket)
  }
  check(
    named(
      'carrying the turn sent nothing: no request, the page’s or a window’s, but blob: and data: addresses and GETs without a query of the files the build wrote, no window opened, no WebSocket and no connection hint',
    ),
    asked.length === 0 ? null : asked.slice(0, 4).join(', '),
  )
}

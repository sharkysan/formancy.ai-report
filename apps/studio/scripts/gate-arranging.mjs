// The page worked on where it is printed (0136), in a real browser, on the
// invoice: what no jsdom can see. The tools over the page are measured with
// something open, and the bar at a part is held to cover no word the page
// prints. In a whole pass a click on a text opens its part in the list, since
// the invoice prints in English, whose words are beside the page (0154); a
// "+" puts a new one on the page, typed over in the list with real keys and
// read from the Download PDF;
// the mouse takes it over the payment term, by its place on that PDF; and
// Undo gives the invoice back as it was. The white over the payment term is
// drawn by the mouse, what stands under it going along, and typed, each
// measured on that PDF against the number that was said (0137). The logo is
// pulled beside the sender, the edge between them to one side and the
// payment term to the right, each held to where that PDF has them (0138). Where the paper is too small to be
// worked on, a phone's, the list does the same: a line put under a part, and
// taken off.
//
// Found by role and accessible name, but for the text layer PDF.js draws and
// the bar's box, which are measured where they stand, and the white between
// two parts, which prints nothing and which only a pointer finds.

import { readPdf } from '@formancy/report-corpus'
import { mmToPt } from '@formancy/report-spec'
import { offeredPdf } from './gate-download.mjs'
import { describeFocus } from './gate-measure.mjs'
import { part, partsOf, print, untilSays } from './gate-questions.mjs'
import { present, previewOf, printed, WITHIN } from './gate-steps.mjs'

const TERMS = 'Payment deadline'
const TERMS_SAY = 'Please pay by'
const THANKS = 'Thank you for your order.'
/** Parts of the invoice whose bar has little room: a block beside another, one as wide as the page, and a picture. */
const TIGHT = ['Customer’s address', 'Items and total', 'Logo', TERMS]

const wordsOf = (page, words) => previewOf(page).locator('.paper-text span').filter({ hasText: words }).first()
export const plusAfter = (page, name) => previewOf(page).getByRole('button', { name: `Insert after “${name}”`, exact: true })

/** Whether the bar on the page, or a number of the white beside it, covers a word it prints, or the one the other; null, or the first that does. */
const covered = (page) =>
  previewOf(page).evaluate((preview) => {
    const bar = preview.querySelector('.paper-bar')
    if (bar === null) return 'no bar stands at the part'
    const tools = [bar, ...preview.querySelectorAll('.paper-measure')]
    const words = [...preview.querySelectorAll('.paper-text span')].filter((word) => word.textContent.trim() !== '')
    for (const [at, tool] of tools.entries()) {
      const own = tool.getBoundingClientRect()
      for (const other of [...tools.slice(at + 1), ...words]) {
        const box = other.getBoundingClientRect()
        if (box.width === 0) continue
        if (box.left < own.right - 1 && own.left < box.right - 1 && box.top < own.bottom - 1 && own.top < box.bottom - 1)
          return `${tool.className} covers "${other.textContent}"`
      }
    }
    return null
  })

/** Until the page's PDF is as `wrong` wants it, which is given what its first page prints, the file and the whole of it read, and says what is wrong with it, or null; null, or the last it said. */
export async function untilPdf(page, wrong) {
  const deadline = Date.now() + WITHIN
  let read = null
  let seen = 'no PDF'
  for (;;) {
    await printed(page)
    const file = await offeredPdf(page, previewOf(page), { besides: read })
    if (file !== null) {
      read = file.href
      const pdf = await readPdf(file.bytes)
      seen = await wrong(pdf.pages[0].items, file, pdf)
      if (seen === null) return null
    }
    if (Date.now() > deadline) return `it has ${seen}`
    await page.waitForTimeout(100)
  }
}

/** Where `words` stand among what a page prints, in points from its top. */
export const topOf = (items, words) => items.find(({ text }) => text.trim().startsWith(words.slice(0, 12)))?.top

/** Until the page's PDF has `first` over `second`; null, or where they stand. */
const untilOver = (page, first, second) =>
  untilPdf(page, (items) => {
    const [one, other] = [topOf(items, first), topOf(items, second)]
    return one !== undefined && other !== undefined && one < other ? null : `"${first}" at ${String(one)} and "${second}" at ${String(other)}`
  })

/** The checks, on the invoice, which the page opens with; it is left as it was, with nothing open. */
export async function arrangingChecks(gate, page, { measured, whole }) {
  const { check } = gate
  await printed(page)
  const before = (await print(page)).says
  const large =
    (await previewOf(page)
      .getByRole('button', { name: /^Insert / })
      .count()) > 0
  if (!large) return void (await inList(gate, page, { measured }))

  for (const name of TIGHT) {
    await part(page, name).click()
    check(`the bar at ${name} covers no word of the page`, await covered(page))
  }
  // With nothing open and the list at its top: a line of an open part that ends at the very edge of the list is a contrast axe cannot decide.
  await closed(page)
  await partsOf(page).getByRole('heading', { name: 'What would you like to change?', exact: true }).scrollIntoViewIfNeeded()
  await plusAfter(page, TERMS).click()
  const menu = previewOf(page).getByRole('menu', { name: 'What should stand here?', exact: true })
  check('a "+" asks what should stand there', await present(menu, 'menu of what may be put there'))
  await measured(gate, page, 'the page’s parts, something about to be put on it', { builder: false })
  await page.keyboard.press('Escape')
  check(
    'Escape closes it and gives the "+" the keyboard',
    (await plusAfter(page, TERMS).evaluate((button) => button === document.activeElement)) ? null : `the keyboard is on ${await describeFocus(page)}`,
  )
  if (whole) await rearranged(gate, page, before)
  if (whole) await spaced(gate, page, before)
  if (whole) await beside(gate, page, before)
  await closed(page)
}

/** Nothing of the invoice open, as it was found: what follows opens the builder on the report's own properties. */
export async function closed(page) {
  const open = partsOf(page).getByRole('button', { expanded: true })
  if ((await open.count()) > 0) await open.first().click()
}

/** What a person does there with a mouse and the keys. */
async function rearranged(gate, page, before) {
  const { check } = gate
  await wordsOf(page, TERMS_SAY).click()
  check(
    `a click on "${TERMS_SAY}" on the page opens ${TERMS} in the list`,
    await present(partsOf(page).getByRole('button', { name: new RegExp(`^${TERMS}`), expanded: true }), `${TERMS} open in the list`),
  )
  await closed(page)

  await plusAfter(page, TERMS).click()
  await page.keyboard.press('Enter')
  const words = partsOf(page).getByRole('textbox', { name: 'What it says here', exact: true })
  check('a text put at a "+" asks for its words', await present(words, 'field "What it says here"'))
  await words.click()
  await page.keyboard.press('ControlOrMeta+A')
  await page.keyboard.type(THANKS)
  check('a text put at a "+" and typed over is on the page’s PDF', await untilSays(page, THANKS, true))
  check('under the payment term', await untilOver(page, TERMS_SAY, THANKS))
  // The new text stands open in the list; the mouse takes a part once the page is the report as it stands.
  await closed(page)
  await printed(page)
  // Where the list stands above the page, typing there leaves the payment line below the fold: the mouse takes what is in sight.
  await wordsOf(page, THANKS).scrollIntoViewIfNeeded()
  await wordsOf(page, TERMS_SAY).scrollIntoViewIfNeeded()

  const [from, to] = [await wordsOf(page, THANKS).boundingBox(), await wordsOf(page, TERMS_SAY).boundingBox()]
  await page.mouse.move(from.x + 20, from.y + from.height / 2)
  await page.mouse.down()
  await page.mouse.move(from.x + 40, from.y, { steps: 3 })
  await page.mouse.move(from.x + 60, to.y - 6, { steps: 6 })
  await page.mouse.up()
  check('taken by the mouse and let go over the payment term, it stands over it on the PDF', await untilOver(page, THANKS, TERMS_SAY))

  const undo = partsOf(page).getByRole('button', { name: 'Undo', exact: true })
  for (let step = 0; step < 3; step += 1) await undo.click()
  check('three presses of Undo take it off again', await untilSays(page, THANKS, false))
  const after = (await print(page)).says
  check('and the invoice says what it did', after === before ? null : `it says "${after.slice(0, 300)}"`)
}

/** Whether what was let go stays where it was drawn until its print is on the page; null, or that it went back. It lay for a second over the rows above it. */
const stays = (page) =>
  previewOf(page).evaluate(
    (preview) =>
      new Promise((done) => {
        const paper = preview.querySelector('.paper')
        let begun = false
        const look = () => {
          const busy = paper.getAttribute('aria-busy') === 'true'
          begun ||= busy
          if (busy && preview.querySelector('.paper-lift') === null) done('it went back to where it was')
          else if (begun && !busy) done(null)
          else requestAnimationFrame(look)
        }
        look()
      }),
  )

/** Pulls the white over `key` by `by` pixels, and gives what is said at the pointer before it is let go; `waited` whether its print is waited for. */
async function pulled(page, key, by, waited = true) {
  const white = previewOf(page).locator(`[data-white="${key}"]`)
  await white.scrollIntoViewIfNeeded()
  const own = await white.boundingBox()
  await page.mouse.move(own.x + 200, own.y + own.height / 2)
  await page.mouse.down()
  await page.mouse.move(own.x + 203, own.y + own.height / 2 + by, { steps: 8 })
  const says = await previewOf(page).evaluate((preview) => preview.querySelector('.paper-taken')?.textContent ?? null)
  await page.mouse.up()
  if (waited) await stays(page)
  return says
}

/** The white over the payment term, drawn and typed. */
async function spaced(gate, page, before) {
  const { check } = gate
  let from
  await untilPdf(page, (items) => {
    from = topOf(items, TERMS_SAY)
    return from === undefined ? 'no payment term' : null
  })
  const white = previewOf(page).locator('[data-white="terms"]')
  await white.scrollIntoViewIfNeeded()
  const own = await white.boundingBox()
  const is = { x: own.x + 200, y: own.y + own.height / 2 }
  /** Until the term stands as far down as white of `millimetres` puts it, over what it had, 12 points. */
  const until = (millimetres) =>
    untilPdf(page, (items) => {
      const by = topOf(items, TERMS_SAY) - from
      return Math.abs(by - (mmToPt(millimetres) - 12)) < 0.1
        ? null
        : `the payment term ${String(by)} pt further down, where ${String(millimetres)} mm were said`
    })

  await page.mouse.move(is.x, is.y)
  await page.mouse.down()
  await page.mouse.move(is.x, is.y + 10, { steps: 3 })
  await page.mouse.move(is.x + 5, is.y + 60, { steps: 6 })
  const drawing = await previewOf(page).evaluate((preview) => {
    const picture = preview.querySelector('.paper-lift canvas')
    const pixels = picture?.getContext('2d').getImageData(0, 0, picture.width, picture.height).data ?? []
    let dark = 0
    for (let at = 0; at < pixels.length; at += 4) if (pixels[at + 3] > 0 && pixels[at] < 96) dark += 1
    return {
      dark,
      says: preview.querySelector('.paper-taken')?.textContent,
      tall: preview.querySelector('[data-white="terms"]').getBoundingClientRect().height,
    }
  })
  check(
    'drawn by the mouse, what stands under it goes along as it is printed',
    drawing.dark > 50 ? null : `its picture has ${String(drawing.dark)} dark pixels`,
  )
  check(
    'and it is as much taller as the mouse went',
    Math.abs(drawing.tall - own.height - 60) <= 3 ? null : `it is ${String(drawing.tall - own.height)} px taller`,
  )
  await page.mouse.up()
  check('let go, it stays as it was drawn until the page is printed so', await stays(page))
  const said = Number.parseFloat(drawing.says)
  check('let go, the page’s PDF has it as tall as the number at the pointer said', await until(said))

  await part(page, TERMS).click()
  const number = previewOf(page).getByRole('textbox', { name: `Space between “Items and total” and “${TERMS}”, in millimetres`, exact: true })
  check('its number stands at the open part', await present(number, 'number of the white over the payment term'))
  await number.fill('7.5')
  await number.press('Enter')
  check('typed, the PDF has it to the tenth', await until(7.5))
  const undo = partsOf(page).getByRole('button', { name: 'Undo', exact: true })
  for (let step = 0; step < 2; step += 1) await undo.click()
  check('two presses of Undo give back what it was', await until(12 / mmToPt(1)))
  // Corrected before the first is printed, it was let pass for a second, in which the page looked ready.
  const corrected = [await pulled(page, 'terms', 60, false), await pulled(page, 'terms', -20)]
  check('pulled again at once, it goes on from where it is seen', await until(Number.parseFloat(corrected[1] ?? '')))
  for (let step = 0; step < 2; step += 1) await undo.click()
  await until(12 / mmToPt(1))
  // The first left something marked in what is empty, and the browser dragged that in the place of the second.
  const pulls = [await pulled(page, 'logo', 88), await pulled(page, 'sender', 20), await pulled(page, 'sender', 10)]
  check(
    'one white after the other is pulled, each with its number',
    pulls.every((says) => /^\d+ mm/.test(says ?? '')) ? null : `they said ${JSON.stringify(pulls)}`,
  )
  for (let step = 0; step < 3; step += 1) await undo.click()
  const after = (await print(page)).says
  check('and the invoice says what it did all along', after === before ? null : `it says "${after.slice(0, 300)}"`)
}

/** The logo put beside the sender, the edge between them, and a text at the right. */
async function beside(gate, page, before) {
  const { check } = gate
  const SENDER = 'Formancy Building'
  const MARGIN = mmToPt(20)
  let from
  await untilPdf(page, (items) => {
    from = topOf(items, SENDER)
    return from === undefined ? 'no sender' : null
  })
  const paper = previewOf(page).locator('.paper')
  const stood = await paper.evaluate((element) => {
    const { scrollTop } = element
    element.scrollTop = 0
    return scrollTop
  })
  await previewOf(page).locator('.paper-page').first().scrollIntoViewIfNeeded()
  const sheet = await previewOf(page).locator('.paper-page').first().boundingBox()
  const scale = sheet.width / 595.28
  const sender = await wordsOf(page, SENDER).boundingBox()
  const said = () => previewOf(page).evaluate((preview) => preview.querySelector('.paper-taken')?.textContent ?? null)
  const [x, y] = [sheet.x + (MARGIN + 15) * scale, sheet.y + (MARGIN + 15) * scale]
  await page.mouse.move(x, y)
  await page.mouse.down()
  await page.mouse.move((x + sender.x + sender.width) / 2, (y + sender.y) / 2, { steps: 6 })
  await page.mouse.move(sender.x + sender.width + 30, sender.y + sender.height / 2, { steps: 6 })
  const says = await said()
  // Its box on the paper, in the paper's own pixels.
  const boxOf = (name) =>
    previewOf(page).evaluate((preview, of) => {
      const [box, on] = [preview.querySelector(of)?.getBoundingClientRect(), preview.querySelector('.paper-page').getBoundingClientRect()]
      return box === undefined ? null : [box.x - on.x, box.y - on.y, box.width, box.height].map(Math.round)
    }, name)
  const shown = await boxOf('.paper-ghost')
  check('pulled to the side of a part, the logo says beside what it lands', says?.includes('right of “Sender”') ? null : `it says ${JSON.stringify(says)}`)
  check(
    'at an upright line, clear of the words',
    await previewOf(page).evaluate((preview) => (preview.querySelector('.paper-upright') === null ? 'there is no line' : null)),
  )
  await page.mouse.up()
  check(
    'let go, the sender stands on the PDF where the logo stood',
    await untilPdf(page, (items) => {
      const now = topOf(items, SENDER)
      return now !== undefined && now < from - 40 ? null : `the sender at ${String(now)}, before at ${String(from)}`
    }),
  )
  const lies = await boxOf('.paper-mark')
  check(
    'and the logo stands where it was shown to land',
    lies !== null && shown !== null && Math.abs(lies[0] + lies[2] / 2 - (shown[0] + shown[2] / 2)) <= 4
      ? null
      : `it was shown at ${String(shown)} and stands at ${String(lies)}`,
  )

  const edge = previewOf(page).locator('[data-edge]').first()
  await edge.waitFor({ timeout: WITHIN })
  await edge.scrollIntoViewIfNeeded()
  const own = await edge.boundingBox()
  await page.mouse.move(own.x + own.width / 2, own.y + own.height / 2)
  await page.mouse.down()
  await page.mouse.move(own.x + own.width / 2 - mmToPt(35) * scale, own.y + own.height / 2 + 2, { steps: 8 })
  const widths = await previewOf(page).evaluate((preview) => [...preview.querySelectorAll('.paper-span')].map((span) => Number.parseFloat(span.textContent)))
  await page.mouse.up()
  check(
    'the edge between them says both widths while it goes',
    widths.length === 2 && widths[0] + widths[1] === 165 ? null : `it says ${JSON.stringify(widths)}`,
  )
  check(
    'and the words are broken where it stands',
    await untilPdf(page, (items) => {
      const past = items.filter(({ top, x, width }) => top < from - 10 && x + width > MARGIN + mmToPt(widths[0] ?? 0) + 0.5)
      return past.length === 0 && topOf(items, SENDER) !== undefined ? null : `"${String(past[0]?.text)}" past ${String(widths[0])} mm`
    }),
  )

  await part(page, TERMS).click()
  const at = partsOf(page).getByRole('group', { name: `Where “${TERMS}” stands`, exact: true })
  await at.getByRole('button', { name: 'Right', exact: true }).click()
  check(
    'a text put at the right ends there on the PDF',
    await untilPdf(page, (items) => {
      const line = items.filter(({ top }) => Math.abs(top - (topOf(items, TERMS_SAY) ?? -99)) < 2)
      const end = Math.max(...line.map(({ x, width }) => x + width))
      return Math.abs(end - (595.28 - MARGIN)) < 1 ? null : `the payment term ending at ${String(end)}`
    }),
  )
  const undo = partsOf(page).getByRole('button', { name: 'Undo', exact: true })
  for (let step = 0; step < 3; step += 1) await undo.click()
  check(
    'three presses of Undo take them apart again',
    await untilPdf(page, (items) => (topOf(items, SENDER) === from ? null : `the sender at ${String(topOf(items, SENDER))}`)),
  )
  const after = (await print(page)).says
  check('and the invoice says what it did from the start', after === before ? null : `it says "${after.slice(0, 300)}"`)
  // Whoever goes on to the builder finds the paper where they left it: the checks of that view begin where the page opened.
  await paper.evaluate((element, top) => {
    element.scrollTop = top
  }, stood)
}

/** Where the paper is too small to be worked on: the same from the list. */
async function inList(gate, page, { measured }) {
  const { check } = gate
  await part(page, TERMS).click()
  const acts = partsOf(page).getByRole('group', { name: `Move or remove “${TERMS}”`, exact: true })
  await acts.getByRole('button', { name: 'Insert below', exact: true }).click()
  await measured(gate, page, 'the page’s parts, something about to be put under one', { builder: false })
  await partsOf(page).getByRole('menuitem', { name: 'Line', exact: true }).click()
  const line = part(page, 'Line')
  check('a line put under a part is a part of the page', await present(line, 'part called "Line"'))
  await partsOf(page).getByRole('button', { name: 'Remove', exact: true }).click()
  check('and is taken off again', (await line.count()) === 0 ? null : 'it is still in the list')
  const undo = partsOf(page).getByRole('button', { name: 'Undo', exact: true })
  for (let step = 0; step < 2; step += 1) await undo.click()
  await closed(page)
}

// What a person does in each builder, in a real browser, on the service
// inspection: a palette entry dragged with a pointer onto an outline row
// and inserted there, selected and focused; the place chooser opened from
// a palette entry with Enter, the keyboard on its first place, and closed
// with Escape, the keyboard back on the entry; Final, which prints a final
// render, and back; and the Preview's Zoom in, which draws every page
// larger, on white, with ink. Then the room made for the middle pane
// (gate-room.mjs), an image added (gate-images.mjs), the invoice's QR-bill
// edited (gate-payment-part.mjs), the invoice's components selected by a
// click on the Preview's paper and outlined there (gate-preview-select.mjs),
// the e-invoice's e-invoice edited
// (gate-e-invoice.mjs), the invoice given a language
// (gate-languages.mjs), the sales report's bar chart made a line and a
// chart inserted into the order confirmation (gate-chart.mjs), a field of
// the order confirmation's data put on the page and one into its table
// (gate-data.mjs),
// and the flat
// handover's date place edited and a signing place inserted into the order
// confirmation, each held on the final PDF (gate-signing-place.mjs). Each
// is undone, so the journey goes on where the starters left off.
//
// React binds a pointer's drag to pointer events and Angular to HTML drag
// and drop (0012), and Playwright drives both as a mouse; where focus goes
// when a framework redraws is the browser's to say. Found by role and
// accessible name, but for where an element is drawn, which the drag and
// the zoom measure, what a pointer meets at a point, which the drag holds
// each of its ends to, and which of the chooser's places has the keyboard.

import { chartChecks } from './gate-chart.mjs'
import { dataChecks } from './gate-data.mjs'
import { eInvoiceChecks } from './gate-e-invoice.mjs'
import { imageChecks } from './gate-images.mjs'
import { languageChecks } from './gate-languages.mjs'
import { describeFocus } from './gate-measure.mjs'
import { onPageChecks } from './gate-on-page.mjs'
import { drawnPages, measured } from './gate-page.mjs'
import { paymentPartChecks } from './gate-payment-part.mjs'
import { previewSelectChecks } from './gate-preview-select.mjs'
import { roomChecks } from './gate-room.mjs'
import { onPaperChecks } from './gate-on-paper.mjs'
import { sampleChecks } from './gate-samples.mjs'
import { sentenceChecks } from './gate-sentence.mjs'
import { signingPlaceChecks } from './gate-signing-place.mjs'
import { editorOf, insertItem, open, present, previewInView, previewOf, settled, showing, WITHIN } from './gate-steps.mjs'

/**
 * Run in the page, so self-contained: scrolls `from`, a drag's source, to
 * the start of its scroll containers and the window, then `to`, its target,
 * only as far as it must be to be in sight (`block: 'nearest'`), which takes
 * the source up by no more than the target lay past the end of what scrolls
 * it; Playwright's scrollIntoViewIfNeeded would centre a target wholly out
 * of sight. Then reads each end by what a pointer meets there, never by its
 * box, which ignores the clip of what scrolls it: the press at the middle
 * of the part of `from` its clipping ancestors and the window leave in
 * sight, which must meet `from`, and the release at `offset` on `to`, which
 * must meet `to`.
 */
function reachable(from, [to, offset]) {
  from.scrollIntoView({ block: 'start', inline: 'nearest' })
  to.scrollIntoView({ block: 'nearest', inline: 'nearest' })
  const box = from.getBoundingClientRect()
  let [left, top, right, bottom] = [Math.max(box.left, 0), Math.max(box.top, 0), Math.min(box.right, innerWidth), Math.min(box.bottom, innerHeight)]
  for (let node = from.parentElement; node !== null; node = node.parentElement) {
    const style = getComputedStyle(node)
    if (style.overflowX === 'visible' && style.overflowY === 'visible') continue
    const clip = node.getBoundingClientRect()
    left = Math.max(left, clip.left + node.clientLeft)
    top = Math.max(top, clip.top + node.clientTop)
    right = Math.min(right, clip.left + node.clientLeft + node.clientWidth)
    bottom = Math.min(bottom, clip.top + node.clientTop + node.clientHeight)
  }
  const onto = to.getBoundingClientRect()
  const press = right > left && bottom > top ? { x: (left + right) / 2, y: (top + bottom) / 2 } : null
  const release = { x: onto.left + offset.x, y: onto.top + offset.y }
  const pressed = press === null ? null : document.elementFromPoint(press.x, press.y)
  // The insert menu stands over the outline until something is dragged out of it, and then lets the pointer through (0109).
  const menu = from.closest('[role="menu"]')
  if (menu !== null) menu.style.pointerEvents = 'none'
  const released = document.elementFromPoint(release.x, release.y)
  if (menu !== null) menu.style.pointerEvents = ''
  const named = (element) =>
    element === null
      ? 'nothing'
      : `<${element.tagName.toLowerCase()}> "${(element.getAttribute('aria-label') ?? element.textContent ?? '').trim().slice(0, 40)}"`
  const at = ({ x, y }) => `${String(Math.round(x))},${String(Math.round(y))}`
  const sized = (rect) => `${at(rect)} ${String(Math.round(rect.width))}x${String(Math.round(rect.height))}`
  return {
    press,
    release,
    reached: pressed !== null && from.contains(pressed) && released !== null && to.contains(released),
    said: [
      press === null ? `the source at ${sized(box)}, none of it in sight` : `the source at ${sized(box)}, pressed at ${at(press)} on ${named(pressed)}`,
      `the target at ${sized(onto)}, released at ${at(release)} on ${named(released)}`,
      `in ${String(innerWidth)}x${String(innerHeight)}`,
    ].join('; '),
  }
}

/**
 * A pointer drag from `source` to `position` on `target`, as a person makes
 * one: both ends in sight at once before the press, so nothing scrolls
 * between the press and the release, and each held by what a pointer meets
 * there (`reachable`). Where they cannot both be, nothing is pressed. On
 * CI, at 320 pixels with the web fonts refused, where Linux's fallback is
 * wider, a target scrolled into view after the source once took the source
 * above the window's top, and later, the source's box still in the window,
 * under the header of the outline pane, whose body scrolled to show the
 * target: each time the press missed it, and the drag placed nothing.
 * The pointer then moves in steps, as a hand does: Chromium starts an HTML drag (Angular's builder,
 * 0012) only once the pointer has moved some way with the button held, and
 * in the headless shell on Linux one jump from the press to the target
 * never started it, locator.dragTo passing on Windows and inserting
 * nothing on CI. Returns whether it dragged, and where each end stood and
 * what a pointer met there, for a drag that placed nothing to say so.
 */
async function drag(page, source, target, position) {
  const { press, release, reached, said } = await source.evaluate(reachable, [await target.elementHandle(), position])
  if (!reached || press === null) return { dragged: false, said: `a pointer cannot reach both ends at once: ${said}` }
  await page.mouse.move(press.x, press.y)
  await page.mouse.down()
  for (let step = 1; step <= 12; step += 1) {
    const share = step / 12
    await page.mouse.move(press.x + (release.x - press.x) * share, press.y + (release.y - press.y) * share)
  }
  await page.mouse.move(release.x, release.y)
  await page.mouse.up()
  return { dragged: true, said }
}

/**
 * What a person does with a pointer, the place chooser, the Final switch
 * and the Preview's zoom, in the builder `framework` names, on the service
 * inspection; each undone, so the next starts where the starters left off.
 */
export async function interactions(gate, page, framework) {
  const { check } = gate
  const editor = editorOf(page)
  await open(page, 'service-inspection')
  await settled(page)

  // A pointer: an item of the insert menu dragged onto the upper half of an
  // outline row lands before it. React binds pointer events, Angular HTML drag
  // and drop (0012), and Playwright drives both as a mouse. The row is the
  // outline's first, the report header's first component, which the menu
  // stands over until the drag begins: it lets the pointer through to it
  // then, and a browser ends the drag where the menu is taken off the page
  // (0109). A pane scrolled between the press and the release is a drag
  // Playwright makes and a person does not, so a pane too short for both ends
  // is said, and nothing dragged.
  const outline = await showing(editor, 'Outline', editor.getByRole('tree', { name: 'Outline', exact: true }))
  const rows = await outline.getByRole('treeitem').count()
  // One line a row, whatever it prints and however narrow the pane: a row of two lines among rows of one reads as two rows (0110).
  const heights = await outline.getByRole('treeitem').evaluateAll((items) => [...new Set(items.map((item) => Math.round(item.getBoundingClientRect().height)))])
  check(`${framework}: every row of the outline is one line high`, heights.length === 1 ? null : `rows of ${heights.join(' and ')} px`)
  const entry = await insertItem(editor, 'Spacer')
  const dragged = await drag(page, entry, outline.getByRole('treeitem').first(), { x: 24, y: 4 })
  const dropped = outline.getByRole('treeitem', { name: 'Spacer (spacer)', exact: true, selected: true })
  const inserted = dragged.dragged ? await present(dropped, 'selected row "Spacer (spacer)"') : 'nothing dragged'
  check(
    `${framework}: an item of the insert menu a pointer drags onto a row is inserted there, selected`,
    inserted === null ? null : `${inserted}: ${dragged.said}`,
  )
  const after = await outline.getByRole('treeitem').count()
  check(`${framework}: and nothing else is`, after === rows + 1 ? null : `${String(rows)} rows before, ${String(after)} after`)
  const onDropped = (await dropped.count()) === 1 && (await dropped.evaluate((element) => element === document.activeElement))
  check(`${framework}: and the keyboard is on its row`, onDropped ? null : `the focus is on ${await describeFocus(page)}`)
  // Undone only when the drop changed something: a failed drop leaves Undo
  // disabled, and clicking it would end the gate on a timeout instead of
  // letting the checks after this one report.
  if (after !== rows) {
    await editor.getByRole('button', { name: 'Undo', exact: true }).click()
    await settled(page)
  }

  // The place chooser, the keyboard's path for every drag (formancy.ai 0046).
  // Insert opened with the keyboard, on its first item, Text; and that chosen.
  const insert = await showing(editor, 'Outline', editor.getByRole('button', { name: 'Insert', exact: true }))
  await insert.focus()
  await page.keyboard.press('Enter')
  const text = editor.getByRole('menuitem', { name: 'Text', exact: true })
  await text.waitFor()
  check(
    `${framework}: Enter on Insert opens its menu, the keyboard on its first item`,
    (await text.evaluate((element) => element === document.activeElement)) ? null : `the focus is on ${await describeFocus(page)}`,
  )
  await measured(gate, page, `${framework}: the insert menu open`)
  await insertItem(editor, 'Text')
  await text.focus()
  await page.keyboard.press('Enter')
  const chooser = editor.getByRole('dialog', { name: 'Insert Text: choose a place', exact: true })
  check(`${framework}: Enter on an item of it opens the place chooser`, await present(chooser, 'place chooser'))
  const onFirst = (await chooser.count()) === 1 && (await chooser.evaluate((dialog) => dialog.querySelector('button') === document.activeElement))
  check(`${framework}: with the keyboard on its first place`, onFirst ? null : `the focus is on ${await describeFocus(page)}`)
  await page.keyboard.press('Escape')
  const closed = await chooser.waitFor({ state: 'detached', timeout: 5_000 }).then(
    () => null,
    () => 'the chooser is still open',
  )
  check(`${framework}: Escape closes it`, closed)
  check(
    `${framework}: and puts the keyboard back on Insert, whose menu closed as the item was chosen`,
    (await insert.evaluate((element) => element === document.activeElement)) ? null : `the focus is on ${await describeFocus(page)}`,
  )

  // Final, and back: the switch reaches the runtime, and the status says which printed.
  await previewInView(page)
  const final = previewOf(page).getByRole('checkbox', { name: 'Final', exact: true })
  await final.check()
  const finalPrinted = await settled(page, /^Final render: up to date(, with \d+ warnings?)?\.$/).then(
    () => null,
    (error) => error.message,
  )
  check(`${framework}: Final prints a final render`, finalPrinted)
  await final.uncheck()
  await settled(page)

  // The Preview's zoom: every page drawn again, larger, on white, with ink.
  const firstPage = previewOf(page).getByRole('group', { name: /^Page 1 of \d+$/ })
  const before = await firstPage.evaluate((sheet) => sheet.getBoundingClientRect().width)
  await previewOf(page).getByRole('group', { name: 'Zoom', exact: true }).getByRole('button', { name: 'Zoom in', exact: true }).click()
  await settled(page)
  const zoomed = await drawnPages(page, { within: WITHIN })
  const larger = await firstPage.evaluate((sheet) => sheet.getBoundingClientRect().width)
  const drawnLarger = larger > before && zoomed.length > 0 && zoomed.every((sheet) => sheet.white > 0.5 && sheet.ink > 0.001)
  check(
    `${framework}: the Preview's Zoom in draws every page larger, on white, with ink`,
    drawnLarger ? null : `page 1 was ${String(before)}px wide and is ${String(larger)}px, with ${String(zoomed.length)} pages drawn`,
  )
  await previewOf(page).getByRole('button', { name: 'Fit width', exact: true }).click()
  await settled(page)

  // The room made for the middle pane: a pane hidden and shown, the Preview hidden and shown.
  await roomChecks(gate, page, framework)
  await imageChecks(gate, page, framework)
  await paymentPartChecks(gate, page, framework)
  await previewSelectChecks(gate, page, framework)
  await eInvoiceChecks(gate, page, framework)
  await languageChecks(gate, page, framework)
  await chartChecks(gate, page, framework)
  await dataChecks(gate, page, framework)
  await onPageChecks(gate, page, framework)
  await onPaperChecks(gate, page, framework)
  await sentenceChecks(gate, page, framework)
  await sampleChecks(gate, page, framework)
  await signingPlaceChecks(gate, page, framework)
}

// The acts of the Studio's pictures on the page worked on itself (0136 to
// 0138), and on the head and the foot of every page (0153), for the
// handbook's chapters, in German: pictures.mjs takes them in its session,
// after its act on a picture exchanged, whose page they go on from.

import { editorText } from '@formancy/report-builder-core'
import { DE_CH } from '../src/text/de-ch.ts'

const german = editorText('de-CH')

const partsOf = (page) => page.getByRole('region', { name: DE_CH['questions.heading'], exact: true })
const previewOf = (page) => page.getByRole('region', { name: DE_CH.preview, exact: true })
const paperOf = (page) => previewOf(page).getByRole('region', { name: DE_CH['pdf.paper'], exact: true })

/** Until the page is printed as it stands: what was pulled is a picture of itself until then. */
const untilPrinted = (page) =>
  page.waitForFunction(() => document.querySelector('.paper-lift') === null && document.querySelector('.paper')?.getAttribute('aria-busy') === 'false')

export const PAGE_ACTS = {
  // The chapter on adding something: the invoice's page, asked what should stand under the payment term.
  'handbook-insert-here': async (page) => {
    const Page = paperOf(page)
    await previewOf(page).getByRole('button', { name: 'Nach «Zahlungsfrist» einfügen', exact: true }).click()
    await Page.getByRole('menu', { name: DE_CH['place.what'], exact: true }).waitFor()
    return { parts: { Page }, keepFocus: true }
  },

  // And on the space between two parts: the payment term open, the white over it hatched, with its number.
  'handbook-space': async (page) => {
    const Page = paperOf(page)
    await page.keyboard.press('Escape')
    await partsOf(page)
      .getByRole('button', { name: /^Zahlungsfrist/ })
      .click()
    const number = Page.getByRole('textbox', { name: 'Abstand zwischen «Positionen und Total» und «Zahlungsfrist», in Millimetern', exact: true })
    await number.fill('15')
    await number.press('Enter')
    await untilPrinted(page)
    return { parts: { Page }, keepFocus: true }
  },

  // And on two parts beside each other: the logo put there from the list, and the edge between the two.
  'handbook-beside': async (page) => {
    const Page = paperOf(page)
    const Parts = partsOf(page)
    await Parts.getByRole('button', { name: DE_CH['questions.undo'], exact: true }).click()
    await Parts.getByRole('button', { name: /^Logo/ }).click()
    await Parts.getByRole('button', { name: 'Rechts neben «Absender»', exact: true }).click()
    await Page.locator('.paper-edge[data-edge^="row"]').waitFor()
    await untilPrinted(page)
    await Page.evaluate((element) => {
      element.scrollTop = 0
    })
    return { parts: { Page }, keepFocus: true }
  },

  // The chapter on the envelope: the address in its window at the left, drawn on the page.
  'handbook-window': async (page) => {
    const Page = paperOf(page)
    const Parts = partsOf(page)
    await Parts.getByRole('button', { name: DE_CH['questions.undo'], exact: true }).click()
    await Parts.getByRole('button', { name: /^Adresse des Kunden/ }).click()
    await Parts.getByRole('group', { name: DE_CH['window.which'], exact: true }).getByRole('button', { name: DE_CH['window.left'], exact: true }).click()
    await Page.locator('.paper-pane').waitFor()
    await untilPrinted(page)
    await Page.evaluate((element) => {
      element.scrollTop = 0
    })
    return { parts: { Page }, keepFocus: true }
  },

  // The chapter on the head and the foot of every page: the invoice as it
  // stands, after the window of the chapter before is undone, the list
  // scrolled to "Auf jeder Seite", then the menu that fills the head.
  // The list's own box is cropped, as for the parts: the running block is
  // taller than the page once it is laid out whole.
  'handbook-running': async (page) => {
    const Parts = partsOf(page)
    await Parts.getByRole('button', { name: DE_CH['questions.undo'], exact: true }).click()
    await untilPrinted(page)
    await page.keyboard.press('Escape')
    const heading = Parts.getByRole('heading', { name: DE_CH['questions.everyPage'], exact: true })
    await heading.evaluate((element) => element.scrollIntoView({ block: 'start', behavior: 'instant' }))
    await Parts.getByText(DE_CH['running.slip'], { exact: true }).waitFor()
    return { parts: { Parts } }
  },

  'handbook-running-add': async (page) => {
    const Parts = partsOf(page)
    await Parts.getByRole('button', { name: DE_CH['running.addAbove'], exact: true }).click()
    const menu = Parts.getByRole('menu', { name: DE_CH['running.whatAbove'], exact: true })
    await menu.waitFor()
    await Parts.getByRole('menuitem', { name: DE_CH['place.table'], exact: true }).hover()
    await Parts.getByRole('heading', { name: DE_CH['questions.everyPage'], exact: true }).evaluate((element) =>
      element.scrollIntoView({ block: 'start', behavior: 'instant' }),
    )
    return { parts: { Parts }, keepFocus: true }
  },

  // The chapter on letter paper: the window is already undone by the running
  // pictures, the add menu closed, the list scrolled back to Logo, Yes, the mail print marked.
  // The whole list and the Preview, so that the clip holds every word it shows.
  'handbook-letter-paper': async (page) => {
    const Parts = partsOf(page)
    await page.keyboard.press('Escape')
    await Parts.locator('.questions-list').evaluate((element) => {
      element.scrollTop = 0
    })
    const button = page.getByRole('button', { name: /^Logo/ })
    await button.click()
    await Parts.getByRole('group', { name: DE_CH['letter.which'], exact: true }).getByRole('button', { name: DE_CH['letter.yes'], exact: true }).click()
    const Preview = previewOf(page)
    await Preview.locator('.paper-letterhead').waitFor()
    await untilPrinted(page)
    return { parts: { Parts, Preview } }
  },

  // The chapter on a report's styles: Vorlage bauen, the invoice, nothing
  // selected, the properties scrolled to Stile and address at three places.
  'handbook-styles': async (page) => {
    await page.getByRole('group', { name: DE_CH.view, exact: true }).getByRole('radio', { name: DE_CH['view.settings'], exact: true }).check()
    await page.getByRole('combobox', { name: DE_CH.starter, exact: true }).selectOption('invoice')
    const builder = page.getByRole('region', { name: german('editor.label'), exact: true })
    const report = builder.getByRole('button', { name: german('properties.report'), exact: true })
    if ((await report.count()) > 0) await report.click()
    const hide = builder.getByRole('button', { name: german('action.hidePane', { pane: german('pane.problems') }), exact: true })
    if ((await hide.count()) > 0) await hide.click()
    const styles = builder.getByRole('group', { name: german('styles.heading'), exact: true })
    await styles.waitFor()
    await styles.evaluate((element) => element.scrollIntoView({ block: 'start', behavior: 'instant' }))
    await builder.getByRole('group', { name: german('styles.item', { name: 'address', count: 3 }), exact: true }).waitFor()
    return { parts: { Properties: builder.locator(".wb-body[data-pane='properties']") } }
  },

  // And address opened: its three places, then Name, Schrift, Grösse.
  'handbook-style-open': async (page) => {
    const builder = page.getByRole('region', { name: german('editor.label'), exact: true })
    await builder.getByRole('button', { name: german('action.changeStyle', { name: 'address' }), exact: true }).click()
    const address = builder.getByRole('group', { name: german('styles.item', { name: 'address', count: 3 }), exact: true })
    await address.getByRole('textbox', { name: german('field.withUnit', { label: german('field.size'), unit: german('unit.pt') }), exact: true }).waitFor()
    await address.evaluate((element) => element.scrollIntoView({ block: 'start', behavior: 'instant' }))
    return { parts: { Style: address } }
  },

  // The chapter on a value in a sentence: the invoice's date, how it prints.
  'handbook-printed-as': async (page) => {
    const builder = page.getByRole('region', { name: german('editor.label'), exact: true })
    await builder.getByRole('treeitem', { name: 'Datum: [Datum]', exact: true }).click()
    await builder.getByRole('treeitem', { name: 'Datum: [Datum]', exact: true, selected: true }).waitFor()
    const part = builder.getByRole('group', { name: german('field.part', { n: 2, kind: german('run.field') }), exact: true })
    await part.waitFor()
    await part.getByRole('combobox', { name: german('field.printedAs', { name: 'Datum' }), exact: true }).waitFor()
    await part.evaluate((element) => element.scrollIntoView({ block: 'start', behavior: 'instant' }))
    return { parts: { Printed: part } }
  },

  // The chapter on a report's totals: Vorlage bauen, the invoice, nothing
  // selected, the properties scrolled to Summen.
  'handbook-sums': async (page) => {
    await page.getByRole('group', { name: DE_CH.view, exact: true }).getByRole('radio', { name: DE_CH['view.settings'], exact: true }).check()
    await page.getByRole('combobox', { name: DE_CH.starter, exact: true }).selectOption('invoice')
    const builder = page.getByRole('region', { name: german('editor.label'), exact: true })
    const report = builder.getByRole('button', { name: german('properties.report'), exact: true })
    if ((await report.count()) > 0) await report.click()
    await builder.getByRole('form', { name: german('properties.report'), exact: true }).waitFor()
    const closeStyle = builder.getByRole('button', { name: german('action.closeStyle', { name: 'address' }), exact: true })
    if ((await closeStyle.count()) > 0) await closeStyle.click()
    const hide = builder.getByRole('button', { name: german('action.hidePane', { pane: german('pane.problems') }), exact: true })
    if ((await hide.count()) > 0) await hide.click()
    const sums = builder.getByRole('group', { name: german('totals.heading'), exact: true })
    await sums.waitFor()
    await sums.evaluate((element) => element.scrollIntoView({ block: 'start', behavior: 'instant' }))
    await builder.getByRole('group', { name: /^total, benutzt an/ }).waitFor()
    return { parts: { Properties: builder.locator(".wb-body[data-pane='properties']") } }
  },

  // And total opened: the payment sentence, Funktion, Ausdruck, Rundung.
  'handbook-sum-open': async (page) => {
    const builder = page.getByRole('region', { name: german('editor.label'), exact: true })
    await builder.getByRole('button', { name: german('action.changeTotal', { name: 'total' }), exact: true }).click()
    const total = builder.getByRole('group', { name: /^total, benutzt an/ })
    await total.getByRole('textbox', { name: german('run.expression'), exact: true }).waitFor()
    await total.evaluate((element) => element.scrollIntoView({ block: 'start', behavior: 'instant' }))
    return { parts: { Total: total } }
  },
}

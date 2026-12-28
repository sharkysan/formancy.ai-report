// The acts of the Studio's pictures on the page worked on itself (0136 to
// 0138), for the handbook's chapter on it, in German: pictures.mjs takes them
// in its session, after its act on a picture exchanged, whose page they go on
// from.

import { DE_CH } from '../src/text/de-ch.ts'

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
}

// The Studio's README pictures: the studio scenes of
// scripts/pictures/scenes.json, taken -- or, with --check, walked and their
// text compared -- by scripts/pictures/session.mjs. Its header says the
// arguments; the camera's says what it reads from the DOM and why.
// formancy.ai-data's apps/studio/scripts/pictures.mjs, for a page with no
// server: the built Studio, answered from dist/ on an origin nothing
// resolves, over the corpus's starters and their synthetic data, which the
// build carries.
//
// One session: the acts run in their table's order, each starting where the
// last one left the Studio, as a person would go: the quotation as the
// Studio opens it, its parts beside its page with one of them open; all
// settings, where every act after it is but the two of the handbook's
// chapter on the parts, and the last; the quotation in React;
// starters opened from the picker -- the sales report with its bar chart
// selected, the product data sheet switched to French, the XRechnung with
// its e-invoice selected and Final on, the invoice's Preview with its
// Download Word, the order confirmation with its services table selected
// and the payment reminder with its QR-bill selected; the quotation again,
// an edit in React and the switch to
// Angular; back in React, the equipment register with a column's value
// changed; that undone and a condition the runtime refuses, followed to its
// component by the Preview's button; the invoice's title given a condition
// with a misspelt field, its problem listed with its Fix; that undone and a
// change described in words, its turn carried by hand -- the browser gate's
// own answer pasted back, as gate-change.mjs pastes it -- and its title's
// step accepted, the Preview printing the report the step leaves, the
// builder's Problems hidden so that the review stands whole; the flat
// handover's date place selected, its fields shown, and the Preview turned to
// the page it prints on; and, on a page opened
// afresh at a phone's width, the Studio as it opens there. An act that needs Final on or off says
// so itself, since the switch outlives the starter it was set for. Elements
// are found by role and accessible name; the starter is chosen by its
// option's value, the corpus's id.
//
// `pnpm --filter @formancy/report-studio pictures`, after its build; the
// root's `node scripts/pictures.mjs` runs it and then writes README.md.

import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { editorText } from '@formancy/report-builder-core'
import { pictures, untilSnapshot } from '../../../scripts/pictures/session.mjs'
import { DE_CH } from '../src/text/de-ch.ts'
import { EN } from '../src/text/en.ts'
import { changeAnswer, changePartOf, TITLE, WORDS } from './gate-carry.mjs'
import { DESCRIPTION, STEPS } from './gate-change.mjs'
import { BROKEN } from './gate-fix.mjs'
import { said } from './gate-steps.mjs'
import { PAGE_ACTS } from './pictures-page.mjs'

const app = join(dirname(fileURLToPath(import.meta.url)), '..')
const require = createRequire(import.meta.url)
const ORIGIN = 'http://studio.invalid'

/** How long a step may take to answer: Playwright's default, which the Studio's gate's waits run under too. */
const WITHIN = 30_000

/** The summary line of the quotation, and what the edit in React makes of it. */
const EDITED = 'Zahlbar innert 10 Tagen netto.'
/** The builder's words in German, for the handbook's scenes, and the flat handover's text that prints the address and the floor. */
const german = editorText('de-CH')
const HANDOVER_FLAT = '[Adresse], [Stockwerk]'
/** The quotation's line on how long it is valid, as its row shows it, cut where a row's words end. */
const VALIDITY = 'Gültigkeit'
/** The quotation's payment line and its table, by the names they have (0133). */
const TERMS = 'Zahlungsfrist'
const LINES = 'Positionen und Total'
/** The condition Book value is given: a column's condition has no row to read. */
const CONDITION = 'row.value > 1000'

/**
 * The Studio's three panels, each a whole element: the bar, the builder and
 * the Preview -- beside the builder past narrow.css's widest breakpoint,
 * where the wide scenes are taken, and in the builder's middle under it.
 */
function panels(page) {
  return {
    Bar: page.getByRole('banner'),
    Builder: page.getByRole('region', { name: 'Report editor', exact: true }),
    Preview: page.getByRole('region', { name: 'Preview', exact: true }),
  }
}

/**
 * The Preview's snapshot once its status says `status` and every page it
 * counts holds its text: PDF.js fills a page's text layer after the status,
 * a page at a time. In the shape `untilSnapshot` asks of a pattern.
 */
const printedAs = (status) => ({
  test(said) {
    if (!said.split('\n').some((line) => line.trim() === `- status: "${status}"`)) return false
    // Its text alone, or before the tools the page is worked on with (0136).
    const pages = [...said.matchAll(/group "Page \d+ of (\d+)":(?: |\n\s*- text: )/g)]
    return pages.length > 0 && pages.length === Number(pages[0][1])
  },
})

const untilPrinted = (preview, status = 'Preview: up to date.') =>
  untilSnapshot(preview, printedAs(status), { within: WITHIN, what: `the preview printed as “${status}”, with every page’s text` })

/** An open part scrolled to its foot in the list, so that nothing of it lies under what stands below the list. */
async function inSight(part) {
  await part.evaluate((element) => element.scrollIntoView({ block: 'end', behavior: 'instant' }))
  return part
}

/** A text's words as the page asks for them, with their name over them and the button under them, which the builder draws as one property and calls nothing. */
const wordsAsked = (Parts) => Parts.locator('.asked [data-report-part="property"]').first()

/** What the Preview's status says once Final is on and the render printed. */
const FINAL = 'Final render: up to date.'

/** The starter whose corpus id is `id`, opened from the picker. */
async function open(page, id) {
  await page.getByRole('combobox', { name: 'Starter', exact: true }).selectOption(id)
}

/** Final on or off, as an act needs it: the switch stays where the act before left it, whatever starter is opened. */
async function final(page, on) {
  const box = panels(page).Preview.getByRole('checkbox', { name: 'Final', exact: true })
  if (on) await box.check()
  else await box.uncheck()
}

/** The outline row named `name`, clicked, and waited for until it is selected: what the properties then show. */
async function select(builder, name) {
  await builder.getByRole('treeitem', { name, exact: true }).click()
  await builder.getByRole('treeitem', { name, exact: true, selected: true }).waitFor()
}

/** The builder the switch names, once it is drawn: Angular's is bootstrapped after the click and says so until it has started. */
async function builder(page, name) {
  await page.getByRole('group', { name: 'Builder', exact: true }).getByRole('radio', { name, exact: true }).check()
  await page.getByText('Starting the Angular builder…').waitFor({ state: 'hidden' })
  await panels(page).Builder.waitFor()
}

/** The builder's Problems pane hidden, where it is shown, so that the properties have the builder's height. */
async function hideProblems(builder) {
  const hide = builder.getByRole('button', { name: said('action.hidePane', { pane: said('pane.problems') }), exact: true })
  if ((await hide.count()) > 0) await hide.click()
  await hide.waitFor({ state: 'detached' })
}

/** The page's parts beside the page, which the Studio opens on (0133), in the bar's language. */
const partsOf = (page, words) => page.getByRole('region', { name: words['questions.heading'], exact: true })

/** The view the bar's switch names `name`. */
const view = (page, words, name) => page.getByRole('group', { name: words.view, exact: true }).getByRole('radio', { name: words[name], exact: true }).check()

const acts = {
  'studio-questions': async (page) => {
    await open(page, 'quotation')
    const [Parts, { Bar, Preview }] = [partsOf(page, EN), panels(page)]
    await untilPrinted(Preview)
    await Parts.getByRole('button', { name: new RegExp(`^${LINES}`) }).click()
    // The caption: which of its columns the customer sees.
    await Parts.getByRole('group', { name: EN['questions.columns'], exact: true }).waitFor()
    await untilPrinted(Preview)
    return { parts: { Bar, Parts, Preview } }
  },

  'studio-react': async (page) => {
    await view(page, EN, 'view.settings')
    await open(page, 'quotation')
    const parts = panels(page)
    await untilPrinted(parts.Preview)
    return { parts }
  },

  'studio-sales-report': async (page) => {
    const { Builder, Preview } = panels(page)
    await final(page, false)
    await open(page, 'sales-report')
    await untilPrinted(Preview)
    // The caption: the bar chart's row selected by its name, which the design view draws as a box, and its own properties shown.
    await select(Builder, 'Umsatz nach Sparte')
    await untilPrinted(Preview)
    return { parts: { Builder, Preview } }
  },

  'studio-product-data-sheet': async (page) => {
    const { Builder, Preview } = panels(page)
    await open(page, 'product-data-sheet')
    await untilPrinted(Preview)
    await Builder.getByRole('combobox', { name: 'Edited language', exact: true }).selectOption({ label: 'French (Switzerland)' })
    // The caption: the builder says which language it shows, and the Preview prints in it.
    await Builder.getByRole('status').filter({ hasText: 'Showing the words in French (Switzerland).' }).waitFor()
    await untilSnapshot(Preview, /Caractéristiques techniques/, { within: WITHIN, what: 'the sheet printed in French' })
    await untilPrinted(Preview)
    return { parts: { Builder, Preview } }
  },

  'studio-xrechnung': async (page) => {
    const parts = panels(page)
    await open(page, 'e-invoice-xrechnung')
    // A preview of an e-invoice prints with the runtime's warning that it writes no XML.
    await untilPrinted(parts.Preview, 'Preview: up to date, with 1 warning.')
    await select(parts.Builder, 'E-invoice')
    await final(page, true)
    // The caption: a final render offers the XML beside the PDF, and the Word file after it.
    await untilPrinted(parts.Preview, FINAL)
    await parts.Preview.getByRole('link', { name: 'Download XML', exact: true }).waitFor()
    await parts.Preview.getByRole('link', { name: 'Download Word', exact: true }).waitFor()
    return { parts }
  },

  'studio-word': async (page) => {
    const { Preview } = panels(page)
    await final(page, false)
    await open(page, 'invoice')
    await untilPrinted(Preview)
    // The caption: the invoice's preview offers its Word file after its PDF.
    await Preview.getByRole('link', { name: 'Download Word', exact: true }).waitFor()
    return { parts: { Preview } }
  },

  'studio-order-confirmation': async (page) => {
    const { Builder, Preview } = panels(page)
    await open(page, 'order-confirmation')
    await untilPrinted(Preview)
    // The caption: the services table selected, its condition in the properties.
    await select(Builder, 'Table (services)')
    await Builder.getByRole('textbox', { name: 'Show rows only when', exact: true }).waitFor()
    await untilPrinted(Preview)
    return { parts: { Builder, Preview } }
  },

  'studio-payment-reminder': async (page) => {
    const { Builder, Preview } = panels(page)
    await open(page, 'payment-reminder')
    await untilPrinted(Preview)
    // The caption: the QR-bill selected from its outline row, its fields in the properties.
    await select(Builder, 'Payment part')
    await Builder.getByRole('form', { name: 'QR-bill: Payment part', exact: true }).waitFor()
    await untilPrinted(Preview)
    return { parts: { Builder, Preview } }
  },

  'studio-angular': async (page) => {
    const parts = panels(page)
    // The quotation as it opens, in a preview: the acts before left other starters open, and Final as they needed it.
    await final(page, false)
    await open(page, 'quotation')
    await untilPrinted(parts.Preview)
    await parts.Builder.getByRole('treeitem', { name: TERMS, exact: true }).click()
    const text = parts.Builder.getByRole('textbox', { name: 'Text', exact: true })
    await text.fill(EDITED)
    await text.press('Tab')
    // Past the sentence's menu of values, which is part of it (0118): what was typed is written.
    await page.keyboard.press('Tab')
    await untilSnapshot(parts.Preview, new RegExp(EDITED.replaceAll('.', '\\.')), { within: WITHIN, what: 'the edited line in the PDF' })
    await builder(page, 'Angular')
    // The caption: Angular's builder shows the edit selected, and offers its Undo.
    await parts.Builder.getByRole('treeitem', { name: TERMS, exact: true, selected: true }).waitFor()
    await parts.Builder.getByRole('textbox', { name: 'Text', exact: true }).filter({ hasText: EDITED }).waitFor()
    await parts.Builder.getByRole('button', { name: 'Undo', exact: true, disabled: false }).waitFor()
    await untilPrinted(parts.Preview)
    return { parts }
  },

  'studio-diagnostic': async (page) => {
    await builder(page, 'React')
    await open(page, 'grouped-equipment')
    const { Builder, Preview } = panels(page)
    await untilPrinted(Preview)
    await Builder.getByRole('treeitem', { name: 'Category', exact: true }).click()
    await Builder.getByRole('combobox', { name: 'Value', exact: true }).selectOption({ label: 'Description' })
    await Builder.getByRole('list', { name: 'Problems', exact: true }).getByRole('listitem').waitFor()
    // The caption: a warning renders as written, so the register still prints.
    await untilPrinted(Preview)
    return { parts: { Builder, Preview } }
  },

  'studio-refusal': async (page) => {
    const { Builder, Preview } = panels(page)
    // The column's value put back, so the one problem is the condition.
    await Builder.getByRole('button', { name: 'Undo', exact: true }).click()
    await Builder.getByRole('list', { name: 'Problems', exact: true }).getByRole('listitem').waitFor({ state: 'detached' })
    await Builder.getByRole('treeitem', { name: 'Book value', exact: true }).click()
    const condition = Builder.getByRole('textbox', { name: 'Show only when', exact: true })
    await condition.fill(CONDITION)
    await condition.press('Tab')
    // Somewhere else selected, so the button has somewhere to take the builder.
    await Builder.getByRole('treeitem', { name: 'Tag', exact: true }).click()
    const select = Preview.getByRole('list', { name: 'Why the preview was not printed', exact: true }).getByRole('button', {
      name: 'Select Book value',
      exact: true,
    })
    await select.focus()
    await page.keyboard.press('Enter')
    // The caption: the keyboard is on the column's outline row, which is selected.
    const row = Builder.getByRole('treeitem', { name: 'Book value', exact: true, selected: true })
    await row.waitFor()
    await page.waitForFunction(
      () => document.activeElement?.getAttribute('role') === 'treeitem' && document.activeElement.getAttribute('aria-selected') === 'true',
      undefined,
      { timeout: WITHIN },
    )
    if (!(await row.evaluate((element) => element === document.activeElement))) throw new Error('the keyboard is not on the Book value row')
    const value = await Builder.getByRole('textbox', { name: 'Show only when', exact: true }).inputValue()
    if (value !== CONDITION) throw new Error(`the selected column's condition is ${JSON.stringify(value)}, not ${JSON.stringify(CONDITION)}`)
    return { parts: { Builder, Preview }, keepFocus: true }
  },

  'studio-change': async (page) => {
    const { Builder, Preview } = panels(page)
    // The invoice as the picker opens it, untouched by any act before, so the toolbar has nothing to undo or redo.
    await open(page, 'invoice')
    await untilPrinted(Preview)
    // The title selected, so "the title" in the description has a referent; the change described, and a model asked.
    await select(Builder, WORDS)
    const part = changePartOf(Builder)
    await part.getByRole('textbox', { name: said('change.describe'), exact: true }).fill(DESCRIPTION)
    await part.getByRole('button', { name: said('change.ask'), exact: true }).click()
    // The turn carried by hand: the answer a chat gives pasted back, the browser gate's, and checked.
    const relay = part.getByRole('region', { name: said('relay.title'), exact: true })
    await relay.getByRole('textbox', { name: said('relay.answer'), exact: true }).fill(changeAnswer(STEPS))
    await relay.getByRole('button', { name: said('relay.check'), exact: true }).click()
    const review = Builder.getByRole('region', { name: said('change.heading', { count: 2 }), exact: true })
    await review.waitFor({ timeout: WITHIN })
    const title = said('change.do.putStyle', { id: said('change.quoted', { text: TITLE.style }) })
    await review.getByRole('button', { name: said('change.acceptOne', { step: said('change.step', { n: 1 }), summary: title }), exact: true }).click()
    // The caption: the account's step said first and offered as no row, the title's accepted, and the Preview printing what it leaves.
    await untilPrinted(Preview, 'Preview with the accepted changes, not applied: up to date.')
    // The answer whole in its pane, as a person reading the review brings it there: Problems hidden, which the status line
    // then says, and its first sentence scrolled to by the DOM's scrollIntoView, which the accessibility tree has no action for.
    await hideProblems(Builder)
    await Builder.getByRole('list', { name: said('change.reachingLabel'), exact: true }).evaluate((element) => element.scrollIntoView({ block: 'start' }))
    return { parts: { Builder, Preview } }
  },

  'studio-fix': async (page) => {
    const { Builder, Preview } = panels(page)
    // The change the act before held discarded, and Problems, which it hid, shown again: the toolbar's Problems says nothing.
    await Builder.getByRole('button', { name: said('change.discard'), exact: true }).click()
    await untilPrinted(Preview)
    await Builder.getByRole('button', { name: said('pane.problems'), exact: true }).click()
    // The title's condition typed with a misspelt field, as the browser gate types it: the compiler refuses it, and so the runtime the invoice.
    await select(Builder, WORDS)
    const condition = Builder.getByRole('textbox', { name: said('field.visibleWhen'), exact: true })
    await condition.fill(BROKEN)
    await condition.press('Tab')
    // The caption: the title's problem listed with its Fix beside it, and the Preview refusing the invoice.
    const problem = said('problem.item', { severity: said('severity.error'), where: WORDS })
    await Builder.getByRole('list', { name: said('pane.problems'), exact: true })
      .getByRole('button', { name: said('fix.askOne', { problem }), exact: true })
      .waitFor({ timeout: WITHIN })
    await untilSnapshot(Preview, /- status: "Preview: not printed, 1 problem\."/, { within: WITHIN, what: 'the invoice refused' })
    return { parts: { Builder, Preview } }
  },

  'studio-insert': async (page) => {
    const parts = panels(page)
    await final(page, false)
    await open(page, 'euro-invoice')
    await untilPrinted(parts.Preview)
    // The caption: the menu open over the outline, its four groups and what stands in them (0109).
    await parts.Builder.getByRole('button', { name: said('pane.palette'), exact: true }).click()
    await parts.Builder.getByRole('menuitem', { name: said('kind.epcQrCode'), exact: true }).waitFor()
    // The menu closes as the keyboard leaves it.
    return { parts, keepFocus: true }
  },

  'studio-signing-place': async (page) => {
    const { Builder, Preview } = panels(page)
    await open(page, 'flat-handover')
    await untilPrinted(Preview)
    // A final render, as the signing gate draws one: a place names its signer in a final render alone (0071).
    await final(page, true)
    await untilPrinted(Preview, FINAL)
    // The caption: the owner's date place selected from its outline row, its mark, its signer's role and its caption among its fields,
    // the properties scrolled by the DOM's scrollIntoView until the caption's field stands at their foot, Problems beside them.
    await select(Builder, said('label.signingPlace', { mark: said('mark.date'), signer: 'owner', caption: 'Datum' }))
    const caption = Builder.getByRole('textbox', { name: said('field.caption'), exact: true })
    await caption.waitFor()
    await caption.evaluate((element) => element.scrollIntoView({ block: 'end' }))
    await untilPrinted(Preview, FINAL)
    // The Preview on the last page, where the owner's places print, the paper scrolled to its end so that both stand whole.
    await Preview.getByRole('button', { name: 'Next page', exact: true }).click()
    await Preview.getByRole('button', { name: 'Next page', exact: true, disabled: true }).waitFor()
    await Preview.getByRole('region', { name: 'PDF pages', exact: true }).evaluate((paper) => {
      paper.scrollTop = paper.scrollHeight
    })
    return { parts: { Builder, Preview } }
  },

  // The handbook's first chapter, in German as its reader has the Studio: the bar's language chosen, and every name after it read
  // from the builder's German words.
  'handbook-gap': async (page) => {
    await final(page, false)
    await page.getByRole('combobox', { name: 'Language', exact: true }).selectOption({ label: 'Deutsch' })
    await page.getByRole('combobox', { name: DE_CH.starter, exact: true }).selectOption('flat-handover')
    const builder = page.getByRole('region', { name: german('editor.label'), exact: true })
    // The text under the title, which prints the address and the floor: its answer taken back, so that it prints a gap where no floor is named.
    await select(builder, HANDOVER_FLAT)
    const question = builder.getByRole('combobox', { name: german('field.whenMissing'), exact: true })
    await question.selectOption({ label: german('option.missingUndecided') })
    const problems = builder.getByRole('list', { name: german('pane.problems'), exact: true })
    await problems.getByRole('listitem').waitFor()
    return { parts: { Problems: problems } }
  },

  'handbook-answer': async (page) => {
    const builder = page.getByRole('region', { name: german('editor.label'), exact: true })
    // The answer the starter gives, back with one undo: another text, which prints the address alone.
    await builder.getByRole('button', { name: german('action.undo'), exact: true }).click()
    await builder.getByRole('textbox', { name: german('field.otherText'), exact: true }).waitFor()
    // Problems hidden, so that the question and its answer stand in the pane together, scrolled to its end; the pane is found by the
    // builders' hook for it, since the element that scrolls has no role.
    await builder.getByRole('button', { name: german('action.hidePane', { pane: german('pane.problems') }), exact: true }).click()
    const pane = builder.locator(".wb-body[data-pane='properties']")
    await pane.evaluate((element) => {
      element.scrollTop = element.scrollHeight
    })
    return { parts: { Properties: pane } }
  },

  // The handbook's chapter on a value in a sentence: the quotation's line on how long it is valid, as it stands and with a value
  // about to be put in.
  'handbook-sentence': async (page) => {
    await page.getByRole('combobox', { name: DE_CH.starter, exact: true }).selectOption('quotation')
    const builder = page.getByRole('region', { name: german('editor.label'), exact: true })
    await select(builder, VALIDITY)
    return { parts: { Text: builder.getByRole('group', { name: german('field.text'), exact: true }) } }
  },

  'handbook-insert': async (page) => {
    const builder = page.getByRole('region', { name: german('editor.label'), exact: true })
    const name = german('field.text')
    const sentence = builder.getByRole('textbox', { name, exact: true })
    await sentence.press('ControlOrMeta+End')
    await sentence.press('Backspace')
    await page.keyboard.type(' für ')
    await builder.getByRole('button', { name: german('field.insertValue', { name }), exact: true }).press('Enter')
    const menu = builder.getByRole('menu', { name: german('field.insertValue', { name }), exact: true })
    await menu.waitFor()
    // The pane the text and its menu stand in, found by the builders' hook for it, since the element that scrolls has no role.
    // The menu closes as the keyboard leaves it.
    return { parts: { Properties: builder.locator(".wb-body[data-pane='properties']") }, keepFocus: true }
  },

  // The handbook's chapter on what each customer reads: the flat handover's line of the address and the floor, which one of them lacks.
  'handbook-customers': async (page) => {
    await page.getByRole('combobox', { name: DE_CH.starter, exact: true }).selectOption('flat-handover')
    const builder = page.getByRole('region', { name: german('editor.label'), exact: true })
    await select(builder, HANDOVER_FLAT)
    return { parts: { Customers: builder.getByRole('group', { name: german('samples.label'), exact: true }) } }
  },

  // The same chapter, on a name typed by hand: the last line of the scene before, written anew with one customer's name in it.
  'handbook-typed': async (page) => {
    const builder = page.getByRole('region', { name: german('editor.label'), exact: true })
    const name = german('field.text')
    await builder.getByRole('textbox', { name, exact: true }).fill('Guten Tag Mia Frei')
    await builder.getByRole('button', { name: german('field.insertValue', { name }), exact: true }).focus()
    await page.keyboard.press('Tab')
    const group = builder.getByRole('group', { name: german('samples.label'), exact: true })
    await group.getByText(german('typed.says', { text: 'Mia Frei' }), { exact: true }).waitFor()
    return { parts: { Customers: group } }
  },

  // The handbook's chapter on writing on the page: the quotation's line on how long it is valid, as it came, opened on the paper
  // and written on until it takes a second line, the caret at its start again, which brings the lines into sight.
  'handbook-paper': async (page) => {
    await page.getByRole('combobox', { name: DE_CH.starter, exact: true }).selectOption('quotation')
    const builder = page.getByRole('region', { name: german('editor.label'), exact: true })
    const preview = page.getByRole('region', { name: DE_CH.preview, exact: true })
    // What the scenes before typed into it.
    await builder.getByRole('button', { name: german('action.undo'), exact: true }).click()
    await select(builder, VALIDITY)
    await preview.getByText('Vorschau: aktuell.', { exact: true }).waitFor()
    await preview.getByRole('button', { name: DE_CH['write.tool'], exact: true }).press('Enter')
    const words = preview.getByRole('textbox', { name: /, auf der Seite$/ })
    await words.waitFor()
    await page.keyboard.press('ControlOrMeta+End')
    await page.keyboard.type(' Haben Sie noch Fragen? Rufen Sie uns an, wir kommen gerne nochmals bei Ihnen vorbei.')
    await page.keyboard.press('ControlOrMeta+Home')
    return { parts: { Page: preview.getByRole('region', { name: DE_CH['pdf.paper'], exact: true }) }, keepFocus: true }
  },

  // The handbook's chapter on adapting a template, on a page opened afresh, as its reader has it: the parts of the quotation's page,
  // one of them open on its words, and what the table asks.
  'handbook-parts': async (page) => {
    await page.reload()
    await page.getByRole('combobox', { name: EN.language, exact: true }).selectOption({ label: 'Deutsch' })
    await page.getByRole('combobox', { name: DE_CH.starter, exact: true }).selectOption('quotation')
    const Parts = partsOf(page, DE_CH)
    // Each part says what the page prints, once it has.
    await untilSnapshot(Parts, /gültig bis 14\. November 2026\./, { within: WITHIN, what: 'the parts with what they say' })
    return { parts: { Parts } }
  },

  'handbook-part': async (page) => {
    const Parts = partsOf(page, DE_CH)
    // Asked of the page, not of the list: a locator inside another's filter is looked for within the item.
    const button = page.getByRole('button', { name: new RegExp(`^${VALIDITY}`) })
    await button.click()
    await Parts.getByRole('textbox', { name: DE_CH['questions.text'], exact: true }).waitFor()
    // Its name and what it asks down to the answers: with what the sample customers read, it is taller than the list.
    const Missing = Parts.getByRole('group', { name: /^Und wenn / })
    return { parts: { Name: button, Words: wordsAsked(Parts), Font: Parts.getByRole('group', { name: /^Schrift von / }), Missing: await inSight(Missing) } }
  },

  'handbook-columns': async (page) => {
    const Parts = partsOf(page, DE_CH)
    await Parts.getByRole('button', { name: new RegExp(`^${LINES}`) }).click()
    const Columns = Parts.getByRole('group', { name: DE_CH['questions.columns'], exact: true })
    await Columns.waitFor()
    return { parts: { Columns } }
  },

  // The chapter on a new account, on the invoice's bill: an ordinary IBAN typed over the one it has, before it is taken.
  'handbook-account': async (page) => {
    await page.getByRole('combobox', { name: DE_CH.starter, exact: true }).selectOption('invoice')
    const Parts = partsOf(page, DE_CH)
    const button = page.getByRole('button', { name: new RegExp(`^${german('canvas.paymentPart')}`) })
    await button.click()
    const Iban = Parts.getByRole('textbox', { name: DE_CH['payment.iban'], exact: true })
    await Iban.fill('CH93 0076 2011 6238 5295 7')
    const Change = Parts.getByRole('group', { name: DE_CH['payment.change'], exact: true })
    await Change.waitFor()
    // From the field's name down to what is pressed: the whole part is taller than the page.
    return { parts: { Name: Parts.getByText(DE_CH['payment.iban'], { exact: true }), Iban, Change } }
  },

  'handbook-picture': async (page) => {
    const Parts = partsOf(page, DE_CH)
    await Parts.getByRole('button', { name: DE_CH['payment.keep'], exact: true }).click()
    const button = page.getByRole('button', { name: /^Logo/ })
    await button.click()
    await Parts.getByRole('button', { name: DE_CH['picture.exchange'], exact: true }).waitFor()
    return { parts: { Part: await inSight(Parts.getByRole('listitem').filter({ has: button })) } }
  },

  // The chapter on the whole page's font: the row open, each family in its own letters once their fonts are there.
  'handbook-whole': async (page) => {
    const Parts = partsOf(page, DE_CH)
    const button = page.getByRole('button', { name: new RegExp(`^${DE_CH['whole.name']}`) })
    await button.click()
    await page.waitForFunction(
      () =>
        document.fonts.check('18px formancy-sample-modern') && [...document.fonts].filter(({ family }) => family.startsWith('formancy-sample')).length === 3,
    )
    return { parts: { Whole: Parts.getByRole('listitem').filter({ has: button }) } }
  },

  // The chapter on a text's font, on the invoice's title: its words and how they are written.
  'handbook-font': async (page) => {
    const Parts = partsOf(page, DE_CH)
    await page.getByRole('button', { name: /^Angaben zur Rechnung/ }).click()
    const Font = Parts.getByRole('group', { name: DE_CH['font.of'].replace('{name}', 'Rechnung'), exact: true })
    await Font.waitFor()
    return { parts: { Words: wordsAsked(Parts), Font: await inSight(Font) } }
  },

  // The chapter on the page itself, and on the head and the foot: pictures-page.mjs.
  ...PAGE_ACTS,

  'studio-narrow': async (page) => {
    // A page opened afresh: the workspace, and every edit above, go with it.
    await page.reload()
    const { Bar, Preview } = panels(page)
    const Parts = partsOf(page, EN)
    await Parts.waitFor()
    await untilPrinted(Preview)
    return { parts: { Bar, Parts } }
  },
}

const manifest = JSON.parse(readFileSync(join(app, 'package.json'), 'utf8'))
try {
  const { chromium } = await import('playwright')
  await pictures({
    app: 'studio',
    chromium,
    playwright: require('playwright/package.json').version,
    // Past narrow.css's widest breakpoint, which the camera holds it to: the
    // Preview beside the builder, as the captions say, and the design view
    // holding the page whole (0019, 0029).
    width: 2100,
    css: { directory: join(app, 'src'), entry: 'studio.css' },
    themes: manifest.dependencies['@formancy/themes'],
    origin: ORIGIN,
    dist: join(app, 'dist'),
    within: WITHIN,
    data: 'the starters of @formancy/report-corpus and their synthetic data, as the Studio’s build carries them',
    open: async (page) => {
      await page.goto(`${ORIGIN}/`)
      await page.getByRole('combobox', { name: 'Starter', exact: true }).waitFor()
    },
    acts,
  })
} catch (error) {
  console.error(`studio pictures: ${error instanceof Error ? error.message : String(error)}`)
  process.exitCode = 1
}

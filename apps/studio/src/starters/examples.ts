/**
 * The example changes the Studio's bar offers for each starter: a few
 * descriptions a visitor presses rather than types, so the box a change
 * is described in never meets them empty (0095). Pressed, an example
 * writes its words into that box through the editor's own action and
 * asks nothing; the visitor presses Ask and carries the turn (0087).
 *
 * Written for what each starter prints -- its title, its tables, its
 * texts, its pictures -- in the bar's English. Each is a change a model
 * can propose of the report's layout, and none asks for one that changes
 * whom a payment reaches, an e-invoice's terms or who is asked to sign,
 * which a described change never offers as a row (report-core's reach
 * rule), nor for a font family the starter's report maps no font for,
 * which report-ai holds as a row and the renderer refuses to print: an
 * example is there to show the feature working. That an example is asked
 * as written of its report and holds no account is report-ai's to say,
 * in `examples.test.ts`, which also refuses a family named by its token;
 * what else its words ask for is review's.
 *
 * Every starter the picker lists has an entry, an empty list a starter
 * decided to have none, and `changeExamples` refuses one that has no
 * entry rather than offer nothing as though that were decided.
 *
 * Imported by the browser gate as well as the page, by Node's own type
 * stripping: this module imports types alone.
 */
import type { EditorAction } from '@formancy/report-builder-core'

/** Each starter's example changes, by its id, in the order the bar offers them. */
export const CHANGE_EXAMPLES: Readonly<Record<string, readonly string[]>> = {
  // The first is the browser gate's, whose answer makes the title larger and sets the terms in the report's bold.
  invoice: ['Make the title larger and the payment terms bold', 'Make the logo smaller', 'Make the table’s text smaller'],
  'service-inspection': ['Centre the title', 'Make the photo smaller', 'Make the notes text larger'],
  quotation: ['Make the title larger', 'Make the logo smaller', 'Put the closing terms in italics'],
  'grouped-equipment': ['Make the site headings larger', 'Sort each site’s items by value', 'Centre the title'],
  'euro-invoice': ['Make the title larger', 'Make the logo smaller', 'Put the retention notice in italics'],
  'e-invoice': ['Make the title larger', 'Make the logo smaller'],
  'e-invoice-xrechnung': ['Make the title larger', 'Make the logo smaller'],
  'site-visit': ['Make the section headings larger', 'Centre the title', 'Print the findings in a smaller font'],
  'order-confirmation': ['Make the table headings larger', 'Make the logo smaller', 'Put the closing terms in italics'],
  'product-data-sheet': ['Make the product name larger', 'Put the footnotes in italics', 'Make the logo smaller'],
  'payment-reminder': ['Make the title larger', 'Make the section headings larger', 'Make the logo smaller'],
  'sales-report': ['Make the bar chart a line chart', 'Make both charts taller', 'Make the title larger'],
  'flat-handover': ['Make the section headings larger', 'Centre the title', 'Put the remarks in italics'],
  blank: ['Add a title at the top', 'Add page numbers to the footer'],
}

/** The example changes the bar offers for the starter `id`; a RangeError for a starter they hold no entry for. */
export function changeExamples(id: string): readonly string[] {
  const examples = Object.hasOwn(CHANGE_EXAMPLES, id) ? CHANGE_EXAMPLES[id] : undefined
  if (examples === undefined)
    throw new RangeError(`the Studio has no entry for the starter '${id}' among its example changes: give it some, or none, in starters/examples.ts`)
  return examples
}

/**
 * What pressing the example `words` asks of the editor: its words in the
 * change's box, as typing them there does, and the properties shown,
 * where the box stands -- the one pane a narrow builder shows, and a pane
 * a person hid shown again. Nothing is asked of a model.
 */
export function exampleActions(words: string): readonly EditorAction[] {
  return [
    { type: 'editChangeDescription', text: words },
    { type: 'openPanel', panel: 'properties' },
  ]
}

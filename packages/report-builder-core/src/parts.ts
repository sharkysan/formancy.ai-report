/**
 * The hooks both builders render and report-builder.css dresses: one
 * `data-report-part` per piece of the editor, the `data-*` states on them,
 * and the workbench's shell classes for the three panes. One part is drawn
 * and never dressed: the host's view, which is the host's.
 *
 * The stylesheet selects by these and nothing else -- never a React or an
 * Angular class -- so the two builders are dressed identically, and a test
 * of the stylesheet fails on a part neither builder renders.
 */

export const REPORT_PARTS = [
  /** The editor's root, which also carries the workbench's `wb` grid. */
  'editor',
  /** The report's title, in the bar above the panes. */
  'title',
  /** The switch between the languages a report is written in, beside the title: a select, drawn only for a report written in more than one (0063). */
  'language',
  'toolbar',
  /** One of the toolbar's groups, named, which one its `data-tools` (0103). */
  'tool-group',
  /** An icon, an `<svg>` outside the accessibility tree: a tool's (0103), or a kind's in the insert menu and before an outline row's words (0110). */
  'icon',
  /** The zoom readout, an `<output>` named "Zoom". */
  'zoom',
  /** Insert, and the menu it opens (0109): the button, the menu while it is open, and each of its groups with its name. */
  'palette',
  'insert',
  'insert-menu',
  'insert-group',
  'insert-label',
  'palette-item',
  'outline',
  /** One region's group in the outline's tree. */
  'outline-region',
  'outline-item',
  /** A row's label, on one line and cut where the pane ends, its `title` the whole of it (0110). */
  'outline-label',
  /** The sentence in a region that holds nothing (0110). */
  'region-empty',
  /** The sentence beside an outline with no row, which describes the empty tree. */
  'outline-empty',
  /** The data the report reads (0106): its fields, by the dataset that gives them. */
  'data',
  /** A dataset's fields: a group named by when they are read. */
  'data-group',
  /** A field: its label and what it holds, to be dragged or placed by the keyboard, which one its `data-field`. */
  'data-field',
  /** The count of diagnostics on an outline row or a canvas box. */
  'badge',
  'canvas',
  /**
   * The host's view in the design view's place: a region named by the
   * state's `hostView`, holding what the host gave the builder. Not a
   * workbench pane, so no rule of report-builder.css dresses anything in
   * it, and of the workbench's only `.wb *`, which turns transitions off
   * under reduced motion and reaches every element under the root (0029).
   */
  'view',
  /** The sentence that says the canvas is not the PDF. */
  'canvas-note',
  'ruler',
  'ruler-tick',
  /** The design sheet, as wide as the page. */
  'sheet',
  /** One region's band on the sheet. */
  'region',
  /** A band's label: a region's, or the payment part's. */
  'region-label',
  /** The payment part's band, at the sheet's foot, labelled as a region's band is. */
  'payment-part',
  /** A component's or a table column's box on the sheet. */
  'box',
  'box-label',
  /** An edge of the selection a pointer draws to another width, and the width while it is drawn (0108). */
  'edge',
  'edge-width',
  /** The selection's words, open on the page: a group of their fields and, between them, what prints data (0108). */
  'writing',
  'writing-text',
  /** A text's words and values typed in one field (0118): the field, each value a chip in it, which one its `data-letter`, and the button and the menu of what may be put in, an item a value. */
  'sentence',
  'sentence-text',
  'sentence-value',
  'sentence-insert',
  'sentence-menu',
  'sentence-item',
  /** What a host's sample customers read of the text selected (0119): the list, each customer's line, their name, what they read, and what is missing. */
  'samples',
  'sample',
  'sample-name',
  'sample-text',
  'sample-note',
  /** A sample customer's value typed by hand: what there is to say, and the button that puts the value there (0120). */
  'sample-typed',
  'drop-indicator',
  /** The dialog a keyboard chooses a place from, and each place in it. */
  'places',
  'place',
  'properties',
  'property',
  /** A group of fields in the properties -- a QR-bill's creditor or debtor -- its name drawn above them and its one button after them. */
  'property-group',
  'property-error',
  /** The sentence under a field at a word in a language besides the report's own: which language it writes, and where the word stands (0063). */
  'property-note',
  /**
   * The pane's foot under the properties: what a person asks a model with,
   * a model's translation and a described change, where the editor has a
   * model (0104).
   */
  'ask',
  /**
   * A change described in words (0095), at the foot of the properties
   * pane: a group named by the part's label, holding the box, its Ask, its
   * Stop, its own live region and a turn waiting.
   */
  'change',
  /** The change's answer while one is held, above the properties' form: what a proposal never changes, the review, the notes and Discard (0104). */
  'change-answer',
  /** The box the change is described in, which the keyboard goes to once a review it stood in is applied. */
  'change-describe',
  /** Ask, which the keyboard goes to once a run or a review it stood in ends with the description still there, and once a problem's Fix asked (0097). */
  'change-ask',
  /** The part's own live region, named by the part's label. */
  'change-status',
  /** What a proposal never changes, said first, above the rows: a list named by the state, a sentence an item. */
  'change-reaching',
  /** The review: a region named by its heading, a list of its rows with a toggle each, Accept all, Apply and Review again. */
  'change-review',
  /** Why a row's toggle was refused, report-core's sentence, which describes the toggle. */
  'change-refused',
  /** Apply, which the keyboard goes to first once the button it stood on in the part is gone. */
  'change-apply',
  /** What the answer says outside its rows, a sentence an item. */
  'change-notes',
  /**
   * A model's translation of the language edited (0086), at the foot of the
   * properties pane: a group named by the part's label, holding its Ask,
   * its Stop, its own live region, a turn waiting, and a Discard where no
   * answer is held.
   */
  'translation',
  /** The translation's answer while one is held, above the properties' form: the review, the notes and Discard (0104). */
  'translation-answer',
  /** Ask, which the keyboard goes to once a review it stood in is applied or gone, where words remain. */
  'translation-ask',
  /** The part's own live region, named by the part's label. */
  'translation-status',
  /** The review: a region named by its heading, its table of rows, Accept all, Apply and Review again. */
  'translation-review',
  /** Apply, which the keyboard goes to first once the button it stood on in the part is gone. */
  'translation-apply',
  /** What the answer says outside its rows, a sentence an item. */
  'translation-notes',
  /**
   * A model's turn a person carries (0087), inside the part while its run
   * waits on a relay: a region named by its heading, holding the request
   * box, Copy, the chat the host names, the answer box, Check this answer
   * and Use it anyway, and its own live region.
   */
  'relay',
  /** The request box, read-only: the text a refused copy leaves selected there. */
  'relay-request',
  /** Copy, which a turn arriving while the part is drawn takes the keyboard to. */
  'relay-copy',
  /** The answer box, where the model's answer is pasted. */
  'relay-answer',
  /** The relay's own live region, named by its heading. */
  'relay-status',
  'diagnostics',
  'diagnostic',
  /** A problem's Fix, beside it, named for it, asking a model to fix it as a described change (0097). */
  'diagnostic-fix',
  /** The live region that says what an action did. */
  'status',
  /** The button in a side pane's header that hides that pane. */
  'hide-pane',
] as const

export type ReportPart = (typeof REPORT_PARTS)[number]

/** Every attribute report-builder.css selects by: the part, and the states a builder sets on it. */
export const REPORT_ATTRIBUTES = [
  'data-report-part',
  /** A box's or an outline row's kind -- a component kind, or `tableColumn` -- or a property row's `PropertyKind`. */
  'data-kind',
  /** "true" on the selected box, as `aria-selected` is on its outline row. */
  'data-selected',
  /** "true" on a box wider than the space it stands in. */
  'data-overflows',
  /** "true" on a box, the payment part's band or a property row that prints a word not written yet in the language edited (0063). */
  'data-missing',
  /** "true" on a region band with nothing in it. */
  'data-empty',
  /** "true" on the drop indicator the pointer is over. */
  'data-over',
  /** "true" on the box being dragged. */
  'data-dragging',
  /** "true" on an edge while it is drawn to another width (0108). */
  'data-drawn',
  /** A diagnostic's or a badge's severity: `error` or `warning`. */
  'data-severity',
  /** A ruler's: `horizontal` or `vertical`. */
  'data-orientation',
  /** "true" on a ruler's major tick. */
  'data-major',
  /** On the root: the pane a narrow layout shows, the state's `panel`. */
  'data-panel',
  /** On the root, when any pane is hidden: the state's `hidden`, the panes' names in one space-separated list. */
  'data-hidden',
  /** On each pane: which one it is, one of `EDITOR_PANELS`. */
  'data-pane',
  /** On each field of the data: its key, across both datasets. */
  'data-field',
  /** On each value in a sentence: the character it is in the field's text (0118). */
  'data-letter',
  /** On each of the toolbar's groups: which one it is, a `ToolGroup`'s key. */
  'data-tools',
  // The tree's own ARIA, which the stylesheet reads rather than a copy of
  // it, so the nesting drawn and the nesting announced cannot disagree.
  'aria-level',
  'aria-selected',
  'aria-invalid',
  /** On a tool or a palette entry with nothing to act on, which stays focusable. */
  'aria-disabled',
  /** On a run's Subscript or Superscript: "true" while the run is set so (0061); on a view's tool: "true" while its pane is shown (0103). */
  'aria-pressed',
] as const

/**
 * The workbench's shell classes (`@formancy/themes`' workbench.css) a
 * builder puts on its three panes: the grid on the root, a pane on each
 * side, the canvas pane between, each pane's scrolling body, and the
 * toolbar. Named once so both builders use the same.
 */
export const WORKBENCH_CLASSES = {
  root: 'wb',
  pane: 'wb-pane',
  canvas: 'wb-canvas',
  body: 'wb-body',
  tools: 'wb-tools',
  problem: 'wb-problem',
} as const

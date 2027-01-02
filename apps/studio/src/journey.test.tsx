import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { editorText, SCENARIO_PNG } from '@formancy/report-builder-core'
import type { ChangeState, ImageStore, KeptImage, OutlineNode, TranslationState } from '@formancy/report-builder-core'
import { STARTER_IMAGES, STARTERS } from '@formancy/report-corpus'
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import axe from 'axe-core'
import { afterEach, beforeAll, describe, expect, test, vi } from 'vitest'
import type { PreviewOutcome, PreviewRequest } from './preview/pipeline.js'
import { decodeStarters, encodeStarters } from './starters/codec.js'
import { changeExamples } from './starters/examples.js'
import { studioImages } from './images/image-store.js'
import { studioStarters } from './starters/starters.js'
import { Studio } from './studio.js'
import { violations } from './test-accessible.js'
import { createWorkspace } from './workspace.js'
import type { Workspace } from './workspace.js'

/**
 * The Studio's journey as one person walks it, in jsdom: every starter the
 * picker offers, each in both builders and in both modes, its first state
 * with its own example changes open from the bar (0095), then an edit the
 * renderer refuses, followed to the component it names; the invoice's
 * QR-bill selected by its band and an IBAN its rules refuse typed into it,
 * in both builders, and a bill added to the blank report (0039); the
 * e-invoice's e-invoice selected from its row and a VAT rate EN 16931
 * refuses typed into it, in both builders (0044); and a language added to
 * the blank report and chosen in the bar, the Preview refused for the
 * words it lacks (0063). What holds
 * across the steps rather than inside one is checked at each of them.
 * And, apart from the walk, a model's turn carried by hand and its
 * translation held for review, in both builders, through the relay the
 * Studio gives each starter's editor (0086, 0087); and a change described
 * in words, its turn carried by hand and its review held, in both
 * builders, a step of it refused (0095); and a problem listed with its
 * Fix and the fix's turn waiting, in both builders (0097).
 *
 * The preview is the real pipeline -- the runtime, and the renderer's
 * browser entry, pdfmake's browser build with its virtual-file Roboto --
 * not the Node entry: it runs in jsdom once test-setup.ts has given the
 * page the Blob and DecompressionStream it lacks. Each outcome is recorded
 * on its way through. PDF.js is stood in for, since jsdom has no canvas;
 * the stand-in keeps the bytes it is handed, which are what the paper
 * would show.
 *
 * The page's store of images is held, for the walk's image, until the
 * walk lets it answer, so the state while an image is being added is
 * audited too (0033); the file is handed to the hidden input Add image…
 * opens, found beside the button in the DOM, since it has no role.
 */

const seen = vi.hoisted(() => ({
  /** Every outcome the pipeline gave, with the starter and the mode it was for. */
  outcomes: [] as { readonly id: string; readonly mode: string; readonly outcome: PreviewOutcome }[],
  /** The bytes PDF.js was handed, in order. */
  shown: [] as Uint8Array[],
  /** Each object URL the page made, and the Blob behind it. */
  downloads: new Map<string, Blob>(),
}))

vi.mock('./preview/pipeline.js', async (importOriginal) => {
  const pipeline = await importOriginal<typeof import('./preview/pipeline.js')>()
  return {
    ...pipeline,
    preview: async (request: PreviewRequest, signal: AbortSignal, options?: { readonly maxPages?: number }): Promise<PreviewOutcome> => {
      const outcome = await pipeline.preview(request, signal, options)
      seen.outcomes.push({ id: request.starter.id, mode: request.mode, outcome })
      return outcome
    },
  }
})

vi.mock('./preview/pdf-document.js', () => ({
  loadPdf: (bytes: Uint8Array) => {
    seen.shown.push(bytes)
    return {
      promise: Promise.resolve({
        pageCount: 1,
        pageSize: () => Promise.resolve({ width: 595.28, height: 841.89 }),
        drawPage: () => ({ done: Promise.resolve(), cancel: () => undefined }),
      }),
      destroy: () => undefined,
    }
  },
}))

const { starters, images } = decodeStarters(encodeStarters(STARTERS, STARTER_IMAGES))
let workspace: Workspace | undefined

beforeAll(() => {
  // jsdom has no object URLs: one per Blob, so a link's address finds its bytes.
  URL.createObjectURL = (blob: Blob) => {
    const url = `blob:studio-journey/${String(seen.downloads.size + 1)}`
    seen.downloads.set(url, blob)
    return url
  }
  URL.revokeObjectURL = () => undefined
})

afterEach(() => {
  cleanup()
  workspace?.dispose()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
  seen.outcomes.length = 0
  seen.shown.length = 0
  seen.downloads.clear()
})

type User = ReturnType<typeof userEvent.setup>
type Framework = 'React' | 'Angular'

/** The page's store, answering each image only once `release` is called: until then, the image is being added. */
interface Held {
  readonly store: ImageStore
  release(): void
}

function held(store: ImageStore): Held {
  let answers: (() => void)[] = []
  return {
    store: { keep: (image) => new Promise<KeptImage>((resolve) => answers.push(() => resolve(store.keep(image)))) },
    release() {
      for (const answer of answers) answer()
      answers = []
    },
  }
}

/** The Studio where index.html puts it, in a `#root`, under index.html's language and title, which the page audit reads. */
function mount(): { workspace: Workspace; user: User; images: Held } {
  const served = new DOMParser().parseFromString(readFileSync(join(dirname(fileURLToPath(import.meta.url)), '..', 'index.html'), 'utf8'), 'text/html')
  document.documentElement.lang = served.documentElement.lang
  document.title = served.title
  const listed = studioStarters(starters)
  const kept = studioImages(images)
  const holding = held(kept.store)
  workspace = createWorkspace(listed, { images: holding.store })
  const root = document.createElement('div')
  root.id = 'root'
  render(<Studio starters={listed} workspace={workspace} images={kept.resolve} />, { container: document.body.appendChild(root) })
  return { workspace, user: userEvent.setup(), images: holding }
}

const words = editorText('en')

const editor = (): HTMLElement => screen.getByRole('region', { name: 'Report editor' })

/** Which framework drew the builder: the one question no role answers, since both render the same roles and names (0012). */
const drawnBy = (): Framework => (document.querySelector('report-builder') === null ? 'React' : 'Angular')

/** Switches the builder, and waits for it and for the Preview it draws in its middle (0029). */
async function show(user: User, framework: Framework): Promise<void> {
  await user.click(screen.getByRole('radio', { name: framework }))
  await waitFor(() => {
    expect(screen.queryByText('Starting the Angular builder…')).toBeNull()
    expect(drawnBy()).toBe(framework)
  })
  await screen.findByRole('region', { name: 'Report editor' })
  await screen.findByRole('checkbox', { name: 'Final' })
}

/**
 * The status says `status`, and the paper and Download PDF hold one PDF
 * the pipeline printed for starter `id` in `mode`: the same bytes in both,
 * and a PDF by its header. A preview of the starter before, or a download
 * of other bytes than those shown, fails here. And Download XML, beside
 * it, gives the XML that very render wrote, where it wrote one -- a final
 * render of an e-invoice -- and is not offered where it wrote none (0065).
 * And Download Word, after them, gives the Word file that very render
 * wrote, a zip by its header, where `word` says the report is written as
 * one; where it says refused there is no link, and a note in its place
 * named by the writer's own sentence (0068). A link at a report the
 * writer refuses, a note at one it writes, or the file of another render
 * fails here.
 */
async function printed(id: string, mode: 'preview' | 'final', status: string, word: 'written' | 'refused' = wordOf(id, mode)): Promise<void> {
  await screen.findByText(status)
  const renders = seen.outcomes.flatMap((each) => (each.id === id && each.mode === mode && each.outcome.kind === 'printed' ? [each.outcome] : []))
  await waitFor(() => expect(renders.map((render) => render.pdf)).toContain(seen.shown.at(-1)))
  const shown = seen.shown.at(-1) ?? new Uint8Array()
  expect(new TextDecoder().decode(shown.subarray(0, 5))).toBe('%PDF-')
  const xml = renders.find((render) => render.pdf === shown)?.xml
  expect(xml === undefined).toBe(mode === 'preview' || starters.find((starter) => starter.id === id)?.report.eInvoice === undefined)
  const file = renders.find((render) => render.pdf === shown)?.word
  expect(file?.kind).toBe(word)
  const docx = file?.kind === 'written' ? file.docx : undefined
  if (docx !== undefined) expect(new TextDecoder().decode(docx.subarray(0, 2))).toBe('PK')
  // PDF.js is handed the bytes before it has read their pages, and the link
  // follows the pages: until then there is none, or the last PDF's. Waited
  // for, a link that never gives these bytes still fails.
  await waitFor(async () => {
    const link = screen.getByRole('link', { name: 'Download PDF' })
    expect(link.getAttribute('download')).toBe(`${id}.pdf`)
    const download = seen.downloads.get(link.getAttribute('href') ?? '')
    expect(new Uint8Array((await download?.arrayBuffer()) ?? new ArrayBuffer(0))).toEqual(shown)
    const offered = screen.queryByRole('link', { name: 'Download XML' })
    expect(offered?.getAttribute('download')).toBe(xml === undefined ? undefined : `${id}.xml`)
    const written = seen.downloads.get(offered?.getAttribute('href') ?? '')
    expect(written === undefined ? undefined : new TextDecoder().decode(await written.arrayBuffer())).toBe(xml)
    const wordLink = screen.queryByRole('link', { name: 'Download Word' })
    expect(wordLink?.getAttribute('download')).toBe(docx === undefined ? undefined : `${id}.docx`)
    const saved = seen.downloads.get(wordLink?.getAttribute('href') ?? '')
    expect(saved === undefined ? undefined : new Uint8Array(await saved.arrayBuffer())).toEqual(docx)
    const notes = screen.queryAllByRole('note')
    expect(notes).toEqual(file?.kind === 'refused' ? [screen.getByRole('note', { name: `No Word file: ${file.refusal.message}` })] : [])
  })
}

/**
 * The starters whose report a Word file holds whole (0068), the euro
 * invoice with its EPC QR code (0074), the sales report with its two
 * charts (0076), and the invoice and the payment reminder, whose
 * QR-bill's slip is the file's last page (0075), among them, with the
 * blank report as it opens. Of the others, the e-invoices' final
 * render's Word file is its copy's, labelled on every page (0077), and a
 * preview's is refused for its label; and the flat handover's is refused
 * in either render for the place it marks for the owner to sign (0071,
 * 0073). The Preview says why where the link would be.
 */
const WRITTEN_AS_WORD: ReadonlySet<string> = new Set([
  'service-inspection',
  'quotation',
  'grouped-equipment',
  'site-visit',
  'order-confirmation',
  'product-data-sheet',
  'euro-invoice',
  'sales-report',
  'invoice',
  'payment-reminder',
  'blank',
])

/** The starters a Word file refuses in either render, for a place they mark to sign, which says where on a PDF's page a signer signs (0071). */
const SIGNED_ON_THE_PDF: ReadonlySet<string> = new Set(['flat-handover'])

const wordOf = (id: string, mode: 'preview' | 'final'): 'written' | 'refused' =>
  SIGNED_ON_THE_PDF.has(id) ? 'refused' : WRITTEN_AS_WORD.has(id) || mode === 'final' ? 'written' : 'refused'

/**
 * What the Preview says once a starter's preview has printed: printed, and
 * for a report with an e-invoice with the runtime's one warning, that a
 * preview is no e-invoice and is labelled so on every page (0027); its
 * final render prints with none.
 */
function previewStatus(id: string): string {
  return starters.find((starter) => starter.id === id)?.report.eInvoice === undefined ? 'Preview: up to date.' : 'Preview: up to date, with 1 warning.'
}

/**
 * The bar's button opens the starter `id`'s own example changes, in their
 * order, a button each named by its words, and there is no button where it
 * has none (0095): the examples of the starter before, or of any other,
 * would describe a change of a report that is not the one shown. `then`
 * runs with the list open, so the state it records is audited with it, and
 * Escape closes it after.
 */
async function offeringItsExamples(user: User, id: string, then: () => Promise<void>): Promise<void> {
  const button = screen.queryByRole('button', { name: 'Example changes' })
  const examples = changeExamples(id)
  if (button === null) {
    expect(examples, `${id}: the bar offers no example changes`).toEqual([])
    return then()
  }
  await user.click(button)
  const group = screen.getByRole('group', { name: 'Example changes' })
  expect(within(group).getAllByRole('button'), id).toEqual(examples.map((words) => within(group).getByRole('button', { name: words })))
  await then()
  await user.keyboard('{Escape}')
  expect(screen.queryByRole('group', { name: 'Example changes' }), `${id}: Escape closes the example changes`).toBeNull()
}

/**
 * Rules about the page as a whole, which `violations()` -- axe over the
 * body -- never reaches: the document's language and title, a way past
 * the bar, everything inside a landmark, each landmark told apart, one
 * main landmark and a first-level heading. formancy.ai's conformance
 * package excuses a form fragment from the last five because "the real
 * pages" are held to them (its ACCESSIBILITY_EXCLUSIONS); the Studio is a
 * page.
 */
const PAGE_RULES = ['document-title', 'html-has-lang', 'html-lang-valid', 'bypass', 'region', 'landmark-unique', 'landmark-one-main', 'page-has-heading-one']

/** Page rules axe cannot decide in jsdom, each with why. `page()` reads the same fact by role instead. */
const UNDECIDED_IN_JSDOM: Readonly<Record<string, string>> = {
  'landmark-one-main': 'axe asks document.elementFromPoint whether a modal is open, jsdom has no such function, and axe reports an error and decides nothing.',
  'page-has-heading-one': 'the same call, the same error.',
}

/** What the page rules find, and any of them that checked nothing: a rule that applied to nothing passed vacuously. */
async function page(): Promise<string[]> {
  const results = await axe.run(document, { runOnly: { type: 'rule', values: PAGE_RULES } })
  const decided = new Set([...results.passes, ...results.violations].map((rule) => rule.id))
  const mains = screen.queryAllByRole('main').length
  return [
    ...results.violations.map((rule) => `${rule.id}: ${rule.nodes.map((node) => node.html.slice(0, 120)).join(' | ')}`),
    ...PAGE_RULES.filter((id) => !decided.has(id) && !(id in UNDECIDED_IN_JSDOM)).map((id) => `${id}: checked nothing`),
    ...(mains === 1 ? [] : [`landmark-one-main, by role: ${String(mains)} main landmarks`]),
    ...(screen.queryAllByRole('heading', { level: 1 }).length > 0 ? [] : ['page-has-heading-one, by role: no heading of level 1']),
  ]
}

/**
 * The roles a person operates, or moves through as one. axe does not notice
 * a control whose name computes to nothing; computing every name, as
 * formancy.ai-data's suites do, does -- here by Testing Library's own
 * computation, the one every query by name in this suite goes through.
 */
const CONTROLS = [
  'button',
  'checkbox',
  'combobox',
  'link',
  'listbox',
  'menuitem',
  'option',
  'radio',
  'searchbox',
  'slider',
  'spinbutton',
  'switch',
  'tab',
  'textbox',
  'tree',
  'treeitem',
] as const

function unnamed(): string[] {
  const empty = (name: string): boolean => name.trim() === ''
  return CONTROLS.flatMap((role) => screen.queryAllByRole(role, { name: empty })).map((element) => `unnamed: ${element.outerHTML.slice(0, 120)}`)
}

/**
 * The journey: each starter the picker offers, picked in the builder the
 * last one ended in, previewed, shown in the other builder, rendered final,
 * and its design view given its place back from the toolbar and the
 * Preview brought back from the bar -- jsdom's window has no room beside
 * the builder, so the Preview stands in the design view's place (0029);
 * then the quotation with its table's last column made 8 mm wide, too
 * narrow for the words in it, the renderer's refusal shown in both
 * builders, and its button followed to the table; then an image added to
 * the blank report, while the page keeps it and once the report lists it.
 * `record` is called at each state.
 *
 * The starters and the edits after them are walked apart, each from a
 * Studio of its own: audited together they outlast the hang bound on a
 * slow runner, and the bound stays where it is.
 */
async function walkStarters(user: User, record: (state: string) => Promise<void>): Promise<Framework> {
  const picker = screen.getByRole('combobox', { name: 'Starter' })
  let framework: Framework = 'React'
  for (const option of within(picker).getAllByRole<HTMLOptionElement>('option')) {
    const { value: id, text: name } = option
    const previewed = previewStatus(id)
    await user.selectOptions(picker, option)
    await printed(id, 'preview', previewed)
    await offeringItsExamples(user, id, () => record(`${name}, preview, in ${framework}`))
    framework = framework === 'React' ? 'Angular' : 'React'
    await show(user, framework)
    await printed(id, 'preview', previewed)
    await record(`${name}, preview, in ${framework}`)
    await user.click(screen.getByRole('checkbox', { name: 'Final' }))
    await printed(id, 'final', 'Final render: up to date.')
    await record(`${name}, final, in ${framework}`)
    await user.click(within(within(editor()).getByRole('toolbar', { name: 'Report tools' })).getByRole('button', { name: 'Design view' }))
    await waitFor(() => expect(screen.queryByRole('region', { name: 'Preview' })).toBeNull())
    await record(`${name}, the design view, in ${framework}`)
    await user.click(screen.getByRole('button', { name: 'Preview', pressed: false }))
    await printed(id, 'preview', previewed)
  }
  return framework
}

/** The edits the journey makes after every starter has been walked, from a Studio that opens on the invoice in React. */
async function walkEdits(user: User, opened: Workspace, record: (state: string) => Promise<void>, images: Held, framework: Framework = 'React'): Promise<void> {
  const picker = screen.getByRole('combobox', { name: 'Starter' })
  await user.selectOptions(picker, 'Quotation')
  await printed('quotation', 'preview', 'Preview: up to date.')
  const { editor: model, session } = opened.open('quotation')
  const table = session.document().regions.body.find((component) => component.kind === 'table')
  const column = table !== undefined && 'columns' in table ? table.columns.at(-1) : undefined
  if (table === undefined || column === undefined) throw new Error('the quotation has no table with columns')
  // A row's label read from the outline the model gives, not through the
  // Studio's own lookup (preview/problems.ts), which names the button.
  const rows = model.state().outline.flatMap((region) => region.nodes)
  const find = (nodes: readonly OutlineNode[], wanted: string, inColumn: string | undefined): string | undefined =>
    nodes
      .map((node) => (node.id === wanted && node.column === inColumn ? node.label : find(node.children, wanted, inColumn)))
      .find((found) => found !== undefined)
  const label = (wanted: string, inColumn?: string): string => find(rows, wanted, inColumn) ?? `(no row for ${wanted})`
  // Narrower than the header's one word: the renderer refuses rather than
  // breaking it (0011), naming the table.
  await user.click(within(editor()).getByRole('treeitem', { name: label(table.id, column.id) }))
  const width = within(editor()).getByRole('textbox', { name: 'Width (mm)' })
  await user.clear(width)
  await user.type(width, '8')
  await user.tab()
  await screen.findByText('Preview: not printed, 1 problem.')
  const [refusal, ...more] = within(screen.getByRole('list', { name: 'Why the preview was not printed' })).getAllByRole('listitem')
  expect(more).toEqual([])
  expect(refusal?.textContent).toMatch(/^render content-too-large /)
  await record(`Quotation, refused, in ${framework}`)
  framework = framework === 'React' ? 'Angular' : 'React'
  await show(user, framework)
  await screen.findByText('Preview: not printed, 1 problem.')
  await record(`Quotation, refused, in ${framework}`)

  // Enter on the refusal's button, as a keyboard presses it: the table is
  // selected, and the keyboard is on its outline row, in the builder shown.
  const select = within(screen.getByRole('list', { name: 'Why the preview was not printed' })).getByRole('button', { name: `Select ${label(table.id)}` })
  select.focus()
  await user.keyboard('{Enter}')
  await waitFor(() => expect(document.activeElement).toBe(within(editor()).getByRole('treeitem', { name: label(table.id), selected: true })))
  expect(model.state().selection).toEqual({ id: table.id })
  await record(`Quotation, the refusal's table selected, in ${framework}`)

  // The invoice's QR-bill, selected by a click on its band in the design
  // view, the keyboard on its outline row; an IBAN whose check digit is
  // wrong typed into it, refused on the field; and the same in the other
  // builder, the refused value and its reason kept by the editor (0039).
  await user.selectOptions(picker, 'invoice')
  await printed('invoice', 'preview', 'Preview: up to date.')
  await user.click(within(within(editor()).getByRole('toolbar', { name: 'Report tools' })).getByRole('button', { name: 'Design view' }))
  await user.click(within(editor()).getByRole('img', { name: words('canvas.paymentPart') }))
  await waitFor(() => expect(document.activeElement).toBe(within(editor()).getByRole('treeitem', { name: words('canvas.paymentPart'), selected: true })))
  await record(`Invoice, its QR-bill selected, in ${framework}`)
  const iban = within(editor()).getByRole('textbox', { name: words('field.iban') })
  await user.clear(iban)
  await user.type(iban, 'CH44 3199 9123 0008 8901 3')
  await user.tab()
  await waitFor(() =>
    expect(
      within(editor())
        .getByRole('textbox', { name: words('field.iban') })
        .getAttribute('aria-invalid'),
    ).toBe('true'),
  )
  await record(`Invoice, an IBAN refused, in ${framework}`)
  // The Preview back in the design view's place, from the bar, before the switch draws it in the other builder's middle.
  await user.click(screen.getByRole('button', { name: 'Preview', pressed: false }))
  await printed('invoice', 'preview', 'Preview: up to date.')
  framework = framework === 'React' ? 'Angular' : 'React'
  await show(user, framework)
  await waitFor(() =>
    expect(
      within(editor())
        .getByRole('textbox', { name: words('field.iban') })
        .getAttribute('aria-invalid'),
    ).toBe('true'),
  )
  await record(`Invoice, an IBAN refused, in ${framework}`)

  // The e-invoice's e-invoice, selected from its outline row, the keyboard
  // on it; a standard rate EN 16931 refuses typed into its first VAT
  // category, refused on the field; and the same in the other builder,
  // the refused value and its reason kept by the editor (0044).
  await user.selectOptions(picker, 'e-invoice')
  await printed('e-invoice', 'preview', previewStatus('e-invoice'))
  await user.click(within(editor()).getByRole('treeitem', { name: words('outline.eInvoice') }))
  await waitFor(() => expect(document.activeElement).toBe(within(editor()).getByRole('treeitem', { name: words('outline.eInvoice'), selected: true })))
  await record(`E-invoice, its e-invoice selected, in ${framework}`)
  const rate = within(editor()).getByRole('textbox', { name: words('field.vatCategoryRate', { item: 1 }) })
  await user.clear(rate)
  await user.type(rate, '0.4')
  await user.tab()
  await waitFor(() =>
    expect(
      within(editor())
        .getByRole('textbox', { name: words('field.vatCategoryRate', { item: 1 }) })
        .getAttribute('aria-invalid'),
    ).toBe('true'),
  )
  await record(`E-invoice, a rate refused, in ${framework}`)
  framework = framework === 'React' ? 'Angular' : 'React'
  await show(user, framework)
  await waitFor(() =>
    expect(
      within(editor())
        .getByRole('textbox', { name: words('field.vatCategoryRate', { item: 1 }) })
        .getAttribute('aria-invalid'),
    ).toBe('true'),
  )
  await record(`E-invoice, a rate refused, in ${framework}`)

  // An image added to the blank report: Add image… busy while the page
  // keeps it, then the report's images listed under its properties, its
  // Remove named after it.
  await user.selectOptions(picker, 'blank')
  await printed('blank', 'preview', 'Preview: up to date.')
  await user.click(within(editor()).getByRole('button', { name: words('pane.palette') }))
  await record(`Blank, the insert menu open, in ${framework}`)
  const add = within(editor()).getByRole('menuitem', { name: words('images.add') })
  await user.click(add)
  const input = add.closest('[data-report-part="palette"]')?.querySelector('input[type="file"]')
  if (!(input instanceof HTMLInputElement)) throw new Error('no file input beside Add image…')
  fireEvent.change(input, { target: { files: [new File([Uint8Array.from(SCENARIO_PNG)], 'logo.png', { type: 'image/png' })] } })
  await waitFor(() =>
    expect(
      within(editor())
        .getByRole('menuitem', { name: words('images.add') })
        .getAttribute('aria-busy'),
    ).toBe('true'),
  )
  await record(`Blank, an image being added, in ${framework}`)
  images.release()
  await within(editor()).findByRole('button', { name: words('images.removeOne', { id: 'logo' }) })
  await printed('blank', 'preview', 'Preview: up to date.')
  await record(`Blank, its image listed, in ${framework}`)

  // A QR-bill added to the blank report from its own properties: SIX's
  // example, selected, the keyboard on its IBAN, and its example account
  // warned of among the problems (0039).
  await user.click(within(editor()).getByRole('button', { name: words('action.addQrBill') }))
  await waitFor(() => expect(document.activeElement).toBe(within(editor()).getByRole('textbox', { name: words('field.iban') })))
  expect(within(editor()).getByRole('treeitem', { name: words('canvas.paymentPart'), selected: true })).toBeTruthy()
  await within(editor()).findByRole('button', { name: words('problem.item', { severity: words('severity.warning'), where: words('canvas.paymentPart') }) })
  // Paid by a slip from here on: the blank report's Word file is written still, its slip on a page of its own (0075).
  await printed('blank', 'preview', 'Preview: up to date.')
  await record(`Blank, a QR-bill added, in ${framework}`)

  // A language added at the report's level and chosen in the bar: the
  // switch drawn, its words missing as problems that name it, the Preview
  // refused for them, and the report's own printed again (0063).
  await user.click(within(editor()).getByRole('button', { name: words('properties.report') }))
  await user.type(within(editor()).getByRole('textbox', { name: words('field.addLanguage') }), 'fr-CH')
  await user.tab()
  const language = await within(editor()).findByRole('combobox', { name: words('language.label') })
  await user.selectOptions(language, 'fr-CH')
  await screen.findByText(/^Preview: not printed, \d+ problems?\.$/)
  await record(`Blank, a language added and shown, in ${framework}`)
  await user.selectOptions(language, 'en-GB')
  await printed('blank', 'preview', 'Preview: up to date.')
}

async function walk(user: User, opened: Workspace, record: (state: string) => Promise<void>, images: Held): Promise<void> {
  const framework = await walkStarters(user, record)
  await walkEdits(user, opened, record, images, framework)
}

/**
 * Every request the page makes by script -- `fetch`, `XMLHttpRequest`, a
 * WebSocket -- recorded, and refused as a browser refuses a blocked one, so
 * that nothing leaves the test.
 */
function requests(): string[] {
  const asked: string[] = []
  const ask = (url: string | URL): void => {
    asked.push(new URL(url, location.href).href)
  }
  vi.stubGlobal('fetch', (input: RequestInfo | URL) => {
    ask(typeof input === 'string' || input instanceof URL ? input : input.url)
    return Promise.reject(new TypeError('Failed to fetch'))
  })
  vi.spyOn(XMLHttpRequest.prototype, 'open').mockImplementation((_method: string, url: string | URL) => {
    ask(url)
    throw new DOMException('refused by the journey', 'NetworkError')
  })
  vi.stubGlobal(
    'WebSocket',
    class {
      constructor(url: string | URL) {
        ask(url)
        throw new DOMException('refused by the journey', 'SecurityError')
      }
    },
  )
  return asked
}

describe('the journey', () => {
  // Every state of the walk, audited where it stands, in both builders: one
  // state that broke the floor -- an unnamed control, two landmarks with one
  // name, content outside every landmark -- fails here with the state it is
  // in. Each preview on the way is a PDF the real pipeline printed for the
  // starter shown, and the download is those very bytes, with the Word
  // file of the same render beside it or the writer's reason for none
  // (0068). The starters and the edits after them are two tests, so each
  // stays inside the hang bound; a refusal the person caused is listed,
  // and its button takes them to what it names.
  const audited = async (state: string, findings: Record<string, string[]>): Promise<void> => {
    findings[state] = [...(await violations()).map((rule) => `${rule.id}: ${rule.nodes.join(' | ')}`), ...(await page()), ...unnamed()]
  }
  const held = (findings: Record<string, string[]>, states: number): void => {
    expect(Object.keys(findings)).toHaveLength(states)
    expect(findings).toEqual(Object.fromEntries(Object.keys(findings).map((state) => [state, []])))
  }

  test('every starter passes axe and names every control, and every preview is a PDF', async () => {
    const findings: Record<string, string[]> = {}
    const { user } = mount()
    await walkStarters(user, (state) => audited(state, findings))
    held(findings, studioStarters(starters).length * 4)
  })

  test('every refused edit and the blank report pass axe and name every control', async () => {
    const findings: Record<string, string[]> = {}
    const { workspace: opened, user, images: kept } = mount()
    await walkEdits(user, opened, (state) => audited(state, findings), kept)
    held(findings, 14)
  })

  // Nothing the Studio's scripts do asks another origin for anything: no
  // image, no telemetry, no renderer reaching out. A starter's photo is the
  // host's bytes by id and digest (0010), and the renderer denies every
  // address (0011); a page that fetched one anyway would be found here. In
  // jsdom the scripts ask nothing at all: the chunks and PDF.js's worker,
  // the page's own assets, are modules here, not requests. What the page's
  // stylesheets ask for -- the faces, the build's own files (0023) -- is
  // not a script's request, and jsdom does not load it: the browser gate
  // holds the built page to asking nothing of another origin.
  test('requests nothing from another origin by script', async () => {
    const asked = requests()
    const { workspace: opened, user, images: kept } = mount()
    await walk(user, opened, () => Promise.resolve(), kept)
    expect(asked.filter((url) => new URL(url).origin !== location.origin)).toEqual([])
  })
})

describe('a described change, in the Studio', () => {
  // A change's part holds a box, its turn, what it never changes, a review
  // whose rows are lists, toggles, a refusal describing one, and live
  // regions: a box left unnamed, a list named like another, or a part
  // drawn outside every landmark is one a screen reader cannot work
  // through. The turn waiting, the review held in each builder, and a step
  // refused in the second, for the step it stands on, each state audited
  // as the journey's are (0095). That the refusal describes its toggle is
  // the scenarios' `described` step's: axe files a description that leads
  // nowhere as incomplete, and nothing here reads one.
  test('carried by hand and held for review, a step refused, passes axe and names every control, in both builders', async () => {
    const served = new DOMParser().parseFromString(readFileSync(join(dirname(fileURLToPath(import.meta.url)), '..', 'index.html'), 'utf8'), 'text/html')
    document.documentElement.lang = served.documentElement.lang
    document.title = served.title
    const listed = studioStarters(starters)
    const kept = studioImages(images)
    workspace = createWorkspace(listed, { images: kept.store })
    const root = document.body.appendChild(document.createElement('div'))
    root.id = 'root'
    render(<Studio starters={listed} workspace={workspace} images={kept.resolve} />, { container: root })
    const user = userEvent.setup()
    const findings: Record<string, string[]> = {}
    const record = async (state: string): Promise<void> => {
      findings[state] = [...(await violations()).map((rule) => `${rule.id}: ${rule.nodes.join(' | ')}`), ...(await page()), ...unnamed()]
    }
    const invoice = workspace.open('invoice').editor
    const change = (): ChangeState => invoice.state().change as ChangeState

    // The invoice's editor drawn, its title in its field: the Preview it prints is the walk's to hold, not this test's.
    await user.selectOptions(screen.getByRole('combobox', { name: 'Starter' }), 'invoice')
    await waitFor(() =>
      expect(within(editor()).getByRole<HTMLInputElement>('textbox', { name: words('field.title') }).value).toBe(invoice.state().document.title),
    )
    const part = within(editor()).getByRole('group', { name: words('change.label') })
    await user.type(within(part).getByRole('textbox', { name: words('change.describe') }), 'Set the sender smaller.')
    await user.click(within(part).getByRole('button', { name: words('change.ask') }))
    const carried = await within(part).findByRole('region', { name: words('relay.title') })
    await record('Invoice, a described change’s turn waiting to be carried, in React')
    // A style declared, the sender given it, which stands on the first, and the account every payment code shares, which no described change may set.
    const steps = [
      { command: 'putStyle', args: ['small', { size: 9 }] },
      { command: 'updateComponent', args: ['sender', 'text', { style: 'small' }] },
      { command: 'setPaymentAccount', args: ['CH44 3199 9123 0008 8901 2'] },
    ]
    await user.type(
      within(carried).getByRole('textbox', { name: words('relay.answer') }),
      `Here it is:\n\n\`\`\`json\n${JSON.stringify({ steps })}\n\`\`\``.replace(/[{[]/g, (opening) => opening.repeat(2)),
    )
    await user.click(within(carried).getByRole('button', { name: words('relay.check') }))
    await waitFor(() => expect(change().review).not.toBeNull())
    const heading = change().review?.heading ?? ''
    await within(editor()).findByRole('region', { name: heading })
    expect(within(editor()).getByRole('list', { name: words('change.reachingLabel') })).toBeTruthy()
    await record('Invoice, a described change held for review, in React')
    await show(user, 'Angular')
    const review = await within(editor()).findByRole('region', { name: heading })
    await record('Invoice, a described change held for review, in Angular')
    const [, standing] = change().review?.rows ?? []
    await user.click(within(review).getByRole('button', { name: standing?.toggle ?? 'no row', pressed: false }))
    await waitFor(() => expect(change().review?.rows[1]?.refused).not.toBeNull())
    await record('Invoice, a step refused, the one it stands on left out, in Angular')

    expect(Object.keys(findings)).toHaveLength(4)
    expect(findings).toEqual(Object.fromEntries(Object.keys(findings).map((state) => [state, []])))
  })
})

describe('a problem’s Fix, in the Studio', () => {
  // A Fix is a second button in a problem's entry, named for the problem,
  // and asking takes the keyboard into the change's part: a Fix named like
  // the problem's own button, or a turn drawn outside every landmark, is
  // one a screen reader cannot tell apart or reach. The problem listed
  // with its Fix, and the fix's turn waiting, in each builder, audited as
  // the journey's states are (0097).
  test('listed beside its problem and asked through the turn, passes axe and names every control, in both builders', async () => {
    const served = new DOMParser().parseFromString(readFileSync(join(dirname(fileURLToPath(import.meta.url)), '..', 'index.html'), 'utf8'), 'text/html')
    document.documentElement.lang = served.documentElement.lang
    document.title = served.title
    const listed = studioStarters(starters)
    const kept = studioImages(images)
    workspace = createWorkspace(listed, { images: kept.store })
    const root = document.body.appendChild(document.createElement('div'))
    root.id = 'root'
    render(<Studio starters={listed} workspace={workspace} images={kept.resolve} />, { container: root })
    const user = userEvent.setup()
    const findings: Record<string, string[]> = {}
    const record = async (state: string): Promise<void> => {
      findings[state] = [...(await violations()).map((rule) => `${rule.id}: ${rule.nodes.join(' | ')}`), ...(await page()), ...unnamed()]
    }
    const invoice = workspace.open('invoice').editor
    await user.selectOptions(screen.getByRole('combobox', { name: 'Starter' }), 'invoice')
    await waitFor(() =>
      expect(within(editor()).getByRole<HTMLInputElement>('textbox', { name: words('field.title') }).value).toBe(invoice.state().document.title),
    )
    // The sender shown only where a parameter nobody declared is true: a problem a model may be asked to fix.
    act(() => void invoice.dispatch({ type: 'select', id: 'sender' }))
    act(() => void invoice.dispatch({ type: 'setProperty', key: '/visibleWhen', value: 'params.missing' }))
    const problem = invoice.state().diagnostics.find(({ fix }) => fix !== null)
    if (problem?.fix == null) throw new Error('the broken condition is offered no Fix')
    const fix = await within(editor()).findByRole('button', { name: problem.fix.label })
    await record('Invoice, a problem listed with its Fix, in React')
    await user.click(fix)
    await within(within(editor()).getByRole('group', { name: words('change.label') })).findByRole('region', { name: words('relay.title') })
    await record('Invoice, a fix’s turn waiting to be carried, in React')
    await show(user, 'Angular')
    await within(editor()).findByRole('region', { name: words('relay.title') })
    await record('Invoice, a fix’s turn waiting to be carried, in Angular')

    expect(Object.keys(findings)).toHaveLength(3)
    expect(findings).toEqual(Object.fromEntries(Object.keys(findings).map((state) => [state, []])))
  })
})

/**
 * What a model writes for the request `text` asks, as one pasted back from
 * a chat: every word written as its source behind "fr", its spaces at
 * either end kept, every expression as its own source, in a code block
 * after a sentence of the chat's (0087).
 */
function answerTo(text: string): string {
  // The request is the briefing, a blank line, and what the run asks, which is JSON and stands last.
  const asked = JSON.parse(text.slice(text.lastIndexOf('\n\n{') + 2)) as {
    readonly into: string
    readonly words: readonly { readonly key: string; readonly source: string }[]
    readonly expressions: readonly { readonly key: string; readonly source: string }[]
  }
  const french = (source: string): string => source.replace(/\S(?:[\s\S]*\S)?/, (core) => `fr ${core}`)
  const words = Object.fromEntries(asked.words.map(({ key, source }): [string, string] => [key, french(source)]))
  const expressions = Object.fromEntries(asked.expressions.map(({ key, source }): [string, string] => [key, source]))
  return `Here it is:\n\n\`\`\`json\n${JSON.stringify({ into: asked.into, words, expressions })}\n\`\`\``
}

describe('a model’s translation, in the Studio', () => {
  // A turn carried by hand and the review it brings are regions of their
  // own inside the part, with boxes, buttons and live regions: a box left
  // unnamed, a region named like another, or a part drawn outside every
  // landmark is one a screen reader cannot work through. The Studio's own
  // editors carry their turns through a relay (0087): the turn waiting,
  // the review held in each builder, and a row accepted in the second,
  // each state audited as the journey's are.
  test('carried by hand and held for review, passes axe and names every control, in both builders', async () => {
    const served = new DOMParser().parseFromString(readFileSync(join(dirname(fileURLToPath(import.meta.url)), '..', 'index.html'), 'utf8'), 'text/html')
    document.documentElement.lang = served.documentElement.lang
    document.title = served.title
    const listed = studioStarters(starters)
    const kept = studioImages(images)
    workspace = createWorkspace(listed, { images: kept.store })
    const root = document.body.appendChild(document.createElement('div'))
    root.id = 'root'
    render(<Studio starters={listed} workspace={workspace} images={kept.resolve} />, { container: root })
    const user = userEvent.setup()
    const findings: Record<string, string[]> = {}
    const record = async (state: string): Promise<void> => {
      findings[state] = [...(await violations()).map((rule) => `${rule.id}: ${rule.nodes.join(' | ')}`), ...(await page()), ...unnamed()]
    }
    const blank = workspace.open('blank').editor
    const translation = (): TranslationState => blank.state().translation as TranslationState

    // The blank report's editor drawn, its title in its field: the Preview it prints is the walk's to hold, not this test's.
    await user.selectOptions(screen.getByRole('combobox', { name: 'Starter' }), 'blank')
    await waitFor(() =>
      expect(within(editor()).getByRole<HTMLInputElement>('textbox', { name: words('field.title') }).value).toBe(blank.state().document.title),
    )
    await user.type(within(editor()).getByRole('textbox', { name: words('field.addLanguage') }), 'fr-CH')
    await user.tab()
    await user.selectOptions(await within(editor()).findByRole('combobox', { name: words('language.label') }), 'fr-CH')
    const part = within(editor()).getByRole('group', { name: words('translation.label') })
    await user.click(within(part).getByRole('button', { name: translation().ask?.label ?? 'no Ask' }))
    const carried = await within(editor()).findByRole('region', { name: words('relay.title') })
    await record('Blank, a turn waiting to be carried, in React')
    const request = within(carried).getByRole<HTMLTextAreaElement>('textbox', { name: words('relay.request') }).value
    await user.type(
      within(carried).getByRole('textbox', { name: words('relay.answer') }),
      answerTo(request).replace(/[{[]/g, (opening) => opening.repeat(2)),
    )
    await user.click(within(carried).getByRole('button', { name: words('relay.check') }))
    await waitFor(() => expect(translation().review).not.toBeNull())
    const heading = translation().review?.heading ?? ''
    await within(editor()).findByRole('region', { name: heading })
    await record('Blank, a model’s translation held for review, in React')
    await show(user, 'Angular')
    const review = await within(editor()).findByRole('region', { name: heading })
    await record('Blank, a model’s translation held for review, in Angular')
    const [row] = translation().review?.rows ?? []
    await user.click(within(review).getByRole('button', { name: row?.toggle ?? 'no row', pressed: false }))
    await within(review).findByRole('button', { name: row?.toggle ?? 'no row', pressed: true })
    await record('Blank, a row of it accepted, in Angular')

    expect(Object.keys(findings)).toHaveLength(4)
    expect(findings).toEqual(Object.fromEntries(Object.keys(findings).map((state) => [state, []])))
  })
})

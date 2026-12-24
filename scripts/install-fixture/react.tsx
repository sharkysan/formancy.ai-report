/*
 * The React builder from outside the workspace: installed from its tarball
 * in a project that holds only what a React host has -- the builder, the
 * packages it declares, React and React's types; no Node types and no other
 * @formancy package -- type-checked as a browser host's code (DOM types,
 * skipLibCheck OFF), and drawn under Node by React's server renderer. The
 * gate draws it twice: with React's development build, where React says
 * what it objects to, and with its production build, which is what a host's
 * bundler ships; and it does both again at the oldest React its peer range
 * admits.
 *
 * What a server render can show: that the packed code loads with the React
 * a host installs, draws an editor's state as the accessible structure
 * report-builder-core's README sets out (structure.ts), with every name from
 * the editor's catalogue, and subscribes to nothing while it draws. What it
 * cannot show is anything a browser does after the markup -- the
 * subscription itself, an effect, focus, a key, a pointer, and whether
 * unmounting lets the editor go. Those are the package suite's, in jsdom,
 * inside the workspace.
 */
import { version } from 'react'
import type { ReactElement } from 'react'
import { renderToString } from 'react-dom/server'
import { ReportBuilder, useEditorState } from '@formancy/report-builder-react'
import type { ReportBuilderProps } from '@formancy/report-builder-react'
import type { EditorState, ReportEditor } from '@formancy/report-builder-core'
import { elementsIn, readMarkup, spokenText } from './markup.js'
import type { MarkupElement } from './markup.js'
import { sentenceOnAPage } from './sentence.js'
import {
  editorToDraw,
  editorWithBill,
  editorWithEInvoice,
  editorWithHostView,
  editorWithImages,
  editorWithLanguages,
  HOST_VIEW,
  structureProblems,
} from './structure.js'
import { editorAskingChange, editorWithChange } from './structure-change.js'
import { editorAskingFix, editorWithFix } from './structure-fix.js'
import { editorAsking, editorWithReview } from './structure-translation.js'

/**
 * Which of React's builds runs: the gate sets NODE_ENV=production for the
 * one a host ships. Read from the global rather than typed as Node's,
 * because this is a browser host's code; a host's bundler replaces the same
 * expression.
 */
const build =
  (globalThis as { readonly process?: { readonly env?: Readonly<Record<string, string | undefined>> } }).process?.env?.['NODE_ENV'] === 'production'
    ? 'production'
    : 'development'

/**
 * `element` drawn to a string, failing on anything React says while drawing
 * it. The development build says what it objects to -- a list without keys,
 * an ARIA attribute that does not exist, a hook called out of order -- and
 * the production build should say nothing at all.
 */
function render(element: ReactElement): string {
  const said: string[] = []
  const { error, warn } = console
  console.error = console.warn = (...args: unknown[]): void => {
    said.push(args.map(String).join(' '))
  }
  let markup: string
  try {
    markup = renderToString(element)
  } finally {
    console.error = error
    console.warn = warn
  }
  if (said.length > 0) throw new Error(`React's ${build} build said this while drawing the builder:\n${said.join('\n')}`)
  return markup
}

const editor: ReportEditor = editorToDraw()
const state: EditorState = editor.state()
const listening = editor.listenerCount()

const props: ReportBuilderProps = { editor }
const page = readMarkup(render(<ReportBuilder {...props} />))

/** What could be wrong, collected, so one run names every difference rather than the first. */
const wrong: string[] = []
const expect = (holds: boolean, what: string): void => {
  if (!holds) wrong.push(what)
}

// The builder draws one element and no wrapper: the editor's own <section>.
const [root] = page.children
if (page.children.length !== 1 || root === undefined || typeof root === 'string' || root.tag !== 'section')
  throw new Error('the markup is not one editor root, a <section>')
wrong.push(...structureProblems(root, state))

// Drawing changed nothing, and subscribed to nothing. The server renderer
// runs no effect, so useSyncExternalStore never subscribes there and never
// unsubscribes: the count is not back to where it was, it never left. That
// still shows the builder subscribes in an effect and not while it draws,
// which would leave a listener behind on every server render, since nothing
// unmounts there. It does not show that unmounting unsubscribes.
expect(editor.state() === state, 'drawing the builder changed the editor state')
expect(
  editor.listenerCount() === listening,
  `the editor had ${String(listening)} listeners before the builder was drawn and ${String(editor.listenerCount())} after`,
)

// Drawn again with a host's view shown in the design view's place (0029):
// the region the builder lends it, holding what the host gave as
// `hostView`, and no design view.
const viewing = editorWithHostView()
const viewed = readMarkup(render(<ReportBuilder editor={viewing} hostView={<p>{HOST_VIEW.text}</p>} />))
const [viewRoot] = viewed.children
if (viewed.children.length !== 1 || viewRoot === undefined || typeof viewRoot === 'string')
  throw new Error('the markup with a host’s view is not one editor root')
wrong.push(...structureProblems(viewRoot, viewing.state()).map((problem) => `with a host's view: ${problem}`))
viewing.dispose()

// Drawn a third time over an editor with a host's store, and a report
// with two images (0033): Add image… and its input at the palette's end,
// and the report's images listed under its fields.
const imaging = editorWithImages()
const imaged = readMarkup(render(<ReportBuilder editor={imaging} />))
const [imagedRoot] = imaged.children
if (imaged.children.length !== 1 || imagedRoot === undefined || typeof imagedRoot === 'string') throw new Error('the markup with images is not one editor root')
wrong.push(...structureProblems(imagedRoot, imaging.state()).map((problem) => `with images: ${problem}`))
imaging.dispose()

// Drawn a fourth time with a QR-bill added and selected (0039): its row
// after the regions, its band selected, and its parties as groups.
const billing = editorWithBill()
const billed = readMarkup(render(<ReportBuilder editor={billing} />))
const [billedRoot] = billed.children
if (billed.children.length !== 1 || billedRoot === undefined || typeof billedRoot === 'string')
  throw new Error('the markup with a QR-bill is not one editor root')
wrong.push(...structureProblems(billedRoot, billing.state()).map((problem) => `with a QR-bill: ${problem}`))
billing.dispose()

// Drawn a fifth time with an e-invoice selected and a VAT category added
// (0044): its row after the bill's, and its groups with their buttons.
const invoicing = editorWithEInvoice()
const invoiced = readMarkup(render(<ReportBuilder editor={invoicing} />))
const [invoicedRoot] = invoiced.children
if (invoiced.children.length !== 1 || invoicedRoot === undefined || typeof invoicedRoot === 'string')
  throw new Error('the markup with an e-invoice is not one editor root')
wrong.push(...structureProblems(invoicedRoot, invoicing.state()).map((problem) => `with an e-invoice: ${problem}`))
invoicing.dispose()

// Drawn a sixth time written in a second language, that one shown (0063):
// the switch in the bar, the boxes marked missing and the field's note.
const translating = editorWithLanguages()
const translated = readMarkup(render(<ReportBuilder editor={translating} />))
const [translatedRoot] = translated.children
if (translated.children.length !== 1 || translatedRoot === undefined || typeof translatedRoot === 'string')
  throw new Error('the markup in two languages is not one editor root')
wrong.push(...structureProblems(translatedRoot, translating.state()).map((problem) => `in two languages: ${problem}`))
translating.dispose()

// Drawn a seventh time with a model's translation held for review (0086):
// the part above the properties, its live region, the review's region with
// a toggle a row, Apply, and the notes under it.
const reviewing = await editorWithReview()
const reviewed = readMarkup(render(<ReportBuilder editor={reviewing} />))
const [reviewedRoot] = reviewed.children
if (reviewed.children.length !== 1 || reviewedRoot === undefined || typeof reviewedRoot === 'string')
  throw new Error('the markup with a review held is not one editor root')
wrong.push(...structureProblems(reviewedRoot, reviewing.state()).map((problem) => `with a model's translation held for review: ${problem}`))
reviewing.dispose()

// Drawn an eighth time with a model asked and its run waiting (0086): Ask
// unavailable, Stop, and the part's live region saying so.
const asking = await editorAsking()
const asked = readMarkup(render(<ReportBuilder editor={asking} />))
const [askedRoot] = asked.children
if (asked.children.length !== 1 || askedRoot === undefined || typeof askedRoot === 'string')
  throw new Error('the markup with a model asked is not one editor root')
wrong.push(...structureProblems(askedRoot, asking.state()).map((problem) => `with a model asked: ${problem}`))
asking.dispose()

// Drawn a ninth time with a described change held for review and made
// stale (0095): the part above the translation's, what it never changes,
// the review's region with a toggle a row, a refused one described by why,
// Apply unavailable, Review again and the notes.
const changing = await editorWithChange()
const changed = readMarkup(render(<ReportBuilder editor={changing} />))
const [changedRoot] = changed.children
if (changed.children.length !== 1 || changedRoot === undefined || typeof changedRoot === 'string')
  throw new Error('the markup with a described change held is not one editor root')
wrong.push(...structureProblems(changedRoot, changing.state()).map((problem) => `with a described change held for review: ${problem}`))
changing.dispose()

// Drawn a tenth time with a described change asked and its turn waiting on
// a person (0095, 0087): Ask unavailable, Stop, and the turn inside the
// change's part.
const askingChange = await editorAskingChange()
const askedChange = readMarkup(render(<ReportBuilder editor={askingChange} />))
const [askedChangeRoot] = askedChange.children
if (askedChange.children.length !== 1 || askedChangeRoot === undefined || typeof askedChangeRoot === 'string')
  throw new Error('the markup with a described change asked is not one editor root')
wrong.push(...structureProblems(askedChangeRoot, askingChange.state()).map((problem) => `with a described change asked: ${problem}`))
askingChange.dispose()

// Drawn an eleventh time with a problem offered Fix beside one offered
// none (0097), and a twelfth with that Fix asked through a relay: every
// Fix unavailable, the problem's sentence in the change's box and the
// turn inside the change's part.
const fixing = editorWithFix()
const fixed = readMarkup(render(<ReportBuilder editor={fixing} />))
const [fixedRoot] = fixed.children
if (fixed.children.length !== 1 || fixedRoot === undefined || typeof fixedRoot === 'string')
  throw new Error('the markup with a problem offered Fix is not one editor root')
wrong.push(...structureProblems(fixedRoot, fixing.state()).map((problem) => `with a problem offered Fix: ${problem}`))
fixing.dispose()
const askingFix = await editorAskingFix()
const askedFix = readMarkup(render(<ReportBuilder editor={askingFix} />))
const [askedFixRoot] = askedFix.children
if (askedFix.children.length !== 1 || askedFixRoot === undefined || typeof askedFixRoot === 'string')
  throw new Error('the markup with a fix asked is not one editor root')
wrong.push(...structureProblems(askedFixRoot, askingFix.state()).map((problem) => `with a fix asked: ${problem}`))
askingFix.dispose()

// A host's own view of the state, through the hook the package exports.
function Title({ editor: shown }: { readonly editor: ReportEditor }): ReactElement {
  return <h1>{useEditorState(shown).document.title}</h1>
}
const title = elementsIn(readMarkup(render(<Title editor={editor} />)))
expect(title.length === 1 && spokenText(title[0] as MarkupElement) === state.document.title, 'useEditorState did not give a host the state')

// A text's words on a page of the host's own, through the field the package exports (0123): last, since it selects the text.
const words = elementsIn(readMarkup(render(sentenceOnAPage(editor)))).filter((element) => element.attributes.get('role') === 'textbox')
expect(words.length === 1 && words[0]?.attributes.get('aria-label') === 'Words on the page', 'Sentence did not draw one text box by its name')

// The host made the editor, so the host disposes of it; the builder never does.
editor.dispose()
if (wrong.length > 0) throw new Error(`the React builder, drawn on the server by React's ${build} build:\n- ${wrong.join('\n- ')}`)

console.log(
  `ok: React ${version}'s ${build} build drew the packed builder on the server, in Swiss German, as report-builder-core's README sets out: one region named by the catalogue, a toolbar that is one tab stop with a button per pane, a Hide in each side pane, a palette of ${String(state.palette.length)}, a tree with a group per region and a row per node, a design view of named pictures, a form named by its heading, the report's problems listed and counted, and the live region, and with a host's view the region it stands in instead of the design view, and with a host's store Add image… and its hidden input, and the report's images, each with its Remove, and in two languages the switch between them, the boxes marked missing and a field's note, and with a model's translation held for review the part above the properties, its live region, the review's region with a toggle a row named by both texts, Apply and the notes, and with a model asked its Stop, and with a described change held for review its part above the translation's, its live region, what it never changes, the review's region with a toggle a step, a refused one described by why, Apply, Review again and the notes, and with a change asked its Stop and its turn inside it, and with a problem offered Fix its Fix named for it, unavailable while the fix is asked; every data-report-part one REPORT_PARTS names; nothing said by React, nothing changed and no listener added (the server runs no effects, so it never subscribes); useEditorState gave a host the state, and Sentence the field of a text for a page of its own`,
)

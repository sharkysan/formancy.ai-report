/**
 * What the Studio has open: one report session per starter, and one editor
 * over each, both made the first time the starter is picked and kept while
 * the page lives.
 *
 * The session holds the document and its history (0008); the editor holds
 * one person's view of it -- selection, zoom, the pane a narrow screen
 * shows (0012), and the Preview, shown or not and where it stands (0029).
 * Whichever builder is shown, React's or Angular's, renders the same
 * editor, so switching frameworks keeps all of it, and a builder that is
 * unmounted leaves the editor to whoever made it: here. Every editor is
 * made with the one store the page keeps images in (0033), so an image
 * added in one starter's builder, in either framework, is one the
 * Preview's lookup answers for.
 *
 * And each with a model of its own: a relay, whose turn the visitor
 * carries to a chat of their own and back (0087). The Studio asks no other
 * site for anything (0023, 0051), so it calls no model; the relay is
 * report-ai's, asked by the editor's run as any host's model is, and the
 * answer pasted back is read by the same reader. A relay for each starter's
 * editor, so that a turn waiting on one starter never makes another's
 * busy, and a turn asked in React waits in Angular, since the editor
 * outlives the switch.
 *
 * And each with its starter's sample customers, read by report-runtime
 * from the data the Preview prints for them (0119): what stands under a
 * sentence is what the page beside it says. They are the corpus's, and
 * nobody's.
 *
 * The invoice, the payment reminder and the product data sheet open in
 * the language the Studio is in, where they have that language; the
 * invoice then bills the sample of that language, Lausanne or Basel, so
 * long as the slip still names a sample firm. A language switch keeps the
 * session: size, bold, colour, a picture, a space, an account and a place
 * stay, and a word stays in the language it was written in.
 */
import { createRelay } from '@formancy/report-ai'
import type { RequestKind } from '@formancy/report-ai'
import { createReportEditor } from '@formancy/report-builder-core'
import type { EditorLocale, ImageStore, RelayChat, ReportEditor, SampleCustomer } from '@formancy/report-builder-core'
import { openReportSession } from '@formancy/report-core'
import type { ReportSession } from '@formancy/report-core'
import { walkComponents } from '@formancy/report-spec'
import type { ReportDefinition } from '@formancy/report-spec'
import { MIDDLE, placeIn, PREVIEW_NAMES } from './layout.js'
import { readTexts, readValues } from '@formancy/report-runtime'
import type { ImageResolver } from '@formancy/report-runtime'
import { forCustomer } from './starters/codec.js'
import type { StudioStarter } from './starters/codec.js'
import { billedIn, printedLocale, withSampleCreditor } from './starters/editions.js'

/**
 * Where a visitor takes the model's turn: a chat of their own, in a new
 * tab, as formancy.ai's playground names it (formancy.ai 0160), the
 * owner's choice of 28 November 2026. The one place the Studio names a
 * service: neither builder names one, and without this the turn's link is
 * not drawn and the request is copied all the same. A link is navigation
 * the visitor chooses, not a request the page makes, and the address is
 * the chat's front door: no word of the request is ever put in it, where
 * it would sit in a history, a log and a referrer.
 */
export const STUDIO_CHAT: RelayChat = { name: 'Claude', href: 'https://claude.ai/new' }

export interface Opened {
  starter: StudioStarter
  readonly session: ReportSession
  readonly editor: ReportEditor
}

export interface Workspace {
  /** The starter's session and editor, made the first time it is opened. */
  open(id: string): Opened
  /** The language every editor speaks from now on, those open and those opened later (0114). */
  speak(locale: EditorLocale): void
  /** Disposes every editor it made, and stops following the window. */
  dispose(): void
}

export interface WorkspaceOptions {
  /** The language of the editors' own words until `speak` changes it; English when absent. */
  readonly locale?: EditorLocale
  /** The window's answer to `MIDDLE`, which says where the Preview has room; the window's own when absent. */
  readonly room?: MediaQueryList
  /** Where an image a person adds is kept: the page's (`images/image-store.ts`); none, and no Add image…, when absent. */
  readonly images?: ImageStore
  /** The page's lookup of an image's bytes, which the texts are read with, as the Preview prints with it (0119). */
  readonly assets?: ImageResolver
}

/** One opened starter, the original the page was given, and the sample customers the editor reads, refilled when the invoice changes language. */
interface Held {
  readonly opened: Opened
  readonly origin: StudioStarter
  readonly samples: SampleCustomer[]
  printed: string
}

/**
 * `report` as somebody reading the Studio in `locale` begins it: a page with
 * nothing on it is in their language (0136), its first words, its dates and
 * its amounts theirs. One in that language already keeps its region: English
 * alone would print British dates the American way.
 */
function begunIn(report: ReportDefinition, locale: EditorLocale): ReportDefinition {
  const inIt = new Intl.Locale(report.locale).language === new Intl.Locale(locale).language
  return inIt || walkComponents(report).length > 0 ? report : { ...report, locale }
}

export function createWorkspace(
  starters: readonly StudioStarter[],
  { locale: start = 'en', room = window.matchMedia(MIDDLE), images, assets }: WorkspaceOptions = {},
): Workspace {
  const held = new Map<string, Held>()
  let locale = start
  // Every editor is told, not only the one shown: a starter picked again
  // after the window crossed the width draws its Preview where there is
  // room for it now, from its first frame.
  const follow = (): void => {
    for (const { opened } of held.values()) opened.editor.dispatch({ type: 'placeHostView', place: placeIn(room) })
  }
  room.addEventListener('change', follow)

  /** The invoice billed as `printed` bills it, and any other starter as it is. */
  const billed = (one: Held, printed: string): void => {
    if (one.printed === printed && one.opened.starter.data === billedIn(one.origin, printed).data) return
    one.printed = printed
    one.opened.starter = billedIn(one.origin, printed)
    one.samples.splice(0, one.samples.length, ...customersOf(one, assets))
    one.opened.session.rewrite((report) => withSampleCreditor(report, one.origin, printed))
  }

  /** The starter's sample customers, each reading the data the Preview prints for them now. */
  const customersOf = (one: Held, lookup: ImageResolver | undefined): readonly SampleCustomer[] =>
    (one.opened.starter.customers ?? []).map((customer, index) => ({
      name: customer.name,
      read: (report, printed) => {
        const current = one.opened.starter.customers?.[index] ?? customer
        const { data, parameters } = forCustomer(one.opened.starter, current)
        const options = { parameters, locale: printed, creationDate: new Date().toISOString(), ...(lookup === undefined ? {} : { images: lookup }) }
        const read = readTexts(report, data, options)
        return read.ok ? { ...read, values: readValues(report, data, options) } : read
      },
    }))

  /** The page printed in the language the editor shows, where the report has it. */
  const printIn = (one: Held): void => {
    const printed = one.opened.editor.state().languages.edited
    if (one.printed !== printed) billed(one, printed)
  }

  return {
    open(id) {
      const known = held.get(id)
      if (known !== undefined) return known.opened
      const starter = starters.find((each) => each.id === id)
      if (starter === undefined) throw new RangeError(`the Studio has no starter '${id}'`)
      const opening = openReportSession(begunIn(starter.report, locale))
      if (!opening.ok)
        throw new Error(`the starter '${id}' is not a valid report: ${opening.errors.map((error) => `${error.path} ${error.message}`).join('; ')}`)
      const printed = printedLocale(opening.session.document(), locale)
      const billedStarter = billedIn(starter, printed)
      const samples: SampleCustomer[] = []
      // Each starter opens with its PDF in sight, where the window has room for it, and asks a relay of its own.
      const editor = createReportEditor(opening.session, {
        locale,
        hostView: { name: PREVIEW_NAMES, shown: true, place: placeIn(room) },
        ...(images === undefined ? {} : { images }),
        model: { relay: createRelay<RequestKind>(), chat: STUDIO_CHAT },
        samples,
      })
      const opened: Opened = { starter: billedStarter, session: opening.session, editor }
      const one: Held = { opened, origin: starter, samples, printed: opening.session.document().locale }
      samples.push(...customersOf(one, assets))
      if (editor.state().languages.edited !== printed) editor.dispatch({ type: 'setLanguage', locale: printed })
      billed(one, printed)
      editor.subscribe(() => printIn(one))
      held.set(id, one)
      return opened
    },
    speak(next) {
      locale = next
      for (const one of held.values()) {
        one.opened.editor.dispatch({ type: 'setEditorLocale', locale })
        const printed = printedLocale(one.opened.session.document(), next)
        if (one.opened.editor.state().languages.edited !== printed) one.opened.editor.dispatch({ type: 'setLanguage', locale: printed })
        billed(one, printed)
      }
    },
    dispose() {
      room.removeEventListener('change', follow)
      for (const { opened } of held.values()) opened.editor.dispose()
      held.clear()
    },
  }
}

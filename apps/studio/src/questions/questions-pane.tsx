/**
 * The page's parts beside the page, for somebody who adapts a template
 * twice a year (0133): each by its name, with what it says today, and
 * opened, the few things it asks. What a part is, what it asks and which
 * columns may go is report-builder-core's (0132); each field is the very
 * one the React builder draws, over the same editor, so an answer here is
 * the edit it is where the template is built, with its undo.
 *
 * Open is what is selected: a press on a part selects the first thing in
 * it, a press on the page opens the part that was pressed, and
 * the builder opens on it. So there is one selection, and one part open. What
 * was done and its undo stand at the list's foot, which never scrolls.
 */
import { useEffect, useId, useMemo, useRef, useState } from 'react'
import type { ReactElement } from 'react'
import { accountLine, editorText, firstPageTop, mayTakeOnEveryPage, pageParts, runningParts, windowQuestion } from '@formancy/report-builder-core'
import type { ChartRows, EditorState, OutlineNode, PagePart, ReportEditor, RunningRegion, Selection } from '@formancy/report-builder-core'
import { useEditorState } from '@formancy/report-builder-react'
import type { ImageResolver } from '@formancy/report-runtime'
import { walkComponents } from '@formancy/report-spec'
import type { ReportDefinition } from '@formancy/report-spec'
import type { ListedFont } from '../faces/listed.js'
import { namedParts } from '../starters/part-names.js'
import { useStudioText } from '../text/text.js'
import type { Opened } from '../workspace.js'
import type { KeptProps } from './account.js'
import { answerOf, saysOf, stillNew, stopsPrinting } from './answers.js'
import type { Print } from './answers.js'
import { Asked, Wrong } from './asked.js'
import { arrangingOf, movableOf } from './arranging.js'
import type { Arranging } from './arranging.js'
import { colourOffers } from './colours.js'
import type { Offer } from './colours.js'
import { anyWaits, waits } from './draft.js'
import { Elsewhere } from './elsewhere.js'
import { bringAsked } from './in-sight.js'
import { InsertChoice } from './insert-choice.js'
import { PartActs, toNew } from './part-acts.js'
import { RunningActs } from './running-acts.js'
import { RunningChoice } from './running-choice.js'
import { Payment } from './payment.js'
import { WholePage } from './whole-page.js'
import type { KeepFont } from './whole-page.js'
import { EnvelopeWindow } from './window.js'

/** What a part is called and what stands under it. A text nobody named is called by its words, which the page says better than the template, unless it is not on the page. */
function calledOf(part: PagePart, answer: string, notPrinted: string): readonly [name: string, says: string] {
  const byWords = !part.named && part.holds[0]?.kind === 'text' && answer !== '' && answer !== notPrinted
  return byWords ? [answer, ''] : [part.name, answer]
}

interface PartProps extends KeptProps {
  readonly arranging: Arranging
  /** The rows the page is printed with. */
  readonly rows: ChartRows | undefined
  readonly part: PagePart
  readonly editor: ReportEditor
  readonly state: EditorState
  readonly report: ReportDefinition
  readonly print: Print | null
  /** The colours a text is offered. */
  readonly offers: readonly Offer[]
  readonly openSettings: () => void
  readonly listed: readonly ListedFont[]
  readonly keepFont: KeepFont
  readonly now: () => ReportDefinition
  readonly trialOf: (report: ReportDefinition) => Promise<'printed' | 'missing-character' | 'unprinted'>
  readonly ownFace: () => Promise<Uint8Array | undefined>
  /** The head or the foot this part prints in; undefined where it prints once. */
  readonly running?: RunningRegion
  readonly onPaper: boolean
  readonly setOnPaper: (onPaper: boolean) => void
}

/** The payments `part` asks for: a part of the report's own level, or the codes in it. */
const paymentsOf = (part: PagePart): readonly Selection[] =>
  part.part !== undefined ? [{ part: part.part }] : part.holds.filter(({ kind }) => kind === 'epcQrCode').map(({ id }) => ({ id }))

/** What is asked first of a part: the account, where it holds a payment's code, and else the first thing in it. */
const firstOf = ({ holds }: PagePart): OutlineNode | undefined => holds.find(({ kind }) => kind === 'epcQrCode') ?? holds[0]

/** What an open part holds: the one thing in it, asked; or each of its texts, the one chosen opened under itself. */
function Body({
  part,
  editor,
  state,
  report,
  print,
  offers,
  openSettings,
  kept,
  keep,
  rows,
  listed,
  keepFont,
  now,
  trialOf,
  ownFace,
  onPaper,
  setOnPaper,
}: PartProps): ReactElement {
  const { t, locale } = useStudioText()
  const { selection, diagnostics } = state
  const chosen = selection !== null && 'id' in selection ? selection.id : null
  const [only, ...more] = part.holds
  if (only === undefined)
    return part.part === undefined ? (
      <Elsewhere says={t('questions.elsewhere')} openSettings={openSettings} />
    ) : (
      <Payment
        key={part.part}
        editor={editor}
        state={state}
        report={report}
        selection={{ part: part.part }}
        of={part.part}
        label={part.name}
        wrong={<Wrong of={diagnostics.filter(({ target }) => target !== null && 'part' in target && target.part === part.part)} />}
        openSettings={openSettings}
        kept={kept}
        keep={keep}
      />
    )
  if (more.length === 0 && only.id === chosen)
    return (
      <Asked
        editor={editor}
        state={state}
        report={report}
        node={only}
        stops={print?.stops.includes(only.id) === true}
        rows={rows}
        offers={offers}
        openSettings={openSettings}
        kept={kept}
        keep={keep}
        listed={listed}
        keepFont={keepFont}
        now={now}
        trialOf={trialOf}
        ownFace={ownFace}
        onPaper={onPaper}
        setOnPaper={setOnPaper}
      />
    )
  return (
    <>
      {part.holds.map((node) => {
        const says = saysOf(node, report, print, locale)
        const absent = says === t('questions.notPrinted')
        const called = node.kind === 'epcQrCode' ? t('payment.code') : says === '' || absent ? node.label : says
        return (
          <div key={node.key} className="line" data-chosen={node.id === chosen ? 'true' : undefined}>
            <button type="button" aria-expanded={node.id === chosen} onClick={() => editor.dispatch({ type: 'select', id: node.id })}>
              {called}
              {absent ? <small>{says}</small> : null}
            </button>
            {node.id === chosen ? (
              <Asked
                editor={editor}
                state={state}
                report={report}
                node={node}
                stops={print?.stops.includes(node.id) === true}
                rows={rows}
                offers={offers}
                called={called}
                others={part.holds.flatMap(({ id, kind }) => (kind === 'text' && id !== node.id ? [id] : []))}
                openSettings={openSettings}
                kept={kept}
                keep={keep}
                listed={listed}
                keepFont={keepFont}
                now={now}
                trialOf={trialOf}
                ownFace={ownFace}
                onPaper={onPaper}
                setOnPaper={setOnPaper}
              />
            ) : null}
          </div>
        )
      })}
    </>
  )
}

function Part(props: PartProps): ReactElement {
  const { part, editor, report, print, kept, arranging } = props
  const { t, locale } = useStudioText()
  const body = useId()
  const open = part.selected
  const { selection } = props.state
  const asked = open && selection !== null && 'id' in selection ? selection.id : open
  // Opened from the page, it may stand past the list's edge.
  useEffect(() => {
    if (asked !== false) bringAsked()
  }, [asked])
  const [name, says] = calledOf(part, answerOf(part, report, print, locale), t('questions.notPrinted'))
  const window = useMemo(() => windowQuestion(report, part), [report, part])
  // An address its window has no room for is refused by the row it stands in, which is in no list.
  const crowded = window !== null && window.row !== null && print?.stops.includes(window.row) === true
  const stops = crowded || part.holds.some((node) => print?.stops.includes(node.id) === true || stopsPrinting(node, report))
  const lacks = part.holds.some(({ id }) => print?.lacks.includes(id) === true)
  const movable = open && props.running === undefined ? movableOf(part, arranging, locale) : null
  const take = open && props.running === undefined && mayTakeOnEveryPage(report, part.holds[0]?.id ?? part.key)
  const row = arranging.rowOf(part.key)
  const where = [row === null ? null : t('row.with', { names: row }), window?.side == null ? null : t(`window.at.${window.side}`)].filter(
    (says) => says !== null,
  )
  const waiting = paymentsOf(part).some((selection) => waits(report, kept, selection, locale))
  const differs = part.holds.some((node) => node.kind === 'text' && accountLine(report, node.id)?.differs === true)
  const fresh = part.holds.some((node) => stillNew(node, report))
  const toggle = (): void => {
    const first = firstOf(part)
    if (open) editor.dispatch({ type: 'select', id: null })
    else if (part.part !== undefined) editor.dispatch({ type: 'select', part: part.part })
    else if (first !== undefined) editor.dispatch({ type: 'select', id: first.id })
  }
  return (
    <li className="part" data-open={open ? 'true' : undefined}>
      <h3>
        <button type="button" aria-expanded={open} aria-controls={open ? body : undefined} onClick={toggle}>
          <span className="part-name">{name}</span>
          {/* One under another in the list, they read as standing so on the page. */}
          {where.length === 0 ? null : <span className="part-row">{where.join(', ')}</span>}
          {/* Open, a part of several texts says each of them under this. */}
          {says === '' || (open && part.holds.length > 1) ? null : <span className="part-says">{says}</span>}
          {waiting ? (
            <span className="part-problem">{t('payment.waits')}</span>
          ) : part.problems === 0 && !stops && !lacks && !differs && !fresh ? null : (
            <span className="part-problem" data-new={fresh ? 'true' : undefined} data-severity={stops ? 'error' : part.severity}>
              {t(part.problems === 0 && !stops && !differs && !fresh ? 'questions.lacks' : 'questions.look')}
            </span>
          )}
        </button>
      </h3>
      {open ? (
        <div id={body} className="part-body">
          {/* Over its lines: under them, on a small screen, nobody saw that it is asked. */}
          {window === null ? null : (
            <EnvelopeWindow editor={editor} part={part} asked={window} crowded={crowded} labelled={report.eInvoice?.kind === 'facturX'} />
          )}
          <Body {...props} />
          {props.running === undefined ? null : <RunningActs editor={editor} state={props.state} report={report} part={part} region={props.running} />}
          {movable === null ? null : <PartActs arranging={arranging} part={movable} />}
          {take ? (
            <div className="part-acts">
              <button type="button" className="tool" onClick={() => editor.dispatch({ type: 'takeOnEveryPage', key: part.holds[0]?.id ?? part.key })}>
                {t('running.take')}
              </button>
            </div>
          ) : null}
        </div>
      ) : null}
    </li>
  )
}

/** Read by the renderer, which the page loads with its first print. */
const ownFace = async (): Promise<Uint8Array | undefined> => (await import('../preview/pipeline.js')).ownFace()

export function QuestionsPane({
  opened,
  images,
  keepFont,
  keepOwn,
  yours,
  cuts,
  print,
  openSettings,
  seePage,
  kept,
  keep,
  onPaper,
  setOnPaper,
}: {
  readonly opened: Opened
  /** The files the page keeps: the mark's colours are offered to its texts. */
  readonly images: ImageResolver
  /** Keeps a font the page is to be written in, for its prints. */
  readonly keepFont: KeepFont
  readonly keepOwn?: ((digest: string, bytes: Uint8Array, missing: { readonly bold: boolean; readonly italic: boolean }) => void) | undefined
  readonly yours?: ((digest: string) => boolean) | undefined
  readonly cuts?: ((digest: string) => { readonly bold: boolean; readonly italic: boolean } | undefined) | undefined
  /** What came of the latest print; null before the first. */
  readonly print: Print | null
  readonly openSettings: () => void
  /** Brings the page into sight, where it stands under the questions. */
  readonly seePage: () => void
  /** Whether the logo is already on the letter paper (0155). */
  readonly onPaper: boolean
  readonly setOnPaper: (onPaper: boolean) => void
} & KeptProps): ReactElement {
  const { t, locale } = useStudioText()
  const { editor, session } = opened
  const state = useEditorState(editor)
  const heading = useId()
  const everyPage = useId()
  const page1 = useId()
  const report = session.document()
  const listedParts = pageParts(state)
  const page = namedParts(opened.starter.id, listedParts.page, locale)
  const above = namedParts(opened.starter.id, runningParts(state, 'pageHeader'), locale)
  const below = namedParts(opened.starter.id, runningParts(state, 'pageFooter'), locale)
  const top = firstPageTop(report)
  const [adding, setAdding] = useState<'pageHeader' | 'pageFooter' | null>(null)
  const { detail: rows } = opened.starter.data
  const arranging = useMemo(() => arrangingOf(editor, state, report, locale, rows, opened.starter.id), [editor, state, report, locale, rows, opened.starter.id])
  const offers = useMemo(() => colourOffers(report, images), [report, images])
  const [listed, setListed] = useState<readonly ListedFont[]>([])
  const trialOf = async (written: ReportDefinition): Promise<'printed' | 'missing-character' | 'unprinted'> =>
    (await import('../preview/pipeline.js')).pagePrints(written, opened.starter, images)
  const list = (parts: readonly PagePart[], running?: RunningRegion): ReactElement[] =>
    parts.map((part) => (
      <Part
        key={part.key}
        part={part}
        editor={editor}
        state={state}
        report={report}
        print={said}
        openSettings={openSettings}
        kept={kept}
        keep={keep}
        arranging={arranging}
        rows={rows}
        offers={offers}
        listed={listed}
        keepFont={keepFont}
        now={() => session.document()}
        trialOf={trialOf}
        ownFace={ownFace}
        {...(running === undefined ? {} : { running })}
        onPaper={onPaper}
        setOnPaper={setOnPaper}
      />
    ))
  const words = useMemo(() => editorText(locale), [locale])
  const { canUndo, canRedo, undoLabel, redoLabel } = state.history
  const open = [...page, ...above, ...below].find(({ selected }) => selected)
  /** The page as a whole asked about, which is no part: whatever is selected closes it. */
  const [whole, setWhole] = useState(false)
  if (whole && state.selection !== null) setWhole(false)
  // What a part says is what was printed: of one that is on no print yet, nothing is known.
  const ids = useMemo(() => new Set(walkComponents(report).map(({ component }) => component.id)), [report])
  const [known, setKnown] = useState<{ readonly print: Print | null; readonly ids: ReadonlySet<string> }>({ print, ids })
  if (known.print !== print) setKnown({ print, ids })
  const said = useMemo(() => (print === null ? null : { ...print, known: known.ids }), [print, known])
  /** What was done last, by the part it was done to; a table's, a picture's and a payment's in the editor's words, which say what of it. */
  const [done, setDone] = useState<string | null>(null)
  const last = useRef(state.revision)
  // Said in the language it was done in, it stood in that one under the list of another.
  const [saidIn, setSaidIn] = useState(locale)
  if (saidIn !== locale) {
    setSaidIn(locale)
    setDone(null)
  }
  const back = useRef(false)
  /** How many pages there were before what was done last: that there are more now is seen by nobody who looks at the first. */
  const [before, setBefore] = useState<number | null>(null)
  const pages = print?.pages ?? 0
  const printed = useRef(pages)
  useEffect(() => {
    printed.current = pages
  }, [pages])
  useEffect(() => {
    if (last.current === state.revision) return
    last.current = state.revision
    setBefore(printed.current)
    setDone(
      back.current
        ? t('questions.undone')
        : open === undefined ||
            ['table', 'image'].includes(open.holds[0]?.kind ?? '') ||
            paymentsOf(open).length > 0 ||
            // What was done to the part as a whole is said as what it was; its words, by its name.
            !state.properties.fields.some(({ label }) => state.status.text === words('status.changed', { field: label }))
          ? state.status.text
          : t('questions.changed', { name: open.name }),
    )
    back.current = false
  }, [state.revision, state.status.text, state.properties.fields, open, t, words])
  // What was typed and not taken is said last, and never beside the words that an account was: they would be of the one before.
  // A payment's word that was refused is not on the page either; in a text, a field may be marked for what is still to be written.
  const refused = open !== undefined && paymentsOf(open).length > 0 && state.properties.fields.some(({ error }) => error !== undefined)
  const waiting = anyWaits(report, kept, locale)
  const taken = waiting && done === words('status.accountTaken') ? null : done
  const did = (what: 'history.whiteSet' | 'history.font' | 'history.pageFace' | 'history.pageText'): boolean => undoLabel?.includes(words(what)) === true
  /** Whether text was made another size, or is of another width: what gives the room back is that, and no space. */
  const larger = did('history.font') || did('history.pageFace') || did('history.pageText')
  const foot = refused
    ? t('questions.notTaken')
    : waiting
      ? [taken, t('payment.waitsAtFoot')].filter((says) => says !== null).join(' ')
      : [
          done ?? t('questions.kept'),
          before === null || pages === 0 || pages === before ? null : t(pages === 1 ? 'questions.onePage' : 'questions.pages', { pages }),
          // Whoever makes the spaces smaller for the payment part to come back is told how far they are.
          before !== null && pages > 1 && pages === before && report.paymentPart !== undefined && (did('history.whiteSet') || larger)
            ? t('questions.stillPages', { pages })
            : null,
          // It went to the next page without a word, and the sentence over it says that it is under it.
          before === null || pages < 2 || pages <= before || report.paymentPart === undefined
            ? null
            : t(larger ? 'questions.billMovedFont' : 'questions.billMoved'),
        ]
          .filter((says) => says !== null)
          .join(' ')
  const undo = (): void => {
    back.current = canUndo
    editor.dispatch({ type: 'undo' })
  }
  return (
    <section
      className="questions"
      aria-labelledby={heading}
      onKeyDownCapture={(event) => {
        // Words are taken a moment after the last key: Escape within it takes them, and does not lose them.
        const { target } = event
        if (event.key !== 'Escape' || !(target instanceof HTMLElement) || !target.matches('.asked [role="textbox"]')) return
        target.blur()
      }}
      onKeyDown={(event) => {
        // What was opened by a press is closed by Escape, from anything in it that does not close first.
        if (event.key !== 'Escape' || event.defaultPrevented || open === undefined) return
        editor.dispatch({ type: 'select', id: null })
        const at = event.currentTarget.querySelector<HTMLElement>('.part[data-open="true"] h3 > button')
        at?.focus()
      }}
    >
      <div
        className="questions-list"
        // The menu of values opens under its button, which may be the last thing in sight.
        onFocus={({ target }) => target.closest('[data-report-part="sentence-menu"]')?.scrollIntoView?.({ block: 'nearest' })}
      >
        <header className="questions-head">
          <h2 id={heading}>{t('questions.heading')}</h2>
          {/* On a phone the page is under the list, and what is done to it is done here. */}
          <p className="how-page">{t(page.length === 0 ? 'questions.empty' : 'questions.howPage')}</p>
          <p className="how-list">{t(page.length === 0 ? 'questions.empty' : 'questions.how')}</p>
        </header>
        {page.length > 0 ? (
          <ul className="parts">
            <WholePage
              editor={editor}
              report={report}
              now={() => session.document()}
              open={whole}
              toggle={() => {
                if (!whole) editor.dispatch({ type: 'select', id: null })
                setWhole(!whole)
              }}
              keepFont={keepFont}
              keepOwn={keepOwn}
              yours={yours}
              cuts={cuts}
              listed={listed}
              added={(font) => setListed((now) => (now.some(({ digest }) => digest === font.digest) ? now : [...now, font]))}
              needsOf={async (written) => (await import('../preview/pipeline.js')).columnsNeeded(written, opened.starter, images)}
              trialOf={trialOf}
              ownFace={ownFace}
            />
            {list(page)}
          </ul>
        ) : (
          <div className="parts-none">
            <InsertChoice arranging={arranging} place={0} open close={() => undefined} inserted={() => toNew()} />
          </div>
        )}
        <div className="running-block">
          <h3 id={everyPage} className="parts-title">
            {t('questions.everyPage')}
          </h3>
          <div role="group" aria-labelledby={page1} className="running-page1">
            <h4 id={page1} className="parts-title">
              {t('running.page1')}
            </h4>
            {(
              [
                ['same', 'running.same'],
                ['own', 'running.own'],
                ['none', 'running.none'],
              ] as const
            ).map(([choice, word]) => (
              <button
                key={choice}
                type="button"
                className="tool"
                aria-pressed={top === choice}
                onClick={() => editor.dispatch({ type: 'setFirstPageTop', choice })}
              >
                {t(word)}
              </button>
            ))}
          </div>
          <h4 className="parts-title">{t('running.above')}</h4>
          {above.length === 0 ? <p className="running-empty">{t('running.nothingAbove')}</p> : <ul className="parts">{list(above, 'pageHeader')}</ul>}
          <p className="running-add">
            <button
              type="button"
              className="tool"
              aria-expanded={adding === 'pageHeader'}
              onClick={() => setAdding(adding === 'pageHeader' ? null : 'pageHeader')}
            >
              {t('running.addAbove')}
            </button>
          </p>
          {adding !== 'pageHeader' ? null : (
            <RunningChoice
              editor={editor}
              state={state}
              report={report}
              region="pageHeader"
              place={above.length}
              close={() => setAdding(null)}
              inserted={() => {
                setAdding(null)
                toNew()
              }}
            />
          )}
          <h4 className="parts-title">{t('running.below')}</h4>
          {below.length === 0 ? <p className="running-empty">{t('running.nothingBelow')}</p> : <ul className="parts">{list(below, 'pageFooter')}</ul>}
          {report.paymentPart === undefined ? null : <p className="running-empty">{t('running.slip')}</p>}
          <p className="running-add">
            <button
              type="button"
              className="tool"
              aria-expanded={adding === 'pageFooter'}
              onClick={() => setAdding(adding === 'pageFooter' ? null : 'pageFooter')}
            >
              {t('running.addBelow')}
            </button>
          </p>
          {adding !== 'pageFooter' ? null : (
            <RunningChoice
              editor={editor}
              state={state}
              report={report}
              region="pageFooter"
              place={below.length}
              close={() => setAdding(null)}
              inserted={() => {
                setAdding(null)
                toNew()
              }}
            />
          )}
        </div>
      </div>
      <footer className="questions-foot">
        <p role="status">{foot}</p>
        <button type="button" className="tool see-page" onClick={seePage}>
          {t('questions.see')}
        </button>
        <button type="button" className="tool" aria-disabled={canUndo ? undefined : true} title={undoLabel ?? undefined} onClick={() => undo()}>
          {t('questions.undo')}
        </button>
        <button
          type="button"
          className="tool"
          aria-disabled={canRedo ? undefined : true}
          title={redoLabel ?? undefined}
          onClick={() => editor.dispatch({ type: 'redo' })}
        >
          {t('questions.redo')}
        </button>
      </footer>
    </section>
  )
}

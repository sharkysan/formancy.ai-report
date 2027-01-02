/**
 * The Preview pane: the session's current document resolved against the
 * starter's data and printed, as a host would (0010, 0011), and shown on
 * white paper; or, where it was not printed, why -- each problem linked to
 * the component it is about, which selecting puts the builder on.
 *
 * Preview runs the runtime's preview mode, which prints what the data lacks
 * as nothing and says so; Final runs a final render, which refuses it.
 * Beside the PDF of either, the viewer offers the Word file the same
 * render wrote, or says why the writer wrote none (0068).
 *
 * While the editor holds a change a person described for review, with a
 * row accepted, it prints the report those rows leave, said as not
 * applied, and offers the report as it is beside it, one arrow away
 * (0095): the choice is the person's while there is one to make, and a
 * change offered again, once no row was accepted, prints first. A review
 * held while the person edited the report is of the report the model
 * answered, and the status says what it lacks.
 *
 * What the status and the list of what printing found say is of the
 * render on the paper: the one whose PDF the viewer has opened, which its
 * pages and every download hold, and not a newer one delivered while
 * PDF.js opens it -- a change's pages are never called the report as it
 * is, nor a final render's a preview. A render of a change is said as not
 * applied only while its review is held.
 *
 * A click on the paper selects in the builder what printed there, found in
 * the outline the editor shows now, and the paper outlines what the builder
 * has selected (0102): a component a held change adds is in no outline, and
 * a click on it selects nothing.
 *
 * It stands beside the builder, a region and a panel of its own, or in the
 * builder's middle, in the design view's place (0029): there the builder's
 * region is already named Preview, so the pane is not a second one, and it
 * fills the box the builder lends it.
 */
import { useEffect, useId, useMemo, useState } from 'react'
import type { ReactElement } from 'react'
import { differingLine } from '@formancy/report-builder-core'
import type { EditorLocale, HostViewPlace } from '@formancy/report-builder-core'
import type { BoxSubject } from '@formancy/report-render-pdf/browser'
import { useEditorState } from '@formancy/report-builder-react'
import type { DataMode, ImageResolver } from '@formancy/report-runtime'
import { Segmented } from '../segmented.js'
import { forCustomer } from '../starters/codec.js'
import { counted, useStudioText } from '../text/text.js'
import type { StudioText } from '../text/text.js'
import type { Opened } from '../workspace.js'
import type { Print } from '../questions/answers.js'
import { bringAsked } from '../questions/in-sight.js'
import { anyWaits, lineSays, NOTHING_KEPT } from '../questions/draft.js'
import type { Kept } from '../questions/draft.js'
import { arrangingOf } from '../questions/arranging.js'
import { forLetterPaper, letterheadBox, letterheadIds } from './letter-paper.js'
import { PdfView } from './pdf-view.js'
import { renderProblem, runtimeProblems, targetOf } from './problems.js'
import type { PreviewProblem, ProblemTarget } from './problems.js'
import { usePreview } from './use-preview.js'
import type { Shown } from './use-preview.js'
import type { PaperWriter } from './use-paper-writing.js'
import { printsFor, sentenceIn } from './writable.js'

/** The render shown, by its mode and whether it is of a change held for review: what the lists of what printing found are named for. */
const renderOf = (shown: Pick<Shown, 'mode' | 'changed'>) => (shown.changed ? (`${shown.mode}Changed` as const) : shown.mode)

/**
 * What the status line says of the render shown. `newer`: one on its way,
 * or one that failed and left this on the paper, and either way this is not
 * the report as it stands. `review`: the change held for review, if one is,
 * which a render of it is not applied by, and which, `stale`, is of a
 * report the person has edited since, which a render of it lacks. Which
 * package refused is the list's to say, by its code (0110).
 */
function said(
  shown: Shown | null,
  newer: 'rendering' | 'failed' | null,
  problems: number,
  review: { readonly stale: boolean } | null,
  { t, locale }: { readonly t: StudioText; readonly locale: EditorLocale },
): string {
  if (shown === null) return t(newer === 'rendering' ? 'status.first' : 'status.none')
  // A change that was applied leaves its render on the paper until the next: it is not called unapplied.
  const render = t(shown.changed && review === null ? `render.${shown.mode}Leaving` : `render.${renderOf(shown)}`)
  const ended =
    shown.outcome.kind !== 'printed'
      ? counted(locale, 'status.refused', problems)
      : problems === 0
        ? t('status.upToDate')
        : counted(locale, 'status.warnings', problems)
  const stands = newer === null ? ended : t(newer === 'failed' ? 'status.failed' : 'status.rendering')
  const says = t('status.says', { render, stands })
  return shown.changed && review?.stale === true ? `${says} ${t('status.lacks')}` : says
}

/**
 * What printing found, a list that scrolls inside the Preview: one tab stop,
 * so that a keyboard reaches and scrolls it where it holds no button -- an
 * e-invoice's preview lists its one warning and nothing to select (0044).
 */
function Problems({ problems, label, select }: { problems: readonly PreviewProblem[]; label: string; select: (target: ProblemTarget) => void }): ReactElement {
  const { t } = useStudioText()
  return (
    <ul className="problems" aria-label={label} tabIndex={0}>
      {problems.map((problem) => (
        <li key={problem.key} data-severity={problem.severity}>
          <code>{problem.code}</code> <span>{problem.message}</span>
          {problem.target === null ? null : (
            <button type="button" className="quiet" onClick={() => select(problem.target as ProblemTarget)}>
              {t('problem.select', { name: problem.target.label })}
            </button>
          )}
        </li>
      ))}
    </ul>
  )
}

export function PreviewPane({
  id,
  place,
  opened,
  images,
  select,
  onPrint,
  quiet = false,
  kept = NOTHING_KEPT,
  alreadyOnPaper = false,
  letterPaper = false,
}: {
  id: string
  place: HostViewPlace
  opened: Opened
  images: ImageResolver
  select: (target: ProblemTarget) => void
  /** Told what came of each print: what each text says on the paper, and what is in the way of printing it (0133). */
  onPrint?: ((print: Print) => void) | undefined
  /** Beside the questions (0133): a preview alone, and the few tools somebody needs who adapts a page. */
  quiet?: boolean
  /** What was typed beside it and is not on it yet (0135). */
  kept?: Kept
  /** Whether the logo is already on the letter paper (0155). */
  alreadyOnPaper?: boolean
  /** Beside the parts: the two PDFs, and the mark when `alreadyOnPaper`. */
  letterPaper?: boolean
}): ReactElement {
  const words = useStudioText()
  const { t, locale } = words
  const [mode, setMode] = useState<DataMode>('preview')
  const [asIs, setAsIs] = useState(false)
  // Whose page is printed, by their place among the starter's sample customers (0119).
  const [customer, setCustomer] = useState(0)
  const { starter } = opened
  const printing = useMemo(() => forCustomer(starter, starter.customers?.[customer]), [starter, customer])
  const state = useEditorState(opened.editor)
  const { outline, change, selection, properties, languages } = state
  const review = change?.review ?? null
  const after = review?.after ?? null
  // A change offered again, once no row was accepted, shows first, whatever the person chose before it went.
  const [offered, setOffered] = useState(after !== null)
  if (offered !== (after !== null)) {
    setOffered(after !== null)
    if (after !== null) setAsIs(false)
  }
  const { shown, rendering, fault } = usePreview(opened, printing, images, mode, after, asIs)
  const printedMail = shown?.outcome.kind === 'printed' ? shown : null
  const mailPrint = printedMail?.outcome.kind === 'printed' ? printedMail.outcome : null
  const [letterPdf, setLetterPdf] = useState<Uint8Array | undefined>()
  const [lettering, setLettering] = useState(false)
  useEffect(() => {
    if (!letterPaper || printedMail === null || mailPrint === null) {
      setLetterPdf(undefined)
      setLettering(false)
      return
    }
    if (!alreadyOnPaper) {
      setLetterPdf(mailPrint.pdf)
      setLettering(false)
      return
    }
    const abort = new AbortController()
    setLettering(true)
    void import('./pipeline.js').then(async ({ preview: print }) => {
      const report = forLetterPaper(printedMail.report, mailPrint.boxes)
      const outcome = await print(
        {
          report,
          starter: printing,
          mode,
          images,
          creationDate: new Date().toISOString(),
          locale: languages.edited,
        },
        abort.signal,
      )
      if (abort.signal.aborted) return
      setLetterPdf(outcome.kind === 'printed' ? outcome.pdf : mailPrint.pdf)
      setLettering(false)
    })
    return () => abort.abort()
  }, [letterPaper, alreadyOnPaper, printedMail, mailPrint, printing, mode, images, languages.edited])
  const marked =
    letterPaper && alreadyOnPaper && printedMail !== null && mailPrint !== null ? letterheadBox(mailPrint.boxes, letterheadIds(printedMail.report)) : null
  // The printed render whose PDF the viewer holds, as it says once PDF.js has opened it; none while no PDF is drawn.
  const [onPaper, setOnPaper] = useState<Shown | null>(null)
  const printed = shown?.outcome.kind === 'printed' ? shown : null
  if (printed === null && onPaper !== null) setOnPaper(null)
  const described = printed === null ? shown : (onPaper ?? printed)
  const heading = useId()
  const reports = useId()
  const finalSays = useId()

  const outcome = described?.outcome
  const problems =
    outcome === undefined
      ? []
      : outcome.kind === 'printed'
        ? runtimeProblems(outcome.warnings, 'warning', outline)
        : outcome.kind === 'refused'
          ? runtimeProblems(outcome.errors, 'error', outline)
          : [renderProblem(outcome.refusal, outline)]

  // Beside the questions a page that cannot be printed as it is leaves the last that could on the paper: whoever wrote one
  // letter too many sees where they were, and not an empty desk.
  const [last, setLast] = useState<Shown | null>(null)
  if (printed !== null && last !== printed) setLast(printed)
  const paper = printed ?? (quiet ? last : null)
  const stopped = quiet && outcome !== undefined && outcome.kind !== 'printed'
  const held = opened.session.document()
  const { detail: rows } = opened.starter.data
  const arranging = useMemo(
    () => (quiet ? arrangingOf(opened.editor, state, held, locale, rows, opened.starter.id) : undefined),
    [quiet, opened.editor, state, held, locale, rows, opened.starter.id],
  )
  const differs = quiet ? differingLine(opened.session.document()) : null
  const read = paper?.outcome.kind === 'printed' ? paper.outcome.words : null
  const pages = paper?.outcome.kind === 'printed' ? paper.outcome.boxes.reduce((most, { page }) => Math.max(most, page), 1) : 0
  const targets = problems.flatMap(({ target }) => (target === null ? [] : [target.id])).join(' ')
  useEffect(() => {
    const found = targets === '' ? [] : targets.split(' ')
    onPrint?.({ words: read, stops: stopped ? found : [], lacks: stopped ? [] : found, pages })
  }, [onPrint, read, targets, stopped, pages])

  /** What a click on the paper printed, selected in the builder where its outline has it; the keyboard stays on the paper. */
  const pick = (subject: BoxSubject): void => {
    if ('part' in subject) {
      opened.editor.dispatch({ type: 'select', part: subject.part })
      return
    }
    const target = targetOf(outline, subject.component, subject.column)
    // Whoever adapts a page takes a table for one thing (0136): of one column marked, "Remove" took all of it.
    if (target === null) return
    const before = JSON.stringify(opened.editor.state().selection)
    opened.editor.dispatch(quiet || target.column === undefined ? { type: 'select', id: target.id } : { type: 'select', id: target.id, column: target.column })
    // Asked about already, it is shown again: a second tap on a phone's page did nothing anybody saw.
    if (quiet && before === JSON.stringify(opened.editor.state().selection)) bringAsked()
  }

  /** What the paper is lent for the words of the text selected to be written on it (0123). */
  const component = selection !== null && 'id' in selection && selection.column === undefined ? selection.id : null
  const field = sentenceIn(properties.fields)
  const writer: PaperWriter = {
    component,
    name: properties.heading,
    field,
    why:
      component === null
        ? selection === null
          ? 'nothing'
          : 'noText'
        : printed?.changed === true
          ? 'change'
          : field !== undefined
            ? undefined
            : opened.session.document().locale === languages.edited
              ? 'noText'
              : 'language',
    prints: (id) =>
      printsFor(
        id,
        { report: opened.session.document(), starter: printing, images, locale: languages.edited },
        printed?.outcome.kind === 'printed' ? printed.outcome.words.get(id) : undefined,
      ),
    commit: (value) => opened.editor.dispatch({ type: 'setProperty', key: '/content', value }).ok,
  }

  // In the middle, the builder's region is the Preview's: one of the same name inside it would be said twice.
  const Pane = place === 'beside' ? 'section' : 'div'
  return (
    <Pane
      id={id}
      className="studio-preview"
      data-place={place}
      data-quiet={quiet ? 'true' : undefined}
      aria-labelledby={place === 'beside' ? heading : undefined}
    >
      <header className="preview-head">
        <h2 id={heading}>{t('preview')}</h2>
        {quiet ? null : (
          <>
            <label className="check" title={t('final.says')}>
              <input
                type="checkbox"
                aria-describedby={finalSays}
                checked={mode === 'final'}
                onChange={(event) => setMode(event.target.checked ? 'final' : 'preview')}
              />
              {t('final')}
            </label>
            <span id={finalSays} hidden>
              {t('final.says')}
            </span>
          </>
        )}
        {(starter.customers ?? []).length < 2 ? null : (
          <label className="customer">
            {t('customer')}
            <select value={customer} onChange={(event) => setCustomer(Number(event.target.value))}>
              {(starter.customers ?? []).map(({ name }, at) => (
                <option key={name} value={at}>
                  {name}
                </option>
              ))}
            </select>
          </label>
        )}
        {after === null ? null : (
          <Segmented
            legend={t('report.label')}
            name={reports}
            className="report-shown"
            options={[
              // The report as it is first, as before comes before after.
              { value: 'as-it-is', label: t('report.asItIs') },
              { value: 'changed', label: t('report.changed') },
            ]}
            value={asIs ? 'as-it-is' : 'changed'}
            onChange={(report) => setAsIs(report === 'as-it-is')}
          />
        )}
        <p
          role="status"
          className="preview-status"
          data-outcome={outcome?.kind ?? 'none'}
          data-calm={
            stopped || (quiet && fault === null && paper !== null) || (outcome?.kind === 'printed' && !rendering && described === shown && fault === null)
              ? 'true'
              : undefined
          }
        >
          {said(described, rendering || described !== shown ? 'rendering' : fault === null ? null : 'failed', problems.length, review, words)}
        </p>
      </header>
      {fault === null ? null : (
        <p role="alert" className="problem-box">
          {t('preview.failed', { reason: fault })}
        </p>
      )}
      {stopped ? (
        <p role="alert" className="print-note">
          {t(paper === null ? 'questions.stopped' : 'questions.stoppedLast')}
        </p>
      ) : quiet && anyWaits(opened.session.document(), kept, locale) ? (
        <p className="print-note">{t('payment.waitsOnPage')}</p>
      ) : differs !== null ? (
        <p className="print-note">{`${t(lineSays(differs))} ${t('payment.scanned')}`}</p>
      ) : quiet && opened.session.document().eInvoice !== undefined ? (
        <p className="print-note" data-calm="true">
          {t('questions.eInvoice')}
        </p>
      ) : null}
      {/* Named apart from the builder's own "Problems", which are the
          editor's diagnostics: these are what printing found, named for
          the render that found them. */}
      {quiet || problems.length === 0 || described === null ? null : (
        <Problems problems={problems} label={t(`${outcome?.kind === 'printed' ? 'lacks' : 'refused'}.${renderOf(described)}`)} select={select} />
      )}
      {paper?.outcome.kind === 'printed' ? (
        <PdfView
          pdf={paper.outcome.pdf}
          boxes={paper.outcome.boxes}
          texts={paper.outcome.texts}
          faces={paper.outcome.faces}
          report={paper.report}
          selected={selection}
          pick={pick}
          writer={writer}
          quiet={quiet}
          arranging={arranging}
          xml={paper.outcome.xml}
          word={paper.outcome.word}
          bill={!quiet && paper.outcome.bill}
          name={opened.starter.id}
          stale={rendering || printed === null}
          stopped={!rendering && printed === null}
          letterPaper={letterPaper}
          letterPdf={letterPdf}
          lettering={lettering}
          held={marked}
          onLoaded={(pdf) => setOnPaper((was) => (printed?.outcome.kind === 'printed' && printed.outcome.pdf === pdf ? printed : was))}
        />
      ) : null}
    </Pane>
  )
}

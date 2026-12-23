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
import { useId, useState } from 'react'
import type { ReactElement } from 'react'
import type { HostViewPlace } from '@formancy/report-builder-core'
import type { BoxSubject } from '@formancy/report-render-pdf/browser'
import { useEditorState } from '@formancy/report-builder-react'
import type { DataMode, ImageResolver } from '@formancy/report-runtime'
import { PREVIEW_NAME } from '../layout.js'
import { Segmented } from '../segmented.js'
import type { Opened } from '../workspace.js'
import { PdfView } from './pdf-view.js'
import { renderProblem, runtimeProblems, targetOf } from './problems.js'
import type { PreviewProblem, ProblemTarget } from './problems.js'
import { usePreview } from './use-preview.js'
import type { Shown } from './use-preview.js'
import { count } from './view.js'

/** The two reports a held change offers, the report as it is first, as before comes before after. */
type Report = 'as-it-is' | 'changed'
const REPORTS: ReadonlyArray<{ value: Report; label: string }> = [
  { value: 'as-it-is', label: 'As it is' },
  { value: 'changed', label: 'With the accepted changes' },
]

/** What Final does, for a pointer resting on it and for whoever hears it: the one difference between the two that a person can come upon (0110). */
const FINAL_SAYS = 'A final render refuses data that lacks anything; a preview prints it and says what it lacks.'

/** The render shown, named: its mode, and whether it is of a change held for review. */
function rendered(shown: Pick<Shown, 'mode' | 'changed'>, final: string, preview: string): string {
  return `${shown.mode === 'final' ? final : preview}${shown.changed ? ' with the accepted changes' : ''}`
}

/** Whether the pages shown are the report as it stands, and what printing it found: which package refused it is the list's to say, by its code. */
function ended(outcome: Shown['outcome'], problems: number): string {
  if (outcome.kind !== 'printed') return `not printed, ${count(problems, 'problem', 'problems')}`
  return `up to date${problems === 0 ? '' : `, with ${count(problems, 'warning', 'warnings')}`}`
}

/**
 * What the status line says of the render shown. `newer`: one on its way,
 * or one that failed and left this on the paper, and either way this is not
 * the report as it stands. `review`: the change held for review, if one is,
 * which a render of it is not applied by, and which, `stale`, is of a
 * report the person has edited since, which a render of it lacks.
 */
function said(shown: Shown | null, newer: 'rendering' | 'failed' | null, problems: number, review: { readonly stale: boolean } | null): string {
  if (shown === null) return newer === 'rendering' ? 'Rendering the preview…' : 'Nothing printed yet.'
  const render = `${rendered(shown, 'Final render', 'Preview')}${shown.changed && review !== null ? ', not applied' : ''}`
  const lacks = shown.changed && review?.stale === true ? ' It lacks what was edited since the model answered.' : ''
  const stands = newer === null ? `${ended(shown.outcome, problems)}.` : newer === 'failed' ? 'not up to date.' : 'rendering the latest edit…'
  return `${render}: ${stands}${lacks}`
}

/** The name of the list of what printing found: what a printed render lacks, or why one was not printed. */
function listName(shown: Pick<Shown, 'mode' | 'changed'>, printed: boolean): string {
  const render = rendered(shown, 'the final render', 'the preview')
  return printed ? `What ${render} lacks` : `Why ${render} was not printed`
}

/**
 * What printing found, a list that scrolls inside the Preview: one tab stop,
 * so that a keyboard reaches and scrolls it where it holds no button -- an
 * e-invoice's preview lists its one warning and nothing to select (0044).
 */
function Problems({ problems, label, select }: { problems: readonly PreviewProblem[]; label: string; select: (target: ProblemTarget) => void }): ReactElement {
  return (
    <ul className="problems" aria-label={label} tabIndex={0}>
      {problems.map((problem) => (
        <li key={problem.key} data-severity={problem.severity}>
          <code>{problem.code}</code> <span>{problem.message}</span>
          {problem.target === null ? null : (
            <button type="button" className="quiet" onClick={() => select(problem.target as ProblemTarget)}>
              Select {problem.target.label}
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
}: {
  id: string
  place: HostViewPlace
  opened: Opened
  images: ImageResolver
  select: (target: ProblemTarget) => void
}): ReactElement {
  const [mode, setMode] = useState<DataMode>('preview')
  const [asIs, setAsIs] = useState(false)
  const { outline, change, selection } = useEditorState(opened.editor)
  const review = change?.review ?? null
  const after = review?.after ?? null
  // A change offered again, once no row was accepted, shows first, whatever the person chose before it went.
  const [offered, setOffered] = useState(after !== null)
  if (offered !== (after !== null)) {
    setOffered(after !== null)
    if (after !== null) setAsIs(false)
  }
  const { shown, rendering, fault } = usePreview(opened, images, mode, after, asIs)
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

  /** What a click on the paper printed, selected in the builder where its outline has it; the keyboard stays on the paper. */
  const pick = (subject: BoxSubject): void => {
    if ('part' in subject) {
      opened.editor.dispatch({ type: 'select', part: subject.part })
      return
    }
    const target = targetOf(outline, subject.component, subject.column)
    if (target !== null)
      opened.editor.dispatch(target.column === undefined ? { type: 'select', id: target.id } : { type: 'select', id: target.id, column: target.column })
  }

  // In the middle, the builder's region is the Preview's: one of the same name inside it would be said twice.
  const Pane = place === 'beside' ? 'section' : 'div'
  return (
    <Pane id={id} className="studio-preview" data-place={place} aria-labelledby={place === 'beside' ? heading : undefined}>
      <header className="preview-head">
        <h2 id={heading}>{PREVIEW_NAME}</h2>
        <label className="check" title={FINAL_SAYS}>
          <input
            type="checkbox"
            aria-describedby={finalSays}
            checked={mode === 'final'}
            onChange={(event) => setMode(event.target.checked ? 'final' : 'preview')}
          />
          Final
        </label>
        <span id={finalSays} hidden>
          {FINAL_SAYS}
        </span>
        {after === null ? null : (
          <Segmented
            legend="Report shown"
            name={reports}
            className="report-shown"
            options={REPORTS}
            value={asIs ? 'as-it-is' : 'changed'}
            onChange={(report) => setAsIs(report === 'as-it-is')}
          />
        )}
        <p role="status" className="preview-status" data-outcome={outcome?.kind ?? 'none'}>
          {said(described, rendering || described !== shown ? 'rendering' : fault === null ? null : 'failed', problems.length, review)}
        </p>
      </header>
      {fault === null ? null : (
        <p role="alert" className="problem-box">
          The preview failed: {fault}
        </p>
      )}
      {/* Named apart from the builder's own "Problems", which are the
          editor's diagnostics: these are what printing found, named for
          the render that found them. */}
      {problems.length === 0 || described === null ? null : (
        <Problems problems={problems} label={listName(described, outcome?.kind === 'printed')} select={select} />
      )}
      {printed?.outcome.kind === 'printed' ? (
        <PdfView
          pdf={printed.outcome.pdf}
          boxes={printed.outcome.boxes}
          selected={selection}
          pick={pick}
          xml={printed.outcome.xml}
          word={printed.outcome.word}
          bill={printed.outcome.bill}
          name={opened.starter.id}
          stale={rendering}
          onLoaded={(pdf) => setOnPaper((was) => (printed.outcome.kind === 'printed' && printed.outcome.pdf === pdf ? printed : was))}
        />
      ) : null}
    </Pane>
  )
}

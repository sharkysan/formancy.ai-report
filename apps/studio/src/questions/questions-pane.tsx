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
import { useEffect, useId, useRef, useState } from 'react'
import type { ReactElement } from 'react'
import { accountLine, editorText, pageParts } from '@formancy/report-builder-core'
import type { EditorState, OutlineNode, PagePart, ReportEditor, Selection } from '@formancy/report-builder-core'
import { useEditorState } from '@formancy/report-builder-react'
import type { ReportDefinition } from '@formancy/report-spec'
import { useStudioText } from '../text/text.js'
import type { Opened } from '../workspace.js'
import type { KeptProps } from './account.js'
import { answerOf, saysOf, stopsPrinting } from './answers.js'
import type { Print } from './answers.js'
import { Asked, Wrong } from './asked.js'
import { anyWaits, waits } from './draft.js'
import { Elsewhere } from './elsewhere.js'
import { Payment } from './payment.js'

/** What a part is called and what stands under it. A text nobody named is called by its words, which the page says better than the template, unless it is not on the page. */
function calledOf(part: PagePart, answer: string, notPrinted: string): readonly [name: string, says: string] {
  const byWords = !part.named && part.holds[0]?.kind === 'text' && answer !== '' && answer !== notPrinted
  return byWords ? [answer, ''] : [part.name, answer]
}

interface PartProps extends KeptProps {
  readonly part: PagePart
  readonly editor: ReportEditor
  readonly state: EditorState
  readonly report: ReportDefinition
  readonly print: Print | null
  readonly openSettings: () => void
}

/** The payments `part` asks for: a part of the report's own level, or the codes in it. */
const paymentsOf = (part: PagePart): readonly Selection[] =>
  part.part !== undefined ? [{ part: part.part }] : part.holds.filter(({ kind }) => kind === 'epcQrCode').map(({ id }) => ({ id }))

/** What is asked first of a part: the account, where it holds a payment's code, and else the first thing in it. */
const firstOf = ({ holds }: PagePart): OutlineNode | undefined => holds.find(({ kind }) => kind === 'epcQrCode') ?? holds[0]

/** What an open part holds: the one thing in it, asked; or each of its texts, the one chosen opened under itself. */
function Body({ part, editor, state, report, print, openSettings, kept, keep }: PartProps): ReactElement {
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
    return <Asked editor={editor} state={state} report={report} node={only} openSettings={openSettings} kept={kept} keep={keep} />
  return (
    <>
      {part.holds.map((node) => {
        const says = saysOf(node, report, print?.words ?? null, locale)
        const absent = says === t('questions.notPrinted')
        return (
          <div key={node.key} className="line" data-chosen={node.id === chosen ? 'true' : undefined}>
            <button type="button" aria-expanded={node.id === chosen} onClick={() => editor.dispatch({ type: 'select', id: node.id })}>
              {node.kind === 'epcQrCode' ? t('payment.code') : says === '' || absent ? node.label : says}
              {absent ? <small>{says}</small> : null}
            </button>
            {node.id === chosen ? (
              <Asked editor={editor} state={state} report={report} node={node} openSettings={openSettings} kept={kept} keep={keep} />
            ) : null}
          </div>
        )
      })}
    </>
  )
}

function Part(props: PartProps): ReactElement {
  const { part, editor, report, print, kept } = props
  const { t, locale } = useStudioText()
  const body = useId()
  const item = useRef<HTMLLIElement>(null)
  const open = part.selected
  // Opened from the page, it may stand past the list's edge.
  useEffect(() => {
    if (open) item.current?.scrollIntoView?.({ block: 'nearest' })
  }, [open])
  const [name, says] = calledOf(part, answerOf(part, report, print?.words ?? null, locale), t('questions.notPrinted'))
  const stops = part.holds.some((node) => print?.stops.includes(node.id) === true || stopsPrinting(node, report))
  const lacks = part.holds.some(({ id }) => print?.lacks.includes(id) === true)
  const waiting = paymentsOf(part).some((selection) => waits(report, kept, selection, locale))
  const differs = part.holds.some(({ kind, id }) => kind === 'text' && accountLine(report, id)?.differs === true)
  const toggle = (): void => {
    const first = firstOf(part)
    if (open) editor.dispatch({ type: 'select', id: null })
    else if (part.part !== undefined) editor.dispatch({ type: 'select', part: part.part })
    else if (first !== undefined) editor.dispatch({ type: 'select', id: first.id })
  }
  return (
    <li ref={item} className="part" data-open={open ? 'true' : undefined}>
      <h3>
        <button type="button" aria-expanded={open} aria-controls={open ? body : undefined} onClick={toggle}>
          <span className="part-name">{name}</span>
          {/* Open, a part of several texts says each of them under this. */}
          {says === '' || (open && part.holds.length > 1) ? null : <span className="part-says">{says}</span>}
          {waiting ? (
            <span className="part-problem">{t('payment.waits')}</span>
          ) : part.problems === 0 && !stops && !lacks && !differs ? null : (
            <span className="part-problem" data-severity={stops ? 'error' : part.severity}>
              {t(part.problems === 0 && !stops && !differs ? 'questions.lacks' : 'questions.look')}
            </span>
          )}
        </button>
      </h3>
      {open ? (
        <div id={body} className="part-body">
          <Body {...props} />
        </div>
      ) : null}
    </li>
  )
}

export function QuestionsPane({
  opened,
  print,
  openSettings,
  seePage,
  kept,
  keep,
}: {
  readonly opened: Opened
  /** What came of the latest print; null before the first. */
  readonly print: Print | null
  readonly openSettings: () => void
  /** Brings the page into sight, where it stands under the questions. */
  readonly seePage: () => void
} & KeptProps): ReactElement {
  const { t, locale } = useStudioText()
  const { editor, session } = opened
  const state = useEditorState(editor)
  const heading = useId()
  const everyPage = useId()
  const report = session.document()
  const { page, everyPage: running } = pageParts(state)
  const list = (parts: readonly PagePart[]): ReactElement[] =>
    parts.map((part) => (
      <Part key={part.key} part={part} editor={editor} state={state} report={report} print={print} openSettings={openSettings} kept={kept} keep={keep} />
    ))
  const { canUndo, canRedo, undoLabel, redoLabel } = state.history
  const open = [...page, ...running].find(({ selected }) => selected)
  /** What was done last, by the part it was done to; a table's, a picture's and a payment's in the editor's words, which say what of it. */
  const [done, setDone] = useState<string | null>(null)
  const last = useRef(state.revision)
  const back = useRef(false)
  useEffect(() => {
    if (last.current === state.revision) return
    last.current = state.revision
    setDone(
      back.current
        ? t('questions.undone')
        : open === undefined || ['table', 'image'].includes(open.holds[0]?.kind ?? '') || paymentsOf(open).length > 0
          ? state.status.text
          : t('questions.changed', { name: open.name }),
    )
    back.current = false
  }, [state.revision, state.status.text, open, t])
  // What was typed and not taken is said last, and never beside the words that an account was: they would be of the one before.
  // A payment's word that was refused is not on the page either; in a text, a field may be marked for what is still to be written.
  const refused = open !== undefined && paymentsOf(open).length > 0 && state.properties.fields.some(({ error }) => error !== undefined)
  const waiting = anyWaits(report, kept, locale)
  const before = waiting && done === editorText(locale)('status.accountTaken') ? null : done
  const foot = refused
    ? t('questions.notTaken')
    : waiting
      ? [before, t('payment.waitsAtFoot')].filter((says) => says !== null).join(' ')
      : (done ?? t('questions.kept'))
  const undo = (): void => {
    back.current = canUndo
    editor.dispatch({ type: 'undo' })
  }
  return (
    <section className="questions" aria-labelledby={heading}>
      <div
        className="questions-list"
        // The menu of values opens under its button, which may be the last thing in sight.
        onFocus={({ target }) => target.closest('[data-report-part="sentence-menu"]')?.scrollIntoView?.({ block: 'nearest' })}
      >
        <header className="questions-head">
          <h2 id={heading}>{t('questions.heading')}</h2>
          <p>{t('questions.how')}</p>
        </header>
        <ul className="parts">{list(page)}</ul>
        {running.length === 0 ? null : (
          <>
            <h3 id={everyPage} className="parts-title">
              {t('questions.everyPage')}
            </h3>
            <ul className="parts" aria-labelledby={everyPage}>
              {list(running)}
            </ul>
          </>
        )}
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

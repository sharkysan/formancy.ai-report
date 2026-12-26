/**
 * What one component asks beside the page: report-builder-core's few
 * (`askedFields`, 0132), each the builder's own field under a name for
 * whoever knows no word of the format's; a table's columns as ticks; what
 * is wrong there, in the editor's own sentences; and, where it asks
 * nothing or something is wrong that is mended elsewhere, the way to all
 * settings.
 */
import { useId } from 'react'
import type { ReactElement } from 'react'
import { askedFields, columnChoices, editorText } from '@formancy/report-builder-core'
import type { EditorState, OutlineNode, PropertyField, ReportEditor } from '@formancy/report-builder-core'
import { EditorField, EditorSamples } from '@formancy/report-builder-react'
import { missingValues } from '@formancy/report-core'
import type { DiagnosticCode } from '@formancy/report-core'
import type { ReportDefinition } from '@formancy/report-spec'
import { useStudioText } from '../text/text.js'
import { unprintable } from './answers.js'
import { Missing } from './missing.js'

/** The columns of a table as ticks: "What does the customer see of each row?" */
function Columns({ editor, report, table }: { readonly editor: ReportEditor; readonly report: ReportDefinition; readonly table: OutlineNode }): ReactElement {
  const { t, locale } = useStudioText()
  const id = useId()
  return (
    <fieldset className="columns-asked">
      <legend>{t('questions.columns')}</legend>
      {columnChoices(report, table, editorText(locale)).map(({ column, label, shown, available, note }) => (
        <div key={column} className="column-asked">
          <label>
            <input
              type="checkbox"
              checked={shown}
              aria-disabled={available ? undefined : true}
              aria-describedby={note === null ? undefined : `${id}-${column}`}
              onChange={(event) => editor.dispatch({ type: 'showColumn', id: table.id, column, shown: event.target.checked })}
            />
            {label}
          </label>
          {note === null ? null : <small id={`${id}-${column}`}>{note}</small>}
        </div>
      ))}
    </fieldset>
  )
}

/** The words a person typed in `field`, its values left out. */
const wordsOf = ({ sentence, value }: PropertyField): string =>
  sentence === undefined ? String(value) : sentence.held.content.map((run) => (run.kind === 'text' ? run.text : '')).join('')

/** What the question of a missing value says by itself: that it is not answered, and that the other text is still to be written. */
const SAID_BY_THE_QUESTION: ReadonlySet<string> = new Set<DiagnosticCode>(['gap-in-text', 'empty-text'])

/** Whether `field` is a choice of one: nothing to ask. */
const settled = ({ kind, options = [] }: PropertyField): boolean => kind === 'select' && options.length < 2

/** That something is set in all settings, and the button that opens them there. */
export function Elsewhere({ says, openSettings }: { readonly says?: string; readonly openSettings: () => void }): ReactElement {
  const { t } = useStudioText()
  return (
    <div className="elsewhere">
      {says === undefined ? null : <p>{says}</p>}
      <button type="button" className="quiet" onClick={openSettings}>
        {t('questions.open')}
      </button>
    </div>
  )
}

export interface AskedProps {
  readonly editor: ReportEditor
  readonly state: EditorState
  readonly report: ReportDefinition
  readonly node: OutlineNode
  readonly openSettings: () => void
}

export function Asked({ editor, state, report, node, openSettings }: AskedProps): ReactElement {
  const { t } = useStudioText()
  const { selection, properties, diagnostics } = state
  const column = selection !== null && 'id' in selection ? selection.column : undefined
  const asked = askedFields(column === undefined ? node.kind : 'tableColumn', properties.fields).filter((field) => !settled(field))
  const NAMES: Readonly<Record<string, string>> = { '/content': t('questions.text'), '/emptyText': t('questions.emptyText') }
  /** `field` under the name it has here, and marked where a character in it keeps the page from printing. */
  const named = (field: PropertyField): PropertyField => {
    const character = unprintable(wordsOf(field))
    return { ...field, label: NAMES[field.key] ?? field.label, ...(character === undefined ? {} : { error: t('questions.character', { character }) }) }
  }
  const missing = asked.find(({ key }) => key === '/whenMissing')
  const other = asked.find(({ key }) => key === '/whenMissing/content')
  const plain = asked.filter((field) => field !== missing && field !== other)
  // Asked of what may be missing alone: of any other value the data without it is refused, and an answer would promise what never happens.
  const values = missingValues(report, node.id)
  const asksMissing = missing !== undefined && (values.length > 0 || missing.value !== '')
  // What the question of a missing value already says is said once.
  const wrong = diagnostics.filter(({ target, code }) => target !== null && 'id' in target && target.id === node.id && !SAID_BY_THE_QUESTION.has(code))
  const nothing = asked.length === 0 && node.kind !== 'table'
  return (
    <form className="asked" aria-label={node.label} onSubmit={(event) => event.preventDefault()}>
      {wrong.map(({ key, severity, message }) => (
        <p key={key} className="wrong" data-severity={severity}>
          {message}
        </p>
      ))}
      {node.kind === 'table' ? <Columns editor={editor} report={report} table={node} /> : null}
      {plain.map((field) => (
        <EditorField key={`${node.key} ${column ?? ''} ${field.key}`} editor={editor} field={named(field)} />
      ))}
      {!asksMissing ? null : <Missing editor={editor} field={missing} other={other === undefined ? undefined : named(other)} names={values} />}
      <EditorSamples editor={editor} />
      {nothing || wrong.length > 0 ? (
        <Elsewhere {...(nothing ? { says: t(node.kind === 'image' ? 'questions.image' : 'questions.elsewhere') } : {})} openSettings={openSettings} />
      ) : null}
    </form>
  )
}

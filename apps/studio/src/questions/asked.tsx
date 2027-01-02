/**
 * What one component asks beside the page: report-builder-core's few
 * (`askedFields`, 0132), each the builder's own field under a name for
 * whoever knows no word of the format's; a table's columns as ticks; what
 * is wrong there, in the editor's own sentences; and, where it asks
 * nothing or something is wrong that is mended elsewhere, the way to where
 * the template is built.
 */
import { useId } from 'react'
import type { ReactElement } from 'react'
import { lineSays } from './draft.js'
import { accountLine, askedFields, chartSteps, columnChoices, editorText, fontOf } from '@formancy/report-builder-core'
import type { ChartRows, EditorState, OutlineNode, PropertyField, ReportEditor } from '@formancy/report-builder-core'
import { EditorField, EditorSamples } from '@formancy/report-builder-react'
import { missingValues } from '@formancy/report-core'
import type { DiagnosticCode } from '@formancy/report-core'
import { componentAt } from '@formancy/report-spec'
import type { ReportDefinition } from '@formancy/report-spec'
import { focusWhenDrawn } from '../focus.js'
import { useStudioText } from '../text/text.js'
import type { KeptProps } from './account.js'
import { codeFaultOf, furtherTable, stillNew, wordsHere, unprintable } from './answers.js'
import { Chart } from './chart.js'
import { Code } from './code.js'
import type { ListedFont } from '../faces/listed.js'
import type { KeepFont } from './whole-page.js'
import type { Offer } from './colours.js'
import { Elsewhere } from './elsewhere.js'
import { Font, fontKey } from './font.js'
import { Missing } from './missing.js'
import { Payment } from './payment.js'
import { Picture } from './picture.js'
import { Size } from './size.js'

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

/** That a line prints the account of a payment, or another than the code beside it pays, and the way to where the two are changed as one (0135). */
function AccountLine({ editor, report, id }: { readonly editor: ReportEditor; readonly report: ReportDefinition; readonly id: string }): ReactElement | null {
  const { t } = useStudioText()
  const line = accountLine(report, id)
  if (line === null) return null
  return (
    <div className="elsewhere" data-differs={line.differs ? 'true' : undefined}>
      <p className={line.differs ? 'wrong' : undefined} data-severity={line.differs ? 'warning' : undefined}>
        {t(lineSays(line))}
      </p>
      <button
        type="button"
        className="quiet"
        onClick={() => {
          editor.dispatch({ type: 'select', ...line.selection })
          focusWhenDrawn(() => document.querySelector<HTMLElement>('.account > input'))
        }}
      >
        {t('payment.toAccount')}
      </button>
    </div>
  )
}

/** What is wrong, each in the editor's own sentence, but for SIX's examples, which nobody here has heard of; and the words other languages lack in one, for they are written where the template is built. */
export function Wrong({ of }: { readonly of: EditorState['diagnostics'] }): ReactElement {
  const { t, locale } = useStudioText()
  const lacks = (code: DiagnosticCode): boolean => code === 'word-missing'
  const languages = [...new Set(of.flatMap(({ code, language }) => (lacks(code) && language !== undefined ? [language] : [])))]
  const called = new Intl.DisplayNames(locale, { type: 'language' })
  return (
    <>
      {of
        .filter(({ code }) => !lacks(code))
        .map(({ key, code, severity, message }) => (
          <p key={key} className="wrong" data-severity={severity}>
            {code === 'example-payment-part' ? t('payment.example') : message}
          </p>
        ))}
      {languages.length === 0 ? null : (
        <p className="aside">
          {t('questions.words', {
            languages: new Intl.ListFormat(locale, { type: 'conjunction' }).format(languages.map((tag) => called.of(tag.split('-')[0] ?? tag) ?? tag)),
          })}
        </p>
      )}
    </>
  )
}

/** The words a person typed in `field`, its values left out. */
const wordsOf = ({ sentence, value }: PropertyField): string =>
  sentence === undefined ? String(value) : sentence.held.content.map((run) => (run.kind === 'text' ? run.text : '')).join('')

/** What the question of a missing value says by itself: that it is not answered, and that the other text is still to be written. */
const SAID_BY_THE_QUESTION: ReadonlySet<string> = new Set<DiagnosticCode>(['gap-in-text', 'empty-text'])

/** Whether `field` is a choice of one: nothing to ask. */
const settled = ({ kind, options = [] }: PropertyField): boolean => kind === 'select' && options.length < 2

export interface AskedProps extends KeptProps {
  readonly editor: ReportEditor
  readonly state: EditorState
  readonly report: ReportDefinition
  readonly node: OutlineNode
  /** Whether it keeps the page from being printed. */
  readonly stops: boolean
  /** The rows the page is printed with, for a chart of them. */
  readonly rows: ChartRows | undefined
  /** The colours a text is offered. */
  readonly offers: readonly Offer[]
  /** What it is called in the list, and the other texts it stands with, where its part has several. */
  readonly called?: string | undefined
  readonly others?: readonly string[] | undefined
  readonly openSettings: () => void
  readonly listed: readonly ListedFont[]
  readonly keepFont: KeepFont
  readonly now: () => ReportDefinition
  readonly trialOf: (report: ReportDefinition) => Promise<'printed' | 'missing-character' | 'unprinted'>
  readonly ownFace: () => Promise<Uint8Array | undefined>
  readonly onPaper: boolean
  readonly setOnPaper: (onPaper: boolean) => void
}

export function Asked({
  editor,
  state,
  report,
  node,
  stops,
  rows,
  offers,
  called,
  others = [],
  openSettings,
  kept,
  keep,
  listed,
  keepFont,
  now,
  trialOf,
  ownFace,
  onPaper,
  setOnPaper,
}: AskedProps): ReactElement {
  const { t } = useStudioText()
  const { selection, properties, diagnostics } = state
  const column = selection !== null && 'id' in selection ? selection.column : undefined
  // A code with a value in it is asked for nothing: its first piece alone would be half an address.
  const pieces = componentAt(report, node.id)?.component
  const whole = pieces?.kind !== 'qrCode' || pieces.content.length === 1
  const asked = (whole ? askedFields(column === undefined ? node.kind : 'tableColumn', properties.fields) : []).filter((field) => !settled(field))
  const NAMES: Readonly<Record<string, string>> = {
    '/content': t('questions.text'),
    '/content/0/text': t('code.says'),
    '/emptyText': t('questions.emptyText'),
  }
  /** `field` under the name it has here, and marked where a character in it keeps the page from printing. */
  const named = (field: PropertyField): PropertyField => {
    const character = unprintable(wordsOf(field))
    return {
      ...field,
      ...(field.key === '/content/0/text' ? { kind: 'text' as const } : {}),
      label: node.kind === 'text' && /^\/content\/\d+\/text$/.test(field.key) ? t('questions.text') : (NAMES[field.key] ?? field.label),
      ...(character === undefined ? {} : { error: t('questions.character', { character }) }),
    }
  }
  const missing = asked.find(({ key }) => key === '/whenMissing')
  const other = asked.find(({ key }) => key === '/whenMissing/content')
  const plain = asked.filter((field) => field !== missing && field !== other)
  // Asked of what may be missing alone: of any other value the data without it is refused, and an answer would promise what never happens.
  const values = missingValues(report, node.id)
  const asksMissing = missing !== undefined && (values.length > 0 || missing.value !== '')
  // What the question of a missing value already says is said once.
  const wrong = diagnostics.filter(({ target, code }) => target !== null && 'id' in target && target.id === node.id && !SAID_BY_THE_QUESTION.has(code))
  // White is asked for by its measure, under this (0137).
  const nothing = asked.length === 0 && !['table', 'image', 'spacer', 'pageBreak'].includes(node.kind)
  if (node.kind === 'epcQrCode')
    return (
      <Payment
        editor={editor}
        state={state}
        report={report}
        selection={{ id: node.id }}
        of="epcQrCode"
        label={t('payment.code')}
        wrong={<Wrong of={wrong} />}
        openSettings={openSettings}
        kept={kept}
        keep={keep}
      />
    )
  return (
    <form
      className="asked"
      aria-label={node.label}
      onSubmit={(event) => event.preventDefault()}
      onKeyDown={(event) => {
        // As in every word processor; the browser would set the letters bold on the screen alone.
        const change = node.kind === 'text' ? fontKey(event, fontOf(report, node.id)) : null
        if (change === null) return
        event.preventDefault()
        editor.dispatch({ type: 'setFont', id: node.id, change })
      }}
    >
      <Wrong of={wrong} />
      {node.kind === 'qrCode' || !stillNew(node, report) ? null : (
        <p className="wrong still-new" data-severity="warning">
          {t('place.stillNew', { words: wordsHere(node, report) })}
        </p>
      )}
      {node.kind === 'text' ? <AccountLine editor={editor} report={report} id={node.id} /> : null}
      {node.kind === 'image' ? (
        <Picture key={node.key} editor={editor} state={state} report={report} id={node.id} onPaper={onPaper} setOnPaper={setOnPaper} />
      ) : null}
      {node.kind === 'pageBreak' ? <p className="aside">{t('questions.newPage')}</p> : null}
      {node.kind === 'chart' ? <Chart editor={editor} report={report} id={node.id} stops={stops} rows={rows} /> : null}
      {node.kind === 'table' && furtherTable(report, node.id) ? <p className="aside">{t('table.further')}</p> : null}
      {node.kind === 'table' ? <Columns editor={editor} report={report} table={node} /> : null}
      {/* A picture is asked for as one: which of the report's files it draws is the builder's to say. */}
      {(node.kind === 'image' ? [] : plain).map((field) => (
        <EditorField key={`${node.key} ${column ?? ''} ${field.key}`} editor={editor} field={named(field)} />
      ))}
      {node.kind === 'text' ? (
        <Font
          key={`font ${node.key}`}
          editor={editor}
          report={report}
          id={node.id}
          name={called ?? node.label}
          others={others}
          offers={offers}
          listed={listed}
          keepFont={keepFont}
          now={now}
          trialOf={trialOf}
          ownFace={ownFace}
        />
      ) : null}
      {node.kind !== 'qrCode' || nothing ? null : (
        <Code editor={editor} words={wordsHere(node, report)} fault={stops ? 'code.long' : codeFaultOf(node, report)} />
      )}
      {node.kind === 'chart' || node.kind === 'qrCode' ? (
        <Size editor={editor} report={report} id={node.id} steps={chartSteps(report, node.id, rows === undefined ? [] : [rows])} />
      ) : null}
      {!asksMissing ? null : <Missing editor={editor} field={missing} other={other === undefined ? undefined : named(other)} names={values} />}
      <EditorSamples editor={editor} />
      {nothing || wrong.length > 0 ? (
        <Elsewhere {...(nothing ? { says: t(node.kind === 'line' ? 'questions.elsewhereLine' : 'questions.elsewhere') } : {})} openSettings={openSettings} />
      ) : null}
    </form>
  )
}

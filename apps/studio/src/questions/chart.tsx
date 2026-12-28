/**
 * What a chart on the page asks (0139): what it shows, by what that is
 * split, and its form, each a choice in the page's own words; and where it
 * does not print so, why, and the splits and forms that do, a press each.
 */
import { useId } from 'react'
import type { ReactElement } from 'react'
import { chartChoices, chartFault, chartFits, editorText } from '@formancy/report-builder-core'
import type { ChartQuestion, ChartRows, ReportEditor } from '@formancy/report-builder-core'
import type { ReportDefinition } from '@formancy/report-spec'
import type { StudioMessage } from '../text/en.js'
import { useStudioText } from '../text/text.js'

/** What is said of each thing that keeps a chart from being printed. */
const FAULTS = { refund: 'chart.refund', many: 'chart.many', small: 'chart.small', names: 'chart.names' } as const satisfies Record<string, StudioMessage>

function Choice({ label, of, choose }: { readonly label: StudioMessage; readonly of: ChartQuestion; readonly choose: (value: string) => void }): ReactElement {
  const { t } = useStudioText()
  const field = useId()
  return (
    <div data-report-part="property">
      <label htmlFor={field}>{t(label)}</label>
      <select id={field} value={of.value} onChange={(event) => choose(event.target.value)}>
        {of.choices.map(({ value, label: called }) => (
          <option key={value} value={value}>
            {called}
          </option>
        ))}
      </select>
    </div>
  )
}

export function Chart({
  editor,
  report,
  id,
  stops,
  rows,
}: {
  readonly editor: ReportEditor
  readonly report: ReportDefinition
  readonly id: string
  /** Whether it keeps the page from being printed. */
  readonly stops: boolean
  /** The rows the page is printed with. */
  readonly rows: ChartRows | undefined
}): ReactElement | null {
  const { t, locale } = useStudioText()
  const asked = chartChoices(report, id, editorText(locale))
  if (asked === null) return null
  const answer = (given: { readonly shows?: string; readonly by?: string; readonly form?: string }): void =>
    void editor.dispatch({ type: 'showChart', id, ...(given as { readonly shows?: string; readonly by?: string; readonly form?: 'bar' }) })
  const fault = stops ? chartFault(report, id, rows === undefined ? [] : [rows]) : null
  const takes = (form: string): boolean => asked.form.choices.some(({ value }) => value === form)
  const fits =
    stops && rows !== undefined ? chartFits(report, [rows]).filter(({ by, form }) => takes(form) && (by !== asked.by.value || form !== asked.form.value)) : []
  const called = (by: string): string => asked.by.choices.find(({ value }) => value === by)?.label ?? by
  return (
    <>
      {fault === null ? null : (
        <div className="elsewhere" data-differs="true">
          <p className="wrong" data-severity="error">
            {t(FAULTS[fault])}
          </p>
          {fits.map(({ by, form }) => (
            <button key={form} type="button" className="quiet" onClick={() => answer({ by, form })}>
              {t(form === 'pie' ? 'chart.asPie' : 'chart.asBars', { by: called(by) })}
            </button>
          ))}
        </div>
      )}
      {asked.shows === null ? null : <Choice label="chart.shows" of={asked.shows} choose={(shows) => answer({ shows })} />}
      <Choice label="chart.by" of={asked.by} choose={(by) => answer({ by })} />
      <Choice label="chart.form" of={asked.form} choose={(form) => answer({ form })} />
    </>
  )
}

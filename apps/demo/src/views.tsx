/** The three sheets that are read and not worked on: the turnover, what is owed, and what the database holds. */
import { useCallback, useEffect, useId, useRef, useState } from 'react'
import type { ReactElement } from 'react'
import { FORMANCY_DATA_PAGE } from '../../pages/src/links.js'
import { francs, hundredths } from './amounts.js'
import type { Answer, Firm } from './firm.js'
import type { Mark } from './marks.js'
import type { DeskState } from './order-desk.js'
import { ToSheet } from './invoice-view.js'
import type { ReportData } from '@formancy/report-runtime'
import type { Reports } from './reports/reports.js'
import type { Found } from './sheet.js'
import type { Asked, Printer } from './use-printer.js'

type Refusal = Extract<Answer<unknown>, { ok: false }>
type Rows = readonly Readonly<Record<string, unknown>>[]

export interface ReadingProps {
  readonly firm: Firm
  readonly reports: Reports
  readonly printer: Printer
  readonly gone: (answer: Refusal) => void
  readonly toSheet: (where: 'head' | 'foot') => void
}

const sum = (rows: Rows, field: string): bigint => rows.reduce((total, row) => total + hundredths(String(row[field])), 0n)
/** A row's text, which every field but the numbers' is; nothing for a row that is not there. */
const text = (value: unknown): string => (typeof value === 'string' ? value : '')
const count = (value: number): string => new Intl.NumberFormat('de-CH').format(value)
const monthName = (first: string): string =>
  new Intl.DateTimeFormat('de-CH', { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(`${first}T00:00:00Z`))

/** Reads a sheet's data once each time `ask` is another question, and prints what it is made into. */
function useReading<T>(
  { printer, gone }: Pick<ReadingProps, 'printer' | 'gone'>,
  ask: () => Promise<Answer<ReportData>>,
  make: (data: ReportData) => { readonly said: T; readonly sheet: Asked },
): { readonly said: T | undefined; readonly problem: string; readonly again: () => void } {
  const [said, setSaid] = useState<T>()
  const [problem, setProblem] = useState('')
  const [tries, setTries] = useState(0)
  const { show } = printer
  const now = useRef(make)
  useEffect(() => {
    now.current = make
  })
  useEffect(() => {
    let live = true
    void (async () => {
      const answer = await ask()
      if (!live) return
      if (!answer.ok) return answer.gone ? gone(answer) : setProblem(answer.says)
      const made = now.current(answer.value)
      setProblem('')
      setSaid(made.said)
      const printed = await show(made.sheet)
      if (live && printed?.ok === false) setProblem(printed.says)
    })()
    return () => {
      live = false
    }
  }, [ask, gone, show, tries])
  const again = useCallback(() => {
    setProblem('')
    setTries((before) => before + 1)
  }, [])
  return { said, problem, again }
}

function Problem({ says, again }: { readonly says: string; readonly again: () => void }): ReactElement {
  return (
    <div className="problem-box" role="alert">
      <p>{says}</p>
      <button type="button" className="tool" onClick={again}>
        Noch einmal versuchen
      </button>
    </div>
  )
}

type Period = 'year' | 'years'

/** What the visitor's own changes did to a year: each month and group that is not what it was. */
export function moved(before: Rows, now: Rows): { readonly by: bigint; readonly rows: Rows } {
  const was = new Map(before.map((row) => [`${String(row['month'])} ${String(row['name'])}`, hundredths(String(row['amount']))]))
  const rows = now.filter((row) => was.get(`${String(row['month'])} ${String(row['name'])}`) !== hundredths(String(row['amount'])))
  return { by: sum(now, 'amount') - sum(before, 'amount'), rows }
}

/** What each month of `rows` comes to, in their order: the bars, for whoever wants or needs them in figures. */
function monthly(rows: Rows): readonly (readonly [label: string, amount: bigint])[] {
  const months = new Map<string, bigint>()
  for (const row of rows) months.set(text(row['label']), (months.get(text(row['label'])) ?? 0n) + hundredths(text(row['amount'])))
  return [...months]
}

export function TurnoverView({
  before,
  toSheet,
  ...props
}: ReadingProps & { /** The year as it was when the copy was opened. */ readonly before: Rows | undefined }): ReactElement {
  const { firm, reports } = props
  const [period, setPeriod] = useState<Period>('year')
  const ask = useCallback(() => (period === 'year' ? firm.turnoverData() : firm.turnoverYearsData()), [firm, period])
  const { said, problem, again } = useReading(props, ask, (data) => {
    const rows = data.detail ?? []
    const total = sum(rows, 'amount')
    if (period === 'years') {
      // The visitor's own invoices are in the last year: what they added is told against the year as it was.
      const own =
        before === undefined
          ? 0n
          : sum(
              rows.filter((row) => row['business_year'] === firm.year),
              'amount',
            ) - sum(before, 'amount')
      const last = rows.at(-1)
      return {
        said: {
          text: `Fünf Geschäftsjahre, zusammen ${francs(total)} ohne MWST.${own > 0n ? ` Davon sind ${francs(own)} aus Ihren Rechnungen, im ${text(last?.['label'])}.` : ''}`,
          months: monthly(rows),
        },
        sheet: {
          report: reports.turnoverYears,
          data,
          fileName: 'Umsatz-fuenf-Jahre.pdf',
          label: 'Der Umsatz von fünf Geschäftsjahren',
          marks: () =>
            own > 0n && last !== undefined
              ? [
                  { row: [text(last['label']), francs(hundredths(text(last['amount'])))], cells: [francs(hundredths(text(last['amount'])))] },
                  { row: [`Total ${firm.year}`] },
                ]
              : [],
        },
      }
    }
    const change = moved(before ?? rows, rows)
    // The month that moved is the one in numbers, so that what changed can be seen.
    const month = text((change.rows.at(-1) ?? rows.at(-1))?.['month'])
    const marks: Mark[] = change.rows
      .filter((row) => String(row['month']) === month)
      .map((row) => ({ row: [String(row['name']), francs(hundredths(String(row['amount'])))], cells: [francs(hundredths(String(row['amount'])))] }))
    return {
      said: {
        text:
          change.rows.length === 0
            ? `Im Geschäftsjahr ${firm.year} waren es ${francs(total)} ohne MWST.`
            : `Mit Ihren Rechnungen sind es ${francs(total)} ohne MWST, das sind ${francs(change.by)} mehr als vorher. Der ${monthName(month)} steht auf dem Blatt im Einzelnen.`,
        months: monthly(rows),
      },
      sheet: {
        report: reports.turnover,
        data,
        parameters: { year: firm.year, month, month_name: monthName(month) },
        fileName: 'Umsatz.pdf',
        label: 'Der Umsatz eines Geschäftsjahrs',
        marks: () => (marks.length === 0 ? [] : [...marks, { row: ['Total'] }]),
      },
    }
  })
  const name = useId()
  return (
    <div className="step">
      <fieldset className="choice ask">
        <legend>Welcher Zeitraum?</legend>
        <span className="segmented">
          {(
            [
              ['year', 'Ein Jahr'],
              ['years', 'Fünf Jahre'],
            ] as const
          ).map(([id, says]) => (
            <label key={id} className="segment">
              <input type="radio" name={name} checked={period === id} onChange={() => setPeriod(id)} />
              {says}
            </label>
          ))}
        </span>
      </fieldset>
      {problem === '' ? <p role="status">{said?.text ?? 'Der Umsatz wird gelesen …'}</p> : <Problem says={problem} again={again} />}
      <ToSheet toSheet={toSheet} />
      <p>Umsatz ist, was die Firma in Rechnung gestellt hat. Stellen Sie unter «Rechnung» eine, dann zählt sie hier sofort mit.</p>
      {said === undefined ? null : (
        <details className="figures">
          <summary>Die Monate als Tabelle</summary>
          <table>
            <thead>
              <tr>
                <th scope="col">Monat</th>
                <th scope="col">Umsatz ohne MWST</th>
              </tr>
            </thead>
            <tbody>
              {said.months.map(([label, amount]) => (
                <tr key={label}>
                  <th scope="row">{label}</th>
                  <td>{francs(amount)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </details>
      )}
    </div>
  )
}

export function OpenInvoicesView({
  mine,
  found,
  toSheet,
  ...props
}: ReadingProps & { readonly mine: DeskState['mine']; readonly found: Found | undefined }): ReactElement {
  const { firm, reports } = props
  const ask = useCallback(() => firm.openInvoicesData(), [firm])
  const { said, problem, again } = useReading(props, ask, (data) => {
    const rows = data.detail ?? []
    const late = rows.filter((row) => String(row['due_on']) < firm.today).length
    return {
      said: `${rows.length === 1 ? 'Eine Rechnung ist' : `${count(rows.length)} Rechnungen sind`} offen, ${count(late)} davon überfällig. Zusammen sind es ${francs(sum(rows, 'open_amount'))}.`,
      sheet: {
        report: reports.openInvoices,
        data,
        parameters: { as_of: firm.today },
        fileName: 'Offene-Rechnungen.pdf',
        label: 'Die offenen Rechnungen',
        // The last one made first: it is the one the way leads to.
        marks: () => mine.toReversed().map(({ order, due }): Mark => ({ row: [order.invoiceNo ?? ''], cells: [order.invoiceNo ?? '', francs(due)] })),
      },
    }
  })
  const last = mine.at(-1)
  return (
    <div className="step">
      {problem === '' ? <p role="status">{said ?? 'Die Rechnungen werden gelesen …'}</p> : <Problem says={problem} again={again} />}
      <ToSheet toSheet={toSheet} />
      {last === undefined ? (
        <p>Stellen Sie unter «Rechnung» eine Rechnung, dann steht sie hier unter «Noch nicht fällig».</p>
      ) : found === undefined ? null : (
        <div className="acts">
          <p>
            Ihre Rechnung {last.order.invoiceNo} über {francs(last.due)} steht auf Seite {found.page}.
          </p>
          <button
            type="button"
            className="act"
            onClick={() => {
              found.at.scrollIntoView({ block: 'center' })
            }}
          >
            Zu Ihrer Rechnung
          </button>
        </div>
      )}
    </div>
  )
}

export function ContentsView(props: ReadingProps): ReactElement {
  const { firm, reports } = props
  const ask = useCallback(() => firm.contentsData(), [firm])
  const { said, problem, again } = useReading(props, ask, (data) => {
    const rows = data.detail ?? []
    return {
      said: `${count(rows.length)} Tabellen mit zusammen ${count(rows.reduce((total, row) => total + Number(row['row_count']), 0))} Zeilen.`,
      sheet: { report: reports.contents, data, fileName: 'Datenbank.pdf', label: 'Was in der Datenbank steht' },
    }
  })
  return (
    <div className="step">
      {problem === '' ? <p role="status">{said ?? 'Die Tabellen werden gelesen …'}</p> : <Problem says={problem} again={again} />}
      <ToSheet toSheet={props.toSheet} />
      <p>
        In den meisten dieser Tabellen können Sie selbst suchen und filtern, Aufträge und ihre Mengen auch ändern. Die Seite dort ist englisch: Melden Sie sich
        als Nora an, sie ist die Buchhalterin. Ihre Rechnungen finden Sie dort wieder.
      </p>
      <div className="acts">
        <a className="tool" href="../../data/demo/" target="_blank" rel="noopener">
          In Formancy Data öffnen (neuer Tab)
        </a>
      </div>
      <h2>Und mit Ihren eigenen Daten?</h2>
      <p>
        <a href={FORMANCY_DATA_PAGE}>Formancy Data</a> macht aus Ihrer Datenbank Formulare und Listen, mit Rechten für jede Person.{' '}
        <a href="../de/">Formancy Report</a> druckt daraus Ihre Rechnungen und Auswertungen, nach Vorlagen, die Sie selbst anpassen.
      </p>
    </div>
  )
}

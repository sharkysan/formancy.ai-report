/** The three sheets that are read and not worked on: the turnover, what is owed, and what the database holds. */
import { useCallback, useEffect, useId, useRef, useState } from 'react'
import type { ReactElement } from 'react'
import { FORMANCY_DATA_PAGE } from '../../pages/src/links.js'
import { hundredths } from './amounts.js'
import type { Answer, Firm } from './firm.js'
import type { Mark } from './marks.js'
import type { DeskState } from './order-desk.js'
import { ToSheet } from './invoice-view.js'
import type { ReportData } from '@formancy/report-runtime'
import { wordOn } from './reports/reports.js'
import type { Reports } from './reports/reports.js'
import { useSpeech } from './speech/speech.js'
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

/** Reads a sheet's data once each time `ask` is another question, and prints what it is made into. */
function useReading<T>(
  { printer, gone }: Pick<ReadingProps, 'printer' | 'gone'>,
  ask: () => Promise<Answer<ReportData>>,
  make: (data: ReportData) => { readonly said: T; readonly sheet: Asked },
): { readonly said: T | undefined; readonly problem: string; readonly again: () => void } {
  const [said, setSaid] = useState<T>()
  const [problem, setProblem] = useState('')
  const [tries, setTries] = useState(0)
  const { due, show } = printer
  const now = useRef(make)
  useEffect(() => {
    now.current = make
  })
  useEffect(() => {
    let live = true
    due()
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
  }, [ask, due, gone, show, tries])
  const again = useCallback(() => {
    setProblem('')
    setTries((before) => before + 1)
  }, [])
  return { said, problem, again }
}

function Problem({ says, again }: { readonly says: string; readonly again: () => void }): ReactElement {
  const { words } = useSpeech()
  return (
    <div className="problem-box" role="alert">
      <p>{says}</p>
      <button type="button" className="tool" onClick={again}>
        {words.again}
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
  const { words, money, locale, month: monthName } = useSpeech()
  const says = words.turnover
  /** The word for a sum as this language's sheet prints it. */
  const total = wordOn(reports.turnover, locale, reports.total)
  const [period, setPeriod] = useState<Period>('year')
  const ask = useCallback(() => (period === 'year' ? firm.turnoverData() : firm.turnoverYearsData()), [firm, period])
  const { said, problem, again } = useReading(props, ask, (data) => {
    const rows = data.detail ?? []
    const whole = sum(rows, 'amount')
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
          text: `${says.yearsAre(money(whole))}${own > 0n ? ` ${says.ownIn(money(own), monthName(text(last?.['month'])))}` : ''}`,
          months: monthly(rows),
        },
        sheet: {
          report: reports.turnoverYears,
          data,
          fileName: says.yearsSheet.file,
          label: says.yearsSheet.label,
          marks: () =>
            own > 0n && last !== undefined
              ? [
                  { row: [text(last['label']), money(hundredths(text(last['amount'])))], cells: [money(hundredths(text(last['amount'])))] },
                  { row: [`${total} ${firm.year}`] },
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
      .map((row) => ({ row: [String(row['name']), money(hundredths(String(row['amount'])))], cells: [money(hundredths(String(row['amount'])))] }))
    return {
      said: {
        text: change.rows.length === 0 ? says.yearWas(firm.year, money(whole)) : says.yearIs(money(whole), money(change.by), monthName(month)),
        months: monthly(rows),
      },
      sheet: {
        report: reports.turnover,
        data,
        parameters: { year: firm.year, month, month_name: monthName(month) },
        fileName: says.yearSheet.file,
        label: says.yearSheet.label,
        marks: () => (marks.length === 0 ? [] : [...marks, { row: [total] }]),
      },
    }
  })
  const name = useId()
  return (
    <div className="step">
      <fieldset className="choice ask">
        <legend>{says.which}</legend>
        <span className="segmented">
          {(
            [
              ['year', says.year],
              ['years', says.years],
            ] as const
          ).map(([id, called]) => (
            <label key={id} className="segment">
              <input type="radio" name={name} checked={period === id} onChange={() => setPeriod(id)} />
              {called}
            </label>
          ))}
        </span>
      </fieldset>
      {problem === '' ? <p role="status">{said?.text ?? says.reading}</p> : <Problem says={problem} again={again} />}
      <ToSheet toSheet={toSheet} />
      <p>{says.explained}</p>
      {said === undefined ? null : (
        <details className="figures">
          <summary>{says.table}</summary>
          <table>
            <thead>
              <tr>
                <th scope="col">{says.month}</th>
                <th scope="col">{says.amount}</th>
              </tr>
            </thead>
            <tbody>
              {said.months.map(([label, amount]) => (
                <tr key={label}>
                  <th scope="row">{label}</th>
                  <td>{money(amount)}</td>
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
  const { words, money, count } = useSpeech()
  const says = words.open
  const ask = useCallback(() => firm.openInvoicesData(), [firm])
  const { said, problem, again } = useReading(props, ask, (data) => {
    const rows = data.detail ?? []
    const late = rows.filter((row) => String(row['due_on']) < firm.today).length
    return {
      said: says.are(rows.length, count(rows.length), count(late), money(sum(rows, 'open_amount'))),
      sheet: {
        report: reports.openInvoices,
        data,
        parameters: { as_of: firm.today },
        fileName: says.sheet.file,
        label: says.sheet.label,
        // The last one made first: it is the one the way leads to.
        marks: () => mine.toReversed().map(({ order, due }): Mark => ({ row: [order.invoiceNo ?? ''], cells: [order.invoiceNo ?? '', money(due)] })),
      },
    }
  })
  const last = mine.at(-1)
  return (
    <div className="step">
      {problem === '' ? <p role="status">{said ?? says.reading}</p> : <Problem says={problem} again={again} />}
      <ToSheet toSheet={toSheet} />
      {last === undefined ? (
        <p>{says.none}</p>
      ) : found === undefined ? null : (
        <div className="acts">
          <p>{says.mine(last.order.invoiceNo ?? '', money(last.due), found.page)}</p>
          <button
            type="button"
            className="act"
            onClick={() => {
              found.at.scrollIntoView({ block: 'center' })
            }}
          >
            {says.toMine}
          </button>
        </div>
      )}
    </div>
  )
}

export function ContentsView(props: ReadingProps): ReactElement {
  const { firm, reports } = props
  const { words, count, at, language } = useSpeech()
  const says = words.contents
  const ask = useCallback(() => firm.contentsData(), [firm])
  const { said, problem, again } = useReading(props, ask, (data) => {
    const rows = data.detail ?? []
    return {
      said: says.are(count(rows.length), count(rows.reduce((total, row) => total + Number(row['row_count']), 0))),
      sheet: { report: reports.contents, data, fileName: says.sheet.file, label: says.sheet.label },
    }
  })
  return (
    <div className="step">
      {problem === '' ? <p role="status">{said ?? says.reading}</p> : <Problem says={problem} again={again} />}
      <ToSheet toSheet={props.toSheet} />
      <p>{says.explained}</p>
      <div className="acts">
        <a className="tool" href={at('../../data/demo/')} target="_blank" rel="noopener">
          {says.openData}
        </a>
      </div>
      <h2>{says.yours}</h2>
      <p>
        {says.yoursSaid(
          <a href={FORMANCY_DATA_PAGE} hrefLang="en">
            Formancy Data
          </a>,
          <a href={at(`../${language}/`)}>Formancy Report</a>,
        )}
      </p>
    </div>
  )
}

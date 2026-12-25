import type { ReportData, ReportDefinition } from '@formancy/report-runtime'
import { firmReport } from './firm-page.js'
import { GERMAN_HOUSE, SWISS_HOUSE } from './house.js'
import type { House } from './house.js'

/**
 * The turnover of the live demo's building services firms (formancy.ai-data
 * 0215, 0222), read from the sums its database keeps, so that a quantity somebody
 * rights in an order is in its month when the sheet prints again: one
 * business year by month and by article group, with one month in numbers, and
 * five business years, month by month.
 *
 * A month prints by the name the database gives it, "Nov 26", and a business
 * year by its own, "2025/26", each in the order the rows come in, which the
 * page asks for by month: the format writes a date as a day.
 */
const detail = (field: string) => ({ dataset: 'detail', field }) as const
const text = (value: string) => ({ kind: 'text', text: value }) as const
const money = ({ currency }: House) => ({ kind: 'currency', currency: { kind: 'code', code: currency }, scale: 2 }) as const
const FIGURE = { kind: 'number', scale: 2, grouping: true } as const
const sales = (house: House, over: 'report' | 'table' | 'group') => ({ kind: 'aggregate', aggregate: 'sales', over, format: money(house) }) as const
const EMPTY = 'Kein Umsatz im Zeitraum.'
const SERIES = [{ id: 'sales', label: 'Umsatz', fn: 'sum', of: detail('amount') }] as const
const amount = { id: 'amount', type: 'decimal', label: 'Umsatz', nullable: false, scale: 2 } as const
const label = { id: 'label', type: 'string', label: 'Monat', nullable: false } as const
const SALES = { id: 'sales', fn: 'sum', of: { kind: 'field', field: detail('amount') } } as const

/** One business year: a bar a month, one month group by group, and each group's share of the year. */
const turnover = (house: House): ReportDefinition =>
  firmReport(house, {
    id: 'firm-turnover',
    title: 'Umsatz',
    detail: {
      id: 'firm-turnover-group',
      fields: [
        { id: 'month', type: 'date', label: 'Monat, erster Tag', nullable: false },
        label,
        { id: 'name', type: 'string', label: 'Artikelgruppe', nullable: false },
        amount,
      ],
    },
    parameters: [
      { id: 'year', type: 'string', label: 'Geschäftsjahr', required: true },
      { id: 'month', type: 'date', label: 'Monat im Einzelnen, erster Tag', required: true },
      { id: 'month_name', type: 'string', label: 'Monat im Einzelnen', required: true },
    ],
    aggregates: [SALES],
    head: [
      { id: 'year', kind: 'text', content: [text('Geschäftsjahr '), { kind: 'parameter', parameter: 'year' }] },
      { id: 'key-figure', kind: 'text', style: 'strong', content: [text('Im ganzen Jahr '), sales(house, 'report'), text(house.untaxed)] },
    ],
    body: [
      {
        id: 'by-month',
        kind: 'chart',
        chart: 'bar',
        dataset: 'detail',
        width: 480,
        height: 190,
        category: { field: detail('label'), order: 'data' },
        series: SERIES,
        valueFormat: FIGURE,
        emptyText: EMPTY,
        title: 'Umsatz je Monat',
        valueTitle: house.currency,
      },
      { id: 'chart-gap', kind: 'spacer', height: 12 },
      { id: 'month-heading', kind: 'text', style: 'heading', content: [{ kind: 'parameter', parameter: 'month_name' }], keepWithNext: true },
      {
        id: 'one-month',
        kind: 'table',
        dataset: 'detail',
        rowsWhen: { cel: 'row.month == params.month' },
        columns: [
          { id: 'name', header: 'Artikelgruppe', width: 'fill', align: 'left', value: { kind: 'field', field: detail('name') } },
          { id: 'amount', header: 'Umsatz', width: 110, align: 'right', value: { kind: 'field', field: detail('amount'), format: money(house) } },
        ],
        sort: [{ field: detail('amount'), direction: 'desc' }],
        totals: [
          {
            cells: [
              { column: 'name', value: text(house.total) },
              { column: 'amount', value: sales(house, 'table') },
            ],
            style: 'strong',
          },
        ],
        emptyText: EMPTY,
        repeatHeader: true,
      },
      { id: 'share-gap', kind: 'spacer', height: 14 },
      {
        id: 'by-group',
        kind: 'chart',
        chart: 'pie',
        dataset: 'detail',
        width: 480,
        height: 205,
        category: { field: detail('name'), order: 'asc' },
        series: SERIES,
        valueFormat: FIGURE,
        emptyText: EMPTY,
        title: 'Das Jahr nach Artikelgruppen',
        valueLabels: true,
      },
    ],
  })

/** Five business years beside each other, and every month of them. */
const turnoverYears = (house: House): ReportDefinition =>
  firmReport(house, {
    id: 'firm-turnover-years',
    title: 'Umsatz in fünf Geschäftsjahren',
    detail: {
      id: 'firm-turnover-month',
      fields: [
        { id: 'month', type: 'date', label: 'Monat, erster Tag', nullable: false },
        label,
        { id: 'business_year', type: 'string', label: 'Geschäftsjahr', nullable: false },
        amount,
      ],
    },
    parameters: [],
    aggregates: [SALES],
    head: [{ id: 'key-figure', kind: 'text', style: 'strong', content: [text('In allen Jahren '), sales(house, 'report'), text(house.untaxed)] }],
    body: [
      {
        id: 'by-year',
        kind: 'chart',
        chart: 'bar',
        dataset: 'detail',
        width: 480,
        height: 250,
        category: { field: detail('business_year'), order: 'data' },
        series: SERIES,
        valueFormat: FIGURE,
        emptyText: EMPTY,
        title: 'Umsatz je Geschäftsjahr',
        valueTitle: house.currency,
        valueLabels: true,
      },
      { id: 'chart-gap', kind: 'spacer', height: 14 },
      {
        id: 'months',
        kind: 'table',
        dataset: 'detail',
        columns: [
          { id: 'label', header: 'Monat', width: 'fill', align: 'left', value: { kind: 'field', field: detail('label') } },
          { id: 'amount', header: 'Umsatz', width: 130, align: 'right', value: { kind: 'field', field: detail('amount'), format: money(house) } },
        ],
        sort: [{ field: detail('month'), direction: 'desc' }],
        group: {
          by: detail('business_year'),
          direction: 'desc',
          header: [{ kind: 'expression', expression: { cel: '"Geschäftsjahr " + group.key' } }],
          headerStyle: 'strong',
          keepWithRows: 3,
          footer: [
            {
              cells: [
                { column: 'label', value: { kind: 'expression', expression: { cel: `"${house.total} " + group.key` } } },
                { column: 'amount', value: sales(house, 'group') },
              ],
              style: 'strong',
            },
          ],
        },
        emptyText: EMPTY,
        repeatHeader: true,
      },
    ],
  })

export const [TURNOVER, TURNOVER_DE] = [turnover(SWISS_HOUSE), turnover(GERMAN_HOUSE)]
export const [TURNOVER_YEARS, TURNOVER_YEARS_DE] = [turnoverYears(SWISS_HOUSE), turnoverYears(GERMAN_HOUSE)]

/** The last twelve months of the invented firm, as its database's kept sums stood: a month, its name, and each group's turnover in `GROUPS`' order. */
const GROUPS = ['Arbeit', 'Fahrt und Pauschalen', 'Heizung', 'Kälte und Klima', 'Lüftung', 'Rohre und Formstücke', 'Sanitär', 'Steuerung'] as const
const MONTHS: ReadonlyArray<readonly [month: string, label: string, amounts: readonly string[]]> = [
  ['2025-10-01', 'Okt 25', ['164854.75', '27321.25', '57774.40', '135067.80', '66787.40', '36729.27', '87634.95', '61593.50']],
  ['2025-11-01', 'Nov 25', ['139730.50', '26026.25', '56852.70', '66664.45', '66953.85', '31650.64', '85048.70', '68846.15']],
  ['2025-12-01', 'Dez 25', ['102156.50', '17832.95', '36685.10', '42942.90', '40216.55', '15567.57', '46949.60', '47293.70']],
  ['2026-01-01', 'Jan 26', ['131524.50', '17640.20', '64307.35', '85136.10', '36746.85', '23361.01', '61565.45', '55381.85']],
  ['2026-02-01', 'Feb 26', ['82302.50', '15784.15', '37929.70', '65392.25', '36439.20', '10456.70', '38490.20', '40054.40']],
  ['2026-03-01', 'Mär 26', ['108658.75', '19680.55', '46885.45', '80735.60', '47746.60', '18065.23', '54704.70', '58563.00']],
  ['2026-04-01', 'Apr 26', ['106473.75', '17194.50', '60603.60', '107229.35', '31852.50', '21694.83', '57054.80', '57451.75']],
  ['2026-05-01', 'Mai 26', ['130902.50', '18811.25', '42356.35', '38762.60', '48640.90', '18202.92', '71605.55', '56228.75']],
  ['2026-06-01', 'Jun 26', ['117396.75', '19442.80', '42094.30', '42477.30', '39704.95', '20537.35', '59374.70', '71154.15']],
  ['2026-07-01', 'Jul 26', ['93969.00', '12944.85', '45953.65', '38727.40', '35301.90', '11245.53', '61136.95', '32268.40']],
  ['2026-08-01', 'Aug 26', ['98223.50', '13425.55', '30360.90', '75429.75', '38803.10', '15803.92', '54380.65', '56547.30']],
  ['2026-09-01', 'Sep 26', ['160914.25', '26728.50', '60312.35', '97172.70', '39078.95', '24125.10', '77499.75', '62425.95']],
]

/** What the page supplies beside the rows of one year: what the year is called, and the month in numbers. */
export const TURNOVER_PARAMETERS = { year: '2025/26', month: '2026-09-01', month_name: 'September 2026' } as const

const read = (detail: Record<string, string>[]): ReportData => ({
  detail,
  completeness: { complete: true, captured: detail.length },
  consistency: 'best-effort',
})

/** The rows of one year as the provider hands them over, sorted by month. */
export const turnoverData = (): ReportData =>
  read(MONTHS.flatMap(([month, name, amounts]) => GROUPS.map((group, at) => ({ month, label: name, name: group, amount: amounts[at] ?? '0.00' }))))

/** Five years of months, each year's a little under the next one's. */
export const turnoverYearsData = (): ReportData => {
  const cents = (digits: string): bigint => BigInt(digits.replace('.', ''))
  return read(
    [4, 3, 2, 1, 0].flatMap((back) =>
      MONTHS.map(([month, name, amounts]) => {
        const year = Number(month.slice(0, 4)) - back
        const began = Number(month.slice(5, 7)) < 10 ? year - 1 : year
        const sum = (amounts.reduce((total, each) => total + cents(each), 0n) * BigInt(100 - back * 6)) / 100n
        return {
          month: `${String(year)}${month.slice(4)}`,
          label: `${name.slice(0, 3)} ${String(year).slice(2)}`,
          business_year: `${String(began)}/${String(began + 1).slice(2)}`,
          amount: `${String(sum / 100n)}.${String(sum % 100n).padStart(2, '0')}`,
        }
      }),
    ),
  )
}

/**
 * A firm in memory, for the suite: what the demo's database does with a line
 * and with an order set to invoiced, in as few rows as the page's cases need;
 * the Swiss one's unless the German one's is asked for (formancy.ai-data 0222).
 */
import type { ReportData } from '@formancy/report-runtime'
import { hundredths } from './amounts.js'
import type { Answer, Firm, Line, OpenFirm, Order } from './firm.js'
import type { Country } from './speech/speech.js'

const digits = (value: bigint): string => `${String(value / 100n)}.${String(value % 100n).padStart(2, '0')}`
const ok = <T>(value: T): Promise<Answer<T>> => Promise.resolve({ ok: true, value })
const refusal = (says: string, gone = false): Promise<Extract<Answer<never>, { ok: false }>> => Promise.resolve({ ok: false, says, gone })
const read = (detail: Record<string, string>[], header?: Record<string, string | null>): ReportData => ({
  ...(header === undefined ? {} : { header }),
  detail,
  completeness: { complete: true, captured: detail.length },
  consistency: 'best-effort',
})

interface Held {
  readonly description: string
  readonly unit: string
  readonly price: string
  quantity: string
  version: number
}

type Customer = readonly [name: string, street: string, postcode: string, city: string, business: boolean]
const CUSTOMERS: Readonly<Record<Country, readonly Customer[]>> = {
  CH: [
    ['Hotel Alpenblick AG', 'Seestrasse 41', '3700', 'Spiez', true],
    ['Schreinerei Wyss GmbH', 'Werkgasse 8', '3098', 'Köniz', true],
    ['Stockwerkeigentümer Lindenweg 4', 'Lindenweg 4', '3012', 'Bern', true],
    ['Familie Zbinden', 'Dorfstrasse 112', '3150', 'Schwarzenburg', false],
  ],
  DE: [
    ['Hotel Rheinblick GmbH', 'Uferstraße 41', '50996', 'Köln', true],
    ['Erika Mustermann', 'Heidestraße 17', '51147', 'Köln', false],
    ['Müller & Söhne GmbH', 'Ringstraße 8', '53111', 'Bonn', true],
    ['Autohaus Lorenz GmbH', 'Kölner Straße 112', '40789', 'Monheim am Rhein', true],
  ],
}
/** Each firm's tax in tenths of a per cent, and its smallest coin in hundredths. */
const BILLS: Readonly<Record<Country, readonly [tax: bigint, coin: bigint]>> = { CH: [81n, 5n], DE: [190n, 1n] }
const GOODS = [
  ['Jahreswartung Wärmepumpe', 'Pausch.', '290.00', '1.00'],
  ['Arbeitszeit Servicetechniker', 'h', '128.00', '3.25'],
  ['Umwälzpumpe Heizkreis 25-60', 'Stk', '486.50', '1.00'],
  ['Kupferrohr 22 mm', 'm', '18.35', '4.75'],
  ['Entsorgung Altgerät', 'Pausch.', '45.00', '1.00'],
] as const
const GROUPS = ['Arbeit', 'Fahrt und Pauschalen', 'Heizung', 'Kälte und Klima', 'Lüftung', 'Rohre und Formstücke', 'Sanitär', 'Steuerung'] as const
const MONTHS = ['Okt 25', 'Nov 25', 'Dez 25', 'Jan 26', 'Feb 26', 'Mär 26', 'Apr 26', 'Mai 26', 'Jun 26', 'Jul 26', 'Aug 26', 'Sep 26'] as const

/** The first day of the business year's month `at`, which begins with October. */
const monthOf = (at: number): string => `${at < 3 ? '2025' : '2026'}-${String(((at + 9) % 12) + 1).padStart(2, '0')}-01`

/** The recursive check digit SIX's references end on. */
function referenceOf(number: number): string {
  const bare = String(number).padStart(26, '0')
  let carry = 0
  for (const digit of bare) carry = [0, 9, 4, 6, 8, 2, 7, 1, 3, 5][(carry + Number(digit)) % 10] ?? 0
  return `${bare}${String((10 - carry) % 10)}`
}

export function memoryFirm(country: Country = 'CH'): Firm {
  const customers = CUSTOMERS[country]
  const [tax, coin] = BILLS[country]
  const lines = customers.map((_, at): Held[] =>
    GOODS.slice(0, 5 - at).map(([description, unit, price, quantity]) => ({ description, unit, price, quantity, version: 1 })),
  )
  const orders: Order[] = customers.map(([customer, , , city, business], at) => ({
    record: `order-${String(at)}`,
    number: String(4711 + at),
    customer: `${customer}, ${city}`,
    orderedOn: `2026-09-${String(4 + at * 5).padStart(2, '0')}`,
    invoiceNo: undefined,
    invoiced: false,
    business,
  }))
  let righted = false
  const place = (order: Order): number => orders.findIndex(({ record }) => record === order.record)
  const amount = (line: Held): bigint => (hundredths(line.quantity) * hundredths(line.price) + 50n) / 100n
  const net = (at: number): bigint => (lines[at] ?? []).reduce((sum, line) => sum + amount(line), 0n)
  const booked = (at: number): bigint => ((net(at) + (net(at) * tax + 500n) / 1000n + coin / 2n) / coin) * coin
  /** A group's turnover in a month: what was billed today is work, in the last. */
  const turned = (month: number, group: number): bigint =>
    BigInt(1_800_000 + ((month * 7 + group * 5) % 13) * 310_000) +
    (month === 11 && group === 0 ? orders.reduce((sum, { invoiced }, at) => (invoiced ? sum + net(at) : sum), 0n) : 0n)
  return {
    today: '2026-09-30',
    year: '2025/26',
    // Two hours more than the first order bills, on a second day, and what every other does.
    shifts: (order) => {
      const billed = (lines[place(order)] ?? []).reduce((sum, line) => (line.unit === 'h' ? sum + hundredths(line.quantity) : sum), 0n)
      return ok([
        { day: order.orderedOn, hours: digits(righted && order.record === 'order-0' ? billed - 200n : billed) },
        ...(order.record === 'order-0' ? [{ day: '2026-09-08', hours: '2.00' }] : []),
      ])
    },
    turnoverYearsData: () =>
      ok(
        read(
          MONTHS.map((label, month) => ({
            month: monthOf(month),
            label,
            business_year: '2025/26',
            amount: digits(GROUPS.reduce((sum, _, group) => sum + turned(month, group), 0n)),
          })),
        ),
      ),
    contentsData: () =>
      ok(
        read([
          { place: '1', name: 'Aufträge', holds: 'Offen, erledigt oder verrechnet', row_count: '7000' },
          { place: '2', name: 'Rechnungen', holds: 'Betrag und Frist', row_count: '6845' },
        ]),
      ),
    toInvoice: () => ok(orders.filter(({ invoiced }) => !invoiced)),
    lines: (order) =>
      ok(
        (lines[place(order)] ?? []).map((line, at): Line => ({
          record: `${order.record}/${String(at)}`,
          version: String(line.version),
          description: line.description,
          unit: line.unit,
          quantity: line.quantity,
          amount: digits(amount(line)),
          place: String(at + 1),
        })),
      ),
    setQuantity: (line, quantity) => {
      const [record = '', at = ''] = line.record.split('/')
      const order = orders.find((each) => each.record === record)
      const held = order === undefined ? undefined : lines[place(order)]?.[Number(at)]
      if (order?.invoiced === true) return refusal('The order is invoiced: its lines are its invoice’s.')
      if (held === undefined || String(held.version) !== line.version) return refusal('Die Position wurde inzwischen geändert. Lesen Sie den Auftrag neu.')
      righted ||= record === 'order-0'
      held.quantity = quantity
      held.version += 1
      return ok(null)
    },
    invoice: (order) => {
      const at = place(order)
      const invoiced = { ...order, invoiced: true, invoiceNo: `R-2026-0${String(4711 + orders.filter((each) => each.invoiced).length)}` }
      orders[at] = invoiced
      return ok(invoiced)
    },
    invoiceData: (order) => {
      const at = place(order)
      const [name = '', street = '', postcode = '', city = ''] = customers[at] ?? []
      const detail = (lines[at] ?? []).map((line, index) => ({
        line_no: String(index + 1),
        description: line.description,
        quantity: line.quantity,
        unit: line.unit,
        unit_price: line.price,
        amount: digits(amount(line)),
      }))
      return ok(
        read(detail, {
          id: order.number,
          ordered_on: order.orderedOn,
          ...(country === 'CH'
            ? { status: orders[at]?.invoiced === true ? 'invoiced' : 'done' }
            : { performed_on: order.record === 'order-0' ? '2026-09-08' : order.orderedOn }),
          billing_name: name,
          billing_contact: null,
          billing_street: street,
          billing_postcode: postcode,
          billing_city: city,
          invoice_no: order.invoiceNo ?? null,
          invoiced_on: '2026-09-30',
          due_on: '2026-10-30',
          reference: country === 'CH' ? referenceOf(Number(order.number)) : 'RF921163006785',
        }),
      )
    },
    turnoverData: () =>
      ok(
        read(
          MONTHS.flatMap((label, month) =>
            GROUPS.map((name, group) => {
              return {
                month: monthOf(month),
                label,
                name,
                amount: digits(turned(month, group)),
              }
            }),
          ),
        ),
      ),
    openInvoicesData: () => {
      const rows = orders.flatMap((order, at) =>
        order.invoiced
          ? [{ invoice_no: order.invoiceNo ?? '', customer: order.customer, due_on: '2026-10-30', amount: digits(booked(at)), open_amount: digits(booked(at)) }]
          : [],
      )
      return ok(
        read([
          { invoice_no: 'R-2026-04650', customer: 'Hotel Alpenblick AG, Spiez', due_on: '2026-09-12', amount: '1250.40', open_amount: '1250.40' },
          ...rows,
        ]),
      )
    },
  }
}

export const openMemoryFirm: OpenFirm = () => ok(memoryFirm())

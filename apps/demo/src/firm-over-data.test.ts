import { describe, expect, test, vi } from 'vitest'
import encoded from 'virtual:formancy-firm-reports/swiss'
import type { Answer, Firm } from './firm.js'
import { DEMO, FIRM_DAY, openFirmOverData } from './firm-over-data.js'
import { speak } from './speech/speech.js'
import type { Country } from './speech/speech.js'
import { decodeReports } from './reports/reports.js'

/**
 * The firm as Formancy Data's live demo answers it, over a fetch that answers
 * as that demo's Worker and server do: what the page asks, and what it says
 * when it is refused. That the answers are the demo's own is held where they
 * are made (formancy.ai-data's gate) and by opening the page over its image.
 */
const reports = decodeReports(encoded)
interface Asked {
  readonly path: string
  readonly body: Record<string, unknown>
  readonly headers: Headers
}
type Reply = readonly [status: number, body: unknown]
const LINE = {
  record: 'l1',
  version: '4',
  answers: { work_order: 'o1', line_no: 1, article: 'a1', description: 'Kupferrohr 22 mm', unit: 'm', quantity: '4.75', unit_price: '18.35', amount: '87.16' },
}
const ORDER = {
  record: 'o1',
  version: '2',
  answers: {
    id: 6989,
    status: 'done',
    ordered_on: '2026-09-29',
    invoice_no: 'R-2026-06989',
    billing_name: 'Stefan Gisler',
    billing_city: 'Lyss',
    billing_business: true,
    remark: null,
  },
}
const page = (...rows: unknown[]): Reply => [200, { rows, hasMore: false, next: null }]

function demo(answers: Readonly<Record<string, Reply | (() => Reply)>>, country: Country = 'CH') {
  const asked: Asked[] = []
  const ask = vi.fn((input: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
    const path = new URL(typeof input === 'string' ? input : input instanceof URL ? input.href : input.url, 'https://formancy.ai').pathname
    asked.push({ path, body: typeof init?.body === 'string' ? (JSON.parse(init.body) as Record<string, unknown>) : {}, headers: new Headers(init?.headers) })
    const found = Object.entries<Reply | (() => Reply)>({ ...answers, [`${DEMO}/session`]: [200, { token: 'signed', expiresAt: 4_102_444_800 }] }).find(
      ([suffix]) => path.endsWith(suffix),
    )?.[1]
    if (found === undefined) return Promise.reject(new TypeError(`nothing answers ${path}`))
    const [status, body] = typeof found === 'function' ? found() : found
    return Promise.resolve(new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } }))
  })
  return { ask, asked, open: () => openFirmOverData(reports, speak('de').words.refusals, country, ask)() }
}
const held = <T>(answer: Answer<T>): T => {
  if (!answer.ok) throw new Error(answer.says)
  return answer.value
}
const opened = async (...asked: Parameters<typeof demo>) => {
  const at = demo(...asked)
  return { ...at, firm: held<Firm>(await at.open()) }
}

describe('opening a copy', () => {
  // A person made up here, or a token in an address, would be another door
  // into the demo than its own.
  test('signs in as the firm’s bookkeeper, and asks with what it was given', async () => {
    const { asked, firm } = await opened({ '/records/list': page(ORDER) })
    expect(asked[0]).toMatchObject({ path: '/data/demo/session', body: { persona: 'nora' } })
    held(await firm.toInvoice())
    expect(asked[1]?.path).toBe('/data/demo/v1/forms/firm-order/records/list')
    expect(asked[1]?.headers.get('authorization')).toBe('Bearer signed')
  })

  // One server holds both firms' books: the German page asking for Nora's
  // would print the Swiss firm's orders in euro.
  test('signs in as the German firm’s bookkeeper on its page, and asks for that firm’s forms alone', async () => {
    const { asked, firm } = await opened({ '/records/list': page({ ...ORDER, answers: { ...ORDER.answers, billing_business: false } }) }, 'DE')
    expect(asked[0]?.body).toEqual({ persona: 'jonas' })
    const [order] = held(await firm.toInvoice())
    if (order === undefined) throw new Error('no order')
    expect(order.business).toBe(false)
    await Promise.all([firm.lines(order), firm.shifts(order), firm.invoice(order), firm.invoiceData(order), firm.openInvoicesData()])
    await Promise.all([firm.turnoverData(), firm.turnoverYearsData(), firm.contentsData()])
    const forms = asked.slice(1).map(({ path }) => /forms\/([^/]+)/.exec(path)?.[1] ?? path)
    expect(forms.length).toBeGreaterThan(7)
    expect(forms.filter((form) => !form.startsWith('firm-de-'))).toEqual([])
  })

  // Ten copies at once is the demo's bound: the visitor is told to come back,
  // in the page's language, where the Worker says it in English.
  test.each([
    [
      'every copy is taken',
      { '/session': [503, { code: 'unavailable', message: 'No demo server could be started just now.' }] as Reply },
      'Gerade probieren zu viele die Demo aus',
    ],
    // One connection may have three copies (formancy.ai-data 0227), and places are free for others: told that too
    // many are trying it, or that the database did not accept something, a visitor has nothing to do about it.
    [
      'the visitor’s own connection has as many as it may',
      { '/session': [429, { code: 'demo-connection-full', message: 'Your internet connection already runs three demo servers.' }] as Reply },
      'Von Ihrem Internetanschluss aus sind schon so viele Demos offen',
    ],
    // Any other 429 is a limit nobody here knows, and no word on the visitor's connection.
    [
      'something else is asked too often',
      { '/session': [429, { code: 'rate-limited', message: 'Slow down.' }] as Reply },
      'Die Datenbank hat das nicht angenommen',
    ],
    ['a refusal says nothing it can read', { '/session': [429, null] as unknown as Reply }, 'Die Datenbank hat das nicht angenommen'],
    [
      'nothing answers',
      {
        '/session': (): Reply => {
          throw new TypeError('offline')
        },
      },
      'Die Datenbank antwortet nicht',
    ],
    ['the answer holds no token', { '/session': [200, {}] as Reply }, 'Die Datenbank hat das nicht angenommen'],
  ])('says so in German when %s', async (_what, answers, says) => {
    const answer = await demo(answers).open()
    expect(answer).toMatchObject({ ok: false, says: expect.stringContaining(says) as string })
  })
})

describe('the firm', () => {
  test('reads the orders to invoice as the page lists them', async () => {
    const { asked, firm } = await opened({ '/records/list': page(ORDER) })
    expect(held(await firm.toInvoice())).toEqual([
      { record: 'o1', number: '6989', customer: 'Stefan Gisler, Lyss', orderedOn: '2026-09-29', invoiceNo: 'R-2026-06989', invoiced: false, business: true },
    ])
    expect(asked[1]?.body).toMatchObject({ filter: [{ field: 'status', op: 'equals', value: 'done' }] })
  })

  // Data takes a record whole and refuses a stale one: the line goes back as
  // it was read but for its quantity, at the version it was read at.
  test('saves a quantity with the rest of the line as it was read', async () => {
    const { asked, firm } = await opened({ '/firm-order-line/records/list': page(LINE), '/firm-order-line/records/update': [200, { ...LINE, version: '5' }] })
    const [line] = held(
      await firm.lines({ record: 'o1', number: '6989', customer: '', orderedOn: '2026-09-29', invoiceNo: '', invoiced: false, business: true }),
    )
    if (line === undefined) throw new Error('no line')
    expect(line).toMatchObject({ quantity: '4.75', amount: '87.16', version: '4' })
    held(await firm.setQuantity(line, '6.00'))
    expect(asked.at(-1)?.body).toEqual({ record: 'l1', version: '4', answers: { ...LINE.answers, quantity: '6.00' } })
  })

  // A year of five, and what is open of seven thousand invoices: unfiltered,
  // the page would ask for a hundred pages and print them all.
  test('asks for twelve months and for what is open alone', async () => {
    const { asked, firm } = await opened({})
    await firm.turnoverData()
    await firm.openInvoicesData()
    expect(asked.map(({ path }) => path)).toEqual(['/data/demo/session', '/data/demo/v1/forms/firm-turnover-group', '/data/demo/v1/forms/firm-invoice'])
    expect(firm.today).toBe(FIRM_DAY)
  })

  // Each refusal is a sentence about what to do now. A copy that is gone
  // sends the visitor back to the start; anything else leaves the order open.
  test.each([
    ['the copy was deleted', 503, 'unavailable', 'wenige Minuten nach dem letzten Klick', true],
    ['the hour is over', 401, 'invalid-token', 'eine Stunde offen', true],
    ['somebody else was faster', 409, 'changed', 'inzwischen geändert', false],
    ['the order is invoiced', 422, 'declined', 'schon gestellt', false],
    ['the database refuses for another reason', 422, 'check-violation', 'nicht angenommen', false],
  ])('says what to do when %s', async (_what, status, code, says, gone) => {
    const { firm } = await opened({
      '/firm-order-line/records/list': page(LINE),
      '/firm-order-line/records/update': [status, { code, message: 'In English, and of the server.' }],
    })
    const [line] = held(await firm.lines({ record: 'o1', number: '', customer: '', orderedOn: '2026-09-29', invoiceNo: '', invoiced: false, business: true }))
    if (line === undefined) throw new Error('no line')
    expect(await firm.setQuantity(line, '6.00')).toEqual({ ok: false, says: expect.stringContaining(says) as string, gone })
  })
})

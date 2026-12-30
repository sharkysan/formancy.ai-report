import type { DataClient } from '@formancy/data-client'
import { resolveReport } from '@formancy/report-runtime'
import type { ReportDefinition } from '@formancy/report-spec'
import { describe, expect, test } from 'vitest'
import { readReportData } from './read.js'
import type { DataBinding } from './binding.js'
import type { ProviderRead } from './read.js'
import { CURSOR_GONE, dataFixture, ORDER_MENU, orderForms, orderReport } from './test-support.js'
import type { FixtureForm } from './test-support.js'

const HEADER = { form: 'order', record: 'o-1' } as const
const ORDER: DataBinding = { header: HEADER, detail: { form: 'order-line', parent: 'header' } }
const RESOLVE = { creationDate: '2026-10-16T08:00:00Z', timeZone: 'Europe/Zurich' } as const

function read(read: ProviderRead) {
  if (!read.ok) throw new Error(`the provider refused: ${JSON.stringify(read.errors)}`)
  return read.data
}

const lists = (requests: readonly { path: string; body: unknown }[]) =>
  requests.filter((request) => request.path.endsWith('/records/list')).map((request) => request.body)

/** `client`, with `change` made once the first page of lines is answered: what another person does between two pages. */
function changedAfterFirstPage(client: DataClient, change: () => void): DataClient {
  let pages = 0
  return {
    ...client,
    list: async (...args: Parameters<DataClient['list']>) => {
      const page = await client.list(...args)
      if (++pages === 1) change()
      return page
    },
  }
}

describe('readReportData', () => {
  // The provider's one job: what a Data form holds becomes data the runtime
  // renders, without a field the report does not print -- the runtime
  // refuses one, and a column like the warehouse is customer data a report
  // never asked for -- and with a lookup's label rather than its token,
  // which would print as an opaque string. The order is a spec 5 form, as
  // Data publishes one from 0.4.0, and its lines a spec 3 one published
  // before, which Data serves as it was.
  test('reads an order and its lines into data a final render resolves', async () => {
    const fixture = dataFixture(orderForms(), ORDER_MENU)
    const data = read(await readReportData(fixture.client, orderReport(), ORDER))
    expect(data.header).toEqual({ number: 'Q-2026-0042', customer: 'Bäckerei Müller AG', orderedOn: '2026-10-15', total: '3143.00', paid: false })
    expect(data.detail).toEqual(
      [1, 2, 3].map((n) => ({ article: `A-${String(999 + n)}`, quantity: n, amount: `${String(99 + n)}.50`, shippedAt: '2026-10-15T08:30:00Z' })),
    )
    expect(data.completeness).toEqual({ complete: true, captured: 3, cap: 100_000 })
    const resolution = resolveReport(orderReport(), data, { mode: 'final', ...RESOLVE })
    expect(resolution.ok ? resolution.manifest.consistency : resolution.errors).toBe('best-effort')
  })

  // A PDF printed from Data is traced to where its data came from only if
  // the manifest kept beside it says so (0041): the published form each
  // dataset was read from, by the id it was read through. Never the record's
  // token, which spells the record's key (formancy.ai-data 0012), and a
  // key can be the customer's own data.
  test('names the forms it read as the data’s source, which the manifest carries', async () => {
    const fixture = dataFixture(orderForms(), ORDER_MENU)
    const data = read(await readReportData(fixture.client, orderReport(), ORDER))
    expect(data.source).toEqual({ provider: 'formancy-data', forms: { header: 'order', detail: 'order-line' } })
    expect(JSON.stringify(data.source)).not.toContain('o-1')
    const resolution = resolveReport(orderReport(), data, { mode: 'final', ...RESOLVE })
    expect(resolution.ok ? resolution.manifest.source : resolution.errors).toEqual({
      provider: 'formancy-data',
      forms: { header: 'order', detail: 'order-line' },
    })
  })

  // The source names the form the records were read through. Data 0.10.0
  // publishes a form only under its own id, so a server answering another
  // -- or one that is no formancy form id, which no published form has --
  // is not Data 0.10.0: named as it answered, the manifest would say the
  // order came from the invoices, and planned from that form's fields, the
  // read would be another form's. Refused before any record is read, and
  // never by the id it answered.
  test('refuses a form Data answers under another id, before reading a record', async () => {
    for (const id of ['invoice', 'Erika Mustermann', 42, undefined, 'o'.repeat(200)]) {
      const fixture = dataFixture(orderForms(), ORDER_MENU)
      const order = orderForms()['order']!.published
      fixture.answerNext('/v1/forms/order', 200, { ...order, form: { ...order.form, id } })
      const result = await readReportData(fixture.client, orderReport(), ORDER)
      expect(result.ok ? 'read' : result.errors.map(({ path, code }) => ({ path, code })), String(id)).toEqual([{ path: '/header', code: 'unexpected-form' }])
      expect(fixture.requests.filter(({ path }) => path.includes('/records/'))).toEqual([])
      if (!result.ok) expect(JSON.stringify(result.errors)).not.toMatch(/invoice|Erika|ooo/)
    }
    // A binding that names no formancy form id, answered as if one were published under it.
    const order = orderForms()['order']!
    const named = dataFixture(
      { 'Erika Mustermann': { ...order, published: { ...order.published, form: { ...order.published.form, id: 'Erika Mustermann' } } } },
      ORDER_MENU,
    )
    const { detail: _, ...datasets } = orderReport().datasets
    const letter: ReportDefinition = { ...orderReport(), datasets, aggregates: [], regions: { ...orderReport().regions, body: [] } }
    const result = await readReportData(named.client, letter, { header: { form: 'Erika Mustermann', record: 'o-1' } })
    expect(result.ok ? 'read' : result.errors.map(({ path, code }) => ({ path, code }))).toEqual([{ path: '/header', code: 'unexpected-form' }])
    expect(named.requests.filter(({ path }) => path.includes('/records/'))).toEqual([])
  })

  // Data read from no form has no source to name: a source naming none
  // would say the data came from Formancy Data when nothing was read, and
  // the runtime refuses one.
  test('names no source for a report that reads no dataset', async () => {
    const fixture = dataFixture(orderForms(), ORDER_MENU)
    const blank: ReportDefinition = { ...orderReport(), datasets: {}, aggregates: [], regions: { ...orderReport().regions, reportHeader: [], body: [] } }
    const data = read(await readReportData(fixture.client, blank, {}))
    expect(data).toEqual({ completeness: { complete: true, captured: 0 }, consistency: 'best-effort' })
    expect(fixture.requests).toEqual([])
    expect(resolveReport(blank, data, { mode: 'final', ...RESOLVE }).ok).toBe(true)
  })

  // Data 0.10.0 has no snapshot export: the header, each page and each
  // label are read at different moments. Called anything stronger, a
  // report could total lines that were never in one state together.
  test('labels its data best-effort, and asks with the person’s token on every request', async () => {
    const fixture = dataFixture(orderForms(), ORDER_MENU, 'their-own')
    expect(read(await readReportData(fixture.client, orderReport(), ORDER)).consistency).toBe('best-effort')
    expect(fixture.requests.length).toBeGreaterThan(0)
    expect(fixture.requests.every((request) => request.authorization === 'Bearer their-own')).toBe(true)
  })

  // A nullable yes-or-no column is a radio of the strings "true" and
  // "false" in a Data form, and the runtime's boolean is true or false.
  // Passed through, every such report would be refused; read as anything
  // else, "false" would print as yes.
  test('reads a Data yes-or-no as a boolean, and no answer as null', async () => {
    const fixture = dataFixture(orderForms(), ORDER_MENU)
    const second = read(
      await readReportData(fixture.client, orderReport(), { header: { form: 'order', record: 'o-2' }, detail: { form: 'order-line', parent: 'header' } }),
    )
    expect(second.header?.['paid']).toBe(null)
  })

  // A list answers fifty rows a page, and the page after one is asked for
  // after its last row, by the cursor Data gave (formancy.ai-data 0108).
  // Read once, a report of 120 lines would print 50 and call itself
  // complete; asked by an offset, which the 0.10.0 client does not send,
  // every page would be the first.
  test('reads every page, each after the last row of the one before, in the order Data gives them', async () => {
    const fixture = dataFixture(orderForms(120), ORDER_MENU)
    const data = read(await readReportData(fixture.client, orderReport(), ORDER))
    expect(data.detail?.map((row) => row['article'])).toEqual(Array.from({ length: 120 }, (_, index) => `A-${String(1000 + index)}`))
    expect(data.completeness).toEqual({ complete: true, captured: 120, cap: 100_000 })
    expect(lists(fixture.requests).map((body) => (body as { after: unknown }).after)).toEqual([null, 'c1:l-50', 'c1:l-100'])
  })

  // A page continues after its row wherever that row now stands, so lines
  // deleted or added before it between two pages move nothing. Paged by
  // offset, as the provider read Data 0.1.0, two lines deleted from the
  // first page skipped two of the second, and one added printed one twice.
  test('reads each line once when lines before the next page are deleted or added between two pages', async () => {
    for (const change of ['deleted', 'added'] as const) {
      const forms = orderForms(120)
      const line = forms['order-line'] as FixtureForm
      const records = [...line.records]
      const fixture = dataFixture({ ...forms, 'order-line': { ...line, records } }, ORDER_MENU)
      const client = changedAfterFirstPage(fixture.client, () => {
        if (change === 'deleted') records.splice(0, 2)
        else records.unshift({ key: 'l-0', record: 'l-0', version: '1', answers: { ...records[0]!.answers, article: 'A-0999' } })
      })
      const data = read(await readReportData(client, orderReport(), ORDER))
      expect(
        data.detail?.map((row) => row['article']),
        change,
      ).toEqual(Array.from({ length: 120 }, (_, index) => `A-${String(1000 + index)}`))
    }
  })

  // The row a page ended with, deleted before the next page is asked for,
  // leaves Data nowhere to continue, and it refuses the page `409
  // cursor-gone` (formancy.ai-data 0108). Data's own grid starts again at
  // the first page; the provider hands over nothing, as after any refusal,
  // and the host reads again. Lines handed over up to the gap would be a
  // report silently cut short.
  test('refuses the lines when the row a page ended with is gone before the next, handing over nothing', async () => {
    const forms = orderForms(120)
    const line = forms['order-line'] as FixtureForm
    const records = [...line.records]
    const fixture = dataFixture({ ...forms, 'order-line': { ...line, records } }, ORDER_MENU)
    const client = changedAfterFirstPage(fixture.client, () => {
      records.splice(49, 1)
    })
    expect(await readReportData(client, orderReport(), ORDER)).toEqual({
      ok: false,
      errors: [{ path: '/detail', code: 'refused', message: CURSOR_GONE, refusal: { status: 409, code: 'cursor-gone' } }],
    })
  })

  // A cap is how a host bounds what one render reads. Past it the data is
  // incomplete and says so: a final render refuses it, and a preview prints
  // what it has under a label, rather than a report silently cut short.
  test('stops at the cap and says the data is incomplete', async () => {
    const fixture = dataFixture(orderForms(120), ORDER_MENU)
    const data = read(await readReportData(fixture.client, orderReport(), ORDER, { cap: 60 }))
    expect(data.detail).toHaveLength(60)
    expect(data.completeness).toEqual({ complete: false, captured: 60, cap: 60 })
    expect(lists(fixture.requests).map((body) => (body as { limit: number }).limit)).toEqual([50, 10])
    const final = resolveReport(orderReport(), data, { mode: 'final', ...RESOLVE })
    expect(final.ok ? 'resolved' : final.errors.map((error) => error.code)).toEqual(['incomplete'])
    expect(resolveReport(orderReport(), data, { mode: 'preview', ...RESOLVE }).ok).toBe(true)
  })

  // Exactly as many rows as the cap is complete when Data says no more
  // follow; called incomplete, every report that fits its cap exactly
  // would be refused.
  test('calls a list that ends at the cap complete', async () => {
    const fixture = dataFixture(orderForms(100), ORDER_MENU)
    expect(read(await readReportData(fixture.client, orderReport(), ORDER, { cap: 100 })).completeness).toEqual({ complete: true, captured: 100, cap: 100 })
  })

  // A report of one record -- a certificate, a letter -- has no lines, and
  // says it captured none: given any other count, the runtime refuses the
  // data as rows lost on the way. Its source names the one form it read,
  // and no form for a dataset the report does not declare.
  test('reads a report with no detail dataset as one record and no rows', async () => {
    const fixture = dataFixture(orderForms(), ORDER_MENU)
    const { detail: _, ...datasets } = orderReport().datasets
    const letter: ReportDefinition = { ...orderReport(), datasets, aggregates: [], regions: { ...orderReport().regions, body: [] } }
    const data = read(await readReportData(fixture.client, letter, { header: HEADER }))
    expect(data).toEqual({
      header: expect.any(Object),
      completeness: { complete: true, captured: 0 },
      consistency: 'best-effort',
      source: { provider: 'formancy-data', forms: { header: 'order' } },
    })
    expect(resolveReport(letter, data, { mode: 'final', ...RESOLVE }).ok).toBe(true)
  })

  // A page holds at most the rows asked for: Data reads one row past the
  // page and answers `limit` (formancy.ai-data 0108), and the next page
  // continues after the last row it answered. Cut to the rows asked for,
  // a longer page would lose the rest for good, and the report would print
  // short and call itself complete; on the last page asked for at the cap,
  // the same. Refused, nothing handed over.
  test('refuses a page of more rows than were asked for, handing over nothing', async () => {
    const forms = orderForms(120)
    const line = forms['order-line'] as FixtureForm
    const longer = dataFixture(forms, ORDER_MENU)
    longer.answerNext('/order-line/records/list', 200, { rows: line.records.slice(0, 51), hasMore: true, next: 'c1:l-51' })
    const first = await readReportData(longer.client, orderReport(), ORDER)
    expect(first.ok ? 'read' : first.errors.map(({ path, code }) => ({ path, code }))).toEqual([{ path: '/detail', code: 'unexpected-page' }])
    const atCap = dataFixture(forms, ORDER_MENU)
    const client = changedAfterFirstPage(atCap.client, () => {
      atCap.answerNext('/order-line/records/list', 200, { rows: line.records.slice(50, 70), hasMore: false, next: null })
    })
    const last = await readReportData(client, orderReport(), ORDER, { cap: 60 })
    expect(last.ok ? 'read' : last.errors.map(({ path, code }) => ({ path, code }))).toEqual([{ path: '/detail', code: 'unexpected-page' }])
  })

  // A page asked for after a row holds only rows after it, so it never
  // ends on that row (formancy.ai-data 0108). One that does is a server
  // answering the same place again: followed, the provider would ask after
  // the same cursor until the cap, a request for every page it holds, adding
  // the rows each time. Its rows here have no token, which nothing could
  // compare, so the cursor is what says so.
  test('refuses a page that ends on the row it was asked to continue after', async () => {
    const forms = orderForms(120)
    const line = forms['order-line'] as FixtureForm
    const fixture = dataFixture(forms, ORDER_MENU)
    const unaddressed = line.records.slice(50, 100).map((row) => ({ ...row, record: null }))
    const client = changedAfterFirstPage(fixture.client, () => {
      fixture.answerNext('/order-line/records/list', 200, { rows: unaddressed, hasMore: true, next: 'c1:l-50' })
    })
    const result = await readReportData(client, orderReport(), ORDER)
    expect(result.ok ? 'read' : result.errors.map(({ path, code }) => ({ path, code }))).toEqual([{ path: '/detail', code: 'unexpected-page' }])
  })

  // A row whose key fits no token is in its place with `record: null`
  // (formancy.ai-data 0044), and two such rows are two rows, not one read
  // twice: compared by their missing token, the second would refuse a
  // report that holds no repeated line.
  test('reads rows that have no token once each, wherever they stand, and refuses none of them as repeated', async () => {
    const forms = orderForms(120)
    const line = forms['order-line'] as FixtureForm
    const records = line.records.map((row, index) => (index === 9 || index === 59 ? { ...row, record: null } : row))
    const fixture = dataFixture({ ...forms, 'order-line': { ...line, records } }, ORDER_MENU)
    const data = read(await readReportData(fixture.client, orderReport(), ORDER))
    expect(data.detail?.map((row) => row['article'])).toEqual(Array.from({ length: 120 }, (_, index) => `A-${String(1000 + index)}`))
  })

  // A page may end on a row whose key fits no token: Data spells its cursor
  // from the key, which every row has, and continues after it all the same
  // (formancy.ai-data 0108). A cursor spelt from the token would name every
  // such row alike and continue after the first of them, so the read would
  // see rows of the first page again and be refused for a repeat that
  // never happened.
  test('reads on after a page that ends on a row with no token, by the cursor of its key', async () => {
    const forms = orderForms(120)
    const line = forms['order-line'] as FixtureForm
    const records = line.records.map((row, index) => (index === 9 || index === 49 ? { ...row, record: null } : row))
    const fixture = dataFixture({ ...forms, 'order-line': { ...line, records } }, ORDER_MENU)
    const data = read(await readReportData(fixture.client, orderReport(), ORDER))
    expect(data.detail?.map((row) => row['article'])).toEqual(Array.from({ length: 120 }, (_, index) => `A-${String(1000 + index)}`))
  })

  // A record read on the first page, deleted and created again under its
  // key before the next, comes back under the same token when it sorts
  // after the cursor: two records of two moments, not one line moved.
  // Refused as a repeat all the same, and its message says which of the
  // two it can be, so a host that reads the log is not told a move that
  // did not happen.
  test('refuses a record deleted and created again under its key between two pages, saying so', async () => {
    const forms = orderForms(120)
    const line = forms['order-line'] as FixtureForm
    const records = [...line.records]
    const fixture = dataFixture({ ...forms, 'order-line': { ...line, records } }, ORDER_MENU)
    const sort = [{ field: 'article', direction: 'asc' as const }]
    const client = changedAfterFirstPage(fixture.client, () => {
      const [gone] = records.splice(9, 1)
      records.splice(9, 0, { ...gone!, version: '1', answers: { ...gone!.answers, article: 'A-9999' } })
    })
    const result = await readReportData(client, orderReport(), { ...ORDER, detail: { form: 'order-line', parent: 'header', sort } })
    expect(result.ok ? 'read' : result.errors).toEqual([
      { path: '/detail/120', code: 'repeated-row', message: expect.stringContaining('created again under its key') as unknown },
    ])
  })

  // The row a page ended with, edited so that it moves back in the order
  // between two pages, takes the next page back with it, and every row
  // between its new place and its old is answered again (formancy.ai-data
  // 0108). Printed, the report would total those lines twice and call
  // itself complete; refused, as Data's own export refuses a record that
  // would appear twice, the host reads again. Named by where the row would
  // have stood, never by its token.
  test('refuses a record answered on two pages, as when the row a page ended with moves back in the order', async () => {
    const forms = orderForms(120)
    const line = forms['order-line'] as FixtureForm
    const records = [...line.records]
    const fixture = dataFixture({ ...forms, 'order-line': { ...line, records } }, ORDER_MENU)
    const sort = [{ field: 'article', direction: 'asc' as const }]
    const client = changedAfterFirstPage(fixture.client, () => {
      const at = records.findIndex((row) => row.record === 'l-50')
      const moved = records[at]!
      records[at] = { ...moved, answers: { ...moved.answers, article: 'A-0000' } }
    })
    const result = await readReportData(client, orderReport(), { ...ORDER, detail: { form: 'order-line', parent: 'header', sort } })
    expect(result.ok ? 'read' : result.errors.map(({ path, code }) => ({ path, code }))).toEqual([{ path: '/detail/50', code: 'repeated-row' }])
    expect(JSON.stringify(result)).not.toMatch(/l-1\b|A-1000/)
  })

  // A year's rows of a form that holds five, or the invoices still open: the
  // condition is Data's to apply, on every page, by the fields the person may
  // filter by. One that did not reach the second page would print rows nobody
  // asked for, and one that did not reach Data at all, every row there is.
  test('asks Data for the binding’s filter on every page', async () => {
    const filter = [{ field: 'shippedAt', op: 'not-null' as const }]
    const fixture = dataFixture(orderForms(60), ORDER_MENU)
    const data = read(await readReportData(fixture.client, orderReport(), { ...ORDER, detail: { form: 'order-line', parent: 'header', filter } }))
    expect(data.detail).toHaveLength(60)
    const asked = lists(fixture.requests)
    expect(asked).toHaveLength(2)
    for (const each of asked) expect(each).toMatchObject({ filter, parent: { field: 'order', record: 'o-1' } })
  })

  // A condition Data does not take is Data's to refuse, in its own words, and
  // nothing is handed over: a report without it would be another report.
  test('hands on Data’s refusal of a filter, and no row', async () => {
    const fixture = dataFixture(orderForms(), ORDER_MENU)
    fixture.answerNext('/records/list', 422, { code: 'unfilterable-field', message: 'The records cannot be filtered by "article".' })
    const filter = [{ field: 'article', op: 'equals' as const, value: 'A-1000' }]
    const result = await readReportData(fixture.client, orderReport(), { ...ORDER, detail: { form: 'order-line', parent: 'header', filter } })
    expect(result).toMatchObject({ ok: false, errors: [{ path: '/detail', code: 'refused', refusal: { status: 422, code: 'unfilterable-field' } }] })
  })

  // The order is Data's to apply, by the fields the person may sort by;
  // a host's sort that silently did not reach Data would print the lines
  // in key order and look right.
  test('asks Data for the binding’s order', async () => {
    const fixture = dataFixture(orderForms(3), ORDER_MENU)
    const sort = [{ field: 'article', direction: 'desc' as const }]
    const data = read(await readReportData(fixture.client, orderReport(), { ...ORDER, detail: { form: 'order-line', parent: 'header', sort } }))
    expect(data.detail?.map((row) => row['article'])).toEqual(['A-1002', 'A-1001', 'A-1000'])
    expect(lists(fixture.requests)).toEqual([{ sort, parent: { field: 'order', record: 'o-1' }, after: null, limit: 50 }])
  })

  // `parent: 'header'` reads the header record's children; with no header
  // record there is nothing to read them under, and every line the person
  // may read is not what it asked for.
  test("refuses parent 'header' when the report reads no header", async () => {
    const fixture = dataFixture(orderForms(), ORDER_MENU)
    const { header: _, ...datasets } = orderReport().datasets
    const report = orderReport()
    const lines: ReportDefinition = { ...report, datasets, regions: { ...report.regions, reportHeader: [] } }
    const result = await readReportData(fixture.client, lines, { detail: { form: 'order-line', parent: 'header' } })
    expect(result.ok ? 'read' : result.errors.map(({ path, code }) => ({ path, code }))).toEqual([{ path: '/detail/parent', code: 'unknown-parent' }])
  })

  // A cap past the runtime's own bound would read rows only for the
  // runtime to refuse them all; one under a row is no read at all.
  test('refuses a cap that is not a count the runtime can take', async () => {
    for (const cap of [0, 1.5, 100_001]) {
      const fixture = dataFixture(orderForms(), ORDER_MENU)
      const result = await readReportData(fixture.client, orderReport(), ORDER, { cap })
      expect(result.ok ? 'read' : result.errors.map((error) => error.code)).toEqual(['invalid-cap'])
      expect(fixture.requests).toEqual([])
    }
  })

  // The lines of one order, not every line the person may read: `header`
  // finds the field that makes the lines the order's children in the
  // person's menu. Without it, a quotation would print every order's lines.
  test("reads the header record's children through the field the menu names", async () => {
    const fixture = dataFixture(orderForms(), ORDER_MENU)
    const data = read(await readReportData(fixture.client, orderReport(), ORDER))
    expect(data.detail).toHaveLength(3)
    expect(lists(fixture.requests)).toEqual([{ parent: { field: 'order', record: 'o-1' }, after: null, limit: 50 }])
    const explicit = dataFixture(orderForms(), ORDER_MENU)
    const parent = { field: 'order', record: 'o-2' }
    expect(read(await readReportData(explicit.client, orderReport(), { ...ORDER, detail: { form: 'order-line', parent } })).detail).toHaveLength(2)
    expect(explicit.requests.some((request) => request.path === '/v1/forms')).toBe(false)
  })

  // A detail form the menu does not list as the header form's child, or
  // lists by two fields, has no one answer to "this record's lines". A
  // guess would print the wrong lines; nothing is read instead.
  test('refuses a parent the menu does not name exactly once, before reading a record', async () => {
    const twice = {
      forms: [
        {
          ...ORDER_MENU.forms[0]!,
          children: [
            { form: 'order-line', field: 'order', one: false, when: null },
            { form: 'order-line', field: 'reorder', one: false, when: null },
          ],
        },
      ],
    }
    for (const menu of [{ forms: [] }, twice]) {
      const fixture = dataFixture(orderForms(), menu)
      const result = await readReportData(fixture.client, orderReport(), ORDER)
      expect(result.ok ? 'read' : result.errors.map(({ path, code }) => ({ path, code }))).toEqual([{ path: '/detail/parent', code: 'unknown-parent' }])
      expect(fixture.requests.some((request) => request.path.includes('/records/'))).toBe(false)
    }
  })

  // Which Data form a dataset reads is the host's binding, and the report
  // says which datasets there are. One without the other is a mistake in
  // the binding, found before anything is asked of the server.
  test('refuses a binding that does not match the report’s datasets, without a request', async () => {
    const fixture = dataFixture(orderForms(), ORDER_MENU)
    const unbound = await readReportData(fixture.client, orderReport(), { header: HEADER })
    expect(unbound.ok ? 'read' : unbound.errors.map(({ path, code }) => ({ path, code }))).toEqual([{ path: '/detail', code: 'unbound-dataset' }])
    const { detail: _, ...datasets } = orderReport().datasets
    const headerOnly: ReportDefinition = { ...orderReport(), datasets, aggregates: [], regions: { ...orderReport().regions, body: [] } }
    const undeclared = await readReportData(fixture.client, headerOnly, ORDER)
    expect(undeclared.ok ? 'read' : undeclared.errors.map(({ path, code }) => ({ path, code }))).toEqual([{ path: '/detail', code: 'undeclared-dataset' }])
    expect(fixture.requests).toEqual([])
  })

  // A field the person may not read is absent from every record Data
  // sends them; read anyway, it would be a missing field on every row, and
  // a host could not tell a policy from a typo. The form says what they
  // may read, so the provider says which field before it reads a record.
  test('refuses a field the person may not read on the form, naming it, before reading a record', async () => {
    const fixture = dataFixture(orderForms(), ORDER_MENU)
    const report = orderReport()
    const header = report.datasets.header!
    const nosy: ReportDefinition = {
      ...report,
      datasets: {
        ...report.datasets,
        header: { ...header, fields: [...header.fields, { id: 'internal', type: 'string', label: 'Internal', nullable: true }] },
      },
    }
    const result = await readReportData(fixture.client, nosy, ORDER)
    expect(result.ok ? 'read' : result.errors.map(({ path, code }) => ({ path, code }))).toEqual([{ path: '/header/internal', code: 'unreadable-field' }])
    expect(fixture.requests.some((request) => request.path.includes('/records/'))).toBe(false)
  })

  // A group or a page arranges a record's fields and holds answers of the
  // record; a repeater's fields are answers inside its rows, which no
  // report field is. Read through a group, a field would otherwise be
  // called unreadable; read into a repeater, a report would ask for an
  // answer no record holds at its top.
  test('finds a field inside a group or a page, and none inside a repeater', async () => {
    const forms = orderForms()
    const order = forms['order'] as FixtureForm
    const [number, customer, ...rest] = order.published.form.model.fields
    const fields = [{ key: 'about', type: 'group', fields: [number] }, { key: 'who', type: 'page', fields: [customer] }, ...rest]
    const grouped = { ...order, published: { ...order.published, form: { ...order.published.form, model: { fields } } } } as FixtureForm
    expect(read(await readReportData(dataFixture({ ...forms, order: grouped }, ORDER_MENU).client, orderReport(), ORDER)).header?.['customer']).toBe(
      'Bäckerei Müller AG',
    )
    const repeated = {
      ...grouped,
      published: {
        ...grouped.published,
        form: { ...grouped.published.form, model: { fields: [{ key: 'rows', type: 'repeater', fields: [number] }, customer, ...rest] } },
      },
    } as FixtureForm
    const result = await readReportData(dataFixture({ ...forms, order: repeated }, ORDER_MENU).client, orderReport(), ORDER)
    expect(result.ok ? 'read' : result.errors.map(({ path, code }) => ({ path, code }))).toEqual([{ path: '/header/number', code: 'unreadable-field' }])
  })

  // Data 0.10.0 holds no approved asset, and the runtime prints an image
  // only from one. A token or a file name in an image field would be an
  // address, which nothing here follows.
  test('refuses an image field, which Data 0.10.0 has nothing to fill', async () => {
    const fixture = dataFixture(orderForms(), ORDER_MENU)
    const report = orderReport()
    const header = report.datasets.header!
    const pictured: ReportDefinition = {
      ...report,
      datasets: { ...report.datasets, header: { ...header, fields: [...header.fields, { id: 'number2', type: 'image', label: 'Logo', nullable: true }] } },
    }
    const result = await readReportData(fixture.client, pictured, ORDER)
    expect(result.ok ? 'read' : result.errors.map(({ path, code }) => ({ path, code }))).toEqual([{ path: '/header/number2', code: 'unsupported-field' }])
  })

  // Data offers a person no list of a form whose key they cannot read
  // (formancy.ai-data 0044): asked anyway, the server refuses the first
  // page. Said before, it names the form rather than a page.
  test('refuses a detail form Data offers this person no list of', async () => {
    const forms = orderForms()
    const line = forms['order-line'] as FixtureForm
    const unlisted = { ...forms, 'order-line': { ...line, published: { ...line.published, list: null } } }
    const fixture = dataFixture(unlisted, ORDER_MENU)
    const result = await readReportData(fixture.client, orderReport(), ORDER)
    expect(result.ok ? 'read' : result.errors.map(({ path, code }) => ({ path, code }))).toEqual([{ path: '/detail', code: 'not-listable' }])
  })

  // Data's refusal is the answer -- a record that is gone, a policy that
  // says no, a server that is down -- and its code and sentence are the
  // server's, which never echo a value. A refusal on a later page is still
  // a refusal: no part of the lines is handed over.
  test('passes Data’s refusals on, and hands over nothing after one', async () => {
    const gone = dataFixture(orderForms(), ORDER_MENU)
    const missing = await readReportData(gone.client, orderReport(), { ...ORDER, header: { form: 'order', record: 'o-404' } })
    expect(missing).toEqual({
      ok: false,
      errors: [{ path: '/header', code: 'refused', message: 'No such form or record.', refusal: { status: 404, code: 'not-found' } }],
    })
    const down = dataFixture(orderForms(120), ORDER_MENU)
    let pages = 0
    const client = {
      ...down.client,
      list: async (...args: Parameters<typeof down.client.list>) =>
        ++pages === 2 ? { ok: false as const, status: 503, code: 'unavailable', message: 'The database is not answering.' } : down.client.list(...args),
    }
    const partial = await readReportData(client, orderReport(), ORDER)
    expect(partial).toEqual({
      ok: false,
      errors: [{ path: '/detail', code: 'refused', message: 'The database is not answering.', refusal: { status: 503, code: 'unavailable' } }],
    })
    // The form, the menu and a label are Data's answers too.
    for (const [suffix, path] of [
      ['/v1/forms/order', '/header'],
      ['/v1/forms', '/detail/parent'],
      ['/lookups/customers/resolve', '/header'],
    ] as const) {
      const fixture = dataFixture(orderForms(), ORDER_MENU)
      fixture.answerNext(suffix, 403, { code: 'forbidden', message: 'This person may not do that.' })
      const result = await readReportData(fixture.client, orderReport(), ORDER)
      expect(result).toEqual({
        ok: false,
        errors: [{ path, code: 'refused', message: 'This person may not do that.', refusal: { status: 403, code: 'forbidden' } }],
      })
    }
  })

  // A label the person may not see is left out of Data's answer, not an
  // error there. Printed as nothing it would be a silently dropped value,
  // and printed as the token an opaque one; the report is refused, naming
  // the field and never the token.
  test('refuses a lookup whose label the person may not see, naming the field and not the value', async () => {
    const fixture = dataFixture(orderForms(), ORDER_MENU)
    fixture.answerNext('/lookups/customers/resolve', 200, { rows: [] })
    const result = await readReportData(fixture.client, orderReport(), ORDER)
    expect(result.ok ? 'read' : result.errors).toEqual([
      { path: '/header/customer', code: 'unresolved-label', message: 'one value of customer names a record whose label this person may not see' },
    ])
    expect(JSON.stringify(result)).not.toContain('c-9')
    // In the lines, the first row that holds one, and how many there are.
    const forms = orderForms(4)
    const line = forms['order-line'] as FixtureForm
    const lines = dataFixture({ ...forms, 'order-line': { ...line, labels: { orders: {} } } }, ORDER_MENU)
    const report = orderReport()
    const detail = report.datasets.detail!
    const withOrder: ReportDefinition = {
      ...report,
      datasets: { ...report.datasets, detail: { ...detail, fields: [...detail.fields, { id: 'order', type: 'string', label: 'Order', nullable: false }] } },
    }
    const many = await readReportData(lines.client, withOrder, ORDER)
    expect(many.ok ? 'read' : many.errors).toEqual([
      { path: '/detail/0/order', code: 'unresolved-label', message: '4 values of order name records whose label this person may not see' },
    ])
  })

  // One page's tokens for one lookup fit one resolve (formancy.ai-data
  // 0044); more in one request, and Data refuses it. Tokens are asked once
  // each, however many rows hold them.
  test('resolves labels at most fifty tokens a request, each token once', async () => {
    const forms = orderForms(120)
    const line = forms['order-line'] as FixtureForm
    const labels = Object.fromEntries(Array.from({ length: 60 }, (_, index) => [`o-${String(index)}`, `Order ${String(index)}`]))
    const records = line.records.map((row, index) => ({ ...row, answers: { ...row.answers, order: `o-${String(index % 60)}` } }))
    const fixture = dataFixture({ ...forms, 'order-line': { ...line, records, labels: { orders: labels } } }, ORDER_MENU)
    const report = orderReport()
    const lines = report.datasets.detail!
    const withOrder: ReportDefinition = {
      ...report,
      datasets: { ...report.datasets, detail: { ...lines, fields: [...lines.fields, { id: 'order', type: 'string', label: 'Order', nullable: false }] } },
    }
    const data = read(await readReportData(fixture.client, withOrder, { header: HEADER, detail: { form: 'order-line' } }))
    expect(data.detail?.[61]?.['order']).toBe('Order 1')
    const asked = fixture.requests
      .filter((request) => request.path.endsWith('/lookups/orders/resolve'))
      .map((request) => (request.body as { tokens: string[] }).tokens)
    expect(asked.map((tokens) => tokens.length)).toEqual([50, 10])
    expect(new Set(asked.flat()).size).toBe(60)
  })

  // A host that gives up -- the person closed the page -- stops the reads
  // still to come; Data stops a lookup's statement when its request is
  // abandoned (formancy.ai-data 0061). Swallowed, the abort would surface
  // as a refusal the host never caused.
  test('stops on an abort, rejecting with the abort', async () => {
    const fixture = dataFixture(orderForms(120), ORDER_MENU)
    const controller = new AbortController()
    controller.abort()
    await expect(readReportData(fixture.client, orderReport(), ORDER, { signal: controller.signal })).rejects.toThrow(/abort/i)
    expect(fixture.requests).toEqual([])
  })

  // The provider reads `datasets` and nothing else of the report; a
  // malformed one would throw from deep inside it. The runtime would refuse
  // it later anyway, and nothing is asked of Data first.
  test('refuses a report report-spec refuses, without a request', async () => {
    const fixture = dataFixture(orderForms(), ORDER_MENU)
    const result = await readReportData(
      fixture.client,
      { ...orderReport(), datasets: { header: { id: 'order', fields: 'all' } } } as unknown as ReportDefinition,
      ORDER,
    )
    expect(result.ok ? 'read' : result.errors.map(({ path, code }) => ({ path, code }))).toEqual([{ path: '', code: 'invalid-report' }])
    expect(fixture.requests).toEqual([])
  })

  // The runtime holds every value to its field's type, once (0010). A value
  // the provider passes through that breaks the report's contract -- a
  // decimal with more digits than the report's scale -- is the runtime's
  // to refuse, and it does; the provider rounds nothing.
  test('hands a value over as Data gave it, for the runtime to judge', async () => {
    const forms = orderForms()
    const order = forms['order'] as FixtureForm
    const precise = order.records.map((row) => ({ ...row, answers: { ...row.answers, total: '3143.0049' } }))
    const fixture = dataFixture({ ...forms, order: { ...order, records: precise } }, ORDER_MENU)
    const data = read(await readReportData(fixture.client, orderReport(), ORDER))
    expect(data.header?.['total']).toBe('3143.0049')
    const resolution = resolveReport(orderReport(), data, { mode: 'final', ...RESOLVE })
    expect(resolution.ok ? 'resolved' : resolution.errors.map(({ path }) => path)).toEqual(['/header/total'])
  })
})

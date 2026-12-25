import { orderInvoiceData, readPdf } from '@formancy/report-corpus'
import { cleanup, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import axe from 'axe-core'
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'
import encoded from 'virtual:formancy-firm-reports'
import type { PdfLoading } from '../../studio/src/preview/pdf-document.js'
import { FORMANCY_DATA_PAGE, LEGAL_NOTICE, PRIVACY_NOTICE } from '../../pages/src/links.js'
import { Demo } from './demo.js'
import type { Firm, OpenFirm } from './firm.js'
import { decodeReports } from './reports/reports.js'
import { memoryFirm, openMemoryFirm } from './test-firm.js'

/**
 * The page's whole way, over a firm in memory: what a person does, what the
 * page says, and what the sheet says, read back from the PDF the real
 * runtime and renderer printed (0003). PDF.js draws nothing in jsdom, so the
 * canvas is stood in for and the bytes it was handed are kept.
 */
const laid = vi.hoisted((): { sheets: Uint8Array[] } => ({ sheets: [] }))
vi.mock('../../studio/src/preview/pdf-document.js', () => ({
  loadPdf: (bytes: Uint8Array): PdfLoading => {
    laid.sheets.push(bytes)
    return {
      promise: Promise.resolve({
        pageCount: 1,
        pageSize: () => Promise.resolve({ width: 595, height: 842 }),
        drawPage: () => ({ done: Promise.resolve(), cancel: () => {} }),
      }),
      destroy: () => {},
    }
  },
}))

const plain = (text: string): string => text.replaceAll(/\s+/g, ' ')
/** Every text of the sheet that lies there now. */
async function onPaper(): Promise<string> {
  const bytes = laid.sheets.at(-1)
  if (bytes === undefined) throw new Error('nothing was printed')
  return plain((await readPdf(bytes)).pages.flatMap((page) => page.items.map((item) => item.text)).join('\n'))
}
const settled = (name: string | RegExp) =>
  waitFor(() => expect(screen.getByRole('document', { name })).toHaveProperty('ariaBusy', 'false'), { timeout: 30_000 })
/** A live region that says so: each is on the page before it speaks, which is what a screen reader hears. */
const said = (text: string | RegExp) =>
  waitFor(
    () => {
      const found = screen
        .getAllByRole('status')
        .find(({ textContent }) => (typeof text === 'string' ? plain(textContent).includes(text) : text.test(plain(textContent))))
      if (found === undefined)
        throw new Error(
          `nothing says ${String(text)}: ${screen
            .getAllByRole('status')
            .map(({ textContent }) => textContent)
            .join(' | ')}`,
        )
      return found
    },
    { timeout: 30_000 },
  )

beforeEach(() => {
  laid.sheets.length = 0
  vi.stubGlobal(
    'ResizeObserver',
    class {
      observe(): void {}
      disconnect(): void {}
    },
  )
  vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(800)
  window.scrollTo = vi.fn()
  Element.prototype.scrollIntoView = vi.fn()
  URL.createObjectURL = vi.fn(() => 'blob:sheet')
  URL.revokeObjectURL = vi.fn()
})
afterEach(() => {
  cleanup()
  sessionStorage.clear()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

const show = (open: OpenFirm = openMemoryFirm) => {
  render(<Demo open={open} reports={decodeReports(encoded)} />)
  return userEvent.setup()
}
async function opened(open?: OpenFirm) {
  const user = show(open)
  await user.click(screen.getByRole('button', { name: 'Demo starten' }))
  await screen.findByRole('textbox', { name: 'Arbeitszeit Servicetechniker, Menge in Stunden' })
  await settled('Entwurf der Rechnung')
  return user
}
const noProblem = async (): Promise<void> => {
  // Contrast is the browser's to read: jsdom lays nothing out.
  const { violations } = await axe.run(document.body, { rules: { 'color-contrast': { enabled: false }, region: { enabled: false } } })
  expect(violations.map(({ id, nodes }) => `${id}: ${nodes.map(({ html }) => html).join(' ')}`)).toEqual([])
}

describe('before a copy is opened', () => {
  // An empty page beside a button says nothing of what the button is for.
  test('an example lies on the desk, and nothing has been asked of a server', async () => {
    const open = vi.fn(openMemoryFirm)
    show(open)
    await settled('Eine Beispielrechnung')
    expect(await onPaper()).toContain(String(orderInvoiceData().header?.['billing_name']))
    expect(open).not.toHaveBeenCalled()
    await noProblem()
  })

  // Ten servers may be taken; the page says so and can be asked again.
  test('a copy that cannot be opened is said, and the button stays', async () => {
    let tries = 0
    const user = show(() =>
      (tries += 1) === 1 ? Promise.resolve({ ok: false, says: 'Gerade probieren zu viele die Demo aus.', gone: true }) : openMemoryFirm(),
    )
    await user.click(screen.getByRole('button', { name: 'Demo starten' }))
    expect((await screen.findByRole('alert')).textContent).toBe('Gerade probieren zu viele die Demo aus.')
    await user.click(screen.getByRole('button', { name: 'Demo starten' }))
    await screen.findByRole('textbox', { name: 'Arbeitszeit Servicetechniker, Menge in Stunden' })
    expect(screen.queryByRole('alert')).toBeNull()
  })
})

const hoursField = () => screen.getByRole<HTMLInputElement>('textbox', { name: 'Arbeitszeit Servicetechniker, Menge in Stunden' })
const view = (name: string) => within(screen.getByRole('group', { name: 'Welches Blatt?' })).getByRole('radio', { name })

describe('an order', () => {
  // What the page is for, end to end: the number typed is the number on the
  // sheet, and the sheet that is no invoice yet says so until it is one.
  test('has a quantity righted against the report, says what that did, and is invoiced', async () => {
    const user = await opened()
    const reason = () => plain(screen.getByText(/^Arbeitsrapport:/).textContent)
    expect(reason()).toBe(
      'Arbeitsrapport: 3.25 h am 04.09.2026, 2 h am 08.09.2026, zusammen 5.25 h. Im Auftrag stehen 3.25 h. Ändern Sie «Arbeitszeit Servicetechniker» auf 5.25.',
    )
    expect(await onPaper()).toContain('Entwurf: noch nicht gestellt')
    await user.clear(hoursField())
    await user.type(hoursField(), '5,25{Enter}')
    await said("Gespeichert. Die Rechnung kommt jetzt auf CHF 1'708.70 statt CHF 1'431.95.")
    const righted = await onPaper()
    for (const text of ['5.25', 'CHF 672.00', "CHF 1'708.70"]) expect(righted).toContain(text)
    // Nobody can pay a draft: no slip, and no number that would be missing from the books.
    for (const text of ['Zahlteil', 'R-2026-04711']) expect(righted.replace('Der QR-Zahlteil kommt dazu', '')).not.toContain(text)
    expect(reason()).toContain('zusammen 5.25 h. Das steht auch im Auftrag.')
    expect(document.activeElement).toBe(hoursField())
    await noProblem()

    await user.click(screen.getByRole('button', { name: 'Rechnung stellen' }))
    const outcome = await said("Die Rechnung R-2026-04711 ist gestellt. Betrag: CHF 1'708.70.")
    const invoice = await onPaper()
    expect(invoice).not.toContain('Entwurf')
    for (const text of ['Zahlteil', '1 708.70', 'R-2026-04711']) expect(invoice).toContain(text)
    expect(screen.queryByRole('textbox')).toBeNull()
    // The button that was pressed is gone, and with it the keyboard's place on the page.
    await waitFor(() => expect(document.activeElement).toBe(outcome))
    await noProblem()

    await user.click(screen.getByRole('button', { name: 'Bei den offenen Rechnungen ansehen' }))
    await said(/^2 Rechnungen sind offen, 1 davon überfällig/)
    // The way to it is offered once the list lies there, and not while the invoice itself still does.
    expect(screen.queryByRole('button', { name: 'Zu Ihrer Rechnung' })).toBeNull()
    await settled('Die offenen Rechnungen')
    expect(await onPaper()).toContain('R-2026-04711')
    await noProblem()
  })

  // The one step nobody takes back was taken with a quantity marked wrong
  // beside it, at the old quantity.
  test('is not invoiced while a quantity is none, and the keyboard is put on it', async () => {
    const firm = memoryFirm()
    const [saves, bills] = [vi.spyOn(firm, 'setQuantity'), vi.spyOn(firm, 'invoice')]
    const user = await opened(() => Promise.resolve({ ok: true, value: firm }))
    await user.clear(hoursField())
    await user.type(hoursField(), 'zwei')
    await user.click(screen.getByRole('button', { name: 'Rechnung stellen' }))
    await said('Zuerst die Menge bei «Arbeitszeit Servicetechniker» berichtigen.')
    await said('Schreiben Sie eine Zahl')
    expect(document.activeElement).toBe(hoursField())
    expect(hoursField().getAttribute('aria-invalid')).toBe('true')
    await noProblem()
    await user.keyboard('{Escape}')
    expect(hoursField().value).toBe('3.25')
    expect(hoursField().getAttribute('aria-invalid')).toBe('false')
    expect([saves.mock.calls.length, bills.mock.calls.length]).toEqual([0, 0])
  })

  // Typing and pressing the button at once is how anybody does it: the press
  // was swallowed by the save it set off.
  test('is invoiced at what was typed when the button is pressed straight away', async () => {
    const user = await opened()
    await user.clear(hoursField())
    await user.type(hoursField(), '5.25')
    await user.click(screen.getByRole('button', { name: 'Rechnung stellen' }))
    await said("Die Rechnung R-2026-04711 ist gestellt. Betrag: CHF 1'708.70.")
  })

  // The button was live before the order's own sheet lay there: an invoice of
  // something nobody had seen.
  test('is not invoiced before its draft has been printed', async () => {
    const firm = memoryFirm()
    const data = firm.invoiceData.bind(firm)
    const bills = vi.spyOn(firm, 'invoice')
    let release = (): void => undefined
    const held = new Promise<void>((resolve) => {
      release = resolve
    })
    vi.spyOn(firm, 'invoiceData').mockImplementationOnce(async (order) => {
      await held
      return data(order)
    })
    const user = show(() => Promise.resolve({ ok: true, value: firm }))
    await user.click(screen.getByRole('button', { name: 'Demo starten' }))
    const button = await screen.findByRole('button', { name: 'Rechnung stellen' })
    await user.click(button)
    await said('Der Entwurf ist gleich da.')
    expect(bills).not.toHaveBeenCalled()
    release()
    await said('Auftrag von Hotel Alpenblick AG')
    await user.click(button)
    await said('ist gestellt')
  })

  // The button that started the demo is gone once it runs, and the keyboard
  // was left on nothing where the start had taken its time.
  test('is where the keyboard is once the demo has started', async () => {
    const user = show(async () => {
      await new Promise((resolve) => setTimeout(resolve, 60))
      return { ok: true, value: memoryFirm() }
    })
    await user.click(screen.getByRole('button', { name: 'Demo starten' }))
    const heading = await screen.findByRole('heading', { name: 'Den Auftrag in Rechnung stellen' })
    expect(document.activeElement).toBe(heading)
  })

  // Two quantities one after the other: the second was typed into a field
  // that was locked by the first.
  test('takes the next quantity while one is being saved, and prints both', async () => {
    const user = await opened()
    await user.clear(hoursField())
    await user.type(hoursField(), '5.25{Enter}')
    const pipe = screen.getByRole('textbox', { name: 'Kupferrohr 22 mm, Menge in Metern' })
    await user.clear(pipe)
    await user.type(pipe, '10{Enter}')
    await said(/^Gespeichert\. Die Rechnung kommt jetzt auf/)
    await settled('Entwurf der Rechnung')
    const paper = await onPaper()
    for (const text of ['CHF 672.00', 'CHF 183.50']) expect(paper).toContain(text)
  })

  // A save that did not arrive left what was typed standing beside a red box
  // at the head of the page, which stayed after the next one had worked.
  test('says at the line that a quantity was not saved, and saves it on the next Enter', async () => {
    const firm = memoryFirm()
    vi.spyOn(firm, 'setQuantity').mockResolvedValueOnce({ ok: false, says: 'Die Datenbank antwortet nicht. Prüfen Sie Ihre Verbindung.', gone: false })
    const user = await opened(() => Promise.resolve({ ok: true, value: firm }))
    await user.clear(hoursField())
    await user.type(hoursField(), '5.25{Enter}')
    await said('Nicht gespeichert. Die Datenbank antwortet nicht. Prüfen Sie Ihre Verbindung. Drücken Sie noch einmal Enter.')
    expect(hoursField().value).toBe('5.25')
    await user.click(hoursField())
    await user.keyboard('{Enter}')
    await said('Gespeichert. Die Rechnung kommt jetzt auf')
    expect(screen.queryByText(/Nicht gespeichert/)).toBeNull()
  })

  // Looking at another sheet and back opened another order than the one
  // somebody had chosen.
  test('stays chosen while another sheet is looked at', async () => {
    const user = await opened()
    await user.selectOptions(screen.getByRole('combobox', { name: 'Welcher Auftrag?' }), 'order-2')
    await settled('Entwurf der Rechnung')
    await waitFor(async () => expect(await onPaper()).toContain('Stockwerkeigentümer'), { timeout: 20_000 })
    await user.click(view('Umsatz'))
    await settled('Der Umsatz eines Geschäftsjahrs')
    await user.click(view('Rechnung'))
    await settled('Entwurf der Rechnung')
    expect(screen.getByRole<HTMLSelectElement>('combobox', { name: 'Welcher Auftrag?' }).value).toBe('order-2')
    expect(await onPaper()).toContain('Stockwerkeigentümer')
  })

  // A key held in the list passes ten orders: the sheet and the quantities of
  // one that was passed over stayed, and the button billed another.
  test('is the one chosen last, whatever was read meanwhile', async () => {
    const firm = memoryFirm()
    const read = firm.lines.bind(firm)
    vi.spyOn(firm, 'lines').mockImplementation(async (order) => {
      await new Promise((resolve) => setTimeout(resolve, order.record === 'order-3' ? 400 : 120))
      return read(order)
    })
    const user = await opened(() => Promise.resolve({ ok: true, value: firm }))
    const picker = screen.getByRole('combobox', { name: 'Welcher Auftrag?' })
    for (const record of ['order-1', 'order-2', 'order-3']) await user.selectOptions(picker, record)
    // Nothing to be billed while it is not there yet.
    expect(screen.queryByRole('button', { name: 'Rechnung stellen' })).toBeNull()
    await said('Auftrag von Familie Zbinden, Schwarzenburg')
    expect(screen.getAllByRole('textbox')).toHaveLength(2)
    expect(await onPaper()).toContain('Familie Zbinden')
    await user.click(screen.getByRole('button', { name: 'Rechnung stellen' }))
    // The next number, whichever order is billed first.
    await said('Die Rechnung R-2026-04711 ist gestellt.')
  })

  // A quantity typed and the next order chosen at once: it was lost, or saved
  // to nothing, or compared one customer's invoice with another's.
  test('keeps a quantity typed just before another order was chosen', async () => {
    const user = await opened()
    await user.clear(hoursField())
    await user.type(hoursField(), '5.25')
    const picker = screen.getByRole('combobox', { name: 'Welcher Auftrag?' })
    await user.selectOptions(picker, 'order-3')
    await said('Auftrag von Familie Zbinden')
    expect(screen.queryByText(/statt/)).toBeNull()
    await user.selectOptions(picker, 'order-0')
    await said("Auftrag von Hotel Alpenblick AG, Spiez, CHF 1'708.70.")
    expect(hoursField().value).toBe('5.25')
  })

  // Nothing said that Enter saves, and a phone's keys for numbers may have none.
  test('has a quantity saved by itself once nobody types any more', async () => {
    const user = await opened()
    await user.clear(hoursField())
    await user.type(hoursField(), '5,25')
    await said('Gespeichert. Die Rechnung kommt jetzt auf')
    // What was typed stands as it was typed while the field is written in.
    expect(hoursField().value).toBe('5,25')
    await user.tab()
    expect(hoursField().value).toBe('5.25')
  })

  // The server stops some minutes after the last press: a page that went on
  // showing fields would lose whatever is typed into them.
  test('goes back to the start, saying why, once the copy is gone', async () => {
    const firm: Firm = { ...memoryFirm(), setQuantity: () => Promise.resolve({ ok: false, says: 'Ihre Beispielfirma gibt es nicht mehr.', gone: true }) }
    const user = await opened(() => Promise.resolve({ ok: true, value: firm }))
    await user.clear(hoursField())
    await user.type(hoursField(), '4{Enter}')
    expect((await screen.findByRole('alert')).textContent).toContain('Ihre Beispielfirma gibt es nicht mehr.')
    expect(screen.getByRole('button', { name: 'Demo starten' })).toBeTruthy()
  })
})

describe('the other sheets', () => {
  // Turnover is what was billed: a draft righted moves none, and an invoice
  // is in it at once, which is said, where a bar moves by less than anybody
  // can see.
  test('the turnover takes in the visitor’s invoice, and says by how much', async () => {
    const user = await opened()
    await user.click(view('Umsatz'))
    await said("Im Geschäftsjahr 2025/26 waren es CHF 3'522'900.00 ohne MWST.")
    await noProblem()
    await user.click(view('Rechnung'))
    await user.clear(hoursField())
    await user.type(hoursField(), '5.25{Enter}')
    await said('Gespeichert.')
    await user.click(screen.getByRole('button', { name: 'Rechnung stellen' }))
    await said('ist gestellt')
    await user.click(view('Umsatz'))
    await said(
      "Mit Ihren Rechnungen sind es CHF 3'524'480.66 ohne MWST, das sind CHF 1'580.66 mehr als vorher. Der September 2026 steht auf dem Blatt im Einzelnen.",
    )
    await settled('Der Umsatz eines Geschäftsjahrs')
    expect(await onPaper()).toContain("Im ganzen Jahr CHF 3'524'480.66")
    expect(within(screen.getByRole('table')).getAllByRole('row')).toHaveLength(13)
    await user.click(screen.getByRole('radio', { name: 'Fünf Jahre' }))
    await settled('Der Umsatz von fünf Geschäftsjahren')
    await said(/^Fünf Geschäftsjahre, zusammen .* Davon sind CHF 1'580\.66 aus Ihren Rechnungen, im Sep 26\.$/)
    await noProblem()
  })

  // The rows are the database's own count: a page that typed a number would be believed.
  test('the database is shown by its tables, with the way into Formancy Data', async () => {
    const user = await opened()
    await user.click(view('Datenbank'))
    await said("2 Tabellen mit zusammen 13'845 Zeilen.")
    await settled('Was in der Datenbank steht')
    expect(screen.getByRole('link', { name: 'In Formancy Data öffnen (neuer Tab)' }).getAttribute('href')).toBe('../../data/demo/')
    await noProblem()
  })

  // "Formancy Data" led to formancy.ai/data/ from every view, where nothing is
  // served. No test here can ask formancy.ai: what it can hold is that a link
  // leads where one is known to, each looked at on 25 December 2026.
  test('no link leads where nothing is known to be', async () => {
    const known = [FORMANCY_DATA_PAGE, LEGAL_NOTICE, PRIVACY_NOTICE, '../de/', '../../data/demo/', '#desk', 'blob:sheet']
    const strays = () =>
      screen
        .getAllByRole('link')
        .map((link) => link.getAttribute('href') ?? '')
        .filter((href) => !known.includes(href))
    const user = show()
    expect(strays()).toEqual([])
    await user.click(screen.getByRole('button', { name: 'Demo starten' }))
    await screen.findByRole('heading', { name: 'Den Auftrag in Rechnung stellen' })
    for (const name of ['Rechnung', 'Umsatz', 'Offene Rechnungen', 'Datenbank']) {
      await user.click(view(name))
      expect([name, strays()]).toEqual([name, []])
    }
    expect(screen.getAllByRole('link', { name: 'Formancy Data' }).map((link) => link.getAttribute('href'))).toEqual(Array(3).fill(FORMANCY_DATA_PAGE))
  })

  // A read that failed left "wird gelesen" standing for good.
  test('a sheet that cannot be read is said, with a way to try again', async () => {
    const firm = memoryFirm()
    const user = await opened(() => Promise.resolve({ ok: true, value: firm }))
    vi.spyOn(firm, 'openInvoicesData').mockResolvedValueOnce({ ok: false, says: 'Die Datenbank antwortet nicht. Prüfen Sie Ihre Verbindung.', gone: false })
    await user.click(view('Offene Rechnungen'))
    expect((await screen.findByRole('alert')).textContent).toContain('Die Datenbank antwortet nicht.')
    await user.click(screen.getByRole('button', { name: 'Noch einmal versuchen' }))
    await said('Eine Rechnung ist offen, 1 davon überfällig.')
    expect(screen.queryByRole('alert')).toBeNull()
  })
})

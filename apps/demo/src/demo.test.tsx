import { orderInvoiceData, readPdf } from '@formancy/report-corpus'
import { cleanup, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, test, vi } from 'vitest'
import encoded from 'virtual:formancy-firm-reports/swiss'
import { demoIn, FORMANCY_DATA_PAGE, LEGAL_NOTICE, PRIVACY_NOTICE } from '../../pages/src/links.js'
import { Demo } from './demo.js'
import type { Firm, OpenFirm } from './firm.js'
import { decodeReports } from './reports/reports.js'
import { LANGUAGES } from '../../pages/src/languages.js'
import type { Language } from '../../pages/src/languages.js'
import { firmInWords } from './speech/firm-in-words.js'
import { speak } from './speech/speech.js'
import { memoryFirm, openMemoryFirm } from './test-firm.js'
import { noProblem, onPaper, onThePage, plain, said, settled } from './test-page.js'

/**
 * The page's whole way, over a firm in memory: what a person does, what the
 * page says, and what the sheet says, read back from the PDF the real
 * runtime and renderer printed (0003). PDF.js draws nothing in jsdom, so the
 * canvas is stood in for and the bytes it was handed are kept.
 */
vi.mock('../../studio/src/preview/pdf-document.js', async () => (await import('./test-page.js')).pdfDocument)

onThePage()

const show = (open: OpenFirm = openMemoryFirm, language: Language = 'de') => {
  render(<Demo open={open} reports={decodeReports(encoded)} speech={speak(language)} />)
  return userEvent.setup()
}
async function opened(open?: OpenFirm) {
  const user = show(open)
  await user.click(screen.getByRole('button', { name: 'Demo starten' }))
  await screen.findByRole('textbox', { name: 'Arbeitszeit Servicetechniker, Menge in Stunden' })
  await settled('Entwurf der Rechnung')
  return user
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

  // The press that saves the file is what takes the quantity: until its sheet is printed the link holds the one before, and an
  // invoice was kept that said another sum than the page (as in the Studio, 30 December 2026). Where the database took nothing,
  // no file comes either, but the word at the line.
  test('is saved as it was just typed, when its file is asked for straight away', async () => {
    const files: Blob[] = []
    URL.createObjectURL = vi.fn((file: Blob | MediaSource) => `blob:${String(files.push(file as Blob))}`)
    const saved: string[] = []
    const keep = (event: Event): void => {
      const link = (event.target as Element).closest('a')
      if (link === null || event.defaultPrevented) return
      event.preventDefault()
      saved.push(link.getAttribute('href') ?? '')
    }
    document.addEventListener('click', keep)
    try {
      const firm = memoryFirm()
      const user = await opened(() => Promise.resolve({ ok: true, value: firm }))
      const file = () => screen.getByRole('link', { name: 'PDF herunterladen' })
      // As long as an answer takes that is none: the press is over by then.
      vi.spyOn(firm, 'setQuantity').mockImplementationOnce(
        () => new Promise((answer) => setTimeout(() => answer({ ok: false, says: 'Die Datenbank antwortet nicht.', gone: false }), 200)),
      )
      await user.clear(hoursField())
      await user.type(hoursField(), '5,25')
      await user.click(file())
      await said('Nicht gespeichert. Die Datenbank antwortet nicht.')
      expect(saved).toEqual([])
      await user.type(hoursField(), '{Enter}')
      await said('Gespeichert.')
      await settled('Entwurf der Rechnung')
      expect(saved).toEqual([])
      await user.clear(hoursField())
      await user.type(hoursField(), '7,5')
      await user.click(file())
      expect(saved).toEqual([])
      await waitFor(() => expect(saved).toHaveLength(1), { timeout: 30_000 })
      const kept = await files[Number(saved[0]?.slice('blob:'.length)) - 1]?.arrayBuffer()
      const text = (await readPdf(new Uint8Array(kept ?? []))).pages.flatMap((page) => page.items.map((item) => item.text)).join('\n')
      expect(plain(text)).toContain('7.50')
    } finally {
      document.removeEventListener('click', keep)
    }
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

describe('a page that is loaded again', () => {
  const invoiceOne = async (firm: Firm) => {
    const user = await opened(() => Promise.resolve({ ok: true, value: firm }))
    await user.click(screen.getByRole('button', { name: 'Rechnung stellen' }))
    await said('Die Rechnung R-2026-04711 ist gestellt.')
    cleanup()
  }
  const again = async (firm: Firm, language: Language = 'de') => {
    const user = show(() => Promise.resolve({ ok: true, value: firm }), language)
    const { opening, invoice } = speak(language).words
    expect(screen.getByText(opening.hintAgain)).toBeTruthy()
    await user.click(screen.getByRole('button', { name: opening.resume }))
    await screen.findByRole('button', { name: invoice.issue })
    return user
  }

  // Changing the language loads the page again, and it told somebody who had
  // just made an invoice to make one, with theirs on the sheet beside it.
  test('knows the visitor’s invoice still, in whichever language', async () => {
    const firm = memoryFirm()
    await invoiceOne(firm)
    const user = await again(firm, 'fr')
    const { words, money } = speak('fr')
    const tab = (name: string) => within(screen.getByRole('group', { name: words.whichSheet })).getByRole('radio', { name })
    await user.click(tab(words.views.open.tab))
    await said(/^2 factures sont ouvertes, dont 1 échue/)
    expect(screen.queryByText(words.open.none)).toBeNull()
    await user.click(tab(words.views.turnover.tab))
    await said(plain(words.turnover.yearIs('', money(132_466n), 'septembre 2026')).slice(-90))
  })

  // The demo makes a new firm where the old one is gone: what the tab knew is
  // then somebody else's invoice.
  test('forgets it where the copy is another one', async () => {
    await invoiceOne(memoryFirm())
    const user = await again(memoryFirm())
    await user.click(view('Offene Rechnungen'))
    await said('Eine Rechnung ist offen, 1 davon überfällig.')
    expect(screen.getByText(/^Stellen Sie unter «Rechnung» eine Rechnung/)).toBeTruthy()
    await user.click(view('Umsatz'))
    await said('Im Geschäftsjahr 2025/26 waren es')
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
    await said(/^Fünf Geschäftsjahre, zusammen .* Davon sind CHF 1'580\.66 aus Ihren Rechnungen, im September 2026\.$/)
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
    const known = [FORMANCY_DATA_PAGE, LEGAL_NOTICE, PRIVACY_NOTICE, '../de/', '../../data/demo/', '#desk', 'blob:sheet', 'fr/', 'it/', 'en/', 'deutschland/']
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

  // Over the live database a list takes two seconds to read, and all the while
  // the database's own list lay under "Offene Rechnungen" as though it were them.
  test('the last sheet says that it is the last while the next one is read, and where it cannot be', async () => {
    const firm = memoryFirm()
    const user = await opened(() => Promise.resolve({ ok: true, value: firm }))
    await user.click(view('Datenbank'))
    await said('Tabellen')
    await settled('Was in der Datenbank steht')
    let fail = (): void => undefined
    vi.spyOn(firm, 'openInvoicesData').mockReturnValueOnce(
      new Promise((resolve) => {
        fail = () => resolve({ ok: false, says: 'Die Datenbank antwortet nicht.', gone: false })
      }),
    )
    await user.click(view('Offene Rechnungen'))
    expect(screen.getByRole('document')).toHaveProperty('ariaBusy', 'true')
    fail()
    await screen.findByRole('alert')
    expect(screen.getByRole('document')).toHaveProperty('ariaBusy', 'true')
    await user.click(screen.getByRole('button', { name: 'Noch einmal versuchen' }))
    await settled('Die offenen Rechnungen')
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

describe('in every language', () => {
  /** Where each link leads from the page's own address, without its site. */
  const ways = (language: Language) => {
    const from = `https://formancy.ai/report/demo/${language === 'de' ? '' : `${language}/`}`
    return screen.getAllByRole('link').map((link) => new URL(link.getAttribute('href') ?? '', from).pathname)
  }

  // The whole way in each of the four: a sentence left in the German where a
  // component says it itself, a sheet in another language than the page, an
  // amount the page writes otherwise than the sheet, and a link that is right
  // from one directory and wrong from the one below it.
  test.each(LANGUAGES)('the page and its sheets are in %s, from the order to the year', { timeout: 90_000 }, async (language) => {
    const speech = speak(language)
    const { words, money } = speech
    const german =
      language === 'de'
        ? []
        : [
            'Auftrag',
            'Rechnung',
            'Umsatz',
            'Betrag',
            'Zahlbar',
            'MWST',
            'Geschäftsjahr',
            'Entwurf',
            'Zwischensumme',
            'Tabelle',
            'Heizung',
            'Mär 26',
            'Pausch.',
            'Stk',
          ]
    const clean = async (): Promise<void> => {
      const page = plain(document.body.textContent)
      const paper = await onPaper()
      expect(german.filter((word) => page.includes(word) || paper.includes(word))).toEqual([])
      await noProblem()
    }
    const tab = (of: keyof typeof words.views) =>
      within(screen.getByRole('group', { name: words.whichSheet })).getByRole('radio', { name: words.views[of].tab })
    const user = show(async () => ({ ok: true, value: firmInWords(memoryFirm(), speech) }), language)
    await settled(words.sample.label)
    expect(ways(language)).toEqual(
      expect.arrayContaining([
        `/report/${language}/`,
        '/products/data/',
        ...LANGUAGES.filter((each) => each !== language).map((each) => `/report/${demoIn(each)}`),
      ]) as string[],
    )
    // The page's own language is said and is no way anywhere.
    expect(within(screen.getByRole('navigation', { name: words.languages })).getAllByRole('link')).toHaveLength(LANGUAGES.length - 1)
    await clean()

    await user.click(screen.getByRole('button', { name: words.opening.start }))
    const hours = await screen.findByRole<HTMLInputElement>('textbox', {
      name: `Arbeitszeit Servicetechniker, ${words.invoice.quantityIn(words.units['h']?.full ?? '')}`,
    })
    await settled(words.desk.draft.label)
    expect(hours.value).toBe(speech.shown('3.25'))
    await user.clear(hours)
    await user.type(hours, `${speech.shown('5.25')}{Enter}`)
    await said(plain(words.desk.comesTo(money(170_870n), money(143_195n))))
    expect(await onPaper()).toContain(plain(money(170_870n)))
    await clean()

    await user.click(screen.getByRole('button', { name: words.invoice.issue }))
    await said(plain(words.desk.issued.note('R-2026-04711', money(170_870n), true)))
    await clean()

    await user.click(tab('open'))
    await settled(words.open.sheet.label)
    await clean()
    await user.click(tab('turnover'))
    await settled(words.turnover.yearSheet.label)
    await said(plain(money(158_066n)))
    await clean()
    await user.click(screen.getByRole('radio', { name: words.turnover.years }))
    await settled(words.turnover.yearsSheet.label)
    await clean()
    await user.click(tab('contents'))
    await settled(words.contents.sheet.label)
    expect(ways(language)).toContain('/data/demo/')
  })
})

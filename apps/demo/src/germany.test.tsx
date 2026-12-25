import { readPdf, readPdfObjects } from '@formancy/report-corpus'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, test, vi } from 'vitest'
import encoded from 'virtual:formancy-firm-reports/german'
import { Demo } from './demo.js'
import { readInvoice } from './e-invoice/read.js'
import type { Firm } from './firm.js'
import { decodeReports } from './reports/reports.js'
import { speak } from './speech/speech.js'
import { memoryFirm } from './test-firm.js'
import { laid, noProblem, onPaper, onThePage, plain, said, settled, sheetNow } from './test-page.js'

/**
 * The German firm's page, over a firm in memory: an order becomes an
 * e-invoice for a business and an ordinary one for a person at home, and the
 * data beside the sheet are those in the file the customer is sent, read back
 * here from the PDF the real renderer drew.
 */
vi.mock('../../studio/src/preview/pdf-document.js', async () => (await import('./test-page.js')).pdfDocument)
onThePage()

/** What was put into each file the page offers, by the address it was given. */
const files: Blob[] = []
beforeEach(() => {
  files.length = 0
  URL.createObjectURL = vi.fn((file: Blob | MediaSource) => `blob:${String(files.push(file as Blob))}`)
})
const offered = async (name: string): Promise<Blob> => {
  const link = await screen.findByRole<HTMLAnchorElement>('link', { name })
  const file = files[Number(link.getAttribute('href')?.slice('blob:'.length)) - 1]
  if (file === undefined) throw new Error(`${name} leads to no file`)
  return file
}

const speech = speak('de', 'DE')
const show = (firm: Firm = memoryFirm('DE')) => {
  render(<Demo open={() => Promise.resolve({ ok: true, value: firm })} reports={decodeReports(encoded)} speech={speech} />)
  return userEvent.setup()
}
const HOURS = 'Arbeitszeit Servicetechniker, Menge in Stunden'
async function opened(firm?: Firm) {
  const user = show(firm)
  await user.click(screen.getByRole('button', { name: 'Demo starten' }))
  await screen.findByRole('textbox', { name: HOURS })
  await settled('Entwurf der Rechnung')
  return user
}
const side = (name: 'Blatt (PDF)' | 'Daten (XML)') => within(screen.getByRole('group', { name: 'Ansicht der Rechnung' })).getByRole('radio', { name })
const data = (): string => plain(screen.getByRole('article', { name: 'Daten (XML)' }).textContent)
/** What a term of the data says, by its label. */
const fact = (label: string | RegExp): string => plain(screen.getByText(label, { selector: 'dt' }).nextElementSibling?.textContent ?? '')

describe('the German firm’s page', () => {
  // Whoever looks for an e-invoice looks for its data: they are there before
  // anything is started, and nothing was asked of a server for them.
  test('shows an example’s sheet and its data before a copy is opened', async () => {
    const user = show()
    await settled('Eine Beispielrechnung')
    expect(await onPaper()).toContain('Rechnungsnummer: R-2026-06905')
    await user.click(side('Daten (XML)'))
    expect(fact('Rechnungsnummer')).toBe('R-2026-06905')
    expect(fact('Rechnungsbetrag')).toBe('961,46 €')
    expect(screen.queryByRole('document', { name: 'Eine Beispielrechnung' })).toBeNull()
    await noProblem()
  })

  // There is no German firm in French: a language here would lead to the
  // Swiss firm without a word of it.
  test('leads to the Swiss firm by its country, and offers no language it is not in', async () => {
    show()
    await settled('Eine Beispielrechnung')
    expect(screen.queryByRole('navigation', { name: 'Sprache' })).toBeNull()
    const countries = within(screen.getByRole('navigation', { name: 'Firma in' }))
    expect(countries.getAllByRole('link').map((link) => [link.textContent, link.getAttribute('href')])).toEqual([['Schweiz', '../']])
    expect(countries.getByText('Deutschland').getAttribute('aria-current')).toBe('page')
  })
})

describe('an order of a business', () => {
  // The whole of what the page is there to show: one quantity moves the sheet
  // and the data by the same amount, and the file that is sent holds both.
  test('has its data beside its sheet, moved by the same quantity, and in the file it is invoiced by', async () => {
    const user = await opened()
    // Both sides are laid: turned over later, the data still show what was changed.
    expect(plain(screen.getByText(/^An eine Firma: /).textContent)).toContain('eine E-Rechnung im Format ZUGFeRD')
    await user.click(side('Daten (XML)'))
    expect(data()).toContain('So wird das XML aussehen, sobald die Rechnung gestellt ist.')
    expect(fact('Rechnungsnummer')).toBe('Entwurf')
    const before = fact('Rechnungsbetrag')
    // A draft's data are not to be sent.
    expect(screen.queryByRole('link', { name: 'XML herunterladen' })).toBeNull()

    const hours = screen.getByRole('textbox', { name: HOURS })
    await user.clear(hours)
    await user.type(hours, '5,25{Enter}')
    await said(/^Gespeichert\. Der Rechnungsbetrag ist jetzt .* statt /)
    await waitFor(() => expect(fact('Rechnungsbetrag')).not.toBe(before))
    const total = fact('Rechnungsbetrag')
    expect(await onPaper()).toContain(total)
    // What moved is tinted, and nothing that did not.
    const tinted = [...document.querySelectorAll('.data-sheet .changed')].map(({ textContent }) => plain(textContent))
    expect(tinted).toEqual(expect.arrayContaining(['5,25', '672,00 €', total]))
    expect(tinted).toHaveLength(6)
    await noProblem()

    await user.click(screen.getByRole('button', { name: 'Rechnung stellen' }))
    await said('Das PDF ist eine E-Rechnung: Die Daten stecken als XML darin')
    expect(fact('Rechnungsnummer')).toBe('R-2026-04711')
    expect(fact('Rechnungsbetrag')).toBe(total)
    const xml = await (await offered('XML herunterladen')).text()
    // The file the customer is sent, and not another like it.
    const { embeddedFiles } = await readPdfObjects(sheetNow())
    expect(embeddedFiles.map(({ name }) => name)).toEqual(['factur-x.xml'])
    expect(Buffer.from(embeddedFiles[0]?.specification.embedded?.bytes ?? []).toString('utf8')).toBe(xml)
    expect(plain(speech.money(BigInt(readInvoice(xml).payable.replace('.', ''))))).toBe(total)
    await noProblem()
  })

  // The one thing somebody came for is one press away once it is there, and
  // the button that turned it over turns it back: pressed again it did
  // nothing, and nobody who cannot see was told what had come up.
  test('is turned over to its data once it is issued, the keyboard on them, and back', async () => {
    const user = await opened()
    await user.click(screen.getByRole('button', { name: 'Rechnung stellen' }))
    await said('ist gestellt.')
    await user.click(screen.getByRole('button', { name: 'Daten ansehen' }))
    expect(document.activeElement?.textContent).toBe('Dieselbe Rechnung, wie die Software Ihres Kunden sie liest')
    expect(fact('IBAN')).toBe('DE83 0123 4567 0012 3456 78')
    await user.click(screen.getByRole('button', { name: 'Blatt ansehen' }))
    expect(screen.queryByRole('article', { name: 'Daten (XML)' })).toBeNull()
    expect(screen.getByRole('document', { name: 'Rechnung R-2026-04711' })).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Daten ansehen' })).toBeTruthy()
  })

  // A sheet under its data is laid out nowhere, so every text on it stood at
  // one place: changed there and turned back, it tinted a sentence at its foot
  // and none of its sums.
  test('has the same amounts tinted on its sheet where they were changed with the data up', async () => {
    laid.texts = true
    const user = await opened()
    await user.click(side('Daten (XML)'))
    // The example lay there before: its amounts are not this order's, moved.
    expect(document.querySelectorAll('.data-sheet .changed')).toHaveLength(0)
    const hours = screen.getByRole('textbox', { name: HOURS })
    await user.clear(hours)
    await user.type(hours, '5,25{Enter}')
    await said(/^Gespeichert\. Der Rechnungsbetrag ist jetzt /)
    await waitFor(() => expect(document.querySelectorAll('.data-sheet .changed').length).toBeGreaterThan(0))
    expect(document.querySelectorAll('.sheet-page .changed')).toHaveLength(0)
    await user.click(side('Blatt (PDF)'))
    await waitFor(() => expect(document.querySelectorAll('.sheet-page .changed').length).toBeGreaterThan(0))
  })
})

describe('an order of a person at home', () => {
  // Nobody at home reads XML, and the law asks for none: data shown there
  // would say that they are sent some.
  test('is an ordinary invoice, with the code that pays it and no data', async () => {
    const user = await opened()
    await user.click(side('Daten (XML)'))
    await user.selectOptions(screen.getByRole('combobox', { name: 'Welcher Auftrag?' }), '09.09.2026, Erika Mustermann, Köln')
    expect(await screen.findByText(/^An eine Privatperson: /)).toBeTruthy()
    await settled('Entwurf der Rechnung')
    await waitFor(() => expect(screen.queryByRole('group', { name: 'Ansicht der Rechnung' })).toBeNull())
    const count = laid.sheets.length
    await user.click(await screen.findByRole('button', { name: 'Rechnung stellen' }))
    await said('Bankverbindung und GiroCode stehen unten auf dem Blatt.')
    await waitFor(() => expect(laid.sheets.length).toBeGreaterThan(count))
    const paper = await onPaper()
    expect(paper).toContain('Erika Mustermann')
    expect(paper).toContain('zwei Jahre lang aufzubewahren')
    expect((await readPdfObjects(sheetNow())).embeddedFiles).toEqual([])
    expect((await readPdf(sheetNow())).pages).toHaveLength(1)
    expect(screen.queryByRole('button', { name: 'Daten ansehen' })).toBeNull()
    // And the amount said is the amount the sheet asks for, which no XML says here.
    const amount = /Betrag: ([\d.,]+ €)/.exec(plain((await said('ist gestellt.')).textContent))?.[1] ?? 'none'
    expect(paper).toContain(amount)
    await noProblem()
  })
})

describe('the firm’s lists', () => {
  test('are its own, in euro and in Germany’s words', async () => {
    const user = await opened()
    for (const [tab, label] of [
      ['Umsatz', 'Der Umsatz eines Geschäftsjahrs'],
      ['Offene Rechnungen', 'Die offenen Rechnungen'],
      ['Datenbank', 'Was in der Datenbank steht'],
    ] as const) {
      await user.click(within(screen.getByRole('group', { name: 'Welches Blatt?' })).getByRole('radio', { name: tab }))
      await settled(label)
      const all = `${plain(document.body.textContent)} ${await onPaper()}`
      expect([tab, /CHF|MWST|Haustechnik AG|Nora/.exec(all)?.[0]]).toEqual([tab, undefined])
      expect(screen.queryByRole('group', { name: 'Ansicht der Rechnung' })).toBeNull()
    }
    expect(plain(document.body.textContent)).toContain('Melden Sie sich als Jonas an')
    await noProblem()
  })
})

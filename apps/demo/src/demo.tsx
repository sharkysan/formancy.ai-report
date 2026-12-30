/**
 * The demo of Formancy Data and Formancy Report together: an invented firm in
 * a real database, one copy for each visitor, and its sheets printed from it
 * in the page. The sheet lies in the middle from the start; what to do
 * stands beside it, one thing at a time, in the words of an office.
 */
import { useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react'
import type { ReactElement } from 'react'
import { flushSync } from 'react-dom'
import { FORMANCY_DATA_PAGE, LEGAL_NOTICE, PRIVACY_NOTICE } from '../../pages/src/links.js'
import type { Answer, Firm, OpenFirm } from './firm.js'
import { InvoiceView } from './invoice-view.js'
import { createOrderDesk } from './order-desk.js'
import type { OrderDesk } from './order-desk.js'
import type { Reports } from './reports/reports.js'
import { LANGUAGE, LANGUAGES } from '../../pages/src/languages.js'
import { orderInWords } from './speech/firm-in-words.js'
import { directoryIn, directoryOf, SpeechProvider, useSpeech } from './speech/speech.js'
import type { Country, Speech } from './speech/speech.js'
import type { View } from './speech/words.js'
import { SaveLink } from '../../studio/src/preview/save-link.js'
import { Mark } from '../../studio/src/wordmark.js'
import { DataSheet } from './e-invoice/data-sheet.js'
import { Sheet } from './sheet.js'
import type { Found } from './sheet.js'
import { usePrinter } from './use-printer.js'
import { forget, NOTHING, rememberOpened, rememberVisit, visitOf, wasOpened } from './visit.js'
import type { Visit } from './visit.js'
import type { Lying, Printer } from './use-printer.js'
import { ContentsView, OpenInvoicesView, TurnoverView } from './views.js'

type Refusal = Extract<Answer<unknown>, { ok: false }>
const VIEWS: readonly View[] = ['invoice', 'turnover', 'open', 'contents']
const COUNTRIES: readonly Country[] = ['CH', 'DE']
/** The two sides of an e-invoice: the sheet somebody reads, and the data their software does. */
type Side = 'paper' | 'data'
/** A copy that is open: the firm, the work on its orders, and its year before anybody changed it. */
interface Copy {
  readonly firm: Firm
  readonly desk: OrderDesk
  /** The year before the visitor's first invoice, where they made one before the page was loaded again. */
  readonly before: Visit['before']
}

export interface DemoProps {
  readonly open: OpenFirm
  readonly reports: Reports
  /** The language the page is in, from its address on. */
  readonly speech: Speech
}

export function Demo({ open, reports, speech }: DemoProps): ReactElement {
  const { words, at, language, country } = speech
  const printer = usePrinter(reports.images, speech)
  const { show } = printer
  const [copy, setCopy] = useState<Copy>()
  const [opening, setOpening] = useState(false)
  const [problem, setProblem] = useState('')
  const heading = useRef<HTMLHeadingElement>(null)
  const [side, setSide] = useState<Side>('paper')
  const whose = useId()
  const sides = { side, setSide }

  const lay = useCallback(
    () =>
      show({
        report: reports.invoice,
        data: orderInWords(reports.sample, speech),
        fileName: words.sample.file,
        label: words.sample.label,
        xmlName: words.eInvoice?.file('Beispiel'),
      }),
    [show, reports.invoice, reports.sample, words.sample, words.eInvoice, speech],
  )
  useEffect(() => {
    void lay()
  }, [lay])

  const gone = useCallback(
    (answer: Refusal): void => {
      setProblem(answer.says)
      setCopy(undefined)
      forget()
      void lay()
    },
    [lay],
  )

  const start = async (): Promise<void> => {
    if (opening) return
    setOpening(true)
    setProblem('')
    const answer = await open()
    const visit = answer.ok ? await visitOf(answer.value, country) : NOTHING
    setOpening(false)
    if (!answer.ok) return setProblem(answer.says)
    rememberOpened()
    const desk = createOrderDesk(answer.value, reports, speech, show, gone, visit.mine)
    desk.next()
    setCopy({ firm: answer.value, desk, before: visit.before })
  }

  return (
    <SpeechProvider value={speech}>
      <a className="skip" href="#desk">
        {words.skip}
      </a>
      <header className="demo-bar">
        <a className="wordmark" href={at(`../${language}/`)}>
          <Mark />
          Formancy
        </a>
        <nav className="products-nav" aria-label={words.products}>
          <a href={FORMANCY_DATA_PAGE} hrefLang="en">
            Formancy Data
          </a>
          <a href={at(`../${language}/`)}>Formancy Report</a>
        </nav>
        <nav className="languages countries" aria-labelledby={whose}>
          <span id={whose}>{words.countries.in}</span>
          {COUNTRIES.map((each) => (
            // The page's own is no link: a press on it would load the page again, for nothing.
            <a key={each} {...(each === country ? { 'aria-current': 'page' } : { href: at(directoryIn(each)), hrefLang: `de-${each}` })}>
              {words.countries[each]}
            </a>
          ))}
        </nav>
        {/* The German firm's page is in German alone: a language there would lead to the Swiss firm. */}
        {country === 'DE' ? null : (
          <nav className="languages" aria-label={words.languages}>
            {LANGUAGES.map((each) => (
              <a key={each} lang={each} {...(each === language ? { 'aria-current': 'page' } : { href: at(directoryOf(each)), hrefLang: each })}>
                {LANGUAGE[each].name}
              </a>
            ))}
          </nav>
        )}
      </header>
      {copy === undefined ? (
        <Desk printer={printer} sample found={() => {}} {...sides}>
          <Opening opening={opening} problem={problem} start={() => void start()} />
        </Desk>
      ) : (
        <Work copy={copy} reports={reports} printer={printer} gone={gone} heading={heading} {...sides} />
      )}
      <footer className="demo-foot">
        <p>{words.invented}</p>
        <ul>
          <li>
            <a href={LEGAL_NOTICE}>{words.legal}</a>
          </li>
          <li>
            <a href={PRIVACY_NOTICE}>{words.privacy}</a>
          </li>
        </ul>
      </footer>
    </SpeechProvider>
  )
}

function Opening({ opening, problem, start }: { readonly opening: boolean; readonly problem: string; readonly start: () => void }): ReactElement {
  const { opening: says } = useSpeech().words
  const [again] = useState(wasOpened)
  return (
    <>
      <h1>{says.heading}</h1>
      <div className="step">
        {says.why === undefined ? null : <p>{says.why}</p>}
        <p>{says.tools(<strong>Formancy Data</strong>, <strong>Formancy Report</strong>)}</p>
        <p>{says.firm}</p>
        {problem === '' ? null : (
          <p className="problem-box" role="alert">
            {problem}
          </p>
        )}
        <div className="acts">
          <button type="button" className="act" aria-disabled={opening} onClick={start}>
            {opening ? says.starting : again ? says.resume : says.start}
          </button>
          <p className="hint" role="status">
            {opening ? (again ? says.waitAgain : says.wait) : again ? says.hintAgain : says.hint}
          </p>
        </div>
        <p className="keeps">{says.keeps}</p>
      </div>
    </>
  )
}

/** Which of the two products does what, on every view: it is what the page is there to show. */
function Products({ today }: { readonly today: string }): ReactElement {
  const { words, longDay, at, language } = useSpeech()
  return (
    <p className="products">
      {words.made(
        longDay(today),
        <a href={FORMANCY_DATA_PAGE} hrefLang="en">
          Formancy Data
        </a>,
        <a href={at(`../${language}/`)}>Formancy Report</a>,
      )}
    </p>
  )
}

/** Which side of an e-invoice lies there, wherever somebody was last: it stays as another order is opened. */
interface Sides {
  readonly side: Side
  readonly setSide: (side: Side) => void
}

interface WorkProps extends Sides {
  readonly copy: Copy
  readonly reports: Reports
  readonly printer: Printer
  readonly gone: (answer: Refusal) => void
  readonly heading: React.RefObject<HTMLHeadingElement | null>
}

function Work({ copy: { firm, desk, before: known }, reports, printer, gone, heading, side, setSide }: WorkProps): ReactElement {
  const { words, country } = useSpeech()
  const state = useSyncExternalStore(desk.subscribe, desk.state)
  const [view, setView] = useState<View>('invoice')
  const [before, setBefore] = useState(known)
  const [found, setFound] = useState<{ readonly lying: Lying; readonly at: Found | undefined }>()
  /** Set where a press leads to what is tinted on the next sheet, wherever on it that is. */
  const leads = useRef(false)
  // The year as it stands before anybody rights a quantity, which is what a change is told against.
  useEffect(() => {
    if (known !== undefined) return undefined
    let live = true
    void firm.turnoverData().then((answer) => {
      if (live && answer.ok) setBefore(answer.value.detail ?? [])
    })
    return () => {
      live = false
    }
  }, [firm, known])
  // Whoever changes the language loads the page again: their invoices are theirs still.
  const { mine } = state
  useEffect(() => {
    if (mine.length > 0) rememberVisit({ mine, before }, country)
  }, [mine, before, country])

  const go = (to: View, leading = false): void => {
    if (to === view) return
    setView(to)
    // What was tinted on the sheet that still lies there is none of the next one's, and neither is the way to it.
    setFound(undefined)
    leads.current = leading
    // Another sheet is read from its head, wherever on the last one somebody was.
    if (!leading) scrollTo({ top: 0 })
    if (to === 'invoice') desk.lay()
  }
  /** Where on the page the visitor was when a press took them to the sheet. */
  const [from, setFrom] = useState<number>()
  const toSheet = (where: 'head' | 'foot'): void => {
    const sheet = document.getElementById('blatt')
    const top = sheet?.getBoundingClientRect().top ?? 0
    // Beside what is done its head is in sight already: a page that moves then has lost its reader for nothing.
    if (where === 'head' && top >= 0 && top < innerHeight / 2) return
    setFrom(scrollY)
    if (where === 'head') sheet?.scrollIntoView({ block: 'start' })
    else sheet?.querySelector('.sheet-page:last-child')?.scrollIntoView({ block: 'end' })
  }
  // The button that was pressed is gone: the keyboard goes to what stands in its place, once it stands there.
  useEffect(() => {
    heading.current?.focus()
  }, [heading])
  const drawn = useCallback((lying: Lying, at: Found | undefined): void => {
    setFound({ lying, at })
    if (leads.current && at !== undefined) at.at.scrollIntoView({ block: 'center' })
    if (at !== undefined) leads.current = false
  }, [])
  const reading = { firm, reports, printer, gone, toSheet }
  const name = useId()
  return (
    <Desk
      printer={printer}
      outdated={view === 'invoice' && state.stage !== 'resting'}
      unsaved={view === 'invoice' && (state.problem !== '' || [...state.said.values()].some(({ bad }) => bad))}
      found={drawn}
      from={from}
      side={side}
      setSide={setSide}
    >
      <h1 tabIndex={-1} ref={heading}>
        {words.views[view].heading}
      </h1>
      <fieldset className="choice views">
        <legend className="visually-hidden">{words.whichSheet}</legend>
        <span className="segmented">
          {VIEWS.map((id) => (
            <label key={id} className="segment">
              <input type="radio" name={name} checked={view === id} onChange={() => go(id)} />
              {words.views[id].tab}
            </label>
          ))}
        </span>
      </fieldset>
      {view === 'invoice' ? (
        <InvoiceView
          desk={desk}
          state={state}
          toSheet={(where) => {
            setSide('paper')
            toSheet(where)
          }}
          turned={side === 'data'}
          turn={() => {
            const over = side === 'paper'
            // Laid first, since the keyboard goes to it: what came up is said by its heading.
            flushSync(() => setSide(over ? 'data' : 'paper'))
            toSheet('head')
            if (over) document.querySelector<HTMLElement>('.data-sheet h2')?.focus({ preventScroll: true })
          }}
          toMine={() => {
            setFrom(scrollY)
            go('open', true)
            requestAnimationFrame(() => heading.current?.focus())
          }}
        />
      ) : view === 'turnover' ? (
        <TurnoverView {...reading} before={before} />
      ) : view === 'open' ? (
        <OpenInvoicesView {...reading} mine={state.mine} found={found?.lying === printer.lying ? found?.at : undefined} />
      ) : (
        <ContentsView {...reading} />
      )}
      <Products today={firm.today} />
    </Desk>
  )
}

interface DeskProps extends Sides {
  readonly printer: Printer
  readonly sample?: boolean
  /** Whether the sheet that lies there is no longer the one meant: something is being read, saved or invoiced. */
  readonly outdated?: boolean
  /** A change was not taken, and is said where it was made: the sheet that lies there is not the one that was meant. */
  readonly unsaved?: boolean
  /** Where on the page a press led to the sheet from, which is where the way back goes. */
  readonly from?: number | undefined
  readonly found: (lying: Lying, at: Found | undefined) => void
  readonly children: React.ReactNode
}

/** The two halves of the page: what to do, and the sheet. */
function Desk({ printer, sample = false, outdated = false, unsaved = false, found, from, side, setSide, children }: DeskProps): ReactElement {
  const { words } = useSpeech()
  const beside = useRef<HTMLElement>(null)
  const [enlarged, setEnlarged] = useState(false)
  // How tall the left half is, so that one taller than the window sticks by its foot and not by its head (demo.css).
  useLayoutEffect(() => {
    const element = beside.current
    if (element === null) return undefined
    const measure = (): void => {
      element.style.setProperty('--tall', `${String(element.offsetHeight)}px`)
    }
    const observer = new ResizeObserver(measure)
    observer.observe(element)
    return () => {
      observer.disconnect()
    }
  }, [])
  const { lying, busy } = printer
  /** Whether another sheet is on its way, which is the one to save. */
  const way = { printing: busy || outdated, stopped: unsaved && !busy && !outdated }
  const says = words.eInvoice
  /** The data of what lies there, if it is an e-invoice, and there is somebody to say so. */
  const xml = says === undefined ? undefined : lying?.sheet.xml
  const onData = xml !== undefined && side === 'data'
  const name = useId()
  return (
    <main id="desk" className="desk" tabIndex={-1}>
      <section className="beside" aria-label={words.sheet.beside} ref={beside}>
        {children}
      </section>
      <section className="on-desk" id="blatt" aria-label={words.sheet.sheet}>
        <div className="sheet-tools">
          <p>{sample ? words.sample.caption : (lying?.caption ?? '')}</p>
          <span className="tools">
            {xml === undefined || says === undefined ? null : (
              <fieldset className="choice sides">
                <legend className="visually-hidden">{says.sides}</legend>
                <span className="segmented">
                  {(['paper', 'data'] as const).map((each) => (
                    <label key={each} className="segment">
                      <input type="radio" name={name} checked={side === each} onChange={() => setSide(each)} />
                      {says[each]}
                    </label>
                  ))}
                </span>
              </fieldset>
            )}
            {onData ? null : (
              <button type="button" className="tool enlarge" aria-pressed={enlarged} onClick={() => setEnlarged(!enlarged)}>
                {words.sheet.enlarge}
              </button>
            )}
            {/* On either side: the PDF is the one file to send. */}
            <Download file={lying?.sheet.fileName} type="application/pdf" bytes={lying?.sheet.pdf} says={words.sheet.download} {...way} />
          </span>
        </div>
        {/* Both sides stay laid: whoever turns it over finds what was changed tinted on either. */}
        {xml === undefined || says === undefined ? null : (
          <div className="paper-data" aria-busy={busy || outdated} hidden={!onData}>
            <DataSheet
              xml={xml}
              words={says}
              order={lying?.order}
              issued={lying?.xmlName !== undefined}
              download={<Download file={lying?.xmlName} type="application/xml" bytes={xml} says={says.download} {...way} />}
            />
          </div>
        )}
        <div hidden={onData}>
          <Sheet lying={lying} busy={busy || outdated} shown={!onData} enlarged={enlarged ? 2 : 1} drawn={found} />
        </div>
        {from === undefined ? null : (
          <button type="button" className="tool back" onClick={() => scrollTo({ top: from })}>
            {words.sheet.back}
          </button>
        )}
      </section>
    </main>
  )
}

interface DownloadProps {
  /** What it is called where somebody keeps it; undefined for what is not to be kept, as a draft's data. */
  readonly file: string | undefined
  readonly type: string
  readonly bytes: Uint8Array | string | undefined
  readonly says: string
  readonly printing: boolean
  readonly stopped: boolean
}

function Download({ file, type, bytes, says, printing, stopped }: DownloadProps): ReactElement | null {
  const held = file !== undefined && bytes !== undefined
  const url = useMemo(
    () => (held ? URL.createObjectURL(new Blob([typeof bytes === 'string' ? bytes : bytes.slice()], { type })) : undefined),
    [held, bytes, type],
  )
  useEffect(
    () => () => {
      if (url !== undefined) URL.revokeObjectURL(url)
    },
    [url],
  )
  return url === undefined ? null : (
    <SaveLink className="tool" href={url} file={file ?? ''} printing={printing} stopped={stopped}>
      {says}
    </SaveLink>
  )
}

/**
 * The demo of Formancy Data and Formancy Report together: an invented firm in
 * a real database, one copy for each visitor, and its sheets printed from it
 * in the page. The sheet lies in the middle from the start; what to do
 * stands beside it, one thing at a time, in the words of an office.
 */
import { useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react'
import type { ReactElement } from 'react'
import { FORMANCY_DATA_PAGE, LEGAL_NOTICE, PRIVACY_NOTICE } from '../../pages/src/links.js'
import type { Answer, Firm, OpenFirm } from './firm.js'
import { InvoiceView } from './invoice-view.js'
import { createOrderDesk } from './order-desk.js'
import type { OrderDesk } from './order-desk.js'
import type { Reports } from './reports/reports.js'
import { Sheet } from './sheet.js'
import type { Found } from './sheet.js'
import { usePrinter } from './use-printer.js'
import type { Lying, Printer } from './use-printer.js'
import { ContentsView, OpenInvoicesView, TurnoverView } from './views.js'

type Refusal = Extract<Answer<unknown>, { ok: false }>
type View = 'invoice' | 'turnover' | 'open' | 'contents'
const VIEWS: readonly (readonly [View, string, heading: string])[] = [
  ['invoice', 'Rechnung', 'Den Auftrag in Rechnung stellen'],
  ['turnover', 'Umsatz', 'Was die Firma umsetzt'],
  ['open', 'Offene Rechnungen', 'Wer noch bezahlen muss'],
  ['contents', 'Datenbank', 'Was in der Datenbank steht'],
]
/** Set once a copy was opened in this tab: a reload finds the same copy again, and says so. */
const OPENED = 'formancy-demo-opened'
const remembered = (): boolean => {
  try {
    return sessionStorage.getItem(OPENED) === 'yes'
  } catch {
    return false
  }
}
const remember = (opened: boolean): void => {
  try {
    if (opened) sessionStorage.setItem(OPENED, 'yes')
    else sessionStorage.removeItem(OPENED)
  } catch {
    // A browser that keeps nothing for the page: the button says "open" again, which is as true.
  }
}

/** A copy that is open: the firm, the work on its orders, and its year before anybody changed it. */
interface Copy {
  readonly firm: Firm
  readonly desk: OrderDesk
}

export interface DemoProps {
  readonly open: OpenFirm
  readonly reports: Reports
}

export function Demo({ open, reports }: DemoProps): ReactElement {
  const printer = usePrinter(reports.images)
  const { show } = printer
  const [copy, setCopy] = useState<Copy>()
  const [opening, setOpening] = useState(false)
  const [problem, setProblem] = useState('')
  const heading = useRef<HTMLHeadingElement>(null)

  const lay = useCallback(
    () => show({ report: reports.invoice, data: reports.sample, fileName: 'Beispielrechnung.pdf', label: 'Eine Beispielrechnung' }),
    [show, reports.invoice, reports.sample],
  )
  useEffect(() => {
    void lay()
  }, [lay])

  const gone = useCallback(
    (answer: Refusal): void => {
      setProblem(answer.says)
      setCopy(undefined)
      remember(false)
      void lay()
    },
    [lay],
  )

  const start = async (): Promise<void> => {
    if (opening) return
    setOpening(true)
    setProblem('')
    const answer = await open()
    setOpening(false)
    if (!answer.ok) return setProblem(answer.says)
    remember(true)
    const desk = createOrderDesk(answer.value, reports, show, gone)
    desk.next()
    setCopy({ firm: answer.value, desk })
  }

  return (
    <>
      <a className="skip" href="#desk">
        Zum Inhalt
      </a>
      <header className="demo-bar">
        <a className="wordmark" href="../de/">
          Formancy
        </a>
        <nav aria-label="Die zwei Produkte">
          <a href={FORMANCY_DATA_PAGE}>Formancy Data</a>
          <a href="../de/">Formancy Report</a>
        </nav>
      </header>
      {copy === undefined ? (
        <Desk printer={printer} sample found={() => {}}>
          <Opening opening={opening} problem={problem} start={() => void start()} />
        </Desk>
      ) : (
        <Work copy={copy} reports={reports} printer={printer} gone={gone} heading={heading} />
      )}
      <footer className="demo-foot">
        <p>Formancy Haustechnik AG, ihre Kundschaft und alle Zahlen sind erfunden.</p>
        <ul>
          <li>
            <a href={LEGAL_NOTICE}>Impressum</a>
          </li>
          <li>
            <a href={PRIVACY_NOTICE}>Datenschutz</a>
          </li>
        </ul>
      </footer>
    </>
  )
}

function Opening({ opening, problem, start }: { readonly opening: boolean; readonly problem: string; readonly start: () => void }): ReactElement {
  const [again] = useState(remembered)
  return (
    <>
      <h1>Vom Auftrag zur Rechnung, an einer Beispielfirma ausprobiert</h1>
      <div className="step">
        <p>
          Zwei Werkzeuge arbeiten hier zusammen. <strong>Formancy Data</strong> macht aus einer Datenbank Formulare und Listen, hier für Aufträge und
          Rechnungen. <strong>Formancy Report</strong> druckt daraus Blätter wie dieses. Beides geht genauso mit Ihren eigenen Daten.
        </p>
        <p>Die Firma ist erfunden, die Datenbank ist echt: fünf Jahre Arbeit, und eine eigene Kopie für Sie. Sie können nichts kaputt machen.</p>
        {problem === '' ? null : (
          <p className="problem-box" role="alert">
            {problem}
          </p>
        )}
        <div className="acts">
          <button type="button" className="act" aria-disabled={opening} onClick={start}>
            {opening ? 'Die Demo startet …' : again ? 'Demo weiterführen' : 'Demo starten'}
          </button>
          <p className="hint" role="status">
            {opening
              ? 'Ihre Beispielfirma wird vorbereitet. Das dauert ungefähr fünfzehn Sekunden.'
              : 'Ohne Anmeldung. Wenige Minuten nach Ihrem letzten Klick wird Ihre Kopie gelöscht.'}
          </p>
        </div>
      </div>
    </>
  )
}

/** Which of the two products does what, on every view: it is what the page is there to show. */
function Products({ today }: { readonly today: string }): ReactElement {
  const day = new Intl.DateTimeFormat('de-CH', { dateStyle: 'long', timeZone: 'UTC' }).format(new Date(`${today}T00:00:00Z`))
  return (
    <p className="products">
      In dieser Firma ist heute der {day}. Ihre Daten liest und ändert <a href={FORMANCY_DATA_PAGE}>Formancy Data</a>, das Blatt druckt{' '}
      <a href="../de/">Formancy Report</a> in Ihrem Browser.
    </p>
  )
}

interface WorkProps {
  readonly copy: Copy
  readonly reports: Reports
  readonly printer: Printer
  readonly gone: (answer: Refusal) => void
  readonly heading: React.RefObject<HTMLHeadingElement | null>
}

function Work({ copy: { firm, desk }, reports, printer, gone, heading }: WorkProps): ReactElement {
  const state = useSyncExternalStore(desk.subscribe, desk.state)
  const [view, setView] = useState<View>('invoice')
  const [before, setBefore] = useState<readonly Readonly<Record<string, unknown>>[]>()
  const [found, setFound] = useState<{ readonly lying: Lying; readonly at: Found | undefined }>()
  /** Set where a press leads to what is tinted on the next sheet, wherever on it that is. */
  const leads = useRef(false)
  // The year as it stands before anybody rights a quantity, which is what a change is told against.
  useEffect(() => {
    let live = true
    void firm.turnoverData().then((answer) => {
      if (live && answer.ok) setBefore(answer.value.detail ?? [])
    })
    return () => {
      live = false
    }
  }, [firm])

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
    setFrom(scrollY)
    const sheet = document.getElementById('blatt')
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
    <Desk printer={printer} outdated={view === 'invoice' && state.stage !== 'resting'} found={drawn} from={from}>
      <h1 tabIndex={-1} ref={heading}>
        {VIEWS.find(([id]) => id === view)?.[2]}
      </h1>
      <fieldset className="choice views">
        <legend className="visually-hidden">Welches Blatt?</legend>
        <span className="segmented">
          {VIEWS.map(([id, says]) => (
            <label key={id} className="segment">
              <input type="radio" name={name} checked={view === id} onChange={() => go(id)} />
              {says}
            </label>
          ))}
        </span>
      </fieldset>
      {view === 'invoice' ? (
        <InvoiceView
          desk={desk}
          state={state}
          toSheet={toSheet}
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

interface DeskProps {
  readonly printer: Printer
  readonly sample?: boolean
  /** Whether the sheet that lies there is no longer the one meant: something is being read, saved or invoiced. */
  readonly outdated?: boolean
  /** Where on the page a press led to the sheet from, which is where the way back goes. */
  readonly from?: number | undefined
  readonly found: (lying: Lying, at: Found | undefined) => void
  readonly children: React.ReactNode
}

/** The two halves of the page: what to do, and the sheet. */
function Desk({ printer, sample = false, outdated = false, found, from, children }: DeskProps): ReactElement {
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
  return (
    <main id="desk" className="desk" tabIndex={-1}>
      <section className="beside" aria-label="Was Sie tun können" ref={beside}>
        {children}
      </section>
      <section className="on-desk" id="blatt" aria-label="Das Blatt">
        <div className="sheet-tools">
          <p>{sample ? 'Ein Beispiel. In der Demo liegt hier ein Auftrag, den Sie ändern können.' : (lying?.caption ?? '')}</p>
          <span className="tools">
            <button type="button" className="tool enlarge" aria-pressed={enlarged} onClick={() => setEnlarged(!enlarged)}>
              Vergrössern
            </button>
            <Download lying={lying} />
          </span>
        </div>
        <Sheet lying={lying} busy={busy || outdated} enlarged={enlarged ? 2 : 1} drawn={found} />
        {from === undefined ? null : (
          <button type="button" className="tool back" onClick={() => scrollTo({ top: from })}>
            Zurück
          </button>
        )}
      </section>
    </main>
  )
}

function Download({ lying }: { readonly lying: Lying | undefined }): ReactElement | null {
  const file = useMemo(() => (lying === undefined ? undefined : URL.createObjectURL(new Blob([lying.sheet.pdf.slice()], { type: 'application/pdf' }))), [lying])
  useEffect(
    () => () => {
      if (file !== undefined) URL.revokeObjectURL(file)
    },
    [file],
  )
  return file === undefined ? null : (
    <a className="tool" href={file} download={lying?.sheet.fileName}>
      PDF herunterladen
    </a>
  )
}

/**
 * The first thing to do: an order whose work is done, its quantities against
 * the reports of that work, and its invoice. A quantity is saved when the
 * person leaves its field or presses Enter; what that did to the invoice is
 * said under the line, where they are looking, and tinted on the sheet.
 */
import { useEffect, useId, useRef } from 'react'
import type { ReactElement } from 'react'
import { decimal, francs, hundredths, shownQuantity } from './amounts.js'
import type { Line, Shift } from './firm.js'
import { billedHours } from './order-desk.js'
import type { DeskState, OrderDesk } from './order-desk.js'

export interface InvoiceViewProps {
  readonly desk: OrderDesk
  readonly state: DeskState
  /** Goes to the open invoices, and to the one just made among them. */
  readonly toMine: () => void
  /** Goes to the sheet, or to the foot of it, where its payment part is. */
  readonly toSheet: (where: 'head' | 'foot') => void
}

/** The firm's units in full, for whoever hears a field's name. */
const UNITS: Readonly<Record<string, string>> = { h: 'Stunden', m: 'Metern', Stk: 'Stück', 'Pausch.': 'Pauschalen' }

const day = (iso: string): string => new Intl.DateTimeFormat('de-CH', { dateStyle: 'medium', timeZone: 'UTC' }).format(new Date(`${iso}T00:00:00Z`))

/** What the reports of the work say, and what the order says of it: which line to change, and to what. */
function Hours({ shifts, lines }: { readonly shifts: readonly Shift[]; readonly lines: readonly Line[] }): ReactElement {
  const worked = decimal(shifts.reduce((sum, shift) => sum + hundredths(shift.hours), 0n))
  const billed = billedHours(lines)
  const line = lines.find(({ unit }) => unit === 'h')
  const right = line === undefined || worked === billed
  return (
    // As high whatever it says: the button under it would move from under a finger as a quantity is saved.
    <p className="reason">
      Arbeitsrapport: {shifts.map(({ day: on, hours }) => `${shownQuantity(hours)} h am ${day(on)}`).join(', ')}
      {shifts.length > 1 ? `, zusammen ${shownQuantity(worked)} h` : ''}.{' '}
      {right
        ? 'Das steht auch im Auftrag.'
        : `Im Auftrag stehen ${shownQuantity(billed)} h. Ändern Sie «${line.description}» auf ${shownQuantity(decimal(hundredths(worked) - hundredths(billed) + hundredths(line.quantity)))}.`}
    </p>
  )
}

export function InvoiceView({ desk, state, toMine, toSheet }: InvoiceViewProps): ReactElement {
  const { orders, order, lines, shifts, stage, laid, note, opened, problem } = state
  const picker = useId()
  const fields = useRef(new Map<string, HTMLInputElement>())
  const outcome = useRef<HTMLParagraphElement>(null)
  const picking = useRef<HTMLSelectElement>(null)
  // The button that was pressed is gone once the order is invoiced: the keyboard goes to what came of it.
  const invoiced = order?.invoiced === true && note !== ''
  const before = useRef(invoiced)
  useEffect(() => {
    if (invoiced && !before.current) outcome.current?.focus()
    before.current = invoiced
  }, [invoiced])

  if (problem !== '')
    return (
      <div className="problem-box" role="alert">
        <p>{problem}</p>
        <button type="button" className="tool" onClick={desk.again}>
          Noch einmal versuchen
        </button>
      </div>
    )
  if (order === undefined)
    return (
      <p className="hint" role="status">
        {stage === 'reading' ? 'Die Aufträge werden gelesen …' : 'Alle Rechnungen sind gestellt.'}
      </p>
    )
  const invoicing = stage === 'invoicing'
  const next = (): void => {
    desk.next()
    picking.current?.focus()
  }
  return (
    <div className="step">
      {/* Whoever does not see the sheet change is told whose it is now. */}
      <p className="visually-hidden" role="status">
        {opened}
      </p>
      <div className="ask">
        <label htmlFor={picker}>Welcher Auftrag?</label>
        <select
          id={picker}
          ref={picking}
          value={order.record}
          disabled={invoicing}
          onChange={(event) => {
            const chosen = orders.find(({ record }) => record === event.target.value)
            if (chosen !== undefined) desk.choose(chosen)
          }}
        >
          {(orders.some(({ record }) => record === order.record) ? orders : [order, ...orders]).map((each) => (
            <option key={each.record} value={each.record}>
              {each.customer}, {day(each.orderedOn)}
            </option>
          ))}
        </select>
        <p className="hint">{orders.length} Aufträge sind erledigt und warten auf ihre Rechnung. Der älteste steht zuoberst.</p>
      </div>
      {lines.length === 0 ? (
        <p className="hint" role="status">
          Der Auftrag wird gelesen …
        </p>
      ) : (
        <fieldset className="ask">
          <legend>{order.invoiced ? 'Das steht auf der Rechnung' : 'Stimmen die Mengen?'}</legend>
          {shifts === undefined || order.invoiced ? null : <Hours shifts={shifts} lines={lines} />}
          <ul className="lines">
            {lines.map((line) => (
              <LineRow
                key={line.record}
                line={line}
                state={state}
                desk={desk}
                field={(element) => {
                  if (element === null) fields.current.delete(line.record)
                  else fields.current.set(line.record, element)
                }}
              />
            ))}
          </ul>
        </fieldset>
      )}
      <div className="acts ends">
        <p className="note" role="status" tabIndex={-1} ref={outcome}>
          {note}
        </p>
        {order.invoiced ? (
          <>
            <button type="button" className="act" onClick={toMine}>
              Bei den offenen Rechnungen ansehen
            </button>
            <button type="button" className="tool" onClick={() => toSheet('foot')}>
              QR-Zahlteil ansehen
            </button>
            <button type="button" className="tool" onClick={next}>
              Nächster Auftrag
            </button>
          </>
        ) : lines.length === 0 ? null : (
          <>
            <button
              type="button"
              className="act"
              aria-disabled={invoicing || !laid}
              onClick={() => {
                const wrong = desk.invoice()
                if (wrong !== undefined) fields.current.get(wrong)?.focus()
              }}
            >
              {invoicing ? 'Rechnung wird gestellt …' : 'Rechnung stellen'}
            </button>
            <ToSheet toSheet={toSheet} />
            <p className="hint">Danach gilt die Rechnung, und die Mengen lassen sich nicht mehr ändern.</p>
          </>
        )}
      </div>
    </div>
  )
}

interface LineRowProps {
  readonly line: Line
  readonly state: DeskState
  readonly desk: OrderDesk
  readonly field: (element: HTMLInputElement | null) => void
}

function LineRow({ line, state, desk, field }: LineRowProps): ReactElement {
  const id = useId()
  const said = state.said.get(line.record)
  const held = state.order?.invoiced === true
  return (
    <li className="line">
      {held ? (
        <span>{line.description}</span>
      ) : (
        <label htmlFor={id}>
          {line.description}
          <span className="visually-hidden">, Menge in {UNITS[line.unit] ?? line.unit}</span>
        </label>
      )}
      <span className="line-quantity">
        {held ? (
          shownQuantity(line.quantity)
        ) : (
          <input
            id={id}
            ref={field}
            inputMode="decimal"
            autoComplete="off"
            value={state.typed.get(line.record) ?? shownQuantity(line.quantity)}
            readOnly={state.stage === 'invoicing'}
            aria-invalid={said?.bad === true}
            aria-describedby={`${id}-said`}
            onChange={(event) => {
              desk.type(line, event.target.value)
            }}
            onBlur={() => {
              desk.settle(line)
            }}
            onKeyDown={(event) => {
              if (event.key === 'Enter') desk.settle(line)
              if (event.key === 'Escape') desk.restore(line)
            }}
          />
        )}{' '}
        {line.unit}
      </span>
      <span className="line-amount">{francs(hundredths(line.amount))}</span>
      <span className="line-said" id={`${id}-said`} role="status" data-bad={said?.bad === true}>
        {said?.says ?? ''}
      </span>
    </li>
  )
}

/** On a phone the sheet lies under everything there is to do: the way to it, wherever there is one to see. */
export function ToSheet({ toSheet }: Pick<InvoiceViewProps, 'toSheet'>): ReactElement {
  return (
    <button type="button" className="tool to-sheet" onClick={() => toSheet('head')}>
      Blatt ansehen
    </button>
  )
}

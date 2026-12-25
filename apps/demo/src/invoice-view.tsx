/**
 * The first thing to do: an order whose work is done, its quantities against
 * the reports of that work, and its invoice. A quantity is saved when the
 * person leaves its field or presses Enter; what that did to the invoice is
 * said under the line, where they are looking, and tinted on the sheet.
 */
import { useEffect, useId, useRef } from 'react'
import type { ReactElement } from 'react'
import { decimal, hundredths } from './amounts.js'
import type { Line, Shift } from './firm.js'
import { billedHours } from './order-desk.js'
import type { DeskState, OrderDesk } from './order-desk.js'
import { useSpeech } from './speech/speech.js'

export interface InvoiceViewProps {
  readonly desk: OrderDesk
  readonly state: DeskState
  /** Goes to the open invoices, and to the one just made among them. */
  readonly toMine: () => void
  /** Whether an e-invoice lies there with its data up, and what turns it over. */
  readonly turned: boolean
  readonly turn: () => void
  /** Goes to the sheet, or to the foot of it, where its payment part is. */
  readonly toSheet: (where: 'head' | 'foot') => void
}

/** What the reports of the work say, and what the order says of it: which line to change, and to what. */
function Hours({ shifts, lines }: { readonly shifts: readonly Shift[]; readonly lines: readonly Line[] }): ReactElement {
  const { words, day, shown } = useSpeech()
  const worked = decimal(shifts.reduce((sum, shift) => sum + hundredths(shift.hours), 0n))
  const billed = billedHours(lines)
  const line = lines.find(({ unit }) => unit === 'h')
  const right = line === undefined || worked === billed
  return (
    // As high whatever it says: the button under it would move from under a finger as a quantity is saved.
    <p className="reason">
      {words.invoice.worked(
        shifts.map((shift) => ({ hours: shown(shift.hours), day: day(shift.day) })),
        shifts.length > 1 ? shown(worked) : undefined,
      )}{' '}
      {right
        ? words.invoice.agrees
        : words.invoice.differs(shown(billed), line.description, shown(decimal(hundredths(worked) - hundredths(billed) + hundredths(line.quantity))))}
    </p>
  )
}

export function InvoiceView({ desk, state, toMine, turned, turn, toSheet }: InvoiceViewProps): ReactElement {
  const { words, day } = useSpeech()
  const says = words.invoice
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
          {words.again}
        </button>
      </div>
    )
  if (order === undefined)
    return (
      <p className="hint" role="status">
        {stage === 'reading' ? says.readingOrders : says.allIssued}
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
        <label htmlFor={picker}>{says.which}</label>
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
              {day(each.orderedOn)}, {each.customer}
            </option>
          ))}
        </select>
        <p className="hint">{says.waiting(orders.length)}</p>
        {words.eInvoice === undefined ? null : <p className="whose">{order.business ? words.eInvoice.toBusiness : words.eInvoice.toPerson}</p>}
      </div>
      {lines.length === 0 ? (
        <p className="hint" role="status">
          {says.readingOrder}
        </p>
      ) : (
        <fieldset className="ask">
          <legend>{order.invoiced ? says.onTheInvoice : says.areTheyRight}</legend>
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
            {/* An e-invoice's other side is what its customer is sent it for; everybody else's is paid by the foot of its sheet. */}
            {words.eInvoice !== undefined && order.business ? (
              <>
                <button type="button" className="act" onClick={turn}>
                  {turned ? words.eInvoice.toPaper : words.eInvoice.toData}
                </button>
                <button type="button" className="tool" onClick={toMine}>
                  {says.toMine}
                </button>
              </>
            ) : (
              <>
                <button type="button" className="act" onClick={toMine}>
                  {says.toMine}
                </button>
                <button type="button" className="tool" onClick={() => toSheet('foot')}>
                  {says.toSlip}
                </button>
              </>
            )}
            <button type="button" className="tool" onClick={next}>
              {says.next}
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
              {invoicing ? says.issuing : says.issue}
            </button>
            <ToSheet toSheet={toSheet} />
            <p className="hint">{says.final}</p>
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
  const { words, money, shown } = useSpeech()
  const unit = words.units[line.unit]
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
          <span className="visually-hidden">, {words.invoice.quantityIn(unit?.full ?? line.unit)}</span>
        </label>
      )}
      <span className="line-quantity">
        {held ? (
          shown(line.quantity)
        ) : (
          <input
            id={id}
            ref={field}
            inputMode="decimal"
            autoComplete="off"
            value={state.typed.get(line.record) ?? shown(line.quantity)}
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
        {unit?.short ?? line.unit}
      </span>
      <span className="line-amount">{money(hundredths(line.amount))}</span>
      <span className="line-said" id={`${id}-said`} role="status" data-bad={said?.bad === true}>
        {said?.says ?? ''}
      </span>
    </li>
  )
}

/** On a phone the sheet lies under everything there is to do: the way to it, wherever there is one to see. */
export function ToSheet({ toSheet }: Pick<InvoiceViewProps, 'toSheet'>): ReactElement {
  const { words } = useSpeech()
  return (
    <button type="button" className="tool to-sheet" onClick={() => toSheet('head')}>
      {words.sheet.see}
    </button>
  )
}

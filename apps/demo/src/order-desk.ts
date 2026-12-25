/**
 * The work on one order: its lines, what a person has typed into them, and
 * the way to its invoice. What is saved, read and printed runs one job after
 * the other, in the order it was asked for, so that a quantity typed while
 * another is saved is saved next, and an order is invoiced after its
 * quantities and never instead of them. It outlives the view that shows it:
 * looking at another sheet and back leaves it as it was.
 */
import { decimal, hundredths, readQuantity, slipAmount } from './amounts.js'
import type { Answer, Firm, Line, Order, Shift } from './firm.js'
import type { Mark } from './marks.js'
import { invoiceFor, wordOn } from './reports/reports.js'
import type { Reports } from './reports/reports.js'
import type { Sheet } from './print.js'
import type { Speech } from './speech/speech.js'
import type { Printer } from './use-printer.js'
import type { Mine } from './visit.js'

type Refusal = Extract<Answer<unknown>, { ok: false }>

/** What is said beside a line: what became of its quantity. */
export interface Said {
  readonly says: string
  readonly bad: boolean
}

export interface DeskState {
  readonly orders: readonly Order[]
  readonly order: Order | undefined
  readonly lines: readonly Line[]
  /** The reports of the order's work; undefined until read. */
  readonly shifts: readonly Shift[] | undefined
  /** What stands in a line's field, where it is not the line's quantity. */
  readonly typed: ReadonlyMap<string, string>
  readonly said: ReadonlyMap<string, Said>
  readonly stage: 'reading' | 'resting' | 'saving' | 'invoicing'
  /** Whether this order's own sheet has been printed: nobody invoices what they have not seen. */
  readonly laid: boolean
  /** Whose order lies there and what it comes to, said once it does. */
  readonly opened: string
  /** What came of the last invoicing, or why there was none. */
  readonly note: string
  /** What could not be read, with `again` to try once more. */
  readonly problem: string
  /** The invoices this visitor made, the last one last. */
  readonly mine: readonly Mine[]
}

export interface OrderDesk {
  readonly state: () => DeskState
  readonly subscribe: (heard: () => void) => () => void
  /** Reads the orders to invoice and opens the one that has waited longest. */
  readonly next: () => void
  readonly choose: (order: Order) => void
  readonly type: (line: Line, text: string) => void
  /** Saves what stands in the line's field, or says why it is no quantity. */
  readonly settle: (line: Line) => void
  readonly restore: (line: Line) => void
  /** Invoices the order once every quantity is saved. Answers the record of a line whose quantity is none, which is to be righted first. */
  readonly invoice: () => string | undefined
  /** Prints the order again as it was last printed: another sheet lay there meanwhile. */
  readonly lay: () => void
  readonly again: () => void
}

/** The hours an order's lines bill. */
export const billedHours = (lines: readonly Line[]): string =>
  decimal(lines.reduce((sum, line) => (line.unit === 'h' ? sum + hundredths(line.quantity) : sum), 0n))

const same = (a: string, b: string): boolean => hundredths(a) === hundredths(b)
/** How long nobody types before a quantity is saved by itself: long enough to finish a number, short enough to see that it is taken. */
const PAUSE = 1200

export function createOrderDesk(
  firm: Firm,
  reports: Reports,
  speech: Speech,
  show: Printer['show'],
  gone: (answer: Refusal) => void,
  /** The invoices this visitor made in this copy before the page was loaded again. */
  mine: readonly Mine[] = [],
): OrderDesk {
  const { money, words } = speech
  const says = words.desk
  /** A word of the invoice as this language's sheet prints it. */
  const onSheet = (word: string): string => wordOn(reports.invoice, speech.locale, word)
  const totals: readonly Mark[] = reports.sums.map((word) => ({ row: [onSheet(word)] }))
  let state: DeskState = {
    orders: [],
    order: undefined,
    lines: [],
    shifts: undefined,
    typed: new Map(),
    said: new Map(),
    stage: 'reading',
    laid: false,
    opened: '',
    note: '',
    problem: '',
    mine,
  }
  const heard = new Set<() => void>()
  const set = (part: Partial<DeskState>): void => {
    state = { ...state, ...part }
    for (const each of heard) each()
  }
  /** The amount the last sheet asked for, and what was tinted on it. */
  let due: bigint | undefined
  let marks: (sheet: Sheet) => readonly Mark[] = () => []
  /** Lines saved since the last sheet, which the next one tints. */
  let saved: string[] = []
  /** Every line as it was last read, whichever order lies there now: a quantity typed just before another order is chosen is still its own line's. */
  const known = new Map<string, { readonly line: Line; readonly order: Order }>()
  /** Quantities that are saved by themselves once nobody types any more. */
  const pauses = new Map<string, ReturnType<typeof setTimeout>>()
  const lying = (order: Order): boolean => state.order?.record === order.record
  const learn = (order: Order, lines: readonly Line[]): void => {
    for (const line of lines) known.set(line.record, { line, order })
  }
  let jobs: Promise<void> = Promise.resolve()
  let waiting = 0
  let last: () => Promise<void> = () => Promise.resolve()

  const enqueue = (job: () => Promise<void>): void => {
    waiting += 1
    jobs = jobs.then(job).then(
      () => {
        waiting -= 1
        if (waiting === 0 && state.stage !== 'resting') set({ stage: 'resting' })
      },
      () => {
        waiting -= 1
        set({ stage: 'resting', problem: says.wentWrong })
      },
    )
  }
  /** What could not be read is said with a way to try again; a copy that is gone ends the work. */
  const unread = (answer: Refusal): void => {
    if (answer.gone) gone(answer)
    else set({ problem: answer.says })
  }
  const say = (record: string, says: string, bad = false): void => {
    set({ said: new Map([...state.said, [record, { says, bad }]]) })
  }

  /** Prints the order as it is, if it is still the one that lies there; what it comes to, or undefined where it could not be printed. */
  const print = async (order: Order): Promise<bigint | undefined> => {
    const data = await firm.invoiceData(order)
    if (!lying(order)) return undefined
    if (!data.ok) {
      unread(data)
      return undefined
    }
    const sheet = order.invoiced
      ? {
          report: invoiceFor(reports, order),
          dueBy: reports.invoice,
          fileName: says.issued.file(order.invoiceNo ?? order.number),
          label: says.issued.label(order.invoiceNo ?? ''),
          caption: says.issued.label(order.invoiceNo ?? ''),
          xmlName: order.business ? words.eInvoice?.file(order.invoiceNo ?? order.number) : undefined,
        }
      : {
          report: reports.draft,
          dueBy: reports.invoice,
          fileName: says.draft.file(order.number),
          label: says.draft.label,
          caption: says.draft.label,
        }
    const printed = await show({ ...sheet, order: order.record, sheetAlone: !order.business, data: data.value, marks })
    if (printed === undefined || !lying(order)) return undefined
    if (printed.ok) {
      due = printed.sheet.due
      set({ laid: true })
      return due
    }
    set({ problem: printed.says })
    return undefined
  }

  /** Reads an order and prints it; one that was passed over meanwhile, as by a key held in the list, is not read at all. */
  const open = async (order: Order): Promise<void> => {
    if (!lying(order)) return
    const lines = await firm.lines(order)
    if (!lines.ok) return unread(lines)
    learn(order, lines.value)
    if (!lying(order)) return
    const shifts = await firm.shifts(order)
    if (!shifts.ok) return unread(shifts)
    if (!lying(order)) return
    marks = () => []
    set({ lines: lines.value, shifts: shifts.value, problem: '' })
    const comes = await print(order)
    if (comes !== undefined && lying(order)) set({ opened: says.opened(order.customer, money(comes)) })
  }

  const save = async (record: string, quantity: string, leaveText: boolean): Promise<void> => {
    const found = known.get(record)
    if (found === undefined) return
    const { line, order } = found
    const mine = (): boolean => lying(order)
    const settled = (): void => {
      if (mine() && !leaveText) set({ typed: new Map([...state.typed].filter(([key]) => key !== record)) })
    }
    // Asked twice, by Enter and by leaving the field: what the first of them left to be printed is printed all the same.
    if (same(line.quantity, quantity)) {
      settled()
      return mine() ? reprint(order) : undefined
    }
    if (mine())
      set({
        stage: state.stage === 'invoicing' ? 'invoicing' : 'saving',
        opened: '',
        said: new Map([...[...state.said].filter(([, { bad }]) => bad), [record, { says: says.saving, bad: false }]]),
      })
    const answer = await firm.setQuantity(line, quantity)
    if (!answer.ok && answer.gone) return gone(answer)
    const read = await firm.lines(order)
    if (read.ok) learn(order, read.value)
    if (read.ok && mine()) set({ lines: read.value })
    const stored = read.ok ? read.value.find((each) => each.record === record) : undefined
    // An answer lost on its way may have been a yes: what is stored says.
    if (!answer.ok && (stored === undefined || !same(stored.quantity, quantity))) {
      const why = says.notSaved(answer.says)
      if (mine()) say(record, `${why} ${says.pressAgain}`, true)
      else set({ note: `${order.customer}: ${line.description}. ${why}` })
      return
    }
    if (!mine()) return
    if (!read.ok) return unread(read)
    settled()
    saved.push(record)
    say(record, says.saved)
    return reprint(order)
  }

  /** The rows of the lines saved since the last sheet, and every sum they moved. */
  const changed = (): ((sheet: Sheet) => readonly Mark[]) => {
    const rows = state.lines
      .filter((each) => saved.includes(each.record))
      .map((each): Mark => ({ row: [each.place, each.description], cells: [speech.printed(each.quantity), money(hundredths(each.amount))] }))
    return rows.length === 0 ? () => [] : (sheet) => [...rows, ...totals, ...(sheet.due === undefined ? [] : [{ cells: [slipAmount(sheet.due)] }])]
  }

  /** Prints what was saved and says, at the line saved last, what the invoice comes to; unless another job follows, whose sheet says it all. */
  const reprint = async (order: Order): Promise<void> => {
    const record = saved.at(-1)
    if (record === undefined || waiting > 1) return
    const before = due
    marks = changed()
    saved = []
    const now = await print(order)
    if (before === undefined || now === undefined) return
    say(record, now === before ? says.same : says.comesTo(money(now), money(before)))
  }

  const bill = async (): Promise<void> => {
    const { order } = state
    if (order === undefined || order.invoiced || state.lines.length === 0) return
    if ([...state.said.values()].some(({ bad }) => bad)) return set({ note: says.oneUnsaved })
    const answer = await firm.invoice(order)
    if (!answer.ok) return answer.gone ? gone(answer) : set({ note: says.notIssued(answer.says) })
    const lines = changed()
    saved = []
    marks = (sheet) => [{ cells: [`${onSheet(reports.numbered)}${answer.value.invoiceNo ?? ''}`, answer.value.invoiceNo ?? ''] }, ...lines(sheet)]
    set({ order: answer.value, orders: state.orders.filter(({ record }) => record !== order.record), said: new Map(), note: '' })
    const now = (await print(answer.value)) ?? 0n
    set({
      mine: [...state.mine, { order: answer.value, due: now }],
      note: says.issued.note(answer.value.invoiceNo ?? '', money(now), answer.value.business),
    })
  }

  const start = (order: Order): void => {
    // What was typed and not left yet is saved before the next order lies there.
    for (const line of state.lines) if (state.typed.has(line.record)) settle(line)
    due = undefined
    saved = []
    set({ order, lines: [], shifts: undefined, laid: false, typed: new Map(), said: new Map(), opened: '', note: '', problem: '', stage: 'reading' })
    last = () => open(order)
    enqueue(last)
  }
  const wrongOf = (line: Line): string => {
    const typed = readQuantity(state.typed.get(line.record) ?? line.quantity)
    return typed.ok ? '' : speech.untyped(typed.why)
  }
  /** Saves what is typed; by itself once nobody types any more, which leaves an unfinished number and the text as they stand. */
  const settle = (line: Line, byItself = false): void => {
    clearTimeout(pauses.get(line.record))
    const text = state.typed.get(line.record)
    if (text === undefined || state.order?.invoiced === true) return
    const typed = readQuantity(text)
    if (!typed.ok) return byItself ? undefined : say(line.record, speech.untyped(typed.why), true)
    if (state.said.get(line.record)?.bad === true) set({ said: new Map([...state.said].filter(([key]) => key !== line.record)) })
    enqueue(() => save(line.record, typed.quantity, byItself))
  }

  return {
    state: () => state,
    subscribe: (listener) => {
      heard.add(listener)
      return () => heard.delete(listener)
    },
    next: () => {
      set({ stage: 'reading', problem: '' })
      last = async () => {
        const answer = await firm.toInvoice()
        if (!answer.ok) return unread(answer)
        set({ orders: answer.value, problem: '' })
        const [first] = answer.value
        if (first !== undefined) start(first)
      }
      enqueue(last)
    },
    choose: start,
    type: (line, text) => {
      const typed = new Map(state.typed)
      if (text === speech.shown(line.quantity)) typed.delete(line.record)
      else typed.set(line.record, text)
      set({ typed, note: '', said: new Map([...state.said].filter(([key]) => key !== line.record)) })
      clearTimeout(pauses.get(line.record))
      pauses.set(
        line.record,
        setTimeout(() => {
          settle(line, true)
        }, PAUSE),
      )
    },
    settle: (line) => {
      settle(line)
    },
    restore: (line) => {
      clearTimeout(pauses.get(line.record))
      set({ typed: new Map([...state.typed].filter(([key]) => key !== line.record)), said: new Map([...state.said].filter(([key]) => key !== line.record)) })
    },
    invoice: () => {
      if (state.stage === 'invoicing' || state.order === undefined) return undefined
      const wrong = state.lines.find((line) => wrongOf(line) !== '')
      if (wrong !== undefined) {
        say(wrong.record, wrongOf(wrong), true)
        set({ note: says.first(wrong.description) })
        return wrong.record
      }
      if (!state.laid) {
        set({ note: says.draftComes })
        return undefined
      }
      for (const line of state.lines) if (state.typed.has(line.record)) settle(line)
      set({ stage: 'invoicing', note: says.issuing })
      enqueue(bill)
      return undefined
    },
    lay: () => {
      const { order } = state
      if (order !== undefined && state.lines.length > 0)
        enqueue(async () => {
          await print(order)
        })
    },
    again: () => {
      set({ problem: '', stage: 'reading' })
      enqueue(last)
    },
  }
}

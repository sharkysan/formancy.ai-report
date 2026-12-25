/**
 * The other side of an e-invoice: what the software of whoever is sent it
 * reads, taken from the file itself and laid out for a person. Whatever a
 * change moved is tinted here as it is on the sheet, so that somebody who
 * rights a quantity sees both move by the same amount; what it comes to stands
 * at the top for that, and not where a sheet has it.
 */
import { useEffect, useMemo, useRef } from 'react'
import type { ReactElement, ReactNode } from 'react'
import { hundredths } from '../amounts.js'
import { useSpeech } from '../speech/speech.js'
import type { EInvoiceWords } from '../speech/words.js'
import { readInvoice } from './read.js'
import type { InvoiceRead, Party } from './read.js'

type Fact = readonly [key: string, label: string, value: string]

export interface DataSheetProps {
  readonly xml: string
  readonly words: EInvoiceWords
  /** Whose invoice it is: what lay there before is what a change is told against, if it was this order's. */
  readonly order: string | undefined
  /** Whether it has been issued: a draft shows what its data will be. */
  readonly issued: boolean
  /** Beside the file's own words, the way to keep it; nothing for what is not to be sent. */
  readonly download: ReactNode
}

/** What of `now` is not as it was, by its key; nothing where another invoice lay there before. */
const moved = (now: ReadonlyMap<string, string>, was: ReadonlyMap<string, string> | undefined): ReadonlySet<string> =>
  new Set(was === undefined ? [] : [...now].filter(([key, value]) => was.has(key) && was.get(key) !== value).map(([key]) => key))

export function DataSheet({ xml, words, order, issued, download }: DataSheetProps): ReactElement {
  const { money, day, shown } = useSpeech()
  const invoice = useMemo(() => readInvoice(xml), [xml])
  const amount = (digits: string): string => money(hundredths(digits))
  const says = words.facts
  const address = ({ street, postcode, city }: Party): string => `${street}, ${postcode}\u00a0${city}`
  const invoiced: readonly Fact[] = [
    ['number', says.number, invoice.number],
    ['issued', says.issued, day(invoice.issued)],
    ['delivered', says.delivered, day(invoice.delivered)],
    ['due', says.due, day(invoice.due)],
  ]
  const sums: readonly Fact[] = [
    ['net', says.net, amount(invoice.net)],
    ...invoice.taxes.map((tax): Fact => [`tax-${tax.rate}`, says.tax(tax.rate, amount(tax.basis)), amount(tax.amount)]),
    ['total', says.total, amount(invoice.total)],
    ['payable', says.payable, amount(invoice.payable)],
  ]
  const parties: readonly (readonly [heading: string, facts: readonly Fact[]])[] = [
    [
      says.seller,
      [
        ['seller', says.name, invoice.seller.name],
        ['seller-address', says.address, address(invoice.seller)],
        ...(invoice.seller.vatId === undefined ? [] : [['seller-vat', says.vatId, invoice.seller.vatId] as const]),
      ],
    ],
    [
      says.buyer,
      [
        ['buyer', says.name, invoice.buyer.name],
        ['buyer-address', says.address, address(invoice.buyer)],
      ],
    ],
    [
      says.payment,
      [
        ['iban', says.iban, invoice.iban.replaceAll(/(.{4})(?=.)/g, '$1 ')],
        ['bic', says.bic, invoice.bic],
        ['reference', says.reference, invoice.reference],
      ],
    ],
  ]
  const cells = (line: InvoiceRead['lines'][number]): readonly (readonly [key: string, value: string])[] => [
    [`${line.id}-quantity`, shown(line.quantity)],
    [`${line.id}-unit`, words.units[line.unit] === undefined ? line.unit : `${words.units[line.unit] ?? ''} (${line.unit})`],
    [`${line.id}-price`, amount(line.price)],
    [`${line.id}-amount`, amount(line.amount)],
  ]
  const now = new Map<string, string>([
    ['number', invoice.number],
    ...sums.map(([key, , value]) => [key, value] as const),
    ...invoice.lines.flatMap((line) => cells(line).map(([key, value]) => [key, value] as const)),
  ])
  // Told against what lay there last, if that was this very order's: the next customer's amounts are no change, and neither are the example's.
  const last = useRef<{
    readonly xml: string
    readonly order: string | undefined
    readonly values: ReadonlyMap<string, string>
    readonly changed: ReadonlySet<string>
  }>(undefined)
  const before = order !== undefined && last.current?.order === order ? last.current.values : undefined
  const changed = last.current?.xml === xml ? last.current.changed : moved(now, before)
  useEffect(() => {
    last.current = { xml, order, values: now, changed }
  })
  const tinted = (key: string): string | undefined => (changed.has(key) ? 'changed' : undefined)
  const list = (facts: readonly Fact[]): ReactElement => (
    <dl>
      {facts.map(([key, label, value]) => (
        <div key={key}>
          <dt>{label}</dt>
          <dd>
            <span className={tinted(key)}>{value}</span>
          </dd>
        </div>
      ))}
    </dl>
  )
  return (
    <article className="data-sheet" aria-label={words.data}>
      <h2 tabIndex={-1}>{words.heading}</h2>
      <p>{issued ? words.explained : words.explainedDraft}</p>
      <div className="data-groups">
        <section>
          <h3>{says.invoice}</h3>
          {list(invoiced)}
        </section>
        <section className="data-sums">
          <h3>{says.sums}</h3>
          {list(sums)}
        </section>
      </div>
      <section>
        <h3>{says.lines}</h3>
        {/* Its roles are said: a phone's layout takes the table's from it. */}
        <div className="data-lines">
          <table role="table">
            <thead role="rowgroup">
              <tr role="row">
                {says.columns.map((column, at) => (
                  <th key={column} role="columnheader" scope="col" className={at === 0 || at === 2 ? undefined : 'figure'}>
                    {column}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody role="rowgroup">
              {invoice.lines.map((line) => (
                <tr key={line.id} role="row">
                  <th role="rowheader" scope="row">
                    {line.name}
                  </th>
                  {cells(line).map(([key, value], at) => (
                    <td key={key} role="cell" className={at === 1 ? undefined : 'figure'}>
                      <span className={tinted(key)}>{value}</span>
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
      <div className="data-groups">
        {parties.map(([heading, facts]) => (
          <section key={heading}>
            <h3>{heading}</h3>
            {list(facts)}
          </section>
        ))}
      </div>
      <div className="data-raw">
        <details>
          <summary>{words.raw}</summary>
          <pre tabIndex={0}>{indented(xml)}</pre>
        </details>
        {download}
      </div>
    </article>
  )
}

/** The file's text with each element on a line of its own, as an editor shows it; the runtime writes it in one. */
export function indented(xml: string): string {
  let depth = 0
  return xml
    .trim()
    .replaceAll(/>\s*</g, '>\n<')
    .split('\n')
    .map((line) => {
      if (line.startsWith('</')) depth -= 1
      const said = `${'  '.repeat(Math.max(0, depth))}${line}`
      if (/^<[^/?!][^>]*[^/]>$/.test(line)) depth += 1
      return said
    })
    .join('\n')
}

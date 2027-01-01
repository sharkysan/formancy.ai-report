/**
 * An e-invoice's XML read as whoever is sent it reads it: from the file alone
 * (0027), and never from the order it was written of, so that what the page
 * shows beside the sheet is what the file says. It reads the one form the
 * runtime writes and says so where a file has another; a DOMParser is no way
 * here, since the page's policy lets no string become markup (0051).
 */

export interface XmlElement {
  /** Without its namespace's prefix. */
  readonly name: string
  readonly attributes: Readonly<Record<string, string>>
  /** What stands between its tags, where no element does. */
  readonly text: string
  readonly children: readonly XmlElement[]
}

const ENTITIES: Readonly<Record<string, string>> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" }
const fromReference = (value: number, all: string): string =>
  Number.isInteger(value) && value >= 0 && value <= 0x10ffff && (value < 0xd800 || value > 0xdfff) ? String.fromCodePoint(value) : all
const plain = (text: string): string =>
  text.replaceAll(/&(?:#x([\da-f]+)|#(\d+)|(\w+));/gi, (all, hex?: string, decimal?: string, name?: string) =>
    hex !== undefined ? fromReference(parseInt(hex, 16), all) : decimal !== undefined ? fromReference(Number(decimal), all) : (ENTITIES[name ?? ''] ?? all),
  )
const bare = (name: string): string => name.slice(name.indexOf(':') + 1)

/** The root of `xml`; an error for a text whose tags do not close as they open. */
export function readXml(xml: string): XmlElement {
  interface Open {
    readonly name: string
    readonly attributes: Record<string, string>
    text: string
    readonly children: XmlElement[]
  }
  const top: Open = { name: '', attributes: {}, text: '', children: [] }
  const open: Open[] = [top]
  for (const [, declared, closing, opened, given = '', empty, text] of xml.matchAll(
    /(<\?[^>]*\?>)|<\/([^\s>]+)\s*>|<([^\s/>]+)((?:\s+[^\s=]+="[^"]*")*)\s*(\/?)>|([^<]+)/g,
  )) {
    const inside = open.at(-1) ?? top
    if (declared !== undefined) continue
    if (text !== undefined) inside.text += plain(text)
    else if (closing !== undefined) {
      if (open.length < 2 || inside.name !== closing) throw new Error(`the XML closes ${closing} where ${inside.name || 'nothing'} is open`)
      open.pop()
    } else if (opened !== undefined) {
      const attributes = Object.fromEntries([...given.matchAll(/([^\s=]+)="([^"]*)"/g)].map(([, name = '', value = '']) => [bare(name), plain(value)]))
      const element: Open = { name: opened, attributes, text: '', children: [] }
      inside.children.push(element)
      if (empty === '') open.push(element)
    }
  }
  const [root] = top.children
  if (root === undefined || open.length !== 1) throw new Error('the XML ends before its last element does')
  return named(root)
}

/** An element and what is in it under their own names: the prefixes are the file's, and no reader's. */
const named = ({ name, attributes, text, children }: XmlElement): XmlElement => ({
  name: bare(name),
  attributes,
  text: text.trim(),
  children: children.map(named),
})

/** Every element at `path` under `from`, a name a step. */
const all = (from: XmlElement, path: string): readonly XmlElement[] =>
  path.split('/').reduce<readonly XmlElement[]>((found, step) => found.flatMap(({ children }) => children.filter(({ name }) => name === step)), [from])
const maybe = (from: XmlElement, path: string): string | undefined => all(from, path)[0]?.text
const said = (from: XmlElement, path: string): string => {
  const text = maybe(from, path)
  if (text === undefined) throw new Error(`the e-invoice has no ${path}`)
  return text
}
/** A date as CII writes one, `20260930`, as an ISO day. */
const day = (digits: string): string => `${digits.slice(0, 4)}-${digits.slice(4, 6)}-${digits.slice(6, 8)}`

export interface Party {
  readonly name: string
  readonly street: string
  readonly postcode: string
  readonly city: string
  readonly vatId: string | undefined
}

export interface InvoiceLine {
  readonly id: string
  readonly name: string
  readonly quantity: string
  /** UN/ECE Recommendation 20's code: `HUR`. */
  readonly unit: string
  readonly price: string
  readonly amount: string
  readonly vat: string
}

/** What an e-invoice says, by EN 16931's terms: amounts and quantities as their digits, dates as ISO days. */
export interface InvoiceRead {
  readonly number: string
  readonly issued: string
  readonly delivered: string
  readonly due: string
  readonly seller: Party
  readonly buyer: Party
  readonly lines: readonly InvoiceLine[]
  readonly net: string
  readonly taxes: readonly { readonly rate: string; readonly basis: string; readonly amount: string }[]
  readonly total: string
  readonly payable: string
  readonly iban: string
  readonly bic: string
  readonly reference: string
}

const HEADER = 'SupplyChainTradeTransaction'
const SETTLED = `${HEADER}/ApplicableHeaderTradeSettlement`
const SUMS = `${SETTLED}/SpecifiedTradeSettlementHeaderMonetarySummation`
const MEANS = `${SETTLED}/SpecifiedTradeSettlementPaymentMeans`

const party = (root: XmlElement, which: 'Seller' | 'Buyer'): Party => {
  const at = `${HEADER}/ApplicableHeaderTradeAgreement/${which}TradeParty`
  return {
    name: said(root, `${at}/Name`),
    street: said(root, `${at}/PostalTradeAddress/LineOne`),
    postcode: said(root, `${at}/PostalTradeAddress/PostcodeCode`),
    city: said(root, `${at}/PostalTradeAddress/CityName`),
    vatId: maybe(root, `${at}/SpecifiedTaxRegistration/ID`),
  }
}

export function readInvoice(xml: string): InvoiceRead {
  const root = readXml(xml)
  return {
    number: said(root, 'ExchangedDocument/ID'),
    issued: day(said(root, 'ExchangedDocument/IssueDateTime/DateTimeString')),
    delivered: day(said(root, `${HEADER}/ApplicableHeaderTradeDelivery/ActualDeliverySupplyChainEvent/OccurrenceDateTime/DateTimeString`)),
    due: day(said(root, `${SETTLED}/SpecifiedTradePaymentTerms/DueDateDateTime/DateTimeString`)),
    seller: party(root, 'Seller'),
    buyer: party(root, 'Buyer'),
    lines: all(root, `${HEADER}/IncludedSupplyChainTradeLineItem`).map((line) => ({
      id: said(line, 'AssociatedDocumentLineDocument/LineID'),
      name: said(line, 'SpecifiedTradeProduct/Name'),
      quantity: said(line, 'SpecifiedLineTradeDelivery/BilledQuantity'),
      unit: all(line, 'SpecifiedLineTradeDelivery/BilledQuantity')[0]?.attributes['unitCode'] ?? '',
      price: said(line, 'SpecifiedLineTradeAgreement/NetPriceProductTradePrice/ChargeAmount'),
      amount: said(line, 'SpecifiedLineTradeSettlement/SpecifiedTradeSettlementLineMonetarySummation/LineTotalAmount'),
      vat: said(line, 'SpecifiedLineTradeSettlement/ApplicableTradeTax/RateApplicablePercent'),
    })),
    net: said(root, `${SUMS}/TaxBasisTotalAmount`),
    taxes: all(root, `${SETTLED}/ApplicableTradeTax`).map((tax) => ({
      rate: said(tax, 'RateApplicablePercent'),
      basis: said(tax, 'BasisAmount'),
      amount: said(tax, 'CalculatedAmount'),
    })),
    total: said(root, `${SUMS}/GrandTotalAmount`),
    payable: said(root, `${SUMS}/DuePayableAmount`),
    iban: said(root, `${MEANS}/PayeePartyCreditorFinancialAccount/IBANID`),
    bic: said(root, `${MEANS}/PayeeSpecifiedCreditorFinancialInstitution/BICID`),
    reference: said(root, `${SETTLED}/PaymentReference`),
  }
}

/** What an e-invoice asks for, as it writes it: `1557.47`. */
export const dueIn = (xml: string): string => said(readXml(xml), `${SUMS}/DuePayableAmount`)

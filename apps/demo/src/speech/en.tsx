import type { Words } from './words.js'

/** British English, as the product pages are. */
export const ENGLISH: Words = {
  skip: 'Skip to the content',
  products: 'The two products',
  languages: 'Language',
  countries: { in: 'Firm in', CH: 'Switzerland', DE: 'Germany (in German)' },
  invented: 'Formancy Haustechnik AG, its customers and every figure are invented.',
  legal: 'Legal notice',
  privacy: 'Privacy notice',
  again: 'Try again',

  opening: {
    heading: 'From order to invoice, tried out on an invented firm',
    tools: (data, report) => (
      <>
        Two tools work together here. {data} turns a database into forms and lists, here for orders and invoices. {report} prints sheets like this one from it.
        Both work just the same with your own data.
      </>
    ),
    firm: 'The firm is invented and the database is real. It holds five years of orders and invoices. You work in a copy of your own, and there is nothing you can break. The firm is in Bern, so the names of its items and customers are in German.',
    start: 'Start the demo',
    resume: 'Continue the demo',
    starting: 'The demo is starting …',
    wait: 'Your example firm is being prepared. This takes about fifteen seconds.',
    waitAgain: 'Your example firm is being opened again.',
    hintAgain: 'Your copy is still there, with everything you changed, if your last click was only a few minutes ago.',
    keeps:
      'One internet connection can have three copies at once. To count them, the demo keeps a code made from your IP address, and deletes it a little over an hour after the start at the latest. It does not keep the address itself. Until then, whoever runs the demo could work it out from the code.',
    hint: 'Nothing to sign up for. Your copy is deleted a few minutes after your last click, and after an hour at the latest.',
  },
  sample: {
    file: 'Example-invoice.pdf',
    label: 'An example invoice',
    caption: 'An example. In the demo you will find an order here that you can change.',
  },

  whichSheet: 'Which sheet?',
  views: {
    invoice: { tab: 'Invoice', heading: 'Invoice the order' },
    turnover: { tab: 'Turnover', heading: 'What the firm bills' },
    open: { tab: 'Open invoices', heading: 'Who still has to pay' },
    contents: { tab: 'Database', heading: 'What the database holds' },
  },
  made: (day, data, report) => (
    <>
      At this firm, today’s date is {day}. {data} reads and changes the firm’s data, and {report} prints the sheet in your browser.
    </>
  ),

  sheet: {
    beside: 'What you can do',
    sheet: 'The sheet',
    enlarge: 'Enlarge',
    download: 'Download the PDF',
    back: 'Back',
    see: 'See the sheet',
    undrawn: 'The sheet could not be drawn.',
    unprintable: 'The sheet cannot be printed from these data.',
    unprinted: 'Printing went wrong. Please try again.',
  },

  invoice: {
    which: 'Which order?',
    waiting: (orders) => `${String(orders)} orders are finished and waiting to be invoiced. The oldest is at the top.`,
    readingOrders: 'Reading the orders …',
    allIssued: 'Every invoice is issued.',
    readingOrder: 'Reading the order …',
    areTheyRight: 'Are the quantities right?',
    onTheInvoice: 'What the invoice says',
    worked: (days, together) =>
      `Work report: ${days.map(({ hours, day }) => `${hours} h on ${day}`).join(', ')}${together === undefined ? '' : `, ${together} h in all`}.`,
    agrees: 'The order says the same.',
    differs: (billed, line, right) => `The order says ${billed} h. Change “${line}” to ${right}.`,
    quantityIn: (unit) => `quantity in ${unit}`,
    issue: 'Issue the invoice',
    issuing: 'Issuing the invoice …',
    final: 'Once issued, the invoice is final and its quantities can no longer be changed.',
    toMine: 'See it among the open invoices',
    toSlip: 'See the QR payment part',
    next: 'Next order',
  },
  desk: {
    opened: (customer, amount) => `Order from ${customer}, ${amount}.`,
    draft: { file: (order) => `Draft-order-${order}.pdf`, label: 'Draft invoice' },
    issued: {
      file: (invoice) => `Invoice-${invoice}.pdf`,
      label: (invoice) => `Invoice ${invoice}`,
      note: (invoice, amount) => `Invoice ${invoice} is issued. Amount: ${amount}. The QR payment part is at the foot of the sheet.`,
    },
    saving: 'Saving …',
    saved: 'Saved.',
    same: 'Saved. The amount stays the same.',
    comesTo: (now, before) => `Saved. The invoice now comes to ${now} instead of ${before}.`,
    notSaved: (why) => `Not saved. ${why}`,
    pressAgain: 'Press Enter once more.',
    oneUnsaved: 'Not issued: one quantity is not saved yet.',
    notIssued: (why) => `Not issued. ${why}`,
    first: (line) => `First correct the quantity of “${line}”.`,
    draftComes: 'The draft is almost there. Look at it before you issue the invoice.',
    issuing: 'Issuing the invoice …',
    wentWrong: 'Something went wrong.',
  },
  quantity: {
    none: 'Write a number, for example 3.5.',
    small: 'The quantity must be more than zero.',
    fine: 'Two decimal places at most.',
    large: (most) => `${most} at most.`,
  },
  units: {
    h: { short: 'h', full: 'hours' },
    m: { short: 'm', full: 'metres' },
    Stk: { short: 'pcs', full: 'pieces' },
    'Pausch.': { short: 'flat rate', full: 'flat rates' },
  },

  turnover: {
    which: 'Which period?',
    year: 'One year',
    years: 'Five years',
    reading: 'Reading the turnover …',
    yearWas: (year, total) => `Turnover for the financial year ${year} was ${total} excluding VAT.`,
    yearIs: (total, more, month) =>
      `With your invoices it comes to ${total} excluding VAT, which is ${more} more than before. The sheet shows ${month} in detail.`,
    yearsAre: (total) => `Five financial years, ${total} excluding VAT in all.`,
    ownIn: (own, month) => `Of that, ${own} is from your invoices, in ${month}.`,
    explained: 'Turnover is what the firm has billed. Issue an invoice under “Invoice” and it counts here at once.',
    table: 'The months as a table',
    month: 'Month',
    amount: 'Turnover excluding VAT',
    yearSheet: { file: 'Turnover.pdf', label: 'The turnover of one financial year' },
    yearsSheet: { file: 'Turnover-five-years.pdf', label: 'The turnover of five financial years' },
  },
  open: {
    reading: 'Reading the invoices …',
    are: (invoices, count, late, total) =>
      `${invoices === 1 ? 'One invoice is' : `${count} invoices are`} open, ${late} of them overdue. Together they come to ${total}.`,
    none: 'Issue an invoice under “Invoice”, and it will appear here under “Not yet due”.',
    mine: (invoice, amount, page) => `Your invoice ${invoice} for ${amount} is on page\u00a0${String(page)}.`,
    toMine: 'Go to your invoice',
    sheet: { file: 'Open-invoices.pdf', label: 'The open invoices' },
  },
  contents: {
    reading: 'Reading the tables …',
    are: (tables, rows) => `${tables} tables with ${rows} rows in all.`,
    explained:
      'In Formancy Data you can search and filter most of these tables yourself, and change orders and their quantities too. Sign in there as Nora, the bookkeeper. You will find your invoices there as well.',
    openData: 'Open in Formancy Data (new tab)',
    yours: 'And with your own data?',
    yoursSaid: (data, report) => (
      <>
        {data} turns your database into forms and lists, with access rights for each person. {report} prints your invoices and your analyses from it, using
        templates you can adapt yourself.
      </>
    ),
    sheet: { file: 'Database.pdf', label: 'What the database holds' },
  },

  refusals: {
    gone: 'Your example firm is no longer there: it is deleted a few minutes after the last click, and after an hour at the latest. Start the demo once more.',
    expired: 'The demo was open for an hour and is over now. Start it once more.',
    full: 'Too many people are trying the demo right now. Try again in a few minutes.',
    connection:
      'Your internet connection already has as many demos open as it may have at once. Go on in a window that is open, or try again in a few minutes.',
    unreached: 'The database does not answer. Check your connection.',
    refused: 'The database did not accept that.',
    moved: 'This order has been changed in the meantime.',
    held: 'The invoice for this order is already issued, and its quantities can no longer be changed.',
    lost: 'The database’s answer was lost on its way.',
  },
  firm: {
    Arbeit: 'Labour',
    'Fahrt und Pauschalen': 'Travel and flat rates',
    Heizung: 'Heating',
    'Kälte und Klima': 'Cooling and air conditioning',
    Lüftung: 'Ventilation',
    'Rohre und Formstücke': 'Pipes and fittings',
    Sanitär: 'Plumbing',
    Steuerung: 'Controls',
    Kundschaft: 'Customers',
    'Name, Adresse und Zahlungsfrist': 'Name, address and payment term',
    Anlagen: 'Installations',
    'Was bei wem steht, und wann der nächste Service fällig ist': 'What is installed where, and when its next service is due',
    Artikel: 'Items',
    'Preis, Einheit, Artikelgruppe und Lieferant': 'Price, unit, item group and supplier',
    Artikelgruppen: 'Item groups',
    'Wonach der Umsatz geordnet ist': 'How the turnover is broken down',
    Lieferanten: 'Suppliers',
    'Woher die Artikel kommen': 'Where the items come from',
    Mitarbeitende: 'Staff',
    'Wer auf den Rapporten steht': 'Who is on the reports',
    Offerten: 'Quotations',
    'Offen, angenommen oder abgelehnt': 'Open, accepted or declined',
    Offertpositionen: 'Quotation lines',
    'Artikel, Menge und Preis': 'Item, quantity and price',
    Aufträge: 'Orders',
    'Offen, erledigt oder verrechnet': 'Open, done or invoiced',
    Auftragspositionen: 'Order lines',
    Arbeitsrapporte: 'Work reports',
    'Wer an welchem Tag wie lange gearbeitet hat': 'Who worked on which day, and for how long',
    Rechnungen: 'Invoices',
    'Betrag, Frist und was noch offen ist': 'Amount, due date and what is still open',
    Zahlungen: 'Payments',
    'Tag und Betrag': 'Day and amount',
    Mahnungen: 'Reminders',
    'Stufe, Tag und Gebühr': 'Level, day and fee',
    Umsatz: 'Turnover',
    'Je Monat, je Artikelgruppe und je Kundin oder Kunde': 'By month, by item group and by customer',
  },
}

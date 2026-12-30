import type { Words } from './words.js'

/** With a hyphen no line ends at: "E-" alone at an edge reads as a slip. */
const E_INVOICE = 'E\u2011Rechnung'

/** The German firm's page, as Germany writes and names things: the Swiss one's sentences where they fit, and its own on the e-invoice. */
export const GERMAN_IN_GERMANY: Words = {
  skip: 'Zum Inhalt',
  products: 'Die zwei Produkte',
  languages: 'Sprache',
  countries: { in: 'Firma in', CH: 'Schweiz', DE: 'Deutschland' },
  invented: 'Formancy Haustechnik GmbH, ihre Kunden und alle Zahlen sind erfunden.',
  legal: 'Impressum (Englisch)',
  privacy: 'Datenschutz (Englisch)',
  again: 'Noch einmal versuchen',

  opening: {
    heading: `Vom Auftrag zur ${E_INVOICE}, an einer Beispielfirma ausprobiert`,
    tools: (data, report) => (
      <>
        Zwei Werkzeuge arbeiten hier zusammen. {data} macht aus einer Datenbank Formulare und Listen, hier für Aufträge und Rechnungen. {report} druckt daraus
        Blätter wie dieses. Beides geht genauso mit Ihren eigenen Daten.
      </>
    ),
    firm: 'Die Firma ist erfunden, die Datenbank ist echt. Darin liegen Aufträge und Rechnungen aus fünf Jahren. Sie arbeiten in Ihrer eigenen Kopie und können nichts kaputt machen.',
    why: `Ab 2027 müssen Firmen mit mehr als 800.000\u00a0Euro Vorjahresumsatz anderen deutschen Firmen ${E_INVOICE}en ausstellen, ab 2028 fast alle. Ein einfaches PDF ist keine ${E_INVOICE}. Wechseln Sie beim Beispiel zwischen Blatt und Daten: Beides ist dieselbe Rechnung.`,
    start: 'Demo starten',
    resume: 'Demo weiterführen',
    starting: 'Die Demo startet …',
    wait: 'Ihre Beispielfirma wird vorbereitet. Das dauert ungefähr fünfzehn Sekunden.',
    waitAgain: 'Ihre Beispielfirma wird wieder geöffnet.',
    hintAgain: 'Ihre Kopie ist noch da, mit allem, was Sie geändert haben, wenn Ihr letzter Klick erst wenige Minuten her ist.',
    keeps:
      'Von einem Internetanschluss aus sind drei Kopien zugleich möglich. Um sie zu zählen, speichert die Demo einen Code, der aus Ihrer IP-Adresse berechnet ist, und löscht ihn spätestens gut eine Stunde nach dem Start. Die Adresse selbst speichert sie nicht. Wer die Demo betreibt, könnte sie bis dahin aus dem Code errechnen.',
    hint: 'Ohne Anmeldung. Ihre Kopie wird wenige Minuten nach Ihrem letzten Klick gelöscht, spätestens nach einer Stunde.',
  },
  sample: {
    file: 'Beispielrechnung.pdf',
    label: 'Eine Beispielrechnung',
    caption: 'Ein Beispiel. Ändern können Sie es in der Demo.',
  },

  whichSheet: 'Welches Blatt?',
  views: {
    invoice: { tab: 'Rechnung', heading: 'Den Auftrag in Rechnung stellen' },
    turnover: { tab: 'Umsatz', heading: 'Was die Firma umsetzt' },
    open: { tab: 'Offene Rechnungen', heading: 'Wer noch bezahlen muss' },
    contents: { tab: 'Datenbank', heading: 'Was in der Datenbank steht' },
  },
  made: (day, data, report) => (
    <>
      In dieser Firma ist heute der {day}. Ihre Daten liest und ändert {data}, das Blatt druckt {report} in Ihrem Browser.
    </>
  ),

  sheet: {
    beside: 'Was Sie tun können',
    sheet: 'Das Blatt',
    enlarge: 'Vergrößern',
    download: 'PDF herunterladen',
    back: 'Zurück',
    see: 'Blatt ansehen',
    undrawn: 'Das Blatt ließ sich nicht zeichnen.',
    unprintable: 'Das Blatt lässt sich mit diesen Angaben nicht drucken.',
    unprinted: 'Beim Drucken ging etwas schief. Versuchen Sie es noch einmal.',
  },

  invoice: {
    which: 'Welcher Auftrag?',
    waiting: (orders) => `${String(orders)} Aufträge sind erledigt und warten auf ihre Rechnung. Der älteste steht ganz oben.`,
    readingOrders: 'Die Aufträge werden gelesen …',
    allIssued: 'Alle Rechnungen sind gestellt.',
    readingOrder: 'Der Auftrag wird gelesen …',
    areTheyRight: 'Stimmen die Mengen?',
    onTheInvoice: 'Das steht auf der Rechnung',
    worked: (days, together) =>
      `Arbeitsbericht: ${days.map(({ hours, day }) => `${hours} h am ${day}`).join(', ')}${together === undefined ? '' : `, zusammen ${together} h`}.`,
    agrees: 'Das steht auch im Auftrag.',
    differs: (billed, line, right) => `Im Auftrag stehen ${billed} h. Ändern Sie „${line}“ auf ${right}.`,
    quantityIn: (unit) => `Menge in ${unit}`,
    issue: 'Rechnung stellen',
    issuing: 'Rechnung wird gestellt …',
    final: 'Danach gilt die Rechnung, und die Mengen lassen sich nicht mehr ändern.',
    toMine: 'Offene Rechnungen',
    toSlip: 'Bankverbindung ansehen',
    next: 'Nächster Auftrag',
  },
  desk: {
    opened: (customer, amount) => `Auftrag von ${customer}, ${amount}.`,
    draft: { file: (order) => `Entwurf-Auftrag-${order}.pdf`, label: 'Entwurf der Rechnung' },
    issued: {
      file: (invoice) => `Rechnung-${invoice}.pdf`,
      label: (invoice) => `Rechnung ${invoice}`,
      note: (invoice, amount, business) =>
        business
          ? `Die Rechnung ${invoice} ist gestellt. Betrag: ${amount}. Das PDF ist eine ${E_INVOICE}: Die Daten stecken als XML darin, Ihr Kunde braucht nur diese eine Datei.`
          : `Die Rechnung ${invoice} ist gestellt. Betrag: ${amount}. Bankverbindung und GiroCode stehen unten auf dem Blatt.`,
    },
    saving: 'Wird gespeichert …',
    saved: 'Gespeichert.',
    same: 'Gespeichert. Der Betrag bleibt gleich.',
    comesTo: (now, before) => `Gespeichert. Der Rechnungsbetrag ist jetzt ${now} statt ${before}.`,
    notSaved: (why) => `Nicht gespeichert. ${why}`,
    pressAgain: 'Drücken Sie noch einmal Enter.',
    oneUnsaved: 'Nicht gestellt: Eine Menge ist noch nicht gespeichert.',
    notIssued: (why) => `Nicht gestellt. ${why}`,
    first: (line) => `Zuerst die Menge bei „${line}“ berichtigen.`,
    draftComes: 'Der Entwurf ist gleich da. Sehen Sie ihn an, bevor Sie die Rechnung stellen.',
    issuing: 'Die Rechnung wird gestellt …',
    wentWrong: 'Da ging etwas schief.',
  },
  quantity: {
    none: 'Schreiben Sie eine Zahl, zum Beispiel 3,5.',
    small: 'Die Menge muss größer als null sein.',
    fine: 'Höchstens zwei Nachkommastellen.',
    large: (most) => `Höchstens ${most}.`,
  },
  units: {
    h: { short: 'h', full: 'Stunden' },
    m: { short: 'm', full: 'Metern' },
    Stk: { short: 'Stk', full: 'Stück' },
    'Pausch.': { short: 'Pausch.', full: 'Pauschalen' },
  },

  turnover: {
    which: 'Welcher Zeitraum?',
    year: 'Ein Jahr',
    years: 'Fünf Jahre',
    reading: 'Der Umsatz wird gelesen …',
    yearWas: (year, total) => `Im Geschäftsjahr ${year} waren es ${total} ohne Umsatzsteuer.`,
    yearIs: (total, more, month) =>
      `Mit Ihren Rechnungen sind es ${total} ohne Umsatzsteuer, das sind ${more} mehr als vorher. Der ${month} steht auf dem Blatt im Einzelnen.`,
    yearsAre: (total) => `Fünf Geschäftsjahre, zusammen ${total} ohne Umsatzsteuer.`,
    ownIn: (own, month) => `Davon sind ${own} aus Ihren Rechnungen, im ${month}.`,
    explained: 'Umsatz ist, was die Firma in Rechnung gestellt hat. Stellen Sie unter „Rechnung“ eine, dann zählt sie hier sofort mit.',
    table: 'Die Monate als Tabelle',
    month: 'Monat',
    amount: 'Umsatz ohne Umsatzsteuer',
    yearSheet: { file: 'Umsatz.pdf', label: 'Der Umsatz eines Geschäftsjahrs' },
    yearsSheet: { file: 'Umsatz-fuenf-Jahre.pdf', label: 'Der Umsatz von fünf Geschäftsjahren' },
  },
  open: {
    reading: 'Die Rechnungen werden gelesen …',
    are: (invoices, count, late, total) =>
      `${invoices === 1 ? 'Eine Rechnung ist' : `${count} Rechnungen sind`} offen, ${late} davon überfällig. Zusammen sind es ${total}.`,
    none: 'Stellen Sie unter „Rechnung“ eine Rechnung, dann steht sie hier unter „Noch nicht fällig“.',
    mine: (invoice, amount, page) => `Ihre Rechnung ${invoice} über ${amount} steht auf Seite\u00a0${String(page)}.`,
    toMine: 'Zu Ihrer Rechnung',
    sheet: { file: 'Offene-Rechnungen.pdf', label: 'Die offenen Rechnungen' },
  },
  contents: {
    reading: 'Die Tabellen werden gelesen …',
    are: (tables, rows) => `${tables} Tabellen mit zusammen ${rows} Zeilen.`,
    explained:
      'In den meisten dieser Tabellen können Sie selbst suchen und filtern, Aufträge und ihre Mengen auch ändern. Die Seite dort ist auf Englisch. Melden Sie sich als Jonas an, er ist der Buchhalter. Ihre Rechnungen finden Sie dort wieder.',
    openData: 'In Formancy Data öffnen (neuer Tab)',
    yours: 'Und mit Ihren eigenen Daten?',
    yoursSaid: (data, report) => (
      <>
        {data} macht aus Ihrer Datenbank Formulare und Listen, mit Rechten für jede Person. {report} druckt daraus Ihre Rechnungen und Auswertungen, nach
        Vorlagen, die Sie selbst anpassen.
      </>
    ),
    sheet: { file: 'Datenbank.pdf', label: 'Was in der Datenbank steht' },
  },

  eInvoice: {
    toBusiness: `An eine Firma: eine ${E_INVOICE} im Format ZUGFeRD, ein PDF mit eingebetteten Daten.`,
    toPerson: 'An eine Privatperson: eine gewöhnliche Rechnung als PDF, ohne Daten darin.',
    sides: 'Ansicht der Rechnung',
    paper: 'Blatt (PDF)',
    data: 'Daten (XML)',
    heading: 'Dieselbe Rechnung, wie die Software Ihres Kunden sie liest',
    explained:
      'Diese Angaben stecken als XML im PDF und sind hier aus der Datei gelesen. Nach dem Finanzministerium gehen sie dem Blatt vor; hier entstehen beide aus denselben Zahlen.',
    explainedDraft:
      'So wird das XML aussehen, sobald die Rechnung gestellt ist. Wenn Sie eine Menge ändern, ändern sich Blatt und Daten gemeinsam; Geändertes ist markiert.',
    raw: 'Das XML im Wortlaut',
    download: 'XML herunterladen',
    file: (invoice) => `Rechnung-${invoice}.xml`,
    toData: 'Daten ansehen',
    toPaper: 'Blatt ansehen',
    units: { HUR: 'Stunden', MTR: 'Meter', H87: 'Stück', LS: 'Pauschale' },
    facts: {
      invoice: 'Rechnung',
      number: 'Rechnungsnummer',
      issued: 'Rechnungsdatum',
      delivered: 'Leistungsdatum',
      due: 'Zahlbar bis',
      seller: 'Von',
      buyer: 'An',
      name: 'Name',
      address: 'Anschrift',
      vatId: 'USt-IdNr.',
      payment: 'Zahlung',
      iban: 'IBAN',
      bic: 'BIC',
      reference: 'Referenz',
      lines: 'Positionen',
      columns: ['Bezeichnung', 'Menge', 'Einheit', 'Einzelpreis', 'Betrag'],
      sums: 'Beträge',
      net: 'Nettobetrag',
      tax: (rate, basis) => `Umsatzsteuer ${rate} % auf ${basis}`,
      total: 'Rechnungsbetrag',
      payable: 'Zu zahlen',
    },
  },

  refusals: {
    gone: 'Ihre Beispielfirma gibt es nicht mehr: Sie wird wenige Minuten nach dem letzten Klick gelöscht, spätestens nach einer Stunde. Starten Sie die Demo noch einmal.',
    expired: 'Die Demo war eine Stunde offen und ist jetzt zu Ende. Starten Sie sie noch einmal.',
    full: 'Gerade probieren zu viele die Demo aus. Versuchen Sie es in ein paar Minuten noch einmal.',
    connection:
      'Von Ihrem Internetanschluss aus sind schon so viele Demos offen, wie zugleich möglich sind. Machen Sie in einem offenen Fenster weiter, oder versuchen Sie es in ein paar Minuten noch einmal.',
    unreached: 'Die Datenbank antwortet nicht. Prüfen Sie Ihre Verbindung.',
    refused: 'Die Datenbank hat das nicht angenommen.',
    moved: 'Dieser Auftrag wurde inzwischen geändert.',
    held: 'Die Rechnung zu diesem Auftrag ist schon gestellt, seine Mengen lassen sich nicht mehr ändern.',
    lost: 'Die Antwort der Datenbank ist unterwegs verloren gegangen.',
  },
  firm: {},
}

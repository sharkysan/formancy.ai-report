import type { Words } from './words.js'

export const GERMAN: Words = {
  skip: 'Zum Inhalt',
  products: 'Die zwei Produkte',
  languages: 'Sprache',
  countries: { in: 'Firma in', CH: 'Schweiz', DE: 'Deutschland' },
  invented: 'Formancy Haustechnik AG, ihre Kundschaft und alle Zahlen sind erfunden.',
  legal: 'Impressum (Englisch)',
  privacy: 'Datenschutz (Englisch)',
  again: 'Noch einmal versuchen',

  opening: {
    heading: 'Vom Auftrag zur Rechnung, an einer Beispielfirma ausprobiert',
    tools: (data, report) => (
      <>
        Zwei Werkzeuge arbeiten hier zusammen. {data} macht aus einer Datenbank Formulare und Listen, hier für Aufträge und Rechnungen. {report} druckt daraus
        Blätter wie dieses. Beides geht genauso mit Ihren eigenen Daten.
      </>
    ),
    firm: 'Die Firma ist erfunden, die Datenbank ist echt. Darin liegen Aufträge und Rechnungen aus fünf Jahren. Sie arbeiten in Ihrer eigenen Kopie und können nichts kaputt machen.',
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
    caption: 'Ein Beispiel. In der Demo liegt hier ein Auftrag, den Sie ändern können.',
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
    enlarge: 'Vergrössern',
    download: 'PDF herunterladen',
    back: 'Zurück',
    see: 'Blatt ansehen',
    undrawn: 'Das Blatt liess sich nicht zeichnen.',
    unprintable: 'Das Blatt lässt sich mit diesen Angaben nicht drucken.',
    unprinted: 'Beim Drucken ging etwas schief. Versuchen Sie es noch einmal.',
  },

  invoice: {
    which: 'Welcher Auftrag?',
    waiting: (orders) => `${String(orders)} Aufträge sind erledigt und warten auf ihre Rechnung. Der älteste steht zuoberst.`,
    readingOrders: 'Die Aufträge werden gelesen …',
    allIssued: 'Alle Rechnungen sind gestellt.',
    readingOrder: 'Der Auftrag wird gelesen …',
    areTheyRight: 'Stimmen die Mengen?',
    onTheInvoice: 'Das steht auf der Rechnung',
    worked: (days, together) =>
      `Arbeitsrapport: ${days.map(({ hours, day }) => `${hours} h am ${day}`).join(', ')}${together === undefined ? '' : `, zusammen ${together} h`}.`,
    agrees: 'Das steht auch im Auftrag.',
    differs: (billed, line, right) => `Im Auftrag stehen ${billed} h. Ändern Sie «${line}» auf ${right}.`,
    quantityIn: (unit) => `Menge in ${unit}`,
    issue: 'Rechnung stellen',
    issuing: 'Rechnung wird gestellt …',
    final: 'Danach gilt die Rechnung, und die Mengen lassen sich nicht mehr ändern.',
    toMine: 'Bei den offenen Rechnungen ansehen',
    toSlip: 'QR-Zahlteil ansehen',
    next: 'Nächster Auftrag',
  },
  desk: {
    opened: (customer, amount) => `Auftrag von ${customer}, ${amount}.`,
    draft: { file: (order) => `Entwurf-Auftrag-${order}.pdf`, label: 'Entwurf der Rechnung' },
    issued: {
      file: (invoice) => `Rechnung-${invoice}.pdf`,
      label: (invoice) => `Rechnung ${invoice}`,
      note: (invoice, amount) => `Die Rechnung ${invoice} ist gestellt. Betrag: ${amount}. Der QR-Zahlteil liegt unten auf dem Blatt.`,
    },
    saving: 'Wird gespeichert …',
    saved: 'Gespeichert.',
    same: 'Gespeichert. Der Betrag bleibt gleich.',
    comesTo: (now, before) => `Gespeichert. Die Rechnung kommt jetzt auf ${now} statt ${before}.`,
    notSaved: (why) => `Nicht gespeichert. ${why}`,
    pressAgain: 'Drücken Sie noch einmal Enter.',
    oneUnsaved: 'Nicht gestellt: Eine Menge ist noch nicht gespeichert.',
    notIssued: (why) => `Nicht gestellt. ${why}`,
    first: (line) => `Zuerst die Menge bei «${line}» berichtigen.`,
    draftComes: 'Der Entwurf ist gleich da. Sehen Sie ihn an, bevor Sie die Rechnung stellen.',
    issuing: 'Die Rechnung wird gestellt …',
    wentWrong: 'Da ging etwas schief.',
  },
  quantity: {
    none: 'Schreiben Sie eine Zahl, zum Beispiel 3.5.',
    small: 'Die Menge muss grösser als null sein.',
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
    yearWas: (year, total) => `Im Geschäftsjahr ${year} waren es ${total} ohne MWST.`,
    yearIs: (total, more, month) =>
      `Mit Ihren Rechnungen sind es ${total} ohne MWST, das sind ${more} mehr als vorher. Der ${month} steht auf dem Blatt im Einzelnen.`,
    yearsAre: (total) => `Fünf Geschäftsjahre, zusammen ${total} ohne MWST.`,
    ownIn: (own, month) => `Davon sind ${own} aus Ihren Rechnungen, im ${month}.`,
    explained: 'Umsatz ist, was die Firma in Rechnung gestellt hat. Stellen Sie unter «Rechnung» eine, dann zählt sie hier sofort mit.',
    table: 'Die Monate als Tabelle',
    month: 'Monat',
    amount: 'Umsatz ohne MWST',
    yearSheet: { file: 'Umsatz.pdf', label: 'Der Umsatz eines Geschäftsjahrs' },
    yearsSheet: { file: 'Umsatz-fuenf-Jahre.pdf', label: 'Der Umsatz von fünf Geschäftsjahren' },
  },
  open: {
    reading: 'Die Rechnungen werden gelesen …',
    are: (invoices, count, late, total) =>
      `${invoices === 1 ? 'Eine Rechnung ist' : `${count} Rechnungen sind`} offen, ${late} davon überfällig. Zusammen sind es ${total}.`,
    none: 'Stellen Sie unter «Rechnung» eine Rechnung, dann steht sie hier unter «Noch nicht fällig».',
    mine: (invoice, amount, page) => `Ihre Rechnung ${invoice} über ${amount} steht auf Seite\u00a0${String(page)}.`,
    toMine: 'Zu Ihrer Rechnung',
    sheet: { file: 'Offene-Rechnungen.pdf', label: 'Die offenen Rechnungen' },
  },
  contents: {
    reading: 'Die Tabellen werden gelesen …',
    are: (tables, rows) => `${tables} Tabellen mit zusammen ${rows} Zeilen.`,
    explained:
      'In den meisten dieser Tabellen können Sie selbst suchen und filtern, Aufträge und ihre Mengen auch ändern. Die Seite dort ist englisch: Melden Sie sich als Nora an, sie ist die Buchhalterin. Ihre Rechnungen finden Sie dort wieder.',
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

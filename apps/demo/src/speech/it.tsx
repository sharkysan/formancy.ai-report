import type { Words } from './words.js'

/** Italian as Ticino's offices write it. */
export const ITALIAN: Words = {
  skip: 'Vai al contenuto',
  products: 'I due prodotti',
  languages: 'Lingua',
  countries: { in: 'Azienda in', CH: 'Svizzera', DE: 'Germania (in tedesco)' },
  invented: 'Formancy Haustechnik AG, i suoi clienti e tutte le cifre sono inventati.',
  legal: 'Note legali (in inglese)',
  privacy: 'Protezione dei dati (in inglese)',
  again: 'Riprovare',

  opening: {
    heading: 'Dall’ordine alla fattura, con un’azienda inventata',
    tools: (data, report) => (
      <>
        Qui lavorano insieme due strumenti. {data} trasforma un database in moduli ed elenchi, qui per ordini e fatture. {report} ne stampa fogli come questo.
        Tutto funziona allo stesso modo con i vostri dati.
      </>
    ),
    firm: 'L’azienda è inventata, il database è vero. Contiene cinque anni di ordini e fatture. Lavorate in una copia tutta vostra e non potete rompere nulla. L’azienda è bernese: i nomi dei suoi articoli e dei suoi clienti sono in tedesco.',
    start: 'Avviare la demo',
    resume: 'Riprendere la demo',
    starting: 'La demo si avvia …',
    wait: 'La vostra azienda di prova è in preparazione. Ci vogliono circa quindici secondi.',
    waitAgain: 'La vostra azienda di prova viene riaperta.',
    hintAgain: 'La vostra copia c’è ancora, con tutto ciò che avete modificato, se l’ultimo clic risale a pochi minuti fa.',
    keeps:
      'Da una connessione Internet sono possibili tre copie insieme. Per contarle, la demo conserva un codice calcolato dal vostro indirizzo IP e lo cancella al più tardi poco più di un’ora dopo l’avvio. L’indirizzo stesso non lo conserva. Fino ad allora, chi gestisce la demo potrebbe risalire all’indirizzo dal codice.',
    hint: 'Senza registrazione. La vostra copia viene eliminata pochi minuti dopo l’ultimo clic, al più tardi dopo un’ora.',
  },
  sample: {
    file: 'Fattura-esempio.pdf',
    label: 'Una fattura d’esempio',
    caption: 'Un esempio. Nella demo trovate qui un ordine che potete modificare.',
  },

  whichSheet: 'Quale foglio?',
  views: {
    invoice: { tab: 'Fattura', heading: 'Fatturare l’ordine' },
    turnover: { tab: 'Cifra d’affari', heading: 'Quanto fattura l’azienda' },
    open: { tab: 'Fatture aperte', heading: 'Chi deve ancora pagare' },
    contents: { tab: 'Database', heading: 'Che cosa contiene il database' },
  },
  made: (day, data, report) => (
    <>
      In questa azienda oggi è il {day}. {data} legge e modifica i dati dell’azienda, {report} stampa il foglio nel vostro browser.
    </>
  ),

  sheet: {
    beside: 'Che cosa potete fare',
    sheet: 'Il foglio',
    enlarge: 'Ingrandire',
    download: 'Scaricare il PDF',
    back: 'Indietro',
    see: 'Vedere il foglio',
    undrawn: 'Non è stato possibile disegnare il foglio.',
    unprintable: 'Con questi dati il foglio non si può stampare.',
    unprinted: 'La stampa non è riuscita. Riprovate.',
  },

  invoice: {
    which: 'Quale ordine?',
    waiting: (orders) => `${String(orders)} ordini sono eseguiti e attendono la fattura. Il più vecchio è in cima.`,
    readingOrders: 'Lettura degli ordini …',
    allIssued: 'Tutte le fatture sono emesse.',
    readingOrder: 'Lettura dell’ordine …',
    areTheyRight: 'Le quantità sono giuste?',
    onTheInvoice: 'Ecco che cosa dice la fattura',
    worked: (days, together) =>
      `Rapporto d’intervento: ${days.map(({ hours, day }) => `${hours} h ${/^(?:8|11)\s/.test(day) ? 'l’' : 'il '}${day}`).join(', ')}${together === undefined ? '' : `, in tutto ${together} h`}.`,
    agrees: 'L’ordine indica lo stesso.',
    differs: (billed, line, right) => `L’ordine indica ${billed} h. Correggete «${line}» in ${right}.`,
    quantityIn: (unit) => `quantità in ${unit}`,
    issue: 'Emettere la fattura',
    issuing: 'Emissione della fattura …',
    final: 'Da quel momento la fattura è definitiva e le quantità non si possono più modificare.',
    toMine: 'Vederla tra le fatture aperte',
    toSlip: 'Vedere la sezione pagamento QR',
    next: 'Ordine successivo',
  },
  desk: {
    opened: (customer, amount) => `Ordine di ${customer}, ${amount}.`,
    draft: { file: (order) => `Bozza-ordine-${order}.pdf`, label: 'Bozza della fattura' },
    issued: {
      file: (invoice) => `Fattura-${invoice}.pdf`,
      label: (invoice) => `Fattura ${invoice}`,
      note: (invoice, amount) => `La fattura ${invoice} è emessa. Importo: ${amount}. La sezione pagamento QR è in fondo al foglio.`,
    },
    saving: 'Salvataggio …',
    saved: 'Salvato.',
    same: 'Salvato. L’importo non cambia.',
    comesTo: (now, before) => `Salvato. La fattura ammonta ora a ${now} anziché ${before}.`,
    notSaved: (why) => `Non salvato. ${why}`,
    pressAgain: 'Premete ancora una volta Invio.',
    oneUnsaved: 'Fattura non emessa: una quantità non è ancora salvata.',
    notIssued: (why) => `Fattura non emessa. ${why}`,
    first: (line) => `Correggete prima la quantità di «${line}».`,
    draftComes: 'La bozza arriva subito. Guardatela prima di emettere la fattura.',
    issuing: 'Emissione della fattura …',
    wentWrong: 'Qualcosa non ha funzionato.',
  },
  quantity: {
    none: 'Scrivete un numero, per esempio 3.5.',
    small: 'La quantità deve essere maggiore di zero.',
    fine: 'Al massimo due decimali.',
    large: (most) => `Al massimo ${most}.`,
  },
  units: {
    h: { short: 'h', full: 'ore' },
    m: { short: 'm', full: 'metri' },
    Stk: { short: 'pz', full: 'pezzi' },
    'Pausch.': { short: 'forfait', full: 'forfait' },
  },

  turnover: {
    which: 'Quale periodo?',
    year: 'Un anno',
    years: 'Cinque anni',
    reading: 'Lettura della cifra d’affari …',
    yearWas: (year, total) => `La cifra d’affari dell’esercizio ${year} è di ${total} IVA esclusa.`,
    yearIs: (total, more, month) =>
      `Con le vostre fatture il totale è di ${total} IVA esclusa, cioè ${more} in più di prima. Il foglio mostra ${month} in dettaglio.`,
    yearsAre: (total) => `Cinque esercizi, in tutto ${total} IVA esclusa.`,
    ownIn: (own, month) => `Di questi, ${own} vengono dalle vostre fatture, in ${month}.`,
    explained: 'La cifra d’affari è quanto l’azienda ha fatturato. Emettete una fattura sotto «Fattura» e qui conta subito.',
    table: 'I mesi in tabella',
    month: 'Mese',
    amount: 'Cifra d’affari IVA esclusa',
    yearSheet: { file: 'Cifra-d-affari.pdf', label: 'La cifra d’affari di un esercizio' },
    yearsSheet: { file: 'Cifra-d-affari-cinque-anni.pdf', label: 'La cifra d’affari di cinque esercizi' },
  },
  open: {
    reading: 'Lettura delle fatture …',
    are: (invoices, count, late, total) =>
      `${invoices === 1 ? 'Una fattura è aperta' : `${count} fatture sono aperte`}, di cui ${late} ${late === '1' ? 'scaduta' : 'scadute'}. In totale sono ${total}.`,
    none: 'Emettete una fattura sotto «Fattura»: apparirà qui sotto «Non ancora scadute».',
    mine: (invoice, amount, page) => `La vostra fattura ${invoice} di ${amount} è a pagina\u00a0${String(page)}.`,
    toMine: 'Andare alla vostra fattura',
    sheet: { file: 'Fatture-aperte.pdf', label: 'Le fatture aperte' },
  },
  contents: {
    reading: 'Lettura delle tabelle …',
    are: (tables, rows) => `${tables} tabelle con ${rows} righe in tutto.`,
    explained:
      'In Formancy Data potete cercare e filtrare voi stessi nella maggior parte di queste tabelle, e anche modificare gli ordini e le loro quantità. Quella pagina è in inglese: accedete come Nora, la contabile. Lì ritrovate le vostre fatture.',
    openData: 'Aprire in Formancy Data (nuova scheda)',
    yours: 'E con i vostri dati?',
    yoursSaid: (data, report) => (
      <>
        {data} trasforma il vostro database in moduli ed elenchi, con diritti per ogni persona. {report} ne stampa le vostre fatture e le vostre analisi,
        secondo modelli che adattate voi stessi.
      </>
    ),
    sheet: { file: 'Database.pdf', label: 'Che cosa contiene il database' },
  },

  refusals: {
    gone: 'La vostra azienda di prova non esiste più: viene eliminata pochi minuti dopo l’ultimo clic, al più tardi dopo un’ora. Avviate di nuovo la demo.',
    expired: 'La demo è rimasta aperta un’ora e ora è terminata. Avviatela di nuovo.',
    full: 'In questo momento troppe persone provano la demo. Riprovate tra qualche minuto.',
    connection:
      'Dalla vostra connessione Internet sono già aperte tutte le demo che può avere insieme. Continuate in una finestra aperta, o riprovate tra qualche minuto.',
    unreached: 'Il database non risponde. Controllate la connessione.',
    refused: 'Il database non lo ha accettato.',
    moved: 'Nel frattempo questo ordine è stato modificato.',
    held: 'La fattura di questo ordine è già emessa, le sue quantità non si possono più modificare.',
    lost: 'La risposta del database è andata persa per strada.',
  },
  firm: {
    Arbeit: 'Manodopera',
    'Fahrt und Pauschalen': 'Trasferte e forfait',
    Heizung: 'Riscaldamento',
    'Kälte und Klima': 'Refrigerazione e climatizzazione',
    Lüftung: 'Ventilazione',
    'Rohre und Formstücke': 'Tubi e raccordi',
    Sanitär: 'Sanitari',
    Steuerung: 'Regolazione',
    Kundschaft: 'Clienti',
    'Name, Adresse und Zahlungsfrist': 'Nome, indirizzo e termine di pagamento',
    Anlagen: 'Impianti',
    'Was bei wem steht, und wann der nächste Service fällig ist': 'Gli impianti di ogni cliente e la data della prossima manutenzione',
    Artikel: 'Articoli',
    'Preis, Einheit, Artikelgruppe und Lieferant': 'Prezzo, unità, gruppo di articoli e fornitore',
    Artikelgruppen: 'Gruppi di articoli',
    'Wonach der Umsatz geordnet ist': 'Come è suddivisa la cifra d’affari',
    Lieferanten: 'Fornitori',
    'Woher die Artikel kommen': 'Da dove vengono gli articoli',
    Mitarbeitende: 'Personale',
    'Wer auf den Rapporten steht': 'Chi figura sui rapporti',
    Offerten: 'Offerte',
    'Offen, angenommen oder abgelehnt': 'In sospeso, accettate o rifiutate',
    Offertpositionen: 'Posizioni d’offerta',
    'Artikel, Menge und Preis': 'Articolo, quantità e prezzo',
    Aufträge: 'Ordini',
    'Offen, erledigt oder verrechnet': 'In corso, eseguiti o fatturati',
    Auftragspositionen: 'Posizioni d’ordine',
    Arbeitsrapporte: 'Rapporti d’intervento',
    'Wer an welchem Tag wie lange gearbeitet hat': 'Chi ha lavorato, in quale giorno e per quanto tempo',
    Rechnungen: 'Fatture',
    'Betrag, Frist und was noch offen ist': 'Importo, scadenza e saldo aperto',
    Zahlungen: 'Pagamenti',
    'Tag und Betrag': 'Giorno e importo',
    Mahnungen: 'Solleciti',
    'Stufe, Tag und Gebühr': 'Livello, giorno e spese',
    Umsatz: 'Cifra d’affari',
    'Je Monat, je Artikelgruppe und je Kundin oder Kunde': 'Per mese, per gruppo di articoli e per cliente',
  },
}

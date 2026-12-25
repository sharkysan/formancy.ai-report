/**
 * What the live demo's firm prints on its sheets, in the three languages
 * beside its German: every word once, as a translation keys it (0063), so
 * that a word two sheets share is the same on both. The terms are the invoice
 * starters' (`starters/invoice-words.ts`), whose words those of the order's
 * invoice are.
 *
 * What the firm wrote itself, its articles and its customers, is data and is
 * no word of a report: it prints as it stands in the database.
 */
import type { ReportDefinition } from '@formancy/report-runtime'
import { sender } from '../starters/invoice.js'
import { ENGLISH, FRENCH, GERMAN, ITALIAN } from '../starters/invoice-words.js'
import type { Edition } from '../starters/invoice-words.js'

type Translation = NonNullable<ReportDefinition['translations']>[number]
type Written = readonly [french: string, italian: string, english: string]

const EDITIONS = [FRENCH, ITALIAN, ENGLISH] as const
const FIRM = GERMAN.creditor.name

/** One of the editions' words, as each of them has it. */
const from = (word: (edition: Edition) => string): readonly [string, Written] => {
  const [french, italian, english] = EDITIONS
  return [word(GERMAN), [word(french), word(italian), word(english)]]
}

/** The words of a sheet's title, which heads every page but the first with the firm's name. */
const TITLES: ReadonlyArray<readonly [string, Written]> = [
  ['Umsatz', ['Chiffre d’affaires', 'Cifra d’affari', 'Turnover']],
  ['Umsatz in fünf Geschäftsjahren', ['Chiffre d’affaires sur cinq exercices', 'Cifra d’affari in cinque esercizi', 'Turnover over five financial years']],
  ['Offene Rechnungen', ['Factures ouvertes', 'Fatture aperte', 'Open invoices']],
  ['Was in der Datenbank steht', ['Ce que contient la base de données', 'Che cosa contiene il database', 'What the database holds']],
]

const WORDS: ReadonlyMap<string, Written> = new Map([
  ...TITLES,
  ...TITLES.map(([title, [french, italian, english]]): readonly [string, Written] => [
    `${title} · ${FIRM}`,
    [`${french} · ${FIRM}`, `${italian} · ${FIRM}`, `${english} · ${FIRM}`],
  ]),
  // The firm's own name and address, whatever the language; only what follows its number is a word.
  [
    sender(GERMAN.creditor, GERMAN.vatNumber),
    [sender(GERMAN.creditor, FRENCH.vatNumber), sender(GERMAN.creditor, ITALIAN.vatNumber), sender(GERMAN.creditor, ENGLISH.vatNumber)],
  ],
  // The invoice and its draft.
  from(({ heading }) => heading),
  from(({ numberIs }) => numberIs),
  from(({ issuedOnIs }) => issuedOnIs),
  from(({ dueOnIs }) => dueOnIs),
  from(({ columns }) => columns[1]),
  from(({ columns }) => columns[2]),
  from(({ columns }) => columns[3]),
  from(({ columns }) => columns[4]),
  from(({ columns }) => columns[5]),
  from(({ subtotal }) => subtotal),
  // A point in Italian too, as every figure of an it-CH sheet has.
  [GERMAN.vat, [FRENCH.vat, 'IVA 8.1 %', ENGLISH.vat]],
  from(({ total }) => total),
  from(({ empty }) => empty),
  from(({ terms }) => terms[0]),
  from(({ terms }) => terms[1]),
  from(({ message }) => message),
  ['Rechnung zu einem Auftrag', ['Facture d’une commande', 'Fattura di un ordine', 'Invoice for an order']],
  ['Entwurf einer Rechnung', ['Projet de facture', 'Bozza di fattura', 'Draft invoice']],
  ['Entwurf: noch nicht gestellt', ['Projet\u00a0: pas encore établie', 'Bozza: non ancora emessa', 'Draft: not issued yet']],
  ['Auftrag ', ['Commande ', 'Ordine ', 'Order ']],
  [' vom ', [' du ', ' in data ', ' of ']],
  ['Pos.', ['Pos.', 'Pos.', 'No.']],
  ['Rundung', ['Arrondi', 'Arrotondamento', 'Rounding']],
  [
    'Der QR-Zahlteil kommt dazu, sobald die Rechnung gestellt ist.',
    [
      'La section paiement QR s’ajoute dès que la facture est établie.',
      'La sezione pagamento QR si aggiunge non appena la fattura è emessa.',
      'The QR payment part is added once the invoice is issued.',
    ],
  ],
  // The turnover.
  ['Geschäftsjahr ', ['Exercice ', 'Esercizio ', 'Financial year ']],
  ['Im ganzen Jahr ', ['Sur toute l’année ', 'Nell’intero anno ', 'In the whole year ']],
  ['In allen Jahren ', ['Sur toutes les années ', 'In tutti gli anni ', 'In all years ']],
  [' ohne MWST', [' hors TVA', ' IVA esclusa', ' excluding VAT']],
  ['Kein Umsatz im Zeitraum.', ['Aucun chiffre d’affaires sur la période.', 'Nessuna cifra d’affari nel periodo.', 'No turnover in the period.']],
  ['Umsatz je Monat', ['Chiffre d’affaires par mois', 'Cifra d’affari per mese', 'Turnover by month']],
  ['Umsatz je Geschäftsjahr', ['Chiffre d’affaires par exercice', 'Cifra d’affari per esercizio', 'Turnover by financial year']],
  ['Das Jahr nach Artikelgruppen', ['L’année par groupe d’articles', 'L’anno per gruppo di articoli', 'The year by item group']],
  ['Artikelgruppe', ['Groupe d’articles', 'Gruppo di articoli', 'Item group']],
  ['Monat', ['Mois', 'Mese', 'Month']],
  ['CHF', ['CHF', 'CHF', 'CHF']],
  // The open invoices. What follows the count fits one as it does many.
  ['Stand ', ['État au ', 'Stato al ', 'As of ']],
  [' offen, zusammen ', [' au total, soit ', ' in totale, pari a ', ' open, together ']],
  ['Überfällig', ['Échues', 'Scadute', 'Overdue']],
  ['Noch nicht fällig', ['Pas encore échues', 'Non ancora scadute', 'Not yet due']],
  ['Total überfällig', ['Total échu', 'Totale scaduto', 'Total overdue']],
  ['Total noch nicht fällig', ['Total pas encore échu', 'Totale non ancora scaduto', 'Total not yet due']],
  ['Nichts ist überfällig.', ['Rien n’est échu.', 'Nulla è scaduto.', 'Nothing is overdue.']],
  ['Nichts steht noch aus.', ['Rien d’autre n’est en suspens.', 'Non c’è altro in sospeso.', 'Nothing else is outstanding.']],
  ['Rechnung an', ['Facturé à', 'Fatturato a', 'Billed to']],
  ['Zahlbar bis', ['Échéance', 'Scadenza', 'Due date']],
  ['Offen', ['Solde dû', 'Saldo aperto', 'Balance due']],
  // What the database holds.
  [
    ' Zeilen aus fünf Jahren, alle erfunden',
    [' lignes sur cinq ans, toutes inventées', ' righe su cinque anni, tutte inventate', ' rows over five years, all invented'],
  ],
  ['Tabelle', ['Table', 'Tabella', 'Table']],
  ['Inhalt', ['Contenu', 'Contenuto', 'Contents']],
  ['Zeilen', ['Lignes', 'Righe', 'Rows']],
  ['Keine Tabellen.', ['Aucune table.', 'Nessuna tabella.', 'No tables.']],
  // Every page's foot.
  ['Seite ', ['Page ', 'Pagina ', 'Page ']],
  [' von ', [' sur ', ' di ', ' of ']],
])

/** The expressions that print a word before a business year. */
const EXPRESSIONS: ReadonlyMap<string, Written> = new Map([
  ['"Geschäftsjahr " + group.key', ['"Exercice " + group.key', '"Esercizio " + group.key', '"Financial year " + group.key']],
  ['"Total " + group.key', ['"Total " + group.key', '"Totale " + group.key', '"Total " + group.key']],
])

/** Every string `part` holds, at any depth. */
function* stringsOf(part: unknown): Generator<string> {
  if (typeof part === 'string') yield part
  else if (typeof part === 'object' && part !== null) for (const each of Object.values(part)) yield* stringsOf(each)
}

/** `report` with its words in French, Italian and English beside its German: those it prints and no others, which `firm-words.test.ts` holds. */
export function inFourLanguages(report: ReportDefinition): ReportDefinition {
  const { title, regions, paymentPart } = report
  const held = new Set(stringsOf([title, regions, paymentPart?.message]))
  const words = [...WORDS].filter(([word]) => held.has(word))
  const expressions = [...EXPRESSIONS].filter(([cel]) => held.has(cel))
  const translations = EDITIONS.map(({ locale }, at): Translation => ({
    locale,
    words: words.map(([word, written]) => ({ word, text: written[at] ?? word })),
    expressions: expressions.map(([cel, written]) => ({ cel, expression: { cel: written[at] ?? cel } })),
  }))
  return { ...report, translations }
}

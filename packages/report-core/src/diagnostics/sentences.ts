/**
 * What a diagnostic says, as data: which sentence, and the values in it
 * (0115). Its English is `message`, written here and nowhere else; an
 * editor in another language writes the same sentence from its own table,
 * total over these, rather than translate English by reading it.
 *
 * A template names its values in braces, and a `!` after a name has it
 * quoted as the language quotes. What stands in a sentence besides a value
 * of the report's is a word of `SENTENCE_WORDS`, so that no English is left
 * inside a translated sentence but what the compiler says of its own
 * (`compiler`), and a term of EN 16931 by its number.
 */

/** Every sentence a diagnostic says, in English. */
export const SENTENCES = {
  unusedStyle: 'style {id!} is used by no component, column or row',
  unusedFont: 'font {id!} is mapped to no font token',
  unusedAsset: 'asset {id!} is drawn by no image',
  unusedParameter: 'parameter {id!} is neither printed nor read, and the person rendering would be asked for it for nothing',
  unusedField: 'field {id!} of the {dataset} dataset is neither printed, drawn, ordered by, totalled nor read, and would be fetched for nothing',
  unusedAggregate: 'aggregate {id!} is neither printed nor read, and would be computed over every row for nothing',
  unusedWord: 'the report prints no {word!} to translate: this translation is kept for nothing',
  unusedExpression: 'the report prints this expression nowhere a word stands: this translation is kept for nothing',

  emptyBody: 'the body holds nothing, so the report prints only its headers, footers and summary',
  emptyText: 'text {id!} prints nothing',
  emptyOtherText: 'text {id!} prints nothing where a value is missing: its other text is empty',
  gapInText: 'text {id!} prints a gap where {labels!} has no value: say what prints then',

  exampleTerm: "the payment part's {terms} is SIX's example (IG 2.4, Annex A), no one's: replace it before the bill is sent",
  exampleTerms: "the payment part's {terms} are SIX's examples (IG 2.4, Annex A), no one's: replace them before the bill is sent",

  aggregateRounding: 'aggregate {id!} declares a rounding, and computes {gives}, which has no places to round',
  aggregateFormat:
    'aggregate {id!} is rounded to {kept} places as it declares, and printed at {printed}, which rounds it again by another rule; declare its rounding at {printed} places',
  seriesRounding: 'series {series!} of chart {chart!} declares a rounding, and computes {gives}, which has no places to round',
  seriesFormat:
    'series {series!} of chart {chart!} is rounded to {kept} places as it declares, and printed at {printed}, which rounds it again by another rule; print it at {kept} places or declare its rounding at {printed}',
  everyRowAggregate:
    'the table {table!} prints only the rows its condition selects, and this prints {aggregate!} over every detail row; over "table", it is the total of the rows the table prints',
  everyRowExpression:
    "the table {table!} prints only the rows its condition selects, and this reads totals, which are every detail row's; table.<id> is the total of the rows the table prints",

  totalUnprinted: "{what} is in the e-invoice's XML, and no text or table of the page prints it: print it as {reads}, so the page shows the invoice it carries",
  vatUnprinted:
    "{what} of the category {category!} is in the e-invoice's XML, and no text or table of the page prints it: print it as {reads}, so the page shows the invoice it carries",
  amountPlaces: '{what} is an amount the XML holds to the cent, and {by} prints it at {places} places, rounding it again: print it at two places or more',
  amountCurrency: "{what} is an amount in the e-invoice's currency, {currency} (BT-5), and {by} prints it in {shown}: name {currency} as its currency",
  nameTransformed: '{what} is written into the XML as the data gives it, and its column prints it in {transform} case: print it without a transform',

  wordMissing: '{word!} has no translation in {language}: a render in {language} is refused until it has one, and never prints it in another language',
  expressionMissing:
    'this expression prints words, and has no translation in {language}: a render in {language} is refused until it has one, and never prints it in another language',
  translatesNoWords:
    "this expression prints {type}, not words, and only an expression that prints words is translated: in {language} it would print another value than in the report's own language",
  translatesType:
    'the translation in {language} gives {theirs}, and the expression it translates gives {source}: a translation prints what its expression prints, in other words',
  translatesReads:
    "the translation in {language} reads {theirs}, and the expression it translates reads {source}: a translation reads exactly what its expression reads, so that what reads a field is the expression's alone",
  inLanguage: 'in {language}, {sentence}',

  /** What `@formancy/expressions` says of an expression it refuses, in its own English. */
  compiler: '{message}',
  outOfScope: '{name} has a value only in {scopes}',
  unknownName: '{name!} is not a name an expression reads; here it reads {names}',
  memberByKey: '{name} has no member {key!}: a {member} is read by its id, as {name}.<id>',
  unknownMember: '{name} has no member {id!}: no {member} of the report has that id',
  memberOfValue: '{read} is a single value, and has no member {rest!}',
  imageRead: '{read} is an image field: an image component draws it, and nothing reads it as a value',
  wholeRead: '{name} is read whole; an expression reads each {member} by its id, as {name}.<id>',
  nameTaken: '{variable} is the name {read} is checked under, and this expression gives that name to a variable of its own; give the variable another',
  noEInvoice: '{name} has a value only in a report that is an e-invoice, and this report is none',
  afterAggregates: "{name} holds what the e-invoice computes after every aggregate, and an aggregate's expression cannot read it",
  partOfTotals:
    '{name} holds the totals the e-invoice computes from its lines, and {what} is part of what they are computed from or written with: it cannot read them',
  columnOfTotals:
    '{name} holds the totals the e-invoice computes from its lines, and the column that prints {what} is part of what they are computed from or written with: it cannot read them',
  termType: '{what} is {types}, and this expression gives {type}',
  columnTermType: "{what} is {types}, and this column's value gives {type}",
  amountType: "{code}'s amount is a decimal, or null to leave it for the payer, and this expression gives {type}",
  notReproducible: '{call}() differs from one render to the next, and a report prints the same from the same data; a date the report needs is a parameter',
  doubleLiteral: 'a number written with a point or an exponent is a double, which is not exact: 0.1 + 0.2 is not 0.3, and int() of one drops what it lost',
  doubleCall: 'double() makes a double, which is not exact: double("4.35") * 100.0 is 434.99999999999994, and int() of it is 434',
  integerDivision: '/ divides integers and drops the remainder, a rounding the report never declares: 3 / 2 is 1, and -3 / 2 is -1',
  unbounded:
    '{call}() runs its pattern on a backtracking engine that a step budget cannot stop: one pattern can take minutes on a short text, and a render cannot be interrupted while it runs',
  aggregateType: 'aggregate {id!} is a {fn} of what its expression gives, {type}, and a {fn} takes {takes}',
  readsItself: 'aggregate {id!} reads its own total, so it would have to be computed before itself and never can be',
  readsItselfThrough: 'aggregate {id!} reads its own total, through {through!}, so it would have to be computed before itself and never can be',
  readsCircle: 'aggregate {id!} reads {through!}, which reads its own total, so neither can be computed',
} as const

export type SentenceId = keyof typeof SENTENCES

/** Every word a sentence has in it that is neither its own nor the report's, in English. */
export const SENTENCE_WORDS = {
  header: 'header',
  detail: 'detail',
  account: 'account',
  creditor: 'creditor',
  debtor: 'debtor',
  reference: 'reference',
  anInteger: 'an integer',
  anInstant: 'an instant',
  aDateOrText: 'a date or a text',
  aText: 'a text',
  aDecimal: 'a decimal',
  aBoolean: 'a boolean',
  aDate: 'a date, read as its ISO string',
  aDateTime: 'a date and a time',
  anImage: 'an image',
  thisRun: 'this run',
  itsColumn: 'its column',
  currencyOfField: 'the currency a field gives',
  currencyOfParameter: 'the currency a parameter gives',
  upper: 'upper',
  lower: 'lower',
  nothing: 'nothing',
  everywhere: 'every part of the report',
  totalRows: "a table's total rows",
  groupRows: "a group's header and footer",
  cells: "a table's cells and what an aggregate reads from each row",
  parameter: 'parameter',
  headerField: 'field of the header dataset',
  detailField: 'field of the detail dataset',
  aggregate: 'aggregate',
  invoiceTotal: 'total of the e-invoice',
  vatCategory: 'VAT category of the e-invoice',
  anEpcQrCode: 'an EPC QR code',
  aQrBill: 'a QR-bill',
} as const

export type SentenceWord = keyof typeof SENTENCE_WORDS

/** How the items of a list are joined: "a or b or c", "a and b and c", "a, b, c", or "a, b and c". */
export type SentenceJoin = 'or' | 'and' | 'commas' | 'series'

/** What stands at a name: the report's own text or number; a word; a language by its tag; a term of EN 16931 as report-spec says it, with its number; a list; or a sentence whole. */
export type SentenceValue =
  | string
  | number
  | { readonly word: SentenceWord }
  | { readonly language: string }
  | { readonly term: string }
  | { readonly items: readonly SentenceValue[]; readonly join: SentenceJoin }
  | { readonly sentence: Sentence }

/** The names a template has a value for. */
type NamesIn<S extends string> = S extends `${string}{${infer N}}${infer Rest}` ? (N extends `${infer Name}!` ? Name : N) | NamesIn<Rest> : never

/** What a diagnostic says: which sentence, and the value at each name of it. */
export interface Sentence {
  readonly id: SentenceId
  readonly values: { readonly [name: string]: SentenceValue }
}

/** The sentence `id` with its values: every name its English has, and no other. */
export function sentence<I extends SentenceId>(id: I, values: { readonly [N in NamesIn<(typeof SENTENCES)[I]>]: SentenceValue }): Sentence {
  return { id, values }
}

/** A language's way of writing a sentence. */
export interface SentenceLanguage {
  readonly sentences: { readonly [I in SentenceId]: string }
  readonly words: { readonly [W in SentenceWord]: string }
  /** A name or a text of the report's, quoted. */
  readonly quote: (text: string) => string
  readonly join: (items: readonly string[], how: SentenceJoin) => string
  /** A language, by its tag. */
  readonly language: (tag: string) => string
  /** A term of EN 16931, from what report-spec calls it in English, its number in brackets at its end. */
  readonly term: (what: string) => string
}

const NAME = /\{(\w+)(!?)\}/g

/** `said` written in `language`. */
export function writeSentence(said: Sentence, language: SentenceLanguage): string {
  const written = (value: SentenceValue, quoted: boolean): string => {
    if (typeof value === 'string') return quoted ? language.quote(value) : value
    if (typeof value === 'number') return String(value)
    if ('word' in value) return language.words[value.word]
    if ('language' in value) return language.language(value.language)
    if ('term' in value) return language.term(value.term)
    if ('sentence' in value) return writeSentence(value.sentence, language)
    return language.join(
      value.items.map((item) => written(item, quoted)),
      value.join,
    )
  }
  // A name the sentence has no value for stays as it is written, so that it shows.
  return language.sentences[said.id].replace(NAME, (whole, name: string, quoted: string) => {
    const value = Object.hasOwn(said.values, name) ? said.values[name] : undefined
    return value === undefined ? whole : written(value, quoted === '!')
  })
}

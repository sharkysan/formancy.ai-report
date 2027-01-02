export { openReportSession, DEFAULT_HISTORY_LIMIT } from './session.js'
export type { EditOptions, ReportSession, SessionOpening, SessionOptions } from './session.js'
export { tryEdit } from './draft.js'
export type { Draft, Synchronous } from './draft.js'
export type { Mutable } from './snapshot.js'

export { REFUSAL_CODES } from './outcome.js'
export type { Command, CommandOutcome, Refusal, RefusalCode } from './outcome.js'
export type { Patch } from './lists.js'
export type { Location } from './tree.js'
export { locationOf, locations, validLocations } from './locations.js'

export { replaceDocument, setLocale, setPage, setTitle } from './commands/document.js'
export type { PagePatch } from './commands/document.js'
export {
  addAsset,
  moveParameter,
  mapFont,
  nextAssetId,
  putAggregate,
  putAsset,
  putDataset,
  putField,
  putParameter,
  putStyle,
  removeAggregate,
  removeAsset,
  removeDataset,
  removeField,
  removeParameter,
  removeStyle,
} from './commands/declarations.js'
export { duplicateComponent, insertComponent, moveComponent, nextComponentId, removeComponent, updateComponent } from './commands/components.js'
export type { ComponentPatch } from './commands/components.js'
export {
  insertColumn,
  insertFooterRow,
  moveColumn,
  moveFooterRow,
  putFooterCell,
  removeColumn,
  removeFooterCell,
  removeFooterRow,
  setGroup,
  setSort,
  updateColumn,
  updateFooterRow,
} from './commands/table.js'
export type { FooterRows } from './commands/table.js'
export { putFirstPageHeader, removeFirstPageHeader } from './commands/first-page-header.js'
export { putPaymentPart, removePaymentPart, updatePaymentPart } from './commands/payment-part.js'
export type { PaymentPartPatch } from './commands/payment-part.js'
export { putEInvoice, removeEInvoice, setPaymentAccount, updateEInvoice } from './commands/e-invoice.js'
export type { EInvoicePatch } from './commands/e-invoice.js'
export { fieldReaders, removeFieldWithReaders } from './commands/readers.js'
export { addLanguage, removeLanguage, translateExpression, translateWord } from './commands/translations.js'
export type { FieldReaders } from './commands/readers.js'
export { ARGUMENTS, batch, COMMANDS, describeCommands, describedCommand, MAX_BATCH_COMMANDS, PART_COMMANDS } from './commands/registry.js'
export type { CommandDescriptor, CommandFacts, CommandName, StepDescriptor, StepName } from './commands/registry.js'
export { EPC_MEMBERS, reachChanges } from './reach.js'
export type { EpcTerm, Reach } from './reach.js'
export { accountHolders, CONDITION_MEMBERS, printedText } from './reach-accounts.js'
export { reportFacts } from './facts.js'
export type { ReportFacts } from './facts.js'

export { compileReport } from './expressions/compile-report.js'
export type { ReportCompilation } from './expressions/compile-report.js'
export type { CompiledExpression, ExpressionRead } from './expressions/compile-site.js'
export { expressionValues } from './expressions/values.js'
export type { ExpressionValues } from './expressions/values.js'
export { EXPRESSION_TYPES, SCOPE_NAMES, seriesType } from './expressions/members.js'
export { AGGREGATE_NAMES, expressionReads, PARAMETER_NAMES, READ_AS, readsMember } from './expressions/reads.js'
export { expressionReadsId, paymentPays, removeReads } from './rewrite-reads.js'
export type { ReadKind } from './rewrite-reads.js'
export type { ExpressionMember, Members, ScopeName } from './expressions/members.js'
export { UNREPRODUCIBLE_FUNCTIONS } from './expressions/reproducible.js'
export type { UnreproducibleFunction } from './expressions/reproducible.js'
export { diagnose, diagnoseByLanguage } from './diagnostics/diagnose.js'
export { missingValues } from './diagnostics/gaps.js'
export type { DiagnosisByLanguage, LanguageDiagnosis } from './diagnostics/diagnose.js'
export { inPaymentPart, languageDiagnostics, missingWords, wordExpressions, wordsForPerson } from './diagnostics/words.js'
export type { MissingWord, MissingWords } from './diagnostics/words.js'
export { DIAGNOSTIC_CODES, DIAGNOSTIC_SEVERITIES } from './diagnostics/codes.js'
export type { Diagnostic, DiagnosticCode, DiagnosticSeverity } from './diagnostics/codes.js'
export { SENTENCE_WORDS, SENTENCES, writeSentence } from './diagnostics/sentences.js'
export type { Sentence, SentenceId, SentenceJoin, SentenceLanguage, SentenceValue, SentenceWord } from './diagnostics/sentences.js'
export { expressionSites, printedCurrencies } from './diagnostics/parts.js'
export type { ExpressionSite, PrintedCurrency } from './diagnostics/parts.js'

import { describeCommands } from '@formancy/report-core'
import type { CommandName } from '@formancy/report-core'

/**
 * What a change a person describes in words may hold, command by command
 * ([0095](../../../../docs/decisions/0095-a-change-a-person-describes-in-words-is-proposed-by-a-model-as-commands-each-held-in-order-and-reviewed-row-by-row-beside-the-pdf-it-would-print.md)):
 * the report's layout -- its title, its page, its styles, its aggregates,
 * every component and column, a table's group, sort and footer rows, and
 * page 1's own header -- and nothing a host hands over, approves or makes
 * a person's. A table over every command report-core has, so that a
 * command added to its registry does not compile here until it is said
 * to be offered or why it is not.
 */

/** Why a command is not offered: the group it belongs to, each with one reason. */
export type NotOffered = 'data' | 'assets' | 'parts' | 'languages' | 'document' | 'batch'

/** Each command report-core has, offered to a model's change or not, and why not. */
export const CHANGE_COMMANDS = Object.freeze({
  setTitle: 'offered',
  setLocale: 'languages',
  setPage: 'offered',
  replaceDocument: 'document',
  putStyle: 'offered',
  removeStyle: 'offered',
  putDataset: 'data',
  removeDataset: 'data',
  putField: 'data',
  removeField: 'data',
  // A parameter is the host's to supply, and its default, which the
  // runtime prints where the host supplies none, is never shown to a
  // model: a put would write a default the model never read over one
  // that may hold the account a page prints, which report-core reads a
  // parameter's default for (`reach-accounts.ts`).
  putParameter: 'data',
  removeParameter: 'data',
  moveParameter: 'data',
  addAsset: 'assets',
  putAsset: 'assets',
  removeAsset: 'assets',
  mapFont: 'assets',
  putAggregate: 'offered',
  removeAggregate: 'offered',
  insertComponent: 'offered',
  removeComponent: 'offered',
  moveComponent: 'offered',
  updateComponent: 'offered',
  duplicateComponent: 'offered',
  insertColumn: 'offered',
  removeColumn: 'offered',
  moveColumn: 'offered',
  updateColumn: 'offered',
  setGroup: 'offered',
  setSort: 'offered',
  insertFooterRow: 'offered',
  removeFooterRow: 'offered',
  moveFooterRow: 'offered',
  updateFooterRow: 'offered',
  putFooterCell: 'offered',
  removeFooterCell: 'offered',
  putFirstPageHeader: 'offered',
  removeFirstPageHeader: 'offered',
  putPaymentPart: 'parts',
  updatePaymentPart: 'parts',
  removePaymentPart: 'parts',
  putEInvoice: 'parts',
  updateEInvoice: 'parts',
  removeEInvoice: 'parts',
  setPaymentAccount: 'parts',
  removeFieldWithReaders: 'data',
  addLanguage: 'languages',
  removeLanguage: 'languages',
  translateWord: 'languages',
  translateExpression: 'languages',
  batch: 'batch',
} as const satisfies { readonly [N in CommandName]: 'offered' | NotOffered })

/** A command a model's change may hold. */
export type OfferedCommand = {
  readonly [N in keyof typeof CHANGE_COMMANDS]: (typeof CHANGE_COMMANDS)[N] extends 'offered' ? N : never
}[keyof typeof CHANGE_COMMANDS]

/** Why each group is not offered, as a refusal says it to a person and the briefing to a model. */
export const NOT_OFFERED: { readonly [G in NotOffered]: string } = {
  data: "a report's datasets, fields and parameters are the contract the host's data and values are held to, and a parameter's default is never shown to a model: a person declares them",
  assets: 'an image or a font is bytes a host approved, which a model never has',
  parts: "a report's QR-bill, its e-invoice and the account they share are changed only in their own fields, by a person",
  languages: "a report's own language and the words of each language it declares are a person's, or a translation's",
  document: 'a whole report replaced is no change a row can show',
  batch: 'a change is one batch already, each of its steps one command',
}

/** Whether `name` is a command report-core has, read by the table rather than looked up, which would find `constructor` on any object. */
export function isCommandName(name: unknown): name is CommandName {
  return typeof name === 'string' && Object.hasOwn(CHANGE_COMMANDS, name)
}

/** Why `name` is not offered, or undefined where it is, or is no command at all, which report-core refuses in its own words. */
export function notOffered(name: unknown): NotOffered | undefined {
  if (!isCommandName(name)) return undefined
  const group = CHANGE_COMMANDS[name]
  return group === 'offered' ? undefined : group
}

/** The commands a model's change may hold, as report-core describes each, its arguments in the words a refusal says them in: `describeCommands()` narrowed to those offered. */
export function offeredCommands(): readonly { readonly command: OfferedCommand; readonly args: readonly string[] }[] {
  return describeCommands().commands.flatMap((described) =>
    CHANGE_COMMANDS[described.command] === 'offered' ? [described as { readonly command: OfferedCommand; readonly args: readonly string[] }] : [],
  )
}

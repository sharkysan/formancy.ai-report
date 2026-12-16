import { describeCommands, PART_COMMANDS } from '@formancy/report-core'
import { describe, expect, test } from 'vitest'
import { CHANGE_COMMANDS, NOT_OFFERED, notOffered, offeredCommands } from './commands.js'

/**
 * What a model's change may hold (0095): the report's layout, command by
 * command, and never what a host hands over, approves or makes a
 * person's.
 */

describe('the commands a change may hold', () => {
  // A command that changes a payment part or an e-invoice offered to a
  // model would let a proposal redirect a payment with one row a person
  // accepts, which 0039 and 0044 leave to the part's own fields.
  test("offer none that changes the report's QR-bill or e-invoice, nor a document replaced", () => {
    const parts = new Set([...PART_COMMANDS.paymentPart, ...PART_COMMANDS.eInvoice])
    expect([...parts].map((name) => [name, notOffered(name)])).toEqual([...parts].map((name) => [name, expect.any(String)]))
    expect(notOffered('setPaymentAccount')).toBe('parts')
    expect(notOffered('replaceDocument')).toBe('document')
  })

  // A field or a parameter a model declared would refuse every final
  // render until the host supplied it, and a parameter's default, which
  // the request never shows, may hold the account a page prints: a put
  // would write one over it unread.
  test('offer no command that declares the data a host hands over, a parameter and its default among them', () => {
    for (const name of ['putDataset', 'removeDataset', 'putField', 'removeField', 'putParameter', 'removeParameter', 'moveParameter', 'removeFieldWithReaders'])
      expect(notOffered(name), name).toBe('data')
    expect(NOT_OFFERED.data).toMatch(/default is never shown to a model/)
  })

  // An asset is bytes a host approved, a language a person's or a
  // translation's; a batch inside a batch is one edit pretending to be a
  // step.
  test('offer no asset, no language, and no batch as a step', () => {
    for (const name of ['addAsset', 'putAsset', 'removeAsset']) expect(notOffered(name), name).toBe('assets')
    for (const name of ['setLocale', 'addLanguage', 'removeLanguage', 'translateWord', 'translateExpression']) expect(notOffered(name), name).toBe('languages')
    expect(notOffered('batch')).toBe('batch')
  })

  // A name that is no command is report-core's to refuse in its own
  // words; one looked up in the table by `in` would find `constructor` on
  // every object and call it offered or not.
  test('say nothing of a name that is no command', () => {
    expect(['constructor', '__proto__', 'toString', 'frobnicate', 42, undefined].map(notOffered)).toEqual([
      undefined,
      undefined,
      undefined,
      undefined,
      undefined,
      undefined,
    ])
  })

  // A model told of a command it may not use writes steps that are
  // refused; one told otherwise than report-core describes it writes
  // arguments report-core refuses. Read from the registry, in its words.
  test('are described to a model as report-core describes them, those offered alone', () => {
    const offered = describeCommands().commands.filter(({ command }) => CHANGE_COMMANDS[command] === 'offered')
    expect(offeredCommands()).toEqual(offered)
    expect(offeredCommands().map(({ command }) => command)).toEqual(
      expect.arrayContaining(['setTitle', 'insertComponent', 'updateColumn', 'putFirstPageHeader']),
    )
    expect(offeredCommands().some(({ command }) => notOffered(command) !== undefined)).toBe(false)
  })
})

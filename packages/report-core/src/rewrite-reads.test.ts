/**
 * A total or a parameter taken away, every read written as the replacement
 * first (0158): a run, a footer cell, an expression the parser names, and
 * none while a footer cell or an expression still reads it.
 */
import { describe, expect, test } from 'vitest'
import { sampleReport } from './test-support.js'
import { paymentPays, removeReads } from './rewrite-reads.js'
import { putAggregate } from './commands/declarations.js'

describe('removeReads', () => {
  test('writes a footer expression and takes the total away', () => {
    const outcome = removeReads(sampleReport(), 'aggregate', 'gross', 'lines')
    expect(outcome.ok).toBe(true)
    if (!outcome.ok) return
    expect(outcome.report.aggregates.some(({ id }) => id === 'gross')).toBe(false)
    expect(JSON.stringify(outcome.report)).not.toContain('totals.gross')
    expect(JSON.stringify(outcome.report)).toContain('totals.lines')
  })

  test('refuses none while a footer cell still reads the total', () => {
    const outcome = removeReads(sampleReport(), 'aggregate', 'gross', null)
    expect(outcome.ok).toBe(false)
  })

  test('says when a payment pays the total', () => {
    expect(paymentPays(sampleReport(), 'subtotal')).toBe(true)
    const added = putAggregate(sampleReport(), 'spare', { fn: 'count' })
    expect(added.ok && paymentPays(added.report, 'spare')).toBe(false)
  })
})

/**
 * Where a total or a parameter is read (0158): a run, a footer cell, an
 * expression, and a payment's amount.
 */
import { describe, expect, test } from 'vitest'
import { declarationUses } from './declaration-uses.js'
import { reportLabels } from './labels.js'
import { billedReport, richReport } from './test-support.js'
import { editorText } from './text.js'

const t = editorText('en')

describe('declarationUses', () => {
  test('finds the billed total at the payment and at the places that print it', () => {
    const report = billedReport()
    const uses = declarationUses(report, 'aggregate', 'total', reportLabels(report, t), t)
    expect(uses.length).toBeGreaterThan(0)
    expect(uses.some((use) => 'part' in use.selection && use.selection.part === 'paymentPart')).toBe(true)
  })

  test('finds the parameter From where a text reads it', () => {
    const report = richReport()
    const uses = declarationUses(report, 'parameter', 'from', reportLabels(report, t), t)
    expect(uses.length).toBeGreaterThan(0)
  })
})

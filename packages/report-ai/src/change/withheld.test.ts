import { accountsIn, celLiteralText, MAX_ACCOUNT_READINGS } from '@formancy/report-spec'
import { describe, expect, test } from 'vitest'
import { heldParts, shownReport } from './shown.js'
import { applied, CORPUS, corpus, IBANS } from './test-support.js'
import { ACCOUNT_MARKER, MAX_REQUEST_READINGS, withheld } from './withheld.js'

/**
 * Every account a model's request would show, withheld behind a marker
 * (0095), and the bounds that read them: each string within one, the
 * request within another.
 */

/** `value` withheld, failing where the request was refused. */
function shown<T>(value: T): T {
  const result = withheld(value)
  if (!result.ok) throw new Error(`refused after ${String(result.readings)} readings`)
  return result.value
}

/** A text of `length` characters each start of which the detector's table reads, and none of which passes: runs of 11O1, turned by `turn` so that two texts differ. */
const costly = (length: number, turn = 0): string =>
  '11O1'
    .slice(turn)
    .concat('11O1'.slice(0, turn))
    .repeat(Math.ceil(length / 4))
    .slice(0, length)

describe('an account a request would show', () => {
  // A letterhead prints the account an invoice is paid into, and a
  // request for a change of its layout needs none of it. The detector
  // reads through spaces and look-alikes, so nothing in the text as
  // written marks where the account begins: the string is withheld whole.
  test('is withheld with the whole string that holds it, and a string that holds none is shown as written', () => {
    expect(shown({ text: `IBAN ${IBANS.paragraph}`, note: 'Zahlbar innert 30 Tagen' })).toEqual({ text: ACCOUNT_MARKER, note: 'Zahlbar innert 30 Tagen' })
    expect(shown({ left: 'CH93 0076', right: '2011 6238 5295 7', note: 'Zahlbar innert 30 Tagen' })).toEqual({
      left: ACCOUNT_MARKER,
      right: ACCOUNT_MARKER,
      note: 'Zahlbar innert 30 Tagen',
    })
    const split = applied(
      corpus('invoice'),
      {
        command: 'insertComponent',
        args: [
          { region: 'body', index: 0 },
          { id: 'bank-left', kind: 'text', content: [{ kind: 'text', text: 'CH93 0076' }] },
        ],
      },
      {
        command: 'insertComponent',
        args: [
          { region: 'body', index: 1 },
          { id: 'bank-right', kind: 'text', content: [{ kind: 'text', text: '2011 6238 5295 7' }] },
        ],
      },
    )
    const held = JSON.stringify(shown({ report: shownReport(split), held: heldParts(split) }))
    expect(held).not.toContain('CH93 0076')
    expect(held).not.toContain('2011 6238 5295 7')
    expect(accountsIn(ACCOUNT_MARKER)).toEqual([])
  })

  // Literal runs print together, so an account split between two of
  // them, a field between, prints whole and would be read back whole
  // from the request. Each run the joined reading drew on is withheld,
  // and the field, which prints a value no request holds, is kept.
  test('is withheld from every literal run of a list that prints it together, the runs that read a value kept', () => {
    const field = { kind: 'field', field: { dataset: 'header', field: 'number' } }
    const runs = [{ kind: 'text', text: IBANS.runs[0] }, field, { kind: 'text', text: IBANS.runs[1] }]
    expect(shown(runs)).toEqual([{ kind: 'text', text: ACCOUNT_MARKER }, field, { kind: 'text', text: ACCOUNT_MARKER }])
  })

  // An expression run prints its literals beside the literal runs, so an
  // account written half in a run and half in an expression's string
  // prints whole, though neither holds it alone: both are withheld.
  test('is withheld from a literal run and an expression run whose literals print it together', () => {
    const runs = [
      { kind: 'text', text: IBANS.runs[0] },
      { kind: 'expression', expression: { cel: `"${IBANS.runs[1]}"` } },
    ]
    expect(shown(runs)).toEqual([
      { kind: 'text', text: ACCOUNT_MARKER },
      { kind: 'expression', expression: { cel: ACCOUNT_MARKER } },
    ])
  })

  // An expression's literals print together where it joins them, and a
  // model reads the source: an account split between two literals, or
  // written with an escape the source hides, is withheld with the source.
  test("is withheld from an expression whose literals write it, in a run and alone, an escape's character among them", () => {
    const joined = `"${IBANS.expression[0]}" + "${IBANS.expression[1]}"`
    expect(shown([{ kind: 'expression', expression: { cel: joined } }])).toEqual([{ kind: 'expression', expression: { cel: ACCOUNT_MARKER } }])
    const escaped = `"GB29 NWBK 6016 1331 9268 1\\x39"`
    expect(shown({ visibleWhen: { cel: `header.number != ${escaped}` } })).toEqual({ visibleWhen: { cel: ACCOUNT_MARKER } })
  })

  // An expression that chooses among its literals prints some and not
  // others, so an account its literals part prints whole -- a branch
  // that begins it, then the digit `+` gives it -- and one that computes
  // prints what no escape of its literals writes: a bytes literal prints
  // its UTF-8, here a full-width 7. The detector finds neither in the
  // literals, and report-core's reach rule reads both as holding an
  // account, unread: shown, a model would read the account back from
  // the source, though no step could change it.
  test('is withheld, unread, from an expression that chooses its literals around a digit or computes what it prints', () => {
    const begun = IBANS.paragraph.slice(0, -1)
    const chosen = `(header.paid ? "${begun}" : "Ref ") + "${IBANS.paragraph.slice(-1)}"`
    const computed = `string(b"${begun}\\xef\\xbc\\x97")`
    for (const cel of [chosen, computed]) {
      expect(accountsIn(celLiteralText(cel))).toEqual([])
      expect(shown([{ kind: 'expression', expression: { cel } }])).toEqual([{ kind: 'expression', expression: { cel: ACCOUNT_MARKER } }])
      expect(shown({ of: { kind: 'expression', expression: { cel } } })).toEqual({ of: { kind: 'expression', expression: { cel: ACCOUNT_MARKER } } })
    }
  })

  // A literal run prints beside an expression run, so what the
  // expression computes may end an account the run begins: the run is
  // withheld with it, as report-core reads the list, and the model is
  // shown no account short of its last digit.
  test('is withheld from a literal run beside an expression run that computes what it prints', () => {
    const runs = [
      { kind: 'text', text: IBANS.paragraph.slice(0, -1) },
      { kind: 'expression', expression: { cel: 'string(b"\\xef\\xbc\\x97")' } },
    ]
    expect(shown(runs)).toEqual([
      { kind: 'text', text: ACCOUNT_MARKER },
      { kind: 'expression', expression: { cel: ACCOUNT_MARKER } },
    ])
  })

  // The rule withholds what may print an account, not every expression
  // that is no join: a conditional between words prints no digit its
  // literals lack, and a condition prints nothing, whatever digits it
  // compares with. Withheld, a model would be shown markers where the
  // page prints words and a layout it could not read.
  test('is not looked for in a chosen expression whose literals hold no digit, nor in a condition, both shown as written', () => {
    const words = [
      { kind: 'text', text: 'Status: ' },
      { kind: 'expression', expression: { cel: 'header.paid ? "bezahlt" : "offen"' } },
    ]
    expect(shown(words)).toEqual(words)
    const conditions = {
      visibleWhen: { cel: 'header.total > 1000' },
      rowsWhen: { cel: 'row.quantity >= 10' },
      styleWhen: [{ when: { cel: 'row.vat == 81' }, style: 'bold' }],
    }
    expect(shown(conditions)).toEqual(conditions)
  })

  // A string the detector's table would read past its own bound may hide
  // an account the search never reached: withheld unread, as report-core
  // takes it for one that holds an account, and the rest of the request
  // read on, so that one costly paragraph does not refuse a request.
  // About a sixth of a second (16 December 2026, Intel i9-10900K, Node
  // 24.21.0), more under coverage, so the case is given thirty.
  test('is withheld, unread, in a string read past its own bound, the rest read on', () => {
    const result = withheld({ costly: costly(MAX_ACCOUNT_READINGS + 100), bank: `IBAN ${IBANS.paragraph}`, note: 'Zahlbar innert 30 Tagen' })
    expect(result).toEqual({ ok: true, value: { costly: ACCOUNT_MARKER, bank: ACCOUNT_MARKER, note: 'Zahlbar innert 30 Tagen' }, readings: expect.any(Number) })
    expect(result.readings).toBeGreaterThan(MAX_ACCOUNT_READINGS)
  }, 30_000)
})

describe('a request read past its bound', () => {
  // Past the request's bound what is left could be withheld only unread,
  // every word of it: refused, so that a report written to cost the most
  // is never asked about at all rather than asked about as markers. About
  // a third of a second, more under coverage, so given thirty.
  test('is refused, with the runs the table read', () => {
    const result = withheld({ first: costly(MAX_ACCOUNT_READINGS + 100), second: costly(MAX_ACCOUNT_READINGS + 100, 1) })
    expect(result.ok).toBe(false)
    expect(result.readings).toBeGreaterThan(MAX_REQUEST_READINGS)
  }, 30_000)

  // The bound's comment says the corpus's costliest request spends a
  // small fraction of it: a starter grown toward it would have its
  // request refused for what it prints.
  test("is no request the corpus makes: the costliest reads less than a tenth of the bound's runs", () => {
    const readings = [...CORPUS.values()].map((report) => withheld({ report: shownReport(report), held: heldParts(report) }).readings)
    expect(Math.max(...readings) * 10).toBeLessThan(MAX_REQUEST_READINGS)
  })
})

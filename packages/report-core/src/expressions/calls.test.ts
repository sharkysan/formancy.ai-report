import { ADDED_CALLS, KIND_POLICIES } from '@formancy/expressions'
import { describe, expect, test } from 'vitest'
import { CALLS_OF_SPEC_VERSION } from './calls.js'

/**
 * What `CALLS_OF_SPEC_VERSION` stands on, as @formancy/expressions 0.15.0
 * has it (0009). Naming spec 6 keeps out only the calls upstream's
 * `ADDED_CALLS` gives a later version; a call a release registers for
 * every version, as upstream's 0255 says one may be, gets past it, and a
 * report's expression could call it the day of the bump. So the facts a
 * new call changes are pinned here, and a release that changes them fails
 * this suite until someone reads what it added and says what it means in
 * a report, here and in 0009.
 */
describe('the calls a report expression is compiled with', () => {
  // A release that added a call for a later version, or moved one, would
  // be taken unread: the version named here would let it in or keep it
  // out by a table nobody here looked at.
  test('are spec 6’s, below every call upstream gives a later version', () => {
    expect(CALLS_OF_SPEC_VERSION).toBe(6)
    expect(ADDED_CALLS).toEqual({
      'dec(double)': 7,
      'dec(double, int)': 7,
      'round(decimal, int, string)': 7,
      'roundSignificant(decimal, int)': 7,
      'roundSignificant(decimal, int, string)': 7,
      'hasRole(string)': 7,
    })
    expect(Math.min(...Object.values(ADDED_CALLS))).toBeGreaterThan(CALLS_OF_SPEC_VERSION)
  })

  // A function added to the kinds a report compiles under, registered for
  // every version, would compile in a report from the day of the bump, as
  // hasRole() would have at 0.15.0 had upstream not listed it in
  // ADDED_CALLS. These are the names each kind lets an expression call,
  // whatever version registers them.
  test('are called under the two kinds a report compiles, which allow these names', () => {
    const allowed = (kind: 'visible' | 'computed') => [...KIND_POLICIES[kind].allowedFunctions].sort()
    const both = [
      ...['all', 'bool', 'contains', 'dec', 'divide', 'double', 'duration', 'dyn', 'endsWith', 'exists', 'exists_one', 'filter'],
      ...['getDate', 'getDayOfMonth', 'getDayOfWeek', 'getDayOfYear', 'getFullYear', 'getHours', 'getMilliseconds', 'getMinutes'],
      ...['getMonth', 'getSeconds', 'has', 'hasRole', 'indexOf', 'int', 'join', 'lastIndexOf', 'lowerAscii', 'map', 'matches'],
      ...['now', 'round', 'roundSignificant', 'size', 'split', 'startsWith', 'string', 'substring', 'timestamp', 'today', 'trim'],
      ...['type', 'upperAscii'],
    ]
    expect(allowed('visible')).toEqual(both)
    expect(allowed('computed')).toEqual([...both, 'random'].sort())
  })
})

/**
 * Whether two values a report holds are the same, as `reach.ts` compares
 * them (0095): by value, never by identity, since an edit hands back the
 * validator's copy of the report it found.
 */

/**
 * Whether two values a report holds are the same JSON: arrays item by
 * item, objects member by member in any order, a member that holds
 * `undefined` the same as one left out, as JSON writes it.
 */
export function same(left: unknown, right: unknown): boolean {
  if (left === right) return true
  if (typeof left !== 'object' || typeof right !== 'object' || left === null || right === null) return false
  if (Array.isArray(left) || Array.isArray(right)) {
    return Array.isArray(left) && Array.isArray(right) && left.length === right.length && left.every((item, index) => same(item, right[index]))
  }
  const [these, those] = [members(left), members(right)]
  return these.length === those.length && these.every(([key, value]) => same(value, (right as Record<string, unknown>)[key]))
}

/** Whether `left` and `right` hold the same values, each by `same`, in any order and however many times each. */
export function sameSet(left: readonly unknown[], right: readonly unknown[]): boolean {
  return left.every((value) => right.some((other) => same(value, other))) && right.every((value) => left.some((other) => same(value, other)))
}

/** The members of `value` that hold something, as JSON would write them. */
function members(value: object): readonly (readonly [string, unknown])[] {
  return Object.entries(value).filter(([, member]) => member !== undefined)
}

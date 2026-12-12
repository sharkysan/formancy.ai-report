/**
 * A report's JSON edited by JSON Pointer (RFC 6901), for the tests: what
 * `test-support.ts`'s fixtures are changed with, kept apart from the
 * fixtures themselves, which change with the format.
 */

/** The segments of a JSON Pointer, unescaped (RFC 6901). */
function segments(pointer: string): string[] {
  if (pointer === '') return []
  return pointer
    .slice(1)
    .split('/')
    .map((segment) => segment.replaceAll('~1', '/').replaceAll('~0', '~'))
}

/** The value at a JSON Pointer. A pointer through a value that is not an object throws, as a mistake in a test should. */
export function getAt(document: unknown, pointer: string): unknown {
  return segments(pointer).reduce<unknown>((current, segment) => (current as Record<string, unknown>)[segment], document)
}

/** The container a pointer's last segment names a slot in, and that slot. */
function parentOf(document: unknown, pointer: string): [Record<string, unknown> | unknown[], string] {
  const parts = segments(pointer)
  const parent = getAt(
    document,
    parts
      .slice(0, -1)
      .map((part) => `/${part.replaceAll('~', '~0').replaceAll('/', '~1')}`)
      .join(''),
  )
  return [parent as Record<string, unknown> | unknown[], parts.at(-1) as string]
}

/** Sets the value at a pointer, creating the slot. Writes as a data property, so `__proto__` is a key like any other. */
export function setAt(document: unknown, pointer: string, value: unknown): void {
  const [parent, key] = parentOf(document, pointer)
  Object.defineProperty(parent, key, { value, enumerable: true, writable: true, configurable: true })
}

/** Removes the value at a pointer: a property is deleted, an array element spliced out. */
export function removeAt(document: unknown, pointer: string): void {
  const [parent, key] = parentOf(document, pointer)
  if (Array.isArray(parent)) parent.splice(Number(key), 1)
  else delete parent[key]
}

/** Appends a value to the array at a pointer, and says where it went. */
export function append(document: unknown, pointer: string, value: unknown): string {
  const at = `${pointer}/${(getAt(document, pointer) as unknown[]).length}`
  setAt(document, at, value)
  return at
}

/** Every JSON Pointer in a JSON document, the root first, in document order. */
export function pointers(document: unknown, base = ''): string[] {
  const found = [base]
  if (typeof document === 'object' && document !== null) {
    for (const [key, value] of Object.entries(document)) {
      found.push(...pointers(value, `${base}/${key.replaceAll('~', '~0').replaceAll('/', '~1')}`))
    }
  }
  return found
}

/** Every object and array in a value, by identity. */
export function objectsIn(value: unknown, into = new Set<object>()): Set<object> {
  if (typeof value === 'object' && value !== null && !into.has(value)) {
    into.add(value)
    for (const child of Object.values(value)) objectsIn(child, into)
  }
  return into
}

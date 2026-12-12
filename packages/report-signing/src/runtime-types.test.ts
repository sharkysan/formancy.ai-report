import { readdirSync, readFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { expect, test } from 'vitest'

/**
 * report-signing depends on report-runtime for one type, the resolved
 * document the payload's writer reads (0091), and for none of its code:
 * the README, the record and the architecture say a host installs the
 * runtime for its types alone. A value imported from it would load the
 * runtime, report-core and what they import wherever a writer runs, and
 * nothing else would say so. This reads every module of the package's
 * source, its tests aside, and holds each statement that names the
 * runtime to importing or exporting types alone.
 */

const SOURCE = path.dirname(fileURLToPath(import.meta.url))
const RUNTIME = '@formancy/report-runtime'

/** Each statement of `text` that names the runtime, from the line its `import` or `export` begins on to the specifier. */
function statementsNaming(text: string): string[] {
  const found: string[] = []
  for (let at = text.indexOf(RUNTIME); at !== -1; at = text.indexOf(RUNTIME, at + RUNTIME.length)) {
    const before = text.slice(0, at)
    const starts = [...before.matchAll(/^(?:import|export)\b/gm)]
    const start = starts.at(-1)?.index ?? 0
    found.push(text.slice(start, at + RUNTIME.length + 1))
  }
  return found
}

// A value import of the runtime -- a function, a constant, a type written
// inline in braces, which leaves an import behind -- or one written as a
// dynamic import or a require, would load the runtime at run time.
test('imports nothing of the runtime but its types, in every module of the source', () => {
  const modules = readdirSync(SOURCE).filter((name) => name.endsWith('.ts') && !name.endsWith('.test.ts'))
  expect(modules).toContain('placeholders.ts')
  const values = modules.flatMap((name) => {
    const text = readFileSync(path.join(SOURCE, name), 'utf8')
    const dynamic = new RegExp(String.raw`(?:import|require)\(\s*['"]${RUNTIME}`).test(text) ? [`${name}: a dynamic import`] : []
    const statements = statementsNaming(text).filter((statement) => !/^(?:import|export) type\b/.test(statement))
    return [...dynamic, ...statements.map((statement) => `${name}: ${statement}`)]
  })
  expect(values).toEqual([])
  expect(modules.filter((name) => readFileSync(path.join(SOURCE, name), 'utf8').includes(RUNTIME))).not.toEqual([])
})

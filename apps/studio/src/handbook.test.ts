import { readdirSync, readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { EDITOR_TEXT } from '@formancy/report-builder-core'
import { STARTER_IMAGES, STARTERS } from '@formancy/report-corpus'
import { describe, expect, test } from 'vitest'
import { decodeStarters, encodeStarters } from './starters/codec.js'
import { studioStarters } from './starters/starters.js'
import { starterLabel } from './starters/words.js'
import { LANGUAGES, STUDIO_TEXT } from './text/text.js'

/**
 * The handbook (0116), held to the screen it describes: what a chapter
 * writes in bold is what its reader looks for, so every word in bold is one
 * the builder, the Studio or the picker shows in that language, and the
 * index lists each chapter there is. Its pictures are held by the README
 * pictures' own guard and check, which take them.
 */

const HANDBOOK = join(dirname(fileURLToPath(import.meta.url)), '..', '..', '..', 'docs', 'handbook')
const read = (...path: readonly string[]): string => readFileSync(join(HANDBOOK, ...path), 'utf8').replaceAll('\r\n', '\n')

/** The languages the handbook is written in, by their directory, and the editor's language each reader has it in. */
const WRITTEN = [{ directory: 'de', locale: 'de-CH' }] as const

const listed = studioStarters(decodeStarters(encodeStarters(STARTERS, STARTER_IMAGES)).starters)

/** What a chapter writes in bold, each on one line, outside the regions a script writes. */
const bold = (chapter: string): string[] =>
  [...chapter.replace(/<!-- generated[\s\S]*?<!-- end generated -->/g, '').matchAll(/\*\*([^*]+)\*\*/g)].map(([, words]) =>
    (words as string).replace(/\s+/g, ' '),
  )

/** A heading of a list's item, as "Gut zu wissen" has them, is the chapter's own word: it ends in a stop or a colon, or opens its item. */
const isHeading = (chapter: string, words: string): boolean => chapter.replace(/\s+/g, ' ').includes(`- **${words}**`)

describe.each(WRITTEN)('the handbook in $directory', ({ directory, locale }) => {
  const chapters = readdirSync(join(HANDBOOK, directory)).filter((file) => file.endsWith('.md'))
  const shown = new Set([
    ...Object.values(EDITOR_TEXT[locale]),
    ...Object.values(STUDIO_TEXT[locale]),
    ...LANGUAGES.map(({ name }) => name),
    ...listed.map((starter) => starterLabel(starter, locale)),
  ])

  // A button renamed on the screen and not in the handbook sends its reader
  // to look for a word that is nowhere.
  test.each(chapters)('%s writes in bold only what the screen says', (file) => {
    const chapter = read(directory, file)
    const named = bold(chapter).filter((words) => !isHeading(chapter, words))
    expect(named.length).toBeGreaterThan(3)
    expect(named.filter((words) => !shown.has(words))).toEqual([])
  })

  // A chapter the index does not list is one nobody finds.
  test('is listed whole in the index', () => {
    const index = read('README.md')
    expect(chapters.length).toBeGreaterThan(0)
    for (const file of chapters) expect(index, file).toContain(`(./${directory}/${file})`)
  })
})

describe('the chapter on a missing value', () => {
  // An answer the editor offers and the chapter does not explain is the one
  // its reader came to ask about.
  test('explains every answer the question has', () => {
    const chapter = read('de', 'wenn-eine-angabe-fehlt.md').replace(/\s+/g, ' ')
    const words = EDITOR_TEXT['de-CH']
    const answers = (Object.keys(words) as (keyof typeof words)[]).filter((id) => id.startsWith('option.missing'))
    expect(answers).toHaveLength(5)
    for (const id of [...answers, 'field.whenMissing', 'field.otherText'] as const) expect(chapter, id).toContain(`**${words[id]}**`)
  })
})

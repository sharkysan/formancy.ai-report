/**
 * The Studio's words the pages name, held to what the Studio says: a page
 * that tells a reader to choose a starter or press a button names it as
 * that reader's Studio shows it, which opens in the browser's language
 * (0114). English is held to the Studio's recorded pictures
 * (docs/images/readme/captured.json, which `test:pictures` holds to the
 * Studio), German and French to the files the Studio and its builders take
 * their words from; an Italian page names the English ones, the Studio
 * speaking no Italian. Every page of a group still says each of its words.
 */
import type { Language } from '../languages.js'
import type { PageGroup, StudioWords } from '../pages.js'
import type { Built } from './read.js'
import { collapsed, read } from './read.js'

/** Where the Studio's German and French words are written: the bar's, the starters' names, and the builders' own. */
const WRITTEN = {
  de: ['apps/studio/src/text/de-ch.ts', 'apps/studio/src/text/starters-de-ch.ts', 'packages/report-builder-core/src/text-de-ch.ts'],
  fr: ['apps/studio/src/text/fr-ch.ts', 'apps/studio/src/text/starters-fr-ch.ts', 'packages/report-builder-core/src/text-fr-ch.ts'],
} as const

/** The language the Studio opens in for a reader of a page in `language`. */
const spoken = (language: Language): keyof StudioWords => (language === 'it' ? 'en' : language)

/** Every scene's recorded text, as the Studio's accessibility tree wrote it. */
function recordedText(built: Built): string {
  const scenes = JSON.parse(built.text('docs/images/readme/captured.json')) as Record<string, { text?: Record<string, string> }>
  return Object.values(scenes)
    .flatMap((scene) => Object.values(scene.text ?? {}))
    .join('\n')
}

export function studioWordProblems(built: Built, groups: readonly PageGroup[]): string[] {
  const problems: string[] = []
  const recorded = recordedText(built)
  const written = { de: WRITTEN.de.map(built.text).join('\n'), fr: WRITTEN.fr.map(built.text).join('\n') }
  for (const { id, studioWords } of groups) {
    if (studioWords === undefined) continue
    for (const word of studioWords.en)
      if (!recorded.includes(`"${word}"`)) problems.push(`${id}: names "${word}", which no scene of captured.json's Studio says`)
    // Whole, as the value of a message: part of a longer one is no button's name.
    for (const language of ['de', 'fr'] as const)
      for (const word of studioWords[language])
        if (!written[language].includes(`: '${word}',`)) problems.push(`${id}: names "${word}", which is no word of the Studio's in ${language}`)
  }
  for (const page of built.site.pages.map(read)) {
    const words = groups.find((group) => group.id === page.group)?.studioWords?.[spoken(page.language)] ?? []
    const said = collapsed(page.document.body.textContent)
    for (const word of words) if (!said.includes(word)) problems.push(`${page.file}: does not say "${word}", which its group names as the Studio's`)
  }
  return problems
}

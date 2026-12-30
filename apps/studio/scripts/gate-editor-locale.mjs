// The browser gate's checks of the language the page is in (0114): in each
// language the editor speaks besides English, chosen from the bar's end,
// the builder, the Preview and the page say they are in it, the layout,
// the colours and the targets measure as they do in English -- a longer
// word past an edge, or a bar that takes a line more and pushes the builder
// under the window's foot, is what a translation brings and jsdom cannot
// see -- and English comes back. That every word is translated is the
// Studio's `text.test.ts` and `language.test.tsx`'s to say.
//
// The words are the sources', read by Node's own type stripping: each
// language's file imports types alone.
import { editorText } from '@formancy/report-builder-core'
import { DE_CH } from '../src/text/de-ch.ts'
import { EN } from '../src/text/en.ts'
import { FR_CH } from '../src/text/fr-ch.ts'
import { settled, WITHIN } from './gate-steps.mjs'

/** What each language is called in the bar, and its words. */
const LANGUAGES = [
  { locale: 'de-CH', name: 'Deutsch', words: DE_CH },
  { locale: 'fr-CH', name: 'Français', words: FR_CH },
]

/** What the Preview's status says of a report printed whole, or with a warning, in `words`. */
const printedIn = (words) => {
  const says = (stands) => words['status.says'].replace('{render}', words['render.preview']).replace('{stands}', stands)
  return [says(words['status.upToDate']), says(words['status.warnings.one'].replace('{count}', '1'))]
}

/** How far the page scrolls down past its window. */
const down = (page) => page.evaluate(() => document.documentElement.scrollHeight - window.innerHeight)

/**
 * The page in each language, `from` the one it is in. `onePane`: a window
 * whose page scrolls anyway, its panes one at a time, where a bar one line
 * higher moves nothing out of sight.
 */
export async function editorLocaleChecks(gate, page, framework, { onePane }, { measured }) {
  const english = await down(page)
  let from = EN
  for (const { locale, name, words } of LANGUAGES) {
    const state = `in ${name}, ${framework}`
    await page.getByRole('combobox', { name: from.language, exact: true }).selectOption({ label: name })
    from = words
    const editor = page.getByRole('region', { name: editorText(locale)('editor.label'), exact: true })
    await editor.waitFor({ timeout: WITHIN })
    const status = page.getByRole('region', { name: words.preview, exact: true }).getByRole('status').first()
    const wanted = printedIn(words)
    let said = null
    for (const until = Date.now() + WITHIN; Date.now() < until && !wanted.includes(said);) {
      said = (await status.count()) === 0 ? null : (await status.textContent())?.trim()
      if (!wanted.includes(said)) await page.waitForTimeout(50)
    }
    gate.check(`${state}: the Preview says what stands on its paper in it`, wanted.includes(said) ? null : `it says ${JSON.stringify(said)}`)
    const lang = await page.evaluate(() => document.documentElement.lang)
    gate.check(`${state}: the page says it is written in it`, lang === locale ? null : `its language is ${JSON.stringify(lang)}`)
    await measured(gate, page, state)
    const further = (await down(page)) - english
    if (!onePane) gate.check(`${state}: the page scrolls no further down than in English`, further <= 0 ? null : `${String(further)}px further`)
  }
  await page.getByRole('combobox', { name: from.language, exact: true }).selectOption({ label: 'English' })
  await settled(page)
}

/** The Studio by a link that names a language (0146), in the gate's English browser: in that one, and in English by one it has not. */
export async function linkedLanguage(gate, page) {
  const linked = await page.context().browser().newPage({ locale: 'en-GB' })
  for (const [lang, words, locale] of [
    ['fr', FR_CH, 'fr-CH'],
    ['it', EN, 'en'],
  ]) {
    await linked.goto(new URL(`?lang=${lang}`, page.url()).href, { waitUntil: 'load' })
    const picker = linked.getByRole('combobox', { name: words.language, exact: true })
    const there = await picker.waitFor({ timeout: WITHIN }).then(
      () => true,
      () => false,
    )
    const said = await linked.evaluate(() => document.documentElement.lang)
    gate.check(`a link that asks for "${lang}" opens the Studio in ${locale}`, there && said === locale ? null : `it is in ${JSON.stringify(said)}`)
  }
  await linked.close()
}

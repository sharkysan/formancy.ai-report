/**
 * What a part of the page says today, in the line under its name (0133):
 * a text as this customer reads it on the page beside the list, a table by
 * how many of its columns it shows. Taken from the print, so that the list
 * and the page never say two things.
 */
import { columnChoices, editorText } from '@formancy/report-builder-core'
import type { EditorLocale, OutlineNode, PagePart } from '@formancy/report-builder-core'
import { componentAt, refusedCharacter } from '@formancy/report-spec'
import type { ReportDefinition } from '@formancy/report-spec'
import { studioText } from '../text/text.js'

/** What each text's runs say on the page, by the text's id; undefined where a run is the page's own number. Null before anything is printed. */
export type Printed = ReadonlyMap<string, readonly (string | undefined)[]> | null

/** What came of the latest print, as the list needs it. */
export interface Print {
  /** What the texts say on the page shown, the last that could be printed. */
  readonly words: Printed
  /** The components that kept the report from being printed as it stands; an empty name where what did is none. */
  readonly stops: readonly string[]
  /** The components that lack something of this customer's data, which a final print waits for. */
  readonly lacks: readonly string[]
}

/** The first character of `words` that no report prints. */
export const unprintable = (words: string): string | undefined =>
  [...words].find((character) => refusedCharacter(character.codePointAt(0) as number) !== undefined)

/** Whether the text of `node` holds a character no report prints, which keeps the whole of it from being printed. */
export function stopsPrinting(node: OutlineNode, report: ReportDefinition): boolean {
  const component = componentAt(report, node.id)?.component
  return component?.kind === 'text' && component.content.some((run) => run.kind === 'text' && unprintable(run.text) !== undefined)
}

/** `runs` as one line, the page's own number as three dots: it is another on every page. */
const line = (runs: readonly (string | undefined)[]): string =>
  runs
    .map((run) => run ?? '…')
    .join('')
    .replaceAll(/\s+/g, ' ')
    .trim()

/** What the component of `node` says: its words on the page, or that they are not printed, or for what is no text, nothing but a table's columns. */
export function saysOf(node: OutlineNode, report: ReportDefinition, printed: Printed, locale: EditorLocale): string {
  const t = studioText(locale)
  if (node.kind === 'table') {
    const columns = columnChoices(report, node, editorText(locale))
    const shown = columns.filter((column) => column.shown).length
    return shown === columns.length ? t('questions.allColumns') : t('questions.someColumns', { shown, of: columns.length })
  }
  if (node.kind !== 'text' || printed === null) return ''
  const runs = printed.get(node.id)
  return runs === undefined ? t('questions.notPrinted') : line(runs)
}

/** What the whole of `part` says, its texts one after another. */
export function answerOf(part: PagePart, report: ReportDefinition, printed: Printed, locale: EditorLocale): string {
  const says = part.holds.map((node) => saysOf(node, report, printed, locale)).filter((said) => said !== '')
  const not = studioText(locale)('questions.notPrinted')
  // Of several, only what does print: a part that is there is not said to be missing for one line of it.
  const there = says.filter((said) => said !== not)
  return there.length === 0 ? (says[0] ?? '') : there.join(' · ')
}

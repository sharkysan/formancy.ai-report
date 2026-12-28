/**
 * What a part of the page says today, in the line under its name (0133):
 * a text as this customer reads it on the page beside the list, a table by
 * how many of its columns it shows. Taken from the print, so that the list
 * and the page never say two things.
 */
import { chartChoices, columnChoices, EDITOR_LOCALES, editorText } from '@formancy/report-builder-core'
import type { ChartQuestion, EditorLocale, OutlineNode, PagePart } from '@formancy/report-builder-core'
import { componentAt, refusedCharacter, walkComponents } from '@formancy/report-spec'
import type { ReportDefinition } from '@formancy/report-spec'
import { studioText } from '../text/text.js'
import { codeFault } from './code.js'
import type { CodeFault } from './code.js'

/** What each text's runs say on the page, by the text's id; undefined where a run is the page's own number. Null before anything is printed. */
export type Printed = ReadonlyMap<string, readonly (string | undefined)[]> | null

/** What came of the latest print, as the list needs it. */
export interface Print {
  /** What the texts say on the page shown, the last that could be printed. */
  readonly words: Printed
  /** The components the report held as it was printed, by their ids: of any other nothing is known yet. All of them, where absent. */
  readonly known?: ReadonlySet<string>
  /** The components that kept the report from being printed as it stands; an empty name where what did is none. */
  readonly stops: readonly string[]
  /** The components that lack something of this customer's data, which a final print waits for. */
  readonly lacks: readonly string[]
  /** How many pages it has. */
  readonly pages: number
}

/** The first character of `words` that no report prints. */
export const unprintable = (words: string): string | undefined =>
  [...words].find((character) => refusedCharacter(character.codePointAt(0) as number) !== undefined)

/** Whether the text of `node` holds a character no report prints, which keeps the whole of it from being printed. */
export function stopsPrinting(node: OutlineNode, report: ReportDefinition): boolean {
  const component = componentAt(report, node.id)?.component
  return component?.kind === 'text' && component.content.some((run) => run.kind === 'text' && unprintable(run.text) !== undefined)
}

/** The literal words of the text or the code of `node`. */
export function wordsHere(node: OutlineNode, report: ReportDefinition): string {
  const component = componentAt(report, node.id)?.component
  return component?.kind === 'text' || component?.kind === 'qrCode' ? component.content.map((run) => (run.kind === 'text' ? run.text : '')).join('') : ''
}

const isExample = (words: string, of: 'default.text' | 'default.qrCode'): boolean => EDITOR_LOCALES.some((locale) => editorText(locale)(of) === words)

/** What is wrong with what the code of `node` holds, where all of it is somebody's words; null where nothing is, and for what is no code. */
export function codeFaultOf(node: OutlineNode, report: ReportDefinition): CodeFault | null {
  const component = componentAt(report, node.id)?.component
  if (component?.kind !== 'qrCode' || component.content.some(({ kind }) => kind !== 'text')) return null
  const words = wordsHere(node, report)
  return codeFault(words, isExample(words, 'default.qrCode'))
}

/** Whether the text of `node` still says what it was put on the page with (0136), and nobody has written it, or its code is to be seen to (0139): left so, it would lead a firm's customers to this site, or nowhere. */
export function stillNew(node: OutlineNode, report: ReportDefinition): boolean {
  const component = componentAt(report, node.id)?.component
  if (component?.kind !== 'text') return codeFaultOf(node, report) !== null
  const [run, ...more] = component.content
  return run?.kind === 'text' && more.length === 0 && isExample(run.text, 'default.text')
}

/** Whether another table over the table `id` prints the same rows: what it is for is to be said. */
export function furtherTable(report: ReportDefinition, id: string): boolean {
  const tables = walkComponents(report).flatMap(({ component }) => (component.kind === 'table' ? [component] : []))
  const at = tables.findIndex((table) => table.id === id)
  return tables.slice(0, Math.max(at, 0)).some(({ rowsWhen }) => rowsWhen?.cel === tables[at]?.rowsWhen?.cel)
}

/** `runs` as one line, the page's own number as three dots: it is another on every page. */
const line = (runs: readonly (string | undefined)[]): string =>
  runs
    .map((run) => run ?? '…')
    .join('')
    .replaceAll(/\s+/g, ' ')
    .trim()

/** What the component of `node` says: its words on the page, or that they are not printed, or for what is no text, a table's columns, what a chart shows and where a code leads. */
export function saysOf(node: OutlineNode, report: ReportDefinition, print: Print | null, locale: EditorLocale): string {
  const t = studioText(locale)
  if (node.kind === 'table') {
    const columns = columnChoices(report, node, editorText(locale))
    const shown = columns.filter((column) => column.shown).length
    return shown === columns.length ? t('questions.allColumns') : t('questions.someColumns', { shown, of: columns.length })
  }
  if (node.kind === 'chart') {
    const asked = chartChoices(report, node.id, editorText(locale))
    const chosen = (of: ChartQuestion | null | undefined): string | undefined => of?.choices.find(({ value }) => value === of.value)?.label
    const [what, by] = [chosen(asked?.shows), chosen(asked?.by)]
    return what === undefined || by === undefined ? '' : t('chart.says', { what, by })
  }
  if (node.kind === 'qrCode') return wordsHere(node, report)
  if (node.kind !== 'text' || print?.words == null || print.known?.has(node.id) === false) return ''
  const runs = print.words.get(node.id)
  return runs === undefined ? t('questions.notPrinted') : line(runs)
}

/** What the whole of `part` says, its texts one after another. */
export function answerOf(part: PagePart, report: ReportDefinition, print: Print | null, locale: EditorLocale): string {
  const says = part.holds.map((node) => saysOf(node, report, print, locale)).filter((said) => said !== '')
  const not = studioText(locale)('questions.notPrinted')
  // Of several, only what does print: a part that is there is not said to be missing for one line of it.
  const there = says.filter((said) => said !== not)
  return there.length === 0 ? (says[0] ?? '') : there.join(' · ')
}

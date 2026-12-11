/**
 * What a chart's PDF must show, derived from the document's own chart
 * block (0058): its words, its axis, its marks and its legend, and the
 * faces its words print in. Apart from `fixture.ts` because it changes
 * when a chart does, and the rest of the expectation does not.
 */
import { faceKey, readFont, type ResolvedFonts } from '@formancy/report-runtime'
import type { Block, Chart, ResolvedDocument } from './document.js'
import type { ExpectedChart, ExpectedFontName } from './fixture.js'
import { normalise } from './normalise.js'

/**
 * Every chart in `document`'s body as its PDF must show it, in document
 * order through every container, as `drawingsOf` walks them: its words as
 * PDF.js extracts them (`normalise`), none that prints nothing; a bar or a
 * line chart's categories and ticks, a pie's none; each series' or slice's
 * colour and exact values; the face each word prints in where its token
 * maps a host font (0043); and a chart with nothing to draw anchored in
 * its flow. A flow is the body, or a column: a section or a keep-together
 * block flows in the flow it stands in, and a column flows below what
 * stands before its columns block, apart from the columns beside it, so
 * that an empty chart is sought after the chart drawn before it there
 * (`ExpectedChart.after`), and where none is, after the page breaks before
 * it (`ExpectedChart.breaks`), which stand in the body and its sections
 * alone. What follows a columns block stands below every column, and
 * after the last chart drawn in any.
 */
export function chartsOf(document: ResolvedDocument): ExpectedChart[] {
  const charts: ExpectedChart[] = []
  let breaks = 0
  /** `blocks` walked, `drawn` the id of the chart drawn last before them in their flow; the one drawn last once they are. */
  const walk = (blocks: readonly Block[], drawn: string | undefined): string | undefined => {
    let last = drawn
    for (const block of blocks) {
      if (block.kind === 'pageBreak') breaks += 1
      else if (block.kind === 'chart') {
        const anchor = block.empty === undefined ? {} : last === undefined ? { breaks } : { after: last }
        charts.push({ ...expectedChart(block, document.fonts), ...anchor })
        if (block.empty === undefined) last = block.id
      } else if (block.kind === 'columns') {
        const before = last
        for (const column of block.columns) {
          const ended = walk(column.blocks, before)
          if (ended !== before) last = ended
        }
      } else if ('blocks' in block) last = walk(block.blocks, last)
    }
    return last
  }
  walk(document.body, undefined)
  return charts
}

/** `chart` as its PDF must show it, its words' faces read from `fonts` where its token maps a host font. */
function expectedChart(chart: Chart, fonts: ResolvedFonts | undefined): ExpectedChart {
  const printed = (texts: readonly (string | undefined)[]): string[] => texts.map((text) => normalise(text ?? '')).filter((text) => text !== '')
  const axis = chart.chart === 'pie' ? undefined : chart
  const values = axis?.valueLabels === true ? axis.series.flatMap(({ values: each }) => each.flatMap((value) => (value === null ? [] : [value.text]))) : []
  const title = printed([chart.title])
  const words = printed([axis?.categoryTitle, axis?.valueTitle, ...(axis?.categories ?? []), ...values, ...chart.legend.map(({ text }) => text), chart.empty])
  const ticks = axis?.ticks ?? []
  const [titleFace, wordsFace] = [true, false].map((bold) => faceName(chart, fonts, bold))
  const named = (texts: readonly string[], postScriptName: string | undefined): ExpectedFontName[] =>
    postScriptName === undefined ? [] : texts.map((text) => ({ text, postScriptName }))
  return {
    id: chart.id,
    chart: chart.chart,
    width: chart.width,
    height: chart.height,
    words: [...title, ...words],
    categories: (axis?.categories ?? []).map(normalise),
    ticks,
    marks:
      chart.chart === 'pie'
        ? chart.slices.map(({ color, value }) => ({ paint: color, values: [value.exact] }))
        : chart.series.map(({ color, values: each }) => ({
            paint: color,
            values: each.map((value) => value?.exact ?? null),
            ...(chart.valueLabels ? { labels: each.map((value) => (value === null ? null : (printed([value.text])[0] ?? null))) } : {}),
          })),
    legend: chart.legend.map(({ text, color }) => ({ text: normalise(text), paint: color })),
    faces: [...named(title, titleFace), ...named([...words, ...printed(ticks.map(({ text }) => text))], wordsFace)],
    empty: chart.empty !== undefined,
  }
}

/**
 * The PostScript names of Roboto 3.014's four faces, which the renderer
 * prints the sans token in where a report maps it no host font, as the
 * PDF names them: its own `face-identity.ts` holds each to its file, and
 * report-render-pdf's `corpus.test.ts` holds these to a chart it draws in
 * each face.
 */
const ROBOTO: { readonly [Key in ReturnType<typeof faceKey>]: string } = {
  normal: 'Roboto-Regular',
  bold: 'Roboto-Medium',
  italic: 'Roboto-Italic',
  boldItalic: 'Roboto-MediumItalic',
}

/**
 * The PostScript name of the face a word of `chart` prints in: its title
 * bold, every other word its style's weight, each its style's slant
 * (`chart-faces.ts`), in the face `fonts` maps its token to, read from its
 * bytes as the renderer reads them, or in Roboto's where the sans token
 * maps none. None where another token maps none, or no such face, or one
 * that is no font, each of which the renderer refuses.
 */
function faceName(chart: Chart, fonts: ResolvedFonts | undefined, title: boolean): string | undefined {
  const style = chart.style ?? {}
  const [token, key] = [style.font ?? 'sans', faceKey(title || (style.bold ?? false), style.italic ?? false)]
  const faces = fonts?.[token]
  if (faces === undefined) return token === 'sans' ? ROBOTO[key] : undefined
  const asset = faces[key]
  const read = asset === undefined ? undefined : readFont(asset.bytes)
  return read?.ok === true ? read.names.postScriptName : undefined
}

/**
 * A text component lowered to the paragraph it prints, and what it prints
 * when a value it reads is missing (0113).
 *
 * A value prints nothing where it is null (0007), and a field or a
 * parameter that holds white space alone prints the same gap, so both are
 * missing here; an expression's empty text is what its author computed.
 * What happens then is the text's to say, `whenMissing`: nothing prints of
 * it, another text prints in its place, its place stays empty, or a final
 * render is refused, naming each value, until it is there. A preview never
 * is: it prints the gap and warns, so that an author sees which value the
 * final render waits for. A text that says nothing prints the gap, as
 * every report written before 0113 does.
 */
import type { Inline as ReportInline, TextComponent } from '@formancy/report-spec'
import type { Inline, Paragraph, TextStyle } from './document.js'
import { readRun } from './inlines.js'
import type { Render, Scope } from './render-context.js'

/** The runs at `path` as a paragraph's, and the index of each whose value is missing. A run that could not be read is recorded, and is neither. */
function paragraphOf(
  render: Render,
  scope: Scope,
  content: readonly ReportInline[],
  path: string,
  componentId: string,
): { readonly runs: Inline[]; readonly missing: readonly number[] } {
  const runs: Inline[] = []
  const missing: number[] = []
  for (const [index, inline] of content.entries()) {
    const read = readRun(render, scope, inline, `${path}/${index}`, { componentId })
    if (read === undefined) continue
    if (read.missing) missing.push(index)
    runs.push(read.run)
  }
  return { runs, missing }
}

/** What a message calls the value `inline` reads: a field or a parameter by its label, as the person who gives it knows it. */
function valueSaid(render: Render, inline: ReportInline): string {
  if (inline.kind === 'field') {
    const field = render.report.datasets[inline.field.dataset]?.fields.find(({ id }) => id === inline.field.field)
    return JSON.stringify(field?.label ?? inline.field.field)
  }
  if (inline.kind === 'parameter') return JSON.stringify(render.report.parameters.find(({ id }) => id === inline.parameter)?.label ?? inline.parameter)
  return `the ${inline.kind} it prints`
}

/** Records that the text `id` waits for each of the `missing` runs of `content`, at `path`: an error in a final render, a warning in a preview. */
function waits(render: Render, content: readonly ReportInline[], missing: readonly number[], path: string, id: string): void {
  for (const index of missing) {
    const said = `component ${id}: ${valueSaid(render, content[index] as ReportInline)} has no value, and this text prints only with it`
    const found = { stage: 'resolve', code: 'no-text-value', path: `${path}/${index}`, componentId: id } as const
    if (render.preview) render.problems.warn({ ...found, message: `${said}; this preview prints nothing for it, and a final render is refused` })
    else render.problems.error({ ...found, message: said })
  }
}

/** The text `text`, at `path`, as the paragraph it prints; undefined where a value it reads is missing and it says to be left out. */
export function textBlock(render: Render, scope: Scope, text: TextComponent, path: string, style: TextStyle | undefined): Paragraph | undefined {
  const block = (runs: readonly Inline[]): Paragraph => ({
    kind: 'paragraph',
    runs,
    ...(style === undefined ? {} : { style }),
    ...(text.keepWithNext === true ? { keepWithNext: true } : {}),
  })
  const at = `${path}/content`
  const own = paragraphOf(render, scope, text.content, at, text.id)
  const answer = text.whenMissing
  if (answer === undefined || answer.kind === 'blank' || own.missing.length === 0) return block(own.runs)
  if (answer.kind === 'omit') return undefined
  if (answer.kind === 'refuse') {
    waits(render, text.content, own.missing, at, text.id)
    return block(own.runs)
  }
  const other = paragraphOf(render, scope, answer.content, `${path}/whenMissing/content`, text.id)
  waits(render, answer.content, other.missing, `${path}/whenMissing/content`, text.id)
  return block(other.runs)
}

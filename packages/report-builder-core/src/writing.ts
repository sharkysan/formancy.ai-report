/**
 * Text written where it stands: the words of what is selected, opened in
 * the design view at its box (0108): the one field its words and values
 * are (0118), or, in another language, a field a run, what prints data
 * standing between them as what it is.
 *
 * What is typed goes into the properties' own fields, by their keys, so a
 * word in another language writes its translation, a refusal is said at the
 * field, and one undo takes one field's words back, as in the properties.
 */
import type { Inline, ReportDefinition } from '@formancy/report-spec'
import { tableRow, toPx } from './geometry.js'
import { runText } from './labels.js'
import { DONE } from './model-actions.js'
import type { EditorOutcome, EditorRefusalCode } from './model-actions.js'
import type { CanvasWriting, WritingPart } from './model-canvas.js'
import type { PropertyField } from './model-properties.js'
import type { Selection } from './model.js'
import { selectionKey } from './outline.js'
import { propertyTarget } from './properties.js'
import type { PropertyTarget } from './properties.js'
import type { Derived, Local } from './state.js'
import type { EditorText } from './text.js'

/** The runs written in place, and where their fields stand; or the one field that is a text by itself. */
type Words = { readonly runs: readonly Inline[]; readonly at: string } | { readonly field: string }

/** The words of `target` that stand where its box does: none for what prints none there. */
function wordsOf(target: PropertyTarget): Words | null {
  if (target.kind === 'column') return { field: '/header' }
  if (target.kind !== 'component') return null
  const { component } = target
  switch (component.kind) {
    case 'text':
      return { runs: component.content, at: '/content' }
    case 'signingPlace':
      return { runs: component.caption, at: '/caption' }
    case 'chart':
      return { field: '/title' }
    default:
      return null
  }
}

/** Whether there is something of `target` to type: in the report's own language a text of values alone too, which words may be written around (0118). */
export function canWrite(target: PropertyTarget, own: boolean): boolean {
  const words = wordsOf(target)
  return words !== null && ('field' in words || own || words.runs.some((run) => run.kind === 'text'))
}

/** What stands open on the page: the fields of the selection's words, over its box, or null where none does. */
export function writingOf(derived: Derived, local: Local, fields: readonly PropertyField[], label: string, t: EditorText): CanvasWriting | null {
  const { selection, writing } = local
  if (selection === null || writing === null || writing !== selectionKey(selection)) return null
  const target = propertyTarget(derived.report, selection)
  const box = derived.layout.parts.find((part) => part.key === writing)?.box
  const words = target === undefined ? null : wordsOf(target)
  if (words === null || box === undefined) return null
  const field = (key: string): WritingPart[] =>
    fields
      .filter((candidate) => candidate.key === key)
      .map((found) => {
        const named = t('canvas.of', { name: label, field: found.label })
        return { field: found, label: named, ...(found.sentence?.insert == null ? {} : { insert: t('field.insertValue', { name: named }) }) }
      })
  const parts =
    'field' in words
      ? field(words.field)
      : fields.some(({ key, kind }) => key === words.at && kind === 'sentence')
        ? // In the report's own language the words and the values are one field (0118); in another, a field a run.
          field(words.at)
        : words.runs.flatMap((run, index) => (run.kind === 'text' ? field(`${words.at}/${index}/text`) : [shown(run, derived.report, t)]))
  // A column's box is its table's height, and its words stand in the header row.
  const at = selection !== null && 'id' in selection && selection.column !== undefined ? { ...box, height: tableRow(derived.report) } : box
  return { key: writing, label: t('canvas.writing', { name: label }), parts, px: toPx(at, local.zoom) }
}

function shown(run: Inline, report: ReportDefinition, t: EditorText): WritingPart {
  return { text: runText(run, report, t) }
}

/** What the editor lends the writing on the page. */
export interface WritingEditing {
  current(): Derived
  local(): Local
  readonly setLocal: (next: Partial<Local>) => void
  readonly refuse: (code: EditorRefusalCode, text: string) => EditorOutcome
  labelOf(key: string): string
  select(selection: Selection): EditorOutcome
  /** Gives the design view the pane a narrow layout shows, and its place back from a host's view. */
  showPage(): void
}

export function writingActions(editing: WritingEditing, t: EditorText) {
  const { setLocal, refuse } = editing

  /** Opens the words of `selection`, or of what is selected, which it selects; refused, and said why, where there are none to type. */
  function write(selection: Selection | null): EditorOutcome {
    if (selection === null) return refuse('nothing-selected', t('status.nothingSelected'))
    const chosen = editing.select(selection)
    if (!chosen.ok) return chosen
    const target = propertyTarget(editing.current().report, selection) as PropertyTarget
    if (!canWrite(target, editing.local().language === null))
      return refuse('unavailable', t('status.noWords', { name: editing.labelOf(selectionKey(selection)) }))
    editing.showPage()
    setLocal({ writing: selectionKey(selection) })
    return DONE
  }

  function stopWriting(): EditorOutcome {
    setLocal({ writing: null })
    return DONE
  }

  return { write, stopWriting }
}

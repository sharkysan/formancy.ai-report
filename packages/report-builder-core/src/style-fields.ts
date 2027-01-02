/**
 * The report's styles, as groups after its languages (0156): the list, each
 * style with where it is used and a jump, its look while it is open, and
 * the replacement asked before a used one is taken away. Styles Anpassen
 * made for one text stand under a heading of their own.
 */
import { ALIGNMENTS, FONT_FAMILIES, MAX_STYLES, writtenIn } from '@formancy/report-spec'
import type { PrintStyle, ReportDefinition } from '@formancy/report-spec'
import { booleanField, choiceField, colorField, pointsField, textField } from './field-specs.js'
import type { FieldSpec } from './field-specs.js'
import type { Edited } from './languages.js'
import { reportLabels } from './labels.js'
import type { Selection } from './model.js'
import type { GroupButton, GroupSpec, PanelSpec } from './property-fields.js'
import { jumpsOf, madeByPageLook, usesOf } from './style-uses.js'
import { lookOfStyle, renameStyle, withLook, writeStyle } from './style-rewrite.js'
import type { EditorText } from './text.js'
import { START } from './page-whites.js'

/** What the properties show of the styles besides the report: which is open, and which is being replaced. */
export interface StyleView {
  readonly opened: string | null
  readonly removing: { readonly id: string; readonly replacement: string } | null
}

/** The view while nothing is open. */
export const NO_STYLE: StyleView = { opened: null, removing: null }

/** The key of a style's group. */
export const styleKey = (id: string): string => `/styles/${id}`

/** A jump to `selection`. */
function jump(selection: Selection, name: string): GroupButton {
  return {
    words: 'action.styleUse',
    name,
    action:
      'column' in selection ? { type: 'select', id: selection.id, column: selection.column } : { type: 'select', id: 'id' in selection ? selection.id : null },
    available: true,
  }
}

/** The look of `style` changed at `key` and put. */
function lookChange(id: string, key: keyof ReturnType<typeof lookOfStyle>, next: unknown) {
  return {
    command: (report: ReportDefinition) => {
      const style = report.styles.find((candidate) => candidate.id === id)
      if (style === undefined) return { ok: false as const, code: 'not-found' as const, message: `no style is "${id}"`, path: '/styles' }
      return writeStyle(id, withLook(lookOfStyle(style), key, next as never))(report)
    },
    step: { do: 'said' as const, id: 'history.changeStyle' as const },
  }
}

/** The fields of `style` while it is open. */
function lookFields(style: PrintStyle, t: EditorText): FieldSpec[] {
  const at = styleKey(style.id)
  const fonts = [{ value: '', label: t('option.noFont'), stored: null }, ...FONT_FAMILIES.map((font) => ({ value: font, label: font, stored: font }))]
  const aligns = [
    { value: '', label: t('option.noAlign'), stored: null },
    ...ALIGNMENTS.map((align) => ({ value: align, label: t(`option.${align}`), stored: align })),
  ]
  const named: FieldSpec = {
    ...textField(`${at}/id`, { id: 'field.styleName' }, 'text', () => style.id),
    change: (written) => ({
      command: renameStyle(style.id, String(written)),
      step: { do: 'said', id: 'history.renameStyle' },
      said: 'status.styleRenamed',
      values: { name: String(written) },
    }),
  }
  return [
    named,
    { ...choiceField(`${at}/font`, { id: 'field.styleFont' }, 'select', fonts, style.font ?? ''), change: (written) => lookChange(style.id, 'font', written) },
    { ...pointsField(`${at}/size`, { id: 'field.size' }, style.size, false), change: (written) => lookChange(style.id, 'size', written) },
    { ...booleanField(`${at}/bold`, { id: 'field.styleBold' }, style.bold), change: (written) => lookChange(style.id, 'bold', written) },
    { ...booleanField(`${at}/italic`, { id: 'field.styleItalic' }, style.italic), change: (written) => lookChange(style.id, 'italic', written) },
    { ...colorField(`${at}/color`, { id: 'field.color' }, style.color), change: (written) => lookChange(style.id, 'color', written) },
    { ...choiceField(`${at}/align`, { id: 'field.align' }, 'select', aligns, style.align ?? ''), change: (written) => lookChange(style.id, 'align', written) },
  ]
}

/** The replacement asked before a used style is taken away. */
function replacementField(report: ReportDefinition, id: string, chosen: string, t: EditorText): FieldSpec {
  const options = [
    { value: '', label: t('option.none'), stored: '' },
    ...report.styles.filter((style) => style.id !== id).map((style) => ({ value: style.id, label: style.id, stored: style.id })),
  ]
  return {
    ...choiceField(`${styleKey(id)}/replacement`, { id: 'field.styleReplacement' }, 'select', options, chosen),
    change: () => ({ command: START }),
  }
}

/** One style as a group: its uses, Change and Delete, and its fields while it is open or being replaced. */
function styleGroup(report: ReportDefinition, style: PrintStyle, view: StyleView, t: EditorText, labels: ReadonlyMap<string, string>): GroupSpec {
  const uses = usesOf(report, style.id, t, labels)
  const opened = view.opened === style.id
  const removing = view.removing?.id === style.id
  const fields = [...(removing ? [replacementField(report, style.id, view.removing?.replacement ?? '', t)] : []), ...(opened ? lookFields(style, t) : [])]
  const buttons: GroupButton[] = [
    ...jumpsOf(uses).map((selection) => jump(selection, uses.find((use) => use.selection === selection)?.label ?? '')),
    {
      words: opened ? 'action.closeStyle' : 'action.changeStyle',
      name: style.id,
      action: opened ? { type: 'closeStyle', id: style.id } : { type: 'openStyle', id: style.id },
      available: true,
      pressed: opened,
    },
    { words: 'action.removeStyle', name: style.id, action: { type: 'askRemoveStyle', id: style.id }, available: true },
    ...(removing
      ? [
          { words: 'action.replaceStyle' as const, action: { type: 'replaceStyle' as const }, available: true },
          { words: 'action.cancelReplace' as const, action: { type: 'cancelRemoveStyle' as const }, available: true },
        ]
      : []),
  ]
  return { key: styleKey(style.id), words: 'styles.item', name: style.id, count: uses.length, fields, buttons }
}

/**
 * The styles after the languages: the heading and Add, each style of the
 * template, then those Anpassen made, under a heading of their own.
 */
export function stylesGroups(report: ReportDefinition, t: EditorText, edited: Edited | undefined, view: StyleView = NO_STYLE): PanelSpec[] {
  const written = edited?.translation === undefined ? report : writtenIn(report, edited.locale)
  const labels = reportLabels(written, t)
  const template = report.styles.filter((style) => !madeByPageLook(style.id))
  const made = report.styles.filter((style) => madeByPageLook(style.id))
  const heading: GroupSpec = {
    key: '/styles',
    words: 'styles.heading',
    fields: [],
    buttons: [{ words: 'action.addStyle', action: { type: 'addStyle' }, available: report.styles.length < MAX_STYLES }],
  }
  const page: GroupSpec[] = made.length === 0 ? [] : [{ key: '/styles-page', words: 'styles.page', fields: [], buttons: [] }]
  return [
    heading,
    ...template.map((style) => styleGroup(report, style, view, t, labels)),
    ...page,
    ...made.map((style) => styleGroup(report, style, view, t, labels)),
  ]
}

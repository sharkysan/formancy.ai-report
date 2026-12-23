/**
 * Insert: the button that opens the palette, and the palette as a menu of
 * groups (0109). Fourteen kinds stood as tiles above the outline, all the
 * time, for the few moments a person inserts one; closed, they are one
 * button in the pane's header, and open, they stand by what a person is
 * after rather than in the format's own order.
 *
 * The groups are decided here once and drawn by each builder. A kind the
 * format gains does not compile until it is given one. The menu closes once
 * it has done its work: a kind chosen for a place, dropped or let go of, or
 * something else selected; and a builder closes it as the keyboard leaves
 * it. An image added leaves it open, since the next thing a person wants of
 * it is to insert that image.
 */
import type { ComponentKind } from '@formancy/report-spec'
import { ADD_IMAGE_ICON } from './kind-icons.js'
import { DONE } from './model-actions.js'
import type { EditorOutcome } from './model-actions.js'
import type { InsertGroup, InsertMenu, PaletteEntry } from './model.js'
import type { Local } from './state.js'
import type { EditorText } from './text.js'

const GROUPS = ['content', 'data', 'layout', 'codes'] as const satisfies readonly InsertGroup['key'][]

/** Which group each kind stands in, in the order it stands there: of the layout's, what holds others, then what is drawn, then room. */
const GROUP_OF: Readonly<Record<ComponentKind, InsertGroup['key']>> = {
  text: 'content',
  image: 'content',
  table: 'data',
  chart: 'data',
  columns: 'layout',
  section: 'layout',
  keepTogether: 'layout',
  line: 'layout',
  rectangle: 'layout',
  spacer: 'layout',
  pageBreak: 'layout',
  qrCode: 'codes',
  epcQrCode: 'codes',
  signingPlace: 'codes',
}

const ORDER = Object.keys(GROUP_OF) as readonly ComponentKind[]

/** The menu over `palette`; `store`, the host keeps images a person adds, and Add image… stands after the image. */
export function insertMenu(palette: readonly PaletteEntry[], open: boolean, store: boolean, t: EditorText): InsertMenu {
  return {
    label: t('pane.palette'),
    open,
    addIcon: ADD_IMAGE_ICON,
    groups: GROUPS.map((key) => ({
      key,
      label: t(`insert.${key}`),
      entries: ORDER.filter((kind) => GROUP_OF[kind] === key).flatMap((kind) => palette.filter((entry) => entry.kind === kind)),
      addsImage: store && key === 'content',
    })),
  }
}

/** Where a key takes the keyboard in the open menu, from the item at `index` of `count`; undefined for a key that is not the menu's. */
export function menuStep(key: string, index: number, count: number): number | undefined {
  switch (key) {
    case 'ArrowDown':
      return (index + 1) % count
    case 'ArrowUp':
      return (index - 1 + count) % count
    case 'Home':
      return 0
    case 'End':
      return count - 1
    default:
      return undefined
  }
}

/** What opens and closes the menu, over the editor's own state. */
export function insertActions(setLocal: (next: Partial<Local>) => void) {
  const show = (inserting: boolean) => (): EditorOutcome => {
    setLocal({ inserting })
    return DONE
  }
  return { openInsert: show(true), closeInsert: show(false) }
}

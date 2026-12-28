/**
 * What somebody does who adapts a page and never opens its outline: the
 * acts the Studio's first view sends (0132, 0135, 0136, 0137, 0138), each its own
 * module's, gathered for the editor to dispatch.
 */
import { resizeImage } from './image-size.js'
import type { EditorAction, EditorOutcome } from './model-actions.js'
import { pageActions } from './page-blocks.js'
import type { PartLent } from './part-actions.js'
import { setAccount } from './payment-question.js'
import { showColumn } from './table-columns.js'
import type { EditorWords } from './words.js'

type Of<T extends EditorAction['type']> = Extract<EditorAction, { readonly type: T }>
type Acts =
  'showColumn' | 'setAccount' | 'resizeImage' | 'insertOnPage' | 'moveOnPage' | 'removeFromPage' | 'setWhite' | 'putBeside' | 'setEdge' | 'alignOnPage'

export function adaptActions(lent: PartLent, words: EditorWords): { readonly [T in Acts]: (action: Of<T>) => EditorOutcome } {
  const page = pageActions(lent, words)
  return {
    showColumn: (action) => showColumn(lent, words.t, action),
    setAccount: (answer) => setAccount(lent, words, answer),
    resizeImage: (action) => resizeImage(lent, words.t, action),
    insertOnPage: ({ kind, place }) => page.insertOnPage(kind, place),
    moveOnPage: ({ key, place }) => page.moveOnPage(key, place),
    removeFromPage: ({ key }) => page.removeFromPage(key),
    setWhite: ({ key, millimetres }) => page.setWhite(key, millimetres),
    putBeside: ({ key, beside, side, printed }) => page.putBeside(key, beside, side, printed),
    setEdge: ({ row, after, millimetres }) => page.setEdge(row, after, millimetres),
    alignOnPage: ({ key, align }) => page.alignOnPage(key, align),
  }
}

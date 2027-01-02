/**
 * What somebody does who adapts a page and never opens its outline: the
 * acts the Studio's first view sends (0132, 0135 to 0139), each its own
 * module's, gathered for the editor to dispatch.
 */
import { showChart } from './chart-question.js'
import { resizeImage } from './image-size.js'
import { setBlockFont } from './page-block-font.js'
import { copyFont, setFont } from './page-font.js'
import { pageLetters } from './page-letters.js'
import type { EditorAction, EditorOutcome } from './model-actions.js'
import { pageActions } from './page-blocks.js'
import { insertOnPage } from './page-kinds.js'
import { runningActions } from './page-running.js'
import { heldToWindow, setWindow } from './page-window.js'
import type { PartLent } from './part-actions.js'
import { setAccount } from './payment-question.js'
import { showColumn } from './table-columns.js'
import type { EditorWords } from './words.js'

type Of<T extends EditorAction['type']> = Extract<EditorAction, { readonly type: T }>
type Acts =
  | 'showColumn'
  | 'showChart'
  | 'setAccount'
  | 'resizeImage'
  | 'insertOnPage'
  | 'moveOnPage'
  | 'removeFromPage'
  | 'setWhite'
  | 'putBeside'
  | 'setEdge'
  | 'alignOnPage'
  | 'setFont'
  | 'copyFont'
  | 'setBlockFont'
  | 'setPageLetters'
  | 'setWindow'
  | 'insertOnRunning'
  | 'moveOnRunning'
  | 'removeFromRunning'
  | 'takeOnEveryPage'
  | 'setFirstPageTop'

export function adaptActions(given: PartLent, words: EditorWords): { readonly [T in Acts]: (action: Of<T>) => EditorOutcome } {
  // What is put over an address in its window has room there, or is refused (0141).
  const lent = heldToWindow(given, words.t)
  const page = pageActions(lent, words)
  const running = runningActions(lent, words)
  const letters = pageLetters(lent)
  return {
    showColumn: (action) => showColumn(lent, words.t, action),
    showChart: (action) => showChart(lent, words.t, action),
    setAccount: (answer) => setAccount(lent, words, answer),
    resizeImage: (action) => resizeImage(lent, words.t, action),
    insertOnPage: (action) => insertOnPage(lent, words, action),
    moveOnPage: ({ key, place }) => page.moveOnPage(key, place),
    removeFromPage: ({ key }) => page.removeFromPage(key),
    setWhite: ({ key, millimetres }) => page.setWhite(key, millimetres),
    putBeside: ({ key, beside, side, printed }) => page.putBeside(key, beside, side, printed),
    setEdge: ({ row, after, millimetres }) => page.setEdge(row, after, millimetres),
    alignOnPage: ({ key, align }) => page.alignOnPage(key, align),
    setFont: (action) => setFont(lent, words, action),
    copyFont: (action) => copyFont(lent, words, action),
    setBlockFont: (action) => setBlockFont(lent, words, action),
    setPageLetters: letters,
    setWindow: (action) => setWindow(given, words.t, action),
    insertOnRunning: (action) => running.insertOnRunning(action),
    moveOnRunning: (action) => running.moveOnRunning(action),
    removeFromRunning: (action) => running.removeFromRunning(action),
    takeOnEveryPage: (action) => running.takeOnEveryPage(action),
    setFirstPageTop: (action) => running.setFirstPageTop(action),
  }
}

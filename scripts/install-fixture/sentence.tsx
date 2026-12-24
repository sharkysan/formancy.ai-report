/*
 * A text's words on a page of a host's own (0123), from the packed React
 * builder: `Sentence` with the editor's own field and the lines a host lays
 * it out in, drawn by React's server renderer as the field it is. Where the
 * words stand is drawn in the page, by an effect no server runs; what of it
 * needs no page is asked of report-builder-core here: the words in the lines
 * a host gives, a value one letter over two of them.
 */
import type { ReactElement } from 'react'
import { sentenceLines } from '@formancy/report-builder-core'
import type { LaidLine, ReportEditor, SentenceSetting } from '@formancy/report-builder-core'
import { Sentence } from '@formancy/report-builder-react'
import type { SentenceProps } from '@formancy/report-builder-react'

/** Two lines of whatever runs it is given: the first's words, and every other's. */
const setting: SentenceSetting = {
  printed: () => 'Bäckerei Müller',
  lay: (runs) =>
    runs.map((run, index): LaidLine => ({
      pieces: [{ run: index, start: 0, end: run.text.length, text: run.text, x: 0, width: run.text.length }],
      x: 0,
      height: 12,
      ended: false,
    })),
}

/** The field of the first text `editor` has with words of its own, its words in lines; a throw where they are other words. */
export function sentenceOnAPage(editor: ReportEditor): ReactElement {
  const text = editor.state().canvas.boxes.find((box) => box.kind === 'text')
  if (text === undefined || !editor.dispatch({ type: 'select', id: text.id }).ok) throw new Error('the editor has no text to write')
  const field = editor.state().properties.fields.find((each): each is SentenceProps['field'] => each.key === '/content' && each.sentence !== undefined)
  if (field === undefined) throw new Error(`${text.id} has no sentence`)
  const lines = sentenceLines(String(field.value), field.sentence, setting)
  const words = lines.flatMap(({ pieces }) => pieces.map((piece) => ('letter' in piece ? piece.letter : 'text' in piece ? piece.text : '\n'))).join('')
  if (words !== field.value) throw new Error(`the sentence in its lines reads ${JSON.stringify(words)}, not ${JSON.stringify(field.value)}`)
  return <Sentence field={field} id="on-the-page" validity={{ 'aria-label': 'Words on the page' }} setting={setting} commit={() => undefined} />
}

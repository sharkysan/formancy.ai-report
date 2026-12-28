/**
 * One field for a panel of a host's own (0133): what is typed in one visit
 * is one step, and never touches the step before it.
 */
import { createReportEditor, scenarioReport } from '@formancy/report-builder-core'
import type { ReportEditor } from '@formancy/report-builder-core'
import { openReportSession } from '@formancy/report-core'
import { cleanup, render, screen } from '@testing-library/react'
import { userEvent } from '@testing-library/user-event'
import type { ReactElement } from 'react'
import { afterEach, expect, test } from 'vitest'
import { EditorField, useEditorState } from './index.js'

afterEach(cleanup)

function Title({ editor }: { readonly editor: ReportEditor }): ReactElement {
  const { properties } = useEditorState(editor)
  const field = properties.fields.find(({ key }) => key === '/title')
  if (field === undefined) throw new Error('no title')
  return <EditorField editor={editor} field={field} />
}

// Somebody typed a word, took it away again and typed another: with the second the step before the visit was undone,
// a part put on the page or a sentence written elsewhere, and nothing said so.
test('a field typed back to what it said leaves the step before it alone', async () => {
  const opened = openReportSession(scenarioReport())
  if (!opened.ok) throw new Error('the report is refused')
  const { session } = opened
  const editor = createReportEditor(session)
  const user = userEvent.setup()
  editor.dispatch({ type: 'select', id: 'intro' })
  editor.dispatch({ type: 'setProperty', key: '/name', value: 'Opening' })
  editor.dispatch({ type: 'select', id: null })
  const name = () => session.document().regions.body.find(({ id }) => id === 'intro')?.name
  const was = session.document().title
  render(<Title editor={editor} />)
  const title = screen.getByRole('textbox')
  for (const words of ['Draft', was, 'Kept']) {
    await user.clear(title)
    await user.type(title, `${words}{Enter}`)
    expect([session.document().title, name()]).toEqual([words, 'Opening'])
  }
  // And the visit is one step still.
  editor.dispatch({ type: 'undo' })
  expect([session.document().title, name()]).toEqual([was, 'Opening'])
  editor.dispatch({ type: 'undo' })
  expect(name()).toBeUndefined()
  editor.dispose()
})

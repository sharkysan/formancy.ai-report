// @vitest-environment node
import { readFont } from '@formancy/report-spec'
import { expect, test } from 'vitest'
import { ownFace } from './pipeline.js'

// Shown in the browser's own sans, the renderer's family looked the same as the one beside it (0148).
test('the renderer’s own face is read from a print of it', async () => {
  const bytes = await ownFace()
  const font = bytes === undefined ? undefined : readFont(bytes)
  expect(font?.ok === true && font.names.postScriptName).toBe('Roboto-Regular')
})

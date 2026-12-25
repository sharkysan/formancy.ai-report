/** Puts the demo on its page: the firm's reports as the build wrote them, and what the page's own `<html lang>` says it speaks. */
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@formancy/themes/room.css'
import './demo.css'
import '../../studio/src/styles/fonts.css'
import { Demo } from './demo.js'
import type { OpenFirm } from './firm.js'
import { decodeReports } from './reports/reports.js'
import type { EncodedReports } from './reports/reports.js'
import { firmInWords } from './speech/firm-in-words.js'
import { speakAs } from './speech/speech.js'

export function mount(encoded: EncodedReports): void {
  const root = document.getElementById('root')
  if (root === null) throw new Error('index.html has no #root to render into')
  const reports = decodeReports(encoded)
  const speech = speakAs(document.documentElement.lang)
  // Data's client and Report's provider come with the press that needs them: the page shows its example without.
  const open: OpenFirm = async () => {
    const opened = await (await import('./firm-over-data.js')).openFirmOverData(reports, speech.words.refusals, speech.country)()
    return opened.ok ? { ok: true, value: firmInWords(opened.value, speech) } : opened
  }
  createRoot(root).render(
    <StrictMode>
      <Demo open={open} reports={reports} speech={speech} />
    </StrictMode>,
  )
}

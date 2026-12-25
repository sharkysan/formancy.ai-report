import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@formancy/themes/room.css'
import './demo.css'
import '../../studio/src/styles/fonts.css'
import encoded from 'virtual:formancy-firm-reports'
import { Demo } from './demo.js'
import type { OpenFirm } from './firm.js'
import { decodeReports } from './reports/reports.js'

const root = document.getElementById('root')
if (root === null) throw new Error('index.html has no #root to render into')
const reports = decodeReports(encoded)
// Data's client and Report's provider come with the press that needs them: the page shows its example without.
const open: OpenFirm = async () => (await import('./firm-over-data.js')).openFirmOverData(reports)()
createRoot(root).render(
  <StrictMode>
    <Demo open={open} reports={reports} />
  </StrictMode>,
)

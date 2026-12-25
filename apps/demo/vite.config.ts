import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { thirdPartyNotices } from '../../scripts/third-party-notices.mjs'
import { EMBEDDED_NOTICES } from '../studio/src/embedded-notices.ts'
import { firmReports, REPORTS_MODULE } from './src/reports/plugin.ts'

/** The page beside Formancy Data's live demo, built as the Studio is: a relative base, its own faces, and the notices of what it bundles. */
export default defineConfig({
  base: './',
  plugins: [react(), firmReports(), thirdPartyNotices({ ownModules: [REPORTS_MODULE], embedded: EMBEDDED_NOTICES })],
  server: { port: 4396, strictPort: true },
  preview: { port: 4396, strictPort: true },
  // The renderer's chunk, as the Studio's (apps/studio/vite.config.ts says what is in it).
  build: { chunkSizeWarningLimit: 2000 },
})

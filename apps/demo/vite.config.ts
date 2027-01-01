import { fileURLToPath } from 'node:url'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { thirdPartyNotices } from '../../scripts/third-party-notices.mjs'
import { RENDERER_NOTICES } from '../studio/src/embedded-notices.ts'
import { markIcon } from '../studio/src/mark.ts'
import { firmReports, REPORTS_MODULES } from './src/reports/plugin.ts'

const PAGES = ['index.html', 'fr/index.html', 'it/index.html', 'en/index.html', 'deutschland/index.html'].map((page) =>
  fileURLToPath(new URL(page, import.meta.url)),
)

/** The page beside Formancy Data's live demo, built as the Studio is: a relative base, its own faces, and the notices of what it bundles. */
export default defineConfig({
  base: './',
  plugins: [markIcon(), react(), firmReports(), thirdPartyNotices({ ownModules: [...REPORTS_MODULES], embedded: RENDERER_NOTICES })],
  // The dev server binds loopback alone: only preview and deploy carry the production CSP.
  server: { host: '127.0.0.1', port: 4396, strictPort: true },
  preview: { port: 4396, strictPort: true },
  // The renderer's chunk, as the Studio's (apps/studio/vite.config.ts says what is in it).
  // One page for each language, at an address of its own: the German one's, and a directory of it for each other; and one of the German firm's.
  build: { chunkSizeWarningLimit: 2000, rollupOptions: { input: PAGES } },
})

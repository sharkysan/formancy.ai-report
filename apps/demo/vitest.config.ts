import { defineConfig, mergeConfig } from 'vitest/config'
import { coverage } from '../../vitest.coverage'
import { reporters } from '../../vitest.results'
import app from './vite.config.ts'

export default mergeConfig(
  app,
  defineConfig({
    test: {
      reporters,
      coverage: {
        ...coverage,
        include: ['src/**/*.{ts,tsx}'],
        exclude: ['src/**/*.test.{ts,tsx}', 'src/**/*.d.ts', 'src/main.tsx', 'src/germany.tsx', 'src/mount.tsx', 'src/test-*.{ts,tsx}'],
      },
      include: ['src/**/*.test.{ts,tsx}'],
      environment: 'jsdom',
      // Each case that prints runs the real renderer; the bound catches a hang and times nothing.
      testTimeout: 60_000,
    },
  }),
)

/**
 * The addresses outside the site a page links to, in one place: the suite
 * holds every link a page has to the site, to these, or to this
 * repository's files on GitHub and its packages on npm (checks/links.ts).
 */

import type { Language } from './languages.js'

/** formancy's website: the form builder Report builds on, whose repository is Apache-2.0. */
export const FORMANCY = 'https://formancy.ai/'

/** Formancy Data's repository, from which Report optionally reads a dataset (0016). */
export const FORMANCY_DATA = 'https://github.com/sharkysan/formancy.ai-data'

/** Formancy Data's page on formancy.ai, in English, which the demo of the two products leads to (apps/demo, 0127). */
export const FORMANCY_DATA_PAGE = 'https://formancy.ai/products/data/'

/** Formancy Health's repository: 0.1.0, a developer preview, released (as the healthcare page says, dated). */
export const FORMANCY_HEALTH = 'https://github.com/sharkysan/formancy.ai-health'

/** Formancy Health's demo on formancy.ai, which the healthcare page links beside its repository for a reader who would rather see it run. */
export const FORMANCY_HEALTH_DEMO = 'https://formancy.ai/health/'

/** formancy's page for its Angular form builder, which the Angular report designer's page links for a reader who builds forms too (0081). */
export const FORMANCY_ANGULAR = 'https://formancy.ai/angular-form-builder/'

/**
 * The demo of Formancy Data and Formancy Report together, under the site's
 * own address: pages the pages do not build but stand beside (apps/demo,
 * 0127), one in each language (0128), and scripts/demo.test.mjs holds to the
 * directory the deploy stages them at.
 */
export const DEMO = 'demo/'

/** The demo in `language`: German at its own address, which was there first, and each other in a directory of it. */
export const demoIn = (language: Language): string => (language === 'de' ? DEMO : `${DEMO}${language}/`)

/** The demo's page of a German firm, whose invoices to businesses are e-invoices (0129): in German, and beside the others. */
export const GERMAN_DEMO = `${DEMO}deutschland/`

/** The legal notice of formancy.ai, the site these pages are served on, which every page's footer links (checks/body.ts). */
export const LEGAL_NOTICE = 'https://formancy.ai/legal/'

/** formancy.ai's privacy notice, which every page's footer links beside the legal notice. */
export const PRIVACY_NOTICE = 'https://formancy.ai/privacy/'

/** A package's page on npm. */
export const npmPage = (name: string): string => `https://www.npmjs.com/package/${name}`

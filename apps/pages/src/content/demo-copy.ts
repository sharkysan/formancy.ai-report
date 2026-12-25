/**
 * What the pages say of the demo of Formancy Data and Formancy Report
 * together (apps/demo, 0127), in each language: on the start page and on the
 * page about invoices. Apart from either page's own words because it changes
 * with the demo, and with the languages the demo is in, and not with a
 * release.
 */
import type { Language } from '../languages.js'

export interface DemoCopy {
  /** The start page's link to it, beside the Studio's. */
  readonly action: string
  /** What it shows, under the start page's links. */
  readonly shows: string
  /** The link among the invoices page's ways to try it. */
  readonly invoices: string
}

export const DEMO_COPY: Readonly<Record<Language, DemoCopy>> = {
  de: {
    action: 'Demo mit Datenbank ansehen',
    shows:
      'Die Demo zeigt Formancy Data und Formancy Report zusammen: Aus einem Auftrag in einer echten Datenbank wird eine Rechnung mit QR-Zahlteil. Die Firma ist erfunden, eine Anmeldung braucht es nicht.',
    invoices: 'Die Demo: Aus einem Auftrag in einer Datenbank wird eine Rechnung',
  },
  fr: {
    action: 'Voir la démo avec base de données (en allemand)',
    shows:
      "La démo montre Formancy Data et Formancy Report ensemble : une commande dans une vraie base de données devient une facture avec section paiement QR. L'entreprise est fictive, et aucune inscription n'est demandée.",
    invoices: "La démo : d'une commande en base de données à sa facture (en allemand)",
  },
  it: {
    action: 'Vedere la demo con database (in tedesco)',
    shows:
      "La demo mostra Formancy Data e Formancy Report insieme: un ordine in un vero database diventa una fattura con sezione pagamento QR. L'azienda è inventata e non serve alcuna registrazione.",
    invoices: 'La demo: da un ordine in un database alla sua fattura (in tedesco)',
  },
  en: {
    action: 'See the demo with a database (in German)',
    shows:
      'The demo shows Formancy Data and Formancy Report together: an order in a real database becomes an invoice with a QR payment part. The firm is invented, and there is nothing to sign up for.',
    invoices: 'The demo: an order in a database becomes its invoice (in German)',
  },
}

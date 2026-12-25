import { E_INVOICE, E_INVOICE_ADDRESSED, E_INVOICE_EXEMPT_PAID, E_INVOICE_REVERSE_CHARGE } from './e-invoice.js'
import { E_INVOICE_CORRECTION, E_INVOICE_FINAL } from './e-invoice-following.js'
import type { Starter } from './starter.js'

/** The e-invoice, its three variants and the two that follow another (0130): samples, of which the Studio's picker offers the e-invoice alone, a starter (0044). */
export const E_INVOICE_SAMPLES: readonly Starter[] = [
  E_INVOICE,
  E_INVOICE_REVERSE_CHARGE,
  E_INVOICE_EXEMPT_PAID,
  E_INVOICE_ADDRESSED,
  E_INVOICE_CORRECTION,
  E_INVOICE_FINAL,
]

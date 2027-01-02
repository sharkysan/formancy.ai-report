import type { ImageResolver } from '@formancy/report-runtime'
import { E_INVOICE } from './e-invoice.js'
import { EURO_INVOICE } from './euro-invoice.js'
import { FLAT_HANDOVER, HANDOVER_IMAGES } from './flat-handover.js'
import { GROUPED_EQUIPMENT } from './grouped-equipment.js'
import { INVOICE } from './invoice.js'
import { LOGO } from './logo.js'
import { ORDER_CONFIRMATION } from './order-confirmation.js'
import { PAYMENT_REMINDER } from './payment-reminder.js'
import { PRODUCT_DATA_SHEET } from './product-data-sheet.js'
import { QUOTATION } from './quotation.js'
import { SALES_REPORT } from './sales-report.js'
import { INSPECTION_PHOTO, SERVICE_INSPECTION } from './service-inspection.js'
import { SITE_VISIT_STARTER } from './site-visit.js'
import type { Starter, StarterImage } from './starter.js'
import { XRECHNUNG_SAMPLE } from './xrechnung.js'

export {
  addressedData,
  E_INVOICE,
  E_INVOICE_ADDRESSED,
  E_INVOICE_EXEMPT_PAID,
  E_INVOICE_REPORT,
  E_INVOICE_REVERSE_CHARGE,
  eInvoiceData,
  exemptPaidData,
  reverseChargeData,
} from './e-invoice.js'
export { E_INVOICE_CORRECTION, E_INVOICE_FINAL } from './e-invoice-following.js'
export { E_INVOICE_SAMPLES } from './e-invoice-samples.js'
export {
  EURO_INVOICE,
  EURO_INVOICE_AT,
  EURO_INVOICE_ES,
  EURO_INVOICE_FR,
  EURO_INVOICE_IE,
  EURO_INVOICE_IT,
  EURO_INVOICE_NL,
  EURO_INVOICE_SAMPLES,
  euroInvoiceData,
  euroInvoiceLines,
} from './euro-invoice.js'
export { FLAT_HANDOVER, FLAT_HANDOVER_OPTIONS, HANDOVER_FINISH, HANDOVER_IMAGES } from './flat-handover.js'
export { equipmentData, equipmentRows, GROUPED_EQUIPMENT } from './grouped-equipment.js'
export { INVOICE, INVOICE_EN, INVOICE_FR, INVOICE_IT, INVOICE_SAMPLES, invoiceData, invoiceLines, sender } from './invoice.js'
export { INVOICE_EDITIONS, INVOICE_LANGUAGES, invoiceAlone, invoiceLanguagesData } from './invoice-languages.js'
export { ENGLISH, FRENCH, GERMAN, ITALIAN } from './invoice-words.js'
export type { Edition } from './invoice-words.js'
export { LETTERHEAD, LOGO, LOGO_ASSET } from './logo.js'
export { ORDER_CONFIRMATION, orderConfirmationData, orderConfirmationLines } from './order-confirmation.js'
export type { OrderConfirmationLine } from './order-confirmation.js'
export { PAYMENT_REMINDER, paymentReminderAlone, paymentReminderData, paymentReminderItems, REMINDER_EDITIONS } from './payment-reminder.js'
export type { PaymentReminderItem } from './payment-reminder.js'
export type { ReminderWords } from './payment-reminder-words.js'
export { PRODUCT_DATA_SHEET, productDataSheetAlone, productDataSheetData, SHEET_EDITIONS } from './product-data-sheet.js'
export type { SheetWords } from './product-data-sheet-words.js'
export { lineAmount, QUOTATION, quotationData, quotationLines } from './quotation.js'
export { SALES_REPORT, salesReportData, salesReportLines } from './sales-report.js'
export type { SalesReportLine } from './sales-report.js'
export { INSPECTION_PHOTO, inspectionData, inspectionNotes, SERVICE_INSPECTION } from './service-inspection.js'
export { SITE_VISIT_STARTER, SITE_VISIT_STARTER_OPTIONS } from './site-visit.js'
export type { Starter, StarterImage } from './starter.js'
export { XRECHNUNG_SAMPLE, XRECHNUNG_SAMPLES, xrechnungData } from './xrechnung.js'

/**
 * The three starters of plan 7, in the order the plan lists them, then the
 * invoice with its QR-bill, the invoice with its EPC code, the e-invoice
 * (0044) and the XRechnung sample, its template in the other kind, billing
 * a buyer of its own, beside it (0065), the report generated from a formancy form (0045),
 * the order confirmation and the product data sheet, which print what 0059
 * to 0063 added (0064), the payment reminder, which pays the balance of its
 * overdue invoices by a QR-bill in the language a render names (0066), the
 * monthly sales report, which draws a bar and a pie chart beside its table
 * (0067), and the flat handover, generated from a formancy form and
 * finished by report-core's commands (0073).
 */
export const STARTERS: readonly Starter[] = [
  SERVICE_INSPECTION,
  QUOTATION,
  GROUPED_EQUIPMENT,
  INVOICE,
  EURO_INVOICE,
  E_INVOICE,
  XRECHNUNG_SAMPLE,
  SITE_VISIT_STARTER,
  ORDER_CONFIRMATION,
  PRODUCT_DATA_SHEET,
  PAYMENT_REMINDER,
  SALES_REPORT,
  FLAT_HANDOVER,
]

/** Every approved asset a starter's or a sample's data or template names, with the bytes a host would hold for it: the inspection's photo, the firm's mark, and the handover's photos and the tenant's mark as the bridge hands them over (0073). */
export const STARTER_IMAGES: readonly StarterImage[] = [INSPECTION_PHOTO, LOGO, ...HANDOVER_IMAGES]

/** The host's lookup of its approved assets, as the runtime asks it: a starter's image by its id and digest, or nothing. */
export const starterImages: ImageResolver = (ref) => STARTER_IMAGES.find((image) => image.asset === ref.asset && image.digest === ref.digest)

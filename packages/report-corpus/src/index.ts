export { verify, verifyRefusal } from './checks.js'
export { verifyDocx, wordRefusal } from './check-docx.js'
export { readSlipCode, swissVersion } from './check-docx-slip.js'
export type { DocxSlipCode } from './check-docx-slip.js'
export { readDocxCodes } from './docx-codes.js'
export type { DocxCode } from './docx-codes.js'
export { docxCharts } from './docx-charts.js'
export type { CodeGrid } from './code-picture.js'
export { readDocx } from './docx/read.js'
export type {
  Docx,
  DocxBlock,
  DocxBorder,
  DocxCell,
  DocxPage,
  DocxParagraph,
  DocxPicture,
  DocxRegion,
  DocxRow,
  DocxRun,
  DocxRunProps,
  DocxSlipPage,
  DocxTable,
  DocxChart,
  DocxChartFace,
  DocxChartFrame,
  DocxChartSeries,
  DocxChartWord,
} from './docx/model.js'
export { readPackage } from './docx/package.js'
export type { OpcPackage, Part, Relationship } from './docx/package.js'
export { readZip, ZIP_EPOCH } from './docx/zip.js'
export type { ZipEntry } from './docx/zip.js'
export { AXIS_PAINT, GRID_PAINT } from './check-chart-marks.js'
export { SHARE_UNIT } from './check-chart-pie.js'
export { LABEL_DISTANCE } from './check-chart-labels.js'
export { inkAround, verifyInk } from './check-ink.js'
export { pageDimensions, RenderRefusal } from './document.js'
export type {
  Block,
  Columns,
  ColumnSlot,
  EngineAdapter,
  Image,
  ImageAsset,
  Inline,
  KeepTogether,
  PageBreak,
  PageSetup,
  Paragraph,
  QrCode,
  EpcQrCode,
  Rectangle,
  RefusalCode,
  RenderOptions,
  ResolvedDocument,
  Rule,
  Section,
  SigningMark,
  SigningPlace,
  Spacer,
  Table,
  TableColumn,
  TableRow,
  TextStyle,
} from './document.js'
export type {
  Expectation,
  ExpectedCell,
  ExpectedChart,
  ExpectedDrawing,
  ExpectedFirstPage,
  ExpectedImage,
  ExpectedRefusal,
  ExpectedRow,
  ExpectedShiftedRun,
  ExpectedTable,
  Fixture,
  Stated,
} from './fixture.js'
export { chartsOf, drawingsOf, epcCodes, expectation, flatten, imagesOf, shiftedRunsOf } from './fixture.js'
export { placesOf } from './places.js'
export type { ExpectedPlace } from './places.js'
export { PLACE_TOLERANCE, placeProblems } from './check-places.js'
export { BOX_TOLERANCE, boxProblems } from './check-boxes.js'
export type { ReportedBox } from './check-boxes.js'
export { regionsOn } from './check-page.js'
export type { PageRegions } from './check-page.js'
export type { ReportedPlace } from './check-places.js'
export {
  FLAT_HANDOVER_SUBMISSION_V1,
  FLAT_HANDOVER_SUBMISSION_V2,
  FLAT_HANDOVER_V1,
  FLAT_HANDOVER_V2,
  HANDOVER_BOX,
  HANDOVER_JPEG_WRITTEN,
  HANDOVER_METADATA,
  handoverFile,
} from './forms/flat-handover.js'
export {
  SITE_VISIT_HIGH,
  SITE_VISIT_REPORT,
  SITE_VISIT_SUBMISSION_V1,
  SITE_VISIT_SUBMISSION_V2,
  SITE_VISIT_SUBMISSION_V3,
  SITE_VISIT_V1,
  SITE_VISIT_V2,
  SITE_VISIT_V3,
  siteVisitFindings,
} from './forms/site-visit.js'
export type { StoredSubmission } from './forms/site-visit.js'
export { ALL_FIXTURES } from './fixtures/all.js'
export { KEEP_WITH_FIXTURES } from './fixtures/group-keep-with.js'
export { KEPT_HEADING_FIXTURES } from './fixtures/kept-heading.js'
export { HEADERLESS_FIXTURES } from './fixtures/titles-from-groups.js'
export { TITLES_FROM_GROUPS_DATA, TITLES_FROM_GROUPS_REPORT } from './fixtures/titles-from-groups-report.js'
export { MALFORMED } from './fixtures/malformed.js'
export type { Malformed } from './fixtures/malformed.js'
export { IMAGE_KINDS, UNSEEN_JPEGS } from './image-kinds.js'
/** A PNG made in code, and one made of given chunks: what a test of another engine builds its own pictures with. */
export { encodePng, pngOf } from './fixtures/png.js'
export { SVG_BOUND, SVG_BOUND_SIDE, SVG_FIXTURES, SVG_MARK, SVG_WINDOW } from './fixtures/svg.js'
export { CHART_FIXTURES } from './fixtures/charts.js'
export { BILL_EXAMPLES, billReport, GERMAN_BILL, LONG_BILL, resolvedBill } from './fixtures/bills.js'
export type { SwissQrBill } from './fixtures/bills.js'
export { CODE_FIXTURES } from './fixtures/codes.js'
export { ENVELOPE_WINDOW_FIXTURES } from './fixtures/envelope-window.js'
export { FIRST_PAGE_FIXTURES } from './fixtures/first-page-header.js'
export { SHIFTED_FIXTURES } from './fixtures/shifted.js'
/**
 * A page's lines as a reader sees them: the rule report-mcp's render check
 * reads a page by too, held equal to this one on the corpus's PDFs and by
 * each of the fractions it is written with (0089).
 */
export { JOIN_GAP, offLine, pageLines, SAME_LINE, SHIFT_TOLERANCE, WORD_GAP } from './lines.js'
export type { Line, ShiftedRun } from './lines.js'
export { baselineOf, DESCENT, readPdf } from './read-pdf.js'
export { curvePoints, curveSamples, onCurve } from './curves.js'
export { drawingsOn } from './drawings.js'
export type { Drawing } from './drawings.js'
export { readPdfNumbers } from './numbers.js'
export type { PdfNumber, PdfNumberToken } from './numbers.js'
export { inflatedDigest, readPdfObjects } from './objects.js'
export type { PdfEmbeddedFile, PdfFileParams, PdfFileSpecification, PdfImage, PdfMetadata, PdfNamedFile, PdfObjects, PdfOutputIntent } from './objects.js'
export { childrenOf, propertiesOf, readXmp, XMP_NAMESPACES } from './xmp.js'
export type { XmlAttribute, XmlElement, Xmp } from './xmp.js'
export { elementsAt, readCii, textAt, textsAt } from './testing/cii.js'
export type { CiiElement } from './testing/cii.js'
export { rasterPage, rasterPixels } from './raster.js'
export type { PagePixels } from './raster.js'
export { readCodes } from './codes.js'
export type { PdfCode, PixelCode } from './codes.js'
export { readAnnotations } from './annotations.js'
export type { PdfAnnotation } from './annotations.js'
export {
  addressedData,
  E_INVOICE,
  E_INVOICE_ADDRESSED,
  E_INVOICE_CORRECTION,
  E_INVOICE_EXEMPT_PAID,
  E_INVOICE_REPORT,
  E_INVOICE_FINAL,
  E_INVOICE_REVERSE_CHARGE,
  E_INVOICE_SAMPLES,
  eInvoiceData,
  equipmentData,
  equipmentRows,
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
  exemptPaidData,
  FLAT_HANDOVER,
  FLAT_HANDOVER_OPTIONS,
  GROUPED_EQUIPMENT,
  HANDOVER_FINISH,
  HANDOVER_IMAGES,
  INSPECTION_PHOTO,
  inspectionData,
  inspectionNotes,
  ENGLISH,
  FRENCH,
  GERMAN,
  INVOICE,
  INVOICE_EDITIONS,
  INVOICE_EN,
  INVOICE_FR,
  INVOICE_IT,
  INVOICE_LANGUAGES,
  INVOICE_SAMPLES,
  ITALIAN,
  invoiceAlone,
  invoiceData,
  invoiceLanguagesData,
  invoiceLines,
  sender,
  LETTERHEAD,
  lineAmount,
  LOGO,
  LOGO_ASSET,
  ORDER_CONFIRMATION,
  orderConfirmationData,
  orderConfirmationLines,
  PAYMENT_REMINDER,
  paymentReminderAlone,
  paymentReminderData,
  paymentReminderItems,
  PRODUCT_DATA_SHEET,
  productDataSheetAlone,
  productDataSheetData,
  QUOTATION,
  quotationData,
  quotationLines,
  REMINDER_EDITIONS,
  reverseChargeData,
  SALES_REPORT,
  salesReportData,
  salesReportLines,
  SERVICE_INSPECTION,
  SHEET_EDITIONS,
  SITE_VISIT_STARTER,
  SITE_VISIT_STARTER_OPTIONS,
  STARTER_IMAGES,
  starterImages,
  STARTERS,
  XRECHNUNG_SAMPLE,
  XRECHNUNG_SAMPLES,
  xrechnungData,
} from './starters/index.js'
export type {
  Edition,
  OrderConfirmationLine,
  PaymentReminderItem,
  ReminderWords,
  SalesReportLine,
  SheetWords,
  Starter,
  StarterImage,
} from './starters/index.js'
export type { PdfAttachment, PdfBox, PdfCurve, PdfFont, PdfPage, PdfPaint, PdfPath, PdfTextItem, ReadPdf } from './read-pdf.js'
export { OPEN_INVOICES, OPEN_INVOICES_DE, OPEN_INVOICES_PARAMETERS, openInvoices, openInvoicesData } from './firm/open-invoices.js'
export type { OpenInvoice } from './firm/open-invoices.js'
export { ORDER_DRAFT, ORDER_INVOICE, orderInvoiceData } from './firm/order-invoice.js'
export type { OrderLine } from './firm/order-invoice.js'
export { E_INVOICE_ORDER, ORDER_DRAFT_DE, ORDER_E_INVOICE_DE, ORDER_INVOICE_DE, orderInvoiceDataDe } from './firm/order-invoice-de.js'
export { CONTENTS, CONTENTS_DE, contentsData } from './firm/contents.js'
export { TURNOVER, TURNOVER_DE, TURNOVER_PARAMETERS, TURNOVER_YEARS, TURNOVER_YEARS_DE, turnoverData, turnoverYearsData } from './firm/turnover.js'
export { dataOf, STARTER_CUSTOMERS } from './starters/customers.js'
export type { StarterCustomer } from './starters/customers.js'

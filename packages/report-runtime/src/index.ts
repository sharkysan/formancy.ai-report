export { emptyTextStyle, REFUSAL_CODES, RenderRefusal, SHIFTED_RISE, SHIFTED_SIZE } from './document.js'
export type {
  Block,
  Columns,
  ColumnSlot,
  EInvoiceFile,
  EpcQrCode,
  FacturXFile,
  FontAsset,
  Image,
  ImageAsset,
  Inline,
  KeepTogether,
  PageBreak,
  PageSetup,
  Paragraph,
  QrBill,
  QrBillHeadings,
  QrCode,
  Rectangle,
  RefusalCode,
  ResolvedDocument,
  ResolvedFaces,
  ResolvedFonts,
  Rule,
  Section,
  SigningPlace,
  Spacer,
  Table,
  TableColumn,
  TableRow,
  TextStyle,
  XRechnungFile,
} from './document.js'
export type { AxisChart, Chart, ChartLegendEntry, ChartSeriesValues, ChartValue, PieChart } from './chart-document.js'

/** The address in an envelope's window, as whatever prints a document puts it there (0141), and report-spec's measures of one. */
export { addressWindow } from './address-window.js'
export type { AddressWindow } from './address-window.js'
export { ENVELOPE_WINDOW, windowColumn } from '@formancy/report-spec'
export type { EnvelopeWindow } from '@formancy/report-spec'

/**
 * What decides a code's symbol, and what refuses one, for every engine
 * (0074): `qrSymbol` and `epcSymbol`, a QR code's and an EPC QR code's
 * symbol where it stands so wide, or the refusal an engine throws on; a
 * QR-bill's `swissSymbol`; the quiet zone, the smallest module and the
 * most characters those are held to; and `qrSymbolVersion`, the version a
 * symbol is. An engine encodes nothing itself, and draws the symbol it is
 * handed here.
 */
export { BILL_HEADING_FACES, checkQrBill, refuseBillPage } from './bill-check.js'
export type { BillFace, BillUndrawn, CheckedBill } from './bill-check.js'
export {
  SLIP_ACCEPTANCE,
  SLIP_CODE,
  SLIP_CORNER,
  SLIP_FIELD_GAP,
  SLIP_INSTRUCTION,
  SLIP_PAYMENT_PART,
  SLIP_RECEIPT,
  SLIP_RECEIPT_WIDTH,
  SLIP_SEPARATION,
  SLIP_TITLE,
  slipBlocks,
  SWISS_CODE_SIZE,
  SWISS_CROSS,
} from './slip-print.js'
export type { SlipBlock, SlipLettering, SlipPart } from './slip-print.js'
export { QR_MAX_CHARACTERS, QR_MIN_MODULE, QR_QUIET_ZONE, qrSymbol, qrSymbolVersion, SWISS_QR_MAX_CHARACTERS, swissSymbol } from './qr-symbol.js'
export type { QrSymbol } from './qr-symbol.js'
export { epcSymbol } from './epc-symbol.js'

export { checkData, CONSISTENCY_MODES, DATA_MODES, MAX_DETAIL_ROWS } from './data.js'
export type { CheckedData, CheckedRecord, Completeness, Consistency, DataCheck, DataCheckOptions, DataMode, ReportData } from './data.js'
export { isSubmissionId, SOURCE_PROVIDERS, SUBMISSION_ID_SYNTAX } from './source.js'
export type { DataSource, FormancyDataSource, FormSource, FormSubmission, SourceProvider } from './source.js'
export { DATA_ERROR_CODES, MAX_DATA_ERRORS } from './data-errors.js'
export type { DataError, DataErrorCode } from './data-errors.js'
export { checkParameters } from './parameters.js'
export type { CheckedParameters, ParameterCheck } from './parameters.js'
export { MAX_STRING_LENGTH, readValue, VALUE_ERROR_CODES } from './values.js'
export type { CheckedValue, FieldValues, ImageValue, ValueErrorCode, ValueRead } from './values.js'

export { averageDecimals, maxDecimal, minDecimal, roundDecimalAs, sumDecimals } from './decimal.js'
export { createFormatter, FORMAT_ERROR_CODES, MAX_FORMATTED_DIGITS, plainText, supportedLocale } from './format.js'
export type { CurrencyScope, FormatContext, Formatted, FormatErrorCode, Formatter, PrintableType, TypedValue } from './format.js'
export { groupRows, orderKeys, orderRows, orderTable } from './sort-group.js'
export type { OrderedRow, OrderedTable, OrderKey, RowGroup } from './sort-group.js'
export { MAX_CHART_CATEGORIES, SHARE_PLACES } from './lower-chart.js'
export { MAX_TICK_INTERVALS } from './chart-ticks.js'
/** report-spec's bound on a chart's series, one colour each from its palette, handed on beside the runtime's own, so that a renderer holds a block to it rather than to a copy. */
export { MAX_CHART_SERIES } from '@formancy/report-spec'
/** report-spec's bound on a decimal's places, handed on beside `MAX_FORMATTED_DIGITS`, so that an engine holds the digits of a chart's number to the two rather than to a copy (0076). */
export { MAX_SCALE } from '@formancy/report-spec'
export { CAPABILITIES, EVALUATION_ERROR_CODES, EXPRESSION_STEP_BUDGET, prepareExpressions, RENDER_STEP_BUDGET } from './evaluate.js'
export type { ConditionEvaluation, Evaluation, EvaluationError, EvaluationErrorCode, ExpressionsPreparation, ReportExpressions } from './evaluate.js'

export { E_INVOICE_COPY_LABELS, E_INVOICE_COPY_LANGUAGES, eInvoiceCopyParagraph, readCopyLabel } from './e-invoice-copy.js'
export type { CopyLabel, EInvoiceCopyLanguage } from './e-invoice-copy.js'
export { E_INVOICE_PREVIEW_LABEL, PREVIEW_LABEL, resolveReport, XRECHNUNG_COPY_LABEL, XRECHNUNG_COPY_PARAGRAPH } from './resolve.js'
export type { RenderManifest, Resolution, ResolveOptions } from './resolve.js'
export { checkReport } from './report-check.js'
export type { ReportCheck } from './report-check.js'
export { RESOLVE_ERROR_CODES } from './resolve-errors.js'
export { readTexts, TEXT_READING_KINDS } from './read-texts.js'
export type { TextReading, TextReadingKind, TextsRead } from './read-texts.js'
export { readValues } from './read-values.js'
export type { PrintedValue } from './read-values.js'
export type { ResolveErrorCode, RuntimeError, RuntimeStage } from './resolve-errors.js'
export type { AssetResolver, ImageBytes, ImageRef, ImageResolver } from './render-context.js'
/** The definition `resolveReport` reads, so that a caller of the runtime names it without depending on report-spec itself. */
export type { ReportDefinition } from '@formancy/report-spec'
/** report-spec's bound on the rows a group header is kept with, handed on so that an engine holds a group header row's `keepWithRows` to it rather than to a copy (0059). */
export { MAX_KEEP_WITH_ROWS } from '@formancy/report-spec'
/**
 * What report-spec names a run's place against its line (0061), handed on
 * so that the document's run, an engine and the corpus name a shift as the
 * format does: `subscript` below the line, `superscript` above it.
 */
export { BASELINE_SHIFTS } from '@formancy/report-spec'
export type { BaselineShift, SigningMark } from '@formancy/report-spec'
/**
 * report-spec's rule of a field key, handed on so that an engine holds a
 * signing place's signer (0071) to the rule a report names it by, never to
 * a copy: a role a host maps to a person, not a person's name.
 */
export { isFieldKey } from '@formancy/report-spec'
/**
 * report-spec's rule of a caption that says nothing, handed on so that an
 * engine holds a place that names its signer to the rule the validator
 * and a final render hold its caption to (0100), never to a copy.
 */
export { blankText } from '@formancy/report-spec'
/**
 * What report-spec decides of a QR-bill that an engine needs to draw its
 * slip, handed on so that an engine, which depends on the runtime alone,
 * reads the one decision rather than making its own: the slip's size and
 * place, the page it is printed on, the currencies, the amount's range and
 * the longest value SIX allows.
 */
export { checkQrBillAmount, MAX_QR_BILL_ADDITIONAL_INFORMATION, QR_BILL_CURRENCIES, QR_BILL_SIZE, QR_BILL_TOP, qrBillPageBreak } from '@formancy/report-spec'
export type { QrBillPageBreak } from '@formancy/report-spec'
/**
 * The page each page region is left off, and what of a report leaves it
 * off there, handed on so that the renderer draws the regions by the rule
 * report-core reads a component's pages by (0060, 0022, 0095).
 */
export { REGION_LEFT_OFF } from '@formancy/report-spec'
export type { LeftOffBy, LeftOffPage } from '@formancy/report-spec'
/**
 * What report-spec decides of how an EPC QR code is printed, handed on as
 * the QR-bill's decisions are: the most bytes and the largest version the
 * EPC allows, the modules a symbol of a version has, the side of a module in a square, and
 * Austria's frame, caption and modules' widths, with the least version a
 * captioned code is drawn at and the rule a captioned code breaks.
 */
export {
  EPC_CAPTION,
  EPC_CAPTION_MODULE,
  EPC_FRAME,
  EPC_MAX_BYTES,
  EPC_MAX_VERSION,
  epcCaptionBreak,
  epcLeastVersion,
  epcModule,
  qrSymbolModules,
} from '@formancy/report-spec'
export type { EpcCaption } from '@formancy/report-spec'
/**
 * What report-spec decides of how an e-invoice is embedded, handed on as
 * the QR-bill's decisions are, so that an engine embeds and describes the
 * file by the one decision [S]: its name and media type, the XMP
 * extension's namespace and prefix, the document type and version it
 * states, and each profile's conformance level and relationship; and what
 * names each XRechnung version, its guideline, release and syntax, which
 * an engine holds an XRechnung's file to (0038).
 */
export { FACTUR_X, FACTUR_X_PROFILES, XRECHNUNG, XRECHNUNG_VERSIONS } from '@formancy/report-spec'
export type { FacturXProfileTerms, XRechnungTerms, XRechnungVersion } from '@formancy/report-spec'
/**
 * What report-spec decides of an image's bytes, handed on as the QR-bill's
 * decisions are (0033): `MAX_ASSET_BYTES`, the most an asset may have,
 * which the runtime holds a host's answer to and the renderer the bytes it
 * draws; `MAX_ASSET_SIDE`, the most pixels a side of a PNG or a JPEG;
 * `sniffImage`, what the bytes are by their first bytes; and `imageHeader`,
 * a PNG's or a JPEG's structure read as an upload reads it, which the
 * renderer checks a picture by before it inflates a PNG's image data.
 */
export {
  assetDigest,
  DOCUMENT_MARK,
  documentBinding,
  IMAGE_REFUSAL_CODES,
  imageHeader,
  MAX_ASSET_BYTES,
  MAX_ASSET_SIDE,
  PLACES_MARK,
  placesBinding,
  sniffImage,
} from '@formancy/report-spec'
export type { ImageRefusal, ImageRefusalCode, JpegHeader, PngHeader, RasterHeader } from '@formancy/report-spec'
/**
 * What report-spec decides of an SVG asset, handed on as the QR-bill's
 * decisions are (0030): `checkSvg`, which an engine applies to an SVG's
 * bytes before it draws them, accepting only the drawing `cleanSvg` writes,
 * with what it costs to draw and how far the numbers the converter writes
 * for it reach (`SvgExtent`); `cleanSvg`, for a host that approves assets
 * beside its render code; the refusal codes; `SVG_ELEMENTS`, the elements
 * an approved drawing is written with, which an engine's own guard holds
 * itself to; `MAX_SVG_BYTES`, the largest an SVG asset may be, which the
 * runtime holds an answer to; `MAX_SVG_SEGMENTS` and `MAX_SVG_GROUPS`,
 * what one page may cost a reader to paint, which an engine holds a page of
 * several SVGs to; and `MAX_SVG_COORDINATE` and `MAX_SVG_DEPTH`, which
 * bound the matrices a drawing is composed of, from which an engine derives
 * how far its own arithmetic may stray from that extent.
 */
export {
  checkSvg,
  cleanSvg,
  MAX_SVG_BYTES,
  MAX_SVG_COORDINATE,
  MAX_SVG_DEPTH,
  MAX_SVG_GROUPS,
  MAX_SVG_SEGMENTS,
  SVG_ELEMENTS,
  SVG_REFUSAL_CODES,
} from '@formancy/report-spec'
export type { CheckedSvg, CleanSvg, SvgExtent, SvgRefusal, SvgRefusalCode, SvgRemoval, SvgRemovalKind, SvgViewBox } from '@formancy/report-spec'
/**
 * What report-spec decides of a font's bytes, handed on as the QR-bill's
 * decisions are (0040): `readFont`, a font read whole -- what it may be
 * embedded as, its names and metrics, and the characters it maps -- or
 * refused, which a host approving a font beside its render code calls and
 * an engine will hold a host's face to; `characterMap`, the characters a
 * face maps as fontkit maps them, which an engine reads its own faces
 * with; the refusal codes; `MAX_FONT_BYTES` and `MAX_FONT_CHARACTERS`,
 * the most a font may be and map; `MIN_FONT_LINE` and `MAX_FONT_LINE`, the
 * line in ems a face may lay out, and `MIN_FONT_SIZE` and `MAX_FONT_SIZE`,
 * the sizes in points a report's text is set at, which an engine's page
 * bound counts a line of text by and holds a document it is handed to;
 * `DEFAULT_TEXT_SIZES`, the points text prints in whose style names none
 * (0147);
 * and `refusedCharacter`, with the blocks and controls it reads, the
 * characters a report prints (0043).
 */
export {
  BIDI_CONTROLS,
  characterMap,
  DEFAULT_TEXT_SIZES,
  faceKey,
  FONT_EMBEDDING_REFUSALS,
  FONT_FACE_KEYS,
  FONT_FORMATS,
  FONT_MEDIA_TYPES,
  FONT_REFUSAL_CODES,
  isFontMediaType,
  MAX_FONT_BYTES,
  MAX_FONT_CHARACTERS,
  MAX_FONT_LINE,
  MAX_FONT_SIZE,
  MIN_FONT_LINE,
  MIN_FONT_SIZE,
  PRINTED_BLOCKS,
  readFont,
  refusedCharacter,
  UNICODE_VERSION,
} from '@formancy/report-spec'
export type {
  AnyAssetMediaType,
  AssetMediaType,
  CharacterRefusal,
  Font,
  FontCharacters,
  FontEmbedding,
  FontEmbeddingRefusal,
  FontFaceKey,
  FontFaces,
  FontFamily,
  FontFormat,
  FontMap,
  FontMediaType,
  FontMetrics,
  FontNames,
  FontRefusal,
  FontRefusalCode,
  FontStyle,
  PrintedBlock,
} from '@formancy/report-spec'

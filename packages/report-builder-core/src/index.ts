export { createReportEditor } from './editor.js'
export type { ReportEditor, ReportEditorOptions } from './editor.js'
export type { HostViewNames, HostViewOptions } from './views.js'

export { EDITOR_PANELS, HIDEABLE_PANELS, HOST_VIEW_PLACES, REPORT_LEVEL_PARTS } from './model.js'
export { EDITOR_REFUSAL_CODES } from './model-actions.js'
export { PROPERTY_KINDS, PROPERTY_ROLES } from './model-properties.js'
export type {
  Announcement,
  Availability,
  ComponentSelection,
  DiagnosticEntry,
  DiagnosticFix,
  DocumentSummary,
  DragState,
  DragSubject,
  DropTarget,
  EditorLanguage,
  EditorLanguages,
  EditorPanel,
  EditorState,
  HideablePanel,
  HistoryState,
  HostView,
  HostViewPlace,
  OutlineNode,
  OutlinePart,
  OutlineRegion,
  InsertGroup,
  InsertMenu,
  PaletteEntry,
  PartKind,
  RegionSummary,
  ReportLevelPart,
  Selection,
} from './model.js'
export type { EditorAction, EditorActionType, EditorOutcome, EditorRefusalCode, FieldSelection, GroupFocus } from './model-actions.js'
export type {
  Box,
  Canvas,
  CanvasBox,
  CanvasEdge,
  CanvasPaymentPart,
  CanvasRegion,
  CanvasWriting,
  PageGeometry,
  RulerTick,
  Size,
  WritingPart,
} from './model-canvas.js'
export type {
  PropertyAction,
  PropertyField,
  PropertyGroup,
  PropertyKind,
  PropertyOption,
  PropertyPanel,
  PropertyRow,
  SampleLine,
  SampleLines,
  SentenceLetter,
  SentenceParts,
  TypedValue,
} from './model-properties.js'

// What a person types into a sentence's field before leaving it, and the pieces a builder draws of it (0118).
export {
  copiedSentence,
  heldIn,
  madeAgain,
  pastValue,
  pastedSentence,
  putInto,
  selectedIn,
  sentenceDraft,
  sentencePieces,
  takenBack,
  typedInto,
} from './sentence-draft.js'
export type { SentenceCopy, SentenceDraft, SentencePiece } from './sentence-draft.js'
// The same sentence in the lines it prints in, for a page a person writes on (0123).
export { askedFields, pageParts } from './questions.js'
export { blockOf, pageBlocks, pageMoves, pagePlaces, placesFor } from './page-blocks.js'
export type { PageBlock, PagePlace } from './page-blocks.js'
export { PAGE_KINDS, pageOffers } from './page-kinds.js'
export type { PageKind, PageOffer } from './page-kinds.js'
export { firstPageTop, mayTakeOnEveryPage, runningMoves, runningOffers, runningParts, runningRegionOf, RUNNING_KINDS, RUNNING_REGIONS } from './page-running.js'
export type { FirstPageTop, RunningKind, RunningOffer, RunningRegion } from './page-running.js'
export { alignmentOf } from './page-align.js'
export { fontOf, isPale, sizeStep } from './page-font.js'
export type { FontChange, TextFont } from './page-font.js'
export { blockFontOf, blockWritten } from './page-block-font.js'
export type { BlockFont } from './page-block-font.js'
export { pageFaces, writtenSo } from './page-letters.js'
export type { ColumnNeeds, PageFaces, PageLetters } from './page-letters.js'
export { besideLands, besideWhy, rowEdges } from './page-rows.js'
export type { Printed, PrintedWidth } from './page-room.js'
export type { NotBeside, RowEdge } from './page-rows.js'
export { pageWhites, whiteRange } from './page-whites.js'
export { windowQuestion } from './page-window.js'
export type { WindowQuestion, WindowWhy } from './page-window.js'
export type { PageWhite } from './page-whites.js'
export { chartChoices, chartFault, chartFits, chartSteps } from './chart-question.js'
export type { ChartAnswers, ChartChoice, ChartQuestion, ChartQuestions, ChartRows, ChartSplit } from './chart-question.js'
export { imageSteps } from './image-size.js'
export { askedPayment, checkAccount, termProblem } from './payment-question.js'
export type { AccountAnswer, AccountCheck } from './payment-question.js'
export { accountLine, differingLine } from './payment-places.js'
export type { AccountLine } from './payment-places.js'
export { columnChoices } from './table-columns.js'
export type { ColumnChoice } from './table-columns.js'
export type { PagePart, PageParts } from './questions.js'
export { pastBreak, sentenceLines } from './sentence-lines.js'
export type { LaidLine, LaidPiece, SentenceRun, SentenceSetting, SetLine, SetPiece } from './sentence-lines.js'
export type { Sentence, SentenceRange } from './sentence.js'

// Where a host keeps the images a person adds, and the report's images as the state lists them (0033).
export type { AddedImage, ImageFile, ImageLibrary, ImageStore, KeptImage, LibraryAsset } from './image-store.js'

// A model the editor may ask for the words a language lacks, and its answer as the state shows it for review (0086);
// a relay among them, whose turn a person carries to the chat the host names, if any (0087);
// a change a person describes in words, its answer reviewed step by step (0095);
// and a problem's fix, asked as such a change beside the problem (0097).
export type { EditorModel } from './model-wiring.js'
export { relayTurnArrived } from './relay-turn.js'
export type { RelayChat } from './relay-turn.js'
export type { RelayCopy, TranslationButton, TranslationRelay, TranslationReview, TranslationReviewRow, TranslationState } from './model-translation.js'
export type { ChangeLine, ChangeReview, ChangeReviewRow, ChangeState } from './model-change.js'

export { clampZoom, MAX_ZOOM, MIN_ZOOM, PX_PER_PT, zoomedIn, zoomedOut, ZOOM_STEPS } from './geometry.js'
export { targetBeside, targetNear } from './targets.js'
// The toolbar's groups, which both builders draw (0103).
export { ONE_PANE, toolGroups } from './toolbar.js'

// Where a key takes the keyboard in the open insert menu, one answer for both builders (0109).
export { menuStep } from './insert-menu.js'
export type { Tool, ToolCount, ToolGroup, ToolUse } from './toolbar.js'
export { actionForKey } from './keys.js'
export type { KeyPress, KeyScope } from './keys.js'

// The editor's own words, in one catalogue both builders read.
export { contentLocale, EDITOR_LOCALES, EDITOR_TEXT, editorText, formatZoom } from './text.js'
export type { EditorLocale, EditorText, MessageId } from './text.js'

// What both builders render, and what report-builder.css dresses.
export { REPORT_ATTRIBUTES, REPORT_PARTS, WORKBENCH_CLASSES } from './parts.js'
export type { ReportPart } from './parts.js'

// What every native builder must pass, as data.
export { BUILDER_SCENARIOS, builderScenarios } from './scenarios.js'
export { SCENARIO_ACTIONS, SCENARIO_EXPECTATIONS } from './scenario-steps.js'
export type { BuilderScenario, HostViewAction, KeyModifier, ScenarioFile, ScenarioHost, ScenarioModel, ScenarioQuery, ScenarioStep } from './scenario-steps.js'
export { scenarioReport } from './scenario-report.js'
export { SCENARIO_PNG, SCENARIO_PNG_DIGEST, SCENARIO_REFUSAL, scenarioStore } from './scenario-images.js'
export type { ScenarioStore } from './scenario-images.js'
export { CHANGE_REPORT_ID } from './scenario-change.js'
export { FIX_REPORT_ID } from './scenario-fix.js'
export { scenarioModel, STAGE_REPORT_ID } from './scenario-translation.js'
export type { ScenarioScript } from './scenario-translation.js'
// The fields of the data a report reads, for a person to place (0106).
export type { ColumnPlace, DataField, DataFieldGroup, DataFieldsState, FieldSubject } from './model-data.js'

// A host's sample customers, whose reading of a text stands under its words (0119).
export { SAMPLE_KINDS } from './samples.js'
export type { SampleCustomer, SampleReading, SampleTexts, SampleValue } from './samples.js'

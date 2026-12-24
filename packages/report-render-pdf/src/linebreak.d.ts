/** linebreak 1.1.0, which publishes no types: the line breaker of UAX #14 that pdfmake breaks its text with. */
declare module 'linebreak' {
  export default class LineBreaker {
    constructor(text: string)
    /** The next place a line may break, and whether it must; null past the last. */
    nextBreak(): { readonly position: number; readonly required: boolean } | null
  }
}

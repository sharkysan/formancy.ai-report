/** Whitespace runs as one space, and none at either end: how a line of extracted text is compared. */
export function normalise(text: string): string {
  return text.replace(/\s+/g, ' ').trim()
}

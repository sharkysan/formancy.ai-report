# 0152 — A text is written in a font from the list beside the page, and one that names none follows the page

- **Status:** accepted; adds to [0145](0145-how-one-text-is-written-is-asked-under-its-words-and-changes-that-text-alone.md),
  [0148](0148-a-page-is-written-in-another-family-or-size-by-one-press-its-tables-columns-fitted-to-what-the-renderer-says-their-words-need.md)
  and [0151](0151-a-page-is-written-in-a-truetype-file-of-ones-own-read-as-the-renderer-reads-it-tried-once-and-named-yours.md),
  on [0043](0043-a-report-maps-its-font-tokens-to-fonts-the-host-approved-pinned-by-digest-and-the-renderer-embeds-them.md)'s
  font map; numbered while 0151 was held by a branch not yet merged, and says so
- **Date:** 2027-01-01
- **Deciders:** Daniel Bacher
- **Verified by:**
  - **The further tokens,** `packages/report-spec/src/font-map.test.ts`: a
    report maps `face-1` and a style names it; `display` is still refused.
  - **What a text is written in,** `packages/report-builder-core/src/page-block-font.test.ts`:
    one text takes a family of its own and the page stays; a second text
    reuses the token already mapped to those faces; back to the page drops a
    token nothing names; one undo step; a ninth family is refused.
  - **What the engines print,** `packages/report-render-pdf/src/host-fonts.test.ts`
    and `packages/report-render-docx/src/fonts.test.ts`: an unmapped `face-1`
    is refused; a mapped one is the host's family.
  - **What somebody does,** `apps/studio/src/questions/whole-page.test.tsx`
    and `apps/studio/src/questions/block-font.test.tsx`: adding a file leaves
    the page; pressing its row writes the page; a text shows one closed line
    and opens the list only when that line is tapped; a listed font changes
    that text alone; the same file stands on a second text; Wie die Seite
    gives the text back.
  - **The browser gate,** `apps/studio/scripts/gate-questions.mjs`: "Whole
    page" offers "Add a font…" under the three families.

## Context

A firm wants one line of its invoice in the font of its letters, and the
rest of the page as it was. 0148 and 0151 wrote the whole page in one
family. The format mapped three tokens, and a page's text that names none
prints in `sans`. A title in another family could only be had by rewriting
the page.

A list under every text was too high. What was needed was a list beside
the page, a closed line on each text, and a way for two texts to share one
uploaded file.

## Decision

**The format maps eight further tokens, `face-1` to `face-8`.** `sans`
stays the page. `serif` and `mono` stay as they were. A token the report
does not map is refused at print, as an unmapped `serif` was. A style may
name a further token.

**Under "Whole page" stands the list, and "Add a font…".** The file is
read by `readFont`, as 0151 reads it. Adding it puts it on the list and
leaves the page. Pressing its row writes the page in it, after a trial
print. The licence to embed it in PDFs stays under the button. The row is
named as the font names itself.

**Each text shows one closed line, "Font: As the page".** A tap opens the
list: As the page, then the same fonts as under Whole page. A second tap,
or a choice, closes it. A text with no choice of its own follows the page.
Choosing a listed font changes that text alone, by a further token mapped
to those faces. The same file may stand on several texts. Choosing the
page's own family writes the text as the page, so that a later change of
the page takes it along.

**Eight families besides the page.** A ninth is refused.

## Consequences

**What it costs.**

- One file is still not a family of four cuts, as 0151 said.
- The bytes stay in the tab. A reload forgets the list, and a saved draft
  names digests the next visit has no file of.
- A Word file names the family and holds no font.
- Modern on a page that is not Modern maps the renderer's own four faces
  to a further token, read from a print of them: the Studio carries no
  file of Roboto.
- The eight tokens are the format's. A report that names a ninth is
  refused by the validator as any unknown token is.

**What it forecloses.** A ninth family on one page; a font chosen for a
table's column or a caption that is no text.

## Alternatives considered

- **The whole list under every text.** Too high, and the sketch put that
  aside.
- **Mapping `serif` for every other family.** One page may hold several
  families besides its own, and `serif` is one token.
- **Writing the page when a file is added.** Adding is for the list; the
  page stays until a row is pressed.

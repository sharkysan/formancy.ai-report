# 0151 — A page is written in a TrueType file of one's own, read as the renderer reads it, tried once, and named yours

- **Status:** accepted; adds to [0148](0148-a-page-is-written-in-another-family-or-size-by-one-press-its-tables-columns-fitted-to-what-the-renderer-says-their-words-need.md)'s
  families, on [0040](0040-a-font-is-read-by-report-specs-own-reader-which-says-what-it-may-be-embedded-as-and-which-characters-it-draws.md)'s
  reader and [0043](0043-a-report-maps-its-font-tokens-to-fonts-the-host-approved-pinned-by-digest-and-the-renderer-embeds-them.md)'s
  font map; numbered while 0150 was held by a branch not yet merged, and says so;
  amended by [0152](0152-a-text-is-written-in-a-font-from-the-list-beside-the-page-and-one-that-names-none-follows-the-page.md):
  adding a file puts it on the list and leaves the page, and a row is named as the font names itself
- **Date:** 2027-01-01
- **Deciders:** Daniel Bacher
- **Verified by:**
  - **What is read,** `apps/studio/src/faces/own-font.test.ts`: a WOFF and
    bytes that are no font are refused as `readFont` refuses them; a regular
    file stands for bold and italic and says both are missing; a bold file
    says italic is missing.
  - **What a family is named,** `apps/studio/src/faces/families.test.ts`:
    a page whose four faces are one digest a person brought is `yours`, and
    without that mark it is the template's own, as before.
  - **What somebody does,** `apps/studio/src/questions/whole-page.test.tsx`:
    the button and the licence under the three families; a TrueType file
    taken, named yours, and said to lack bold or italic; a WOFF refused and
    the page left as it was; a character the face lacks, after a trial print,
    and the page left as it was; Modern, Classic or Undo giving the page back.
  - **The browser gate,** `apps/studio/scripts/gate-questions.mjs`: "Whole
    page" offers "Add a font…" under the three families.

## Context

A firm wants its invoice to look like its letters, in the font of those
letters. 0148 offered three families the Studio carries. The format already
maps `sans` to fonts a host approved (0043), and `readFont` already says
whether a file may be embedded (0040). What was missing was a way for
somebody who adapts a page to bring one file, without the builder.

Three things stood in the way. The format maps four faces, and a file of
one cut is not bold and not italic, so a page that asked for bold would
refuse to print. The renderer refuses a character the face lacks, so taking
the font first would leave a page that no longer prints. And `familyIn`
named any font that was none of the three "the template's own", so whoever
brought a font had only Undo to leave it.

## Decision

**Under the three families stands "Choose your own font…",** and under it
that a static TrueType file is needed and that its licence to embed it in
PDFs is the person's.

**The file is read by `readFont` and by nothing else.** A WOFF, a variable
font, CFF, a collection and every other refusal of that reader is said in
the visitor's language, and the page stays.

**One file is the four faces.** A cut the file is not takes the face that
was given, and the list says which of bold and italic is missing.

**Before the page is written in it, it is printed once as a trial.** A
character the face lacks leaves the page as it was, and says so.

**The chosen font is named yours.** Modern, Plain, Classic or Undo writes
the page as it was.

## Consequences

**What it costs.**

- One file is not a family of four cuts. Bold and italic of a regular file
  print in the regular face, heavier or slanted by nothing.
- The trial is of the data the page shows. A character in another month's
  data that the face lacks is refused then, as any missing glyph is.
- The bytes stay in the tab, as every font the Studio keeps. A reload
  forgets them, and a saved draft names a digest the next visit has no file
  of.
- A Word file names the family and holds no font, as for the three the
  Studio carries.
- The row is the Studio's. An application of a host's own still maps fonts
  by `setPageLetters`, with bytes it approved.
- The licence to embed is the person's. The reader refuses a file whose
  OS/2 forbids a subset, and does not ask for the licence itself.

**What it forecloses.** Taking a web font, a variable font, or four files
as one family from this row.

## Alternatives considered

- **Four files, one for each face.** An office has one file of its letters,
  and the format can stand one face for four.
- **Taking the font and letting print refuse.** The page would stay
  unprinted, which is what the trial is for.
- **Naming it as the template's own.** Whoever chose it would have no row
  to see that it is theirs, and no family to press to leave it beside Undo.
- **A font by its name.** A name is no font: what prints is a file.

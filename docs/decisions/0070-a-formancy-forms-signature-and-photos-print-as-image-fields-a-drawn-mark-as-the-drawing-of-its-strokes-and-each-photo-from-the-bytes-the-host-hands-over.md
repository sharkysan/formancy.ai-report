# 0070 — A formancy form's signature and photos print as image fields of the header: a drawn mark as the drawing of its own strokes, a typed name as text, and each photo from the bytes the host hands over, read once, its metadata dropped and pinned by its digest; in a row, a file's count and a typed name alone

- **Status:** accepted. The question was put as reading the signature as
  an image the host hands over. formancy stores no such image (below), so
  this record draws the mark from its points instead, which the user
  accepted on 17 November 2026 with every recommendation under *Left to
  the user* ("do it, word first"). Numbered while 0067, 0068 and 0069
  were held by branches not yet merged; 0069 is held still, for a
  workbook's export. It extends
  [0042](0042-a-report-reads-a-formancy-forms-submissions-against-the-exact-version-that-collected-them-as-the-host-hands-them-over.md),
  whose `unsupported-field` for a file and a signature it lifts in the
  header,
  [0045](0045-a-report-generated-from-a-formancy-form-is-a-deterministic-first-draft-and-what-it-left-out-is-listed.md),
  whose draft now lays them out,
  [0048](0048-a-form-version-that-removes-moves-or-retypes-a-field-a-report-reads-blocks-that-reports-submissions-of-it-until-reviewed-anything-else-prints.md),
  whose review reads them as any field,
  [0030](0030-an-image-asset-may-be-an-svg-of-drawing-elements-alone-cleaned-once-and-refused-at-print-in-any-other-form.md),
  whose cleaned SVG a drawn mark is, and
  [0033](0033-a-person-adds-an-image-in-either-builder-and-the-host-keeps-its-bytes.md),
  whose readers in report-spec every photo goes through
- **Date:** 2026-11-17
- **Deciders:** Daniel Bacher
- **Verified by:** written at design, before the code. Each test below is
  to be written first and watched failing. This list is then rewritten
  with what was seen, as 0066's is.
  - **The mapping.** report-forms' `kinds.test.ts`. In the header, a file
    field is read as an image by its place and as an integer by its count,
    and a signature as an image by `drawn` and as a string by `typed`. In a
    detail dataset -- a repeater's rows, or one row per submission -- a
    file field is read as its count, a signature as its typed name, and an
    image reading of either is `unsupported-field`. Every other pairing is
    refused, naming the field and the version's hash. A place past the
    version's `maxItems` is `version-lacks-field`. The README's table of
    kinds is held to `KINDS`, as it is now.
  - **A drawn mark.** A new `signature.test.ts`:
    - The SVG written of a mark is accepted by report-spec's `checkSvg`,
      and is exactly what `cleanSvg` writes of it.
    - It is one path, `fill="none"`, with a subpath for each stroke, and a
      stroke of one point is a line of no length.
    - Its `viewBox` is the version's `box`, or the strokes' own extent,
      widened on every side by half the stroke.
    - Its stroke is `SIGNATURE_STROKE` of the larger side, and never under
      `MIN_SIGNATURE_STROKE`.
    - Where the version states no box, a mark of one point and a mark of
      one horizontal stroke each draw. A point on the box's edge keeps its
      whole stroke inside the `viewBox`.
    - A mark of 5,000 points with no stroke of one point -- the most
      `cleanSvg` admits, derived from `svg-cost.ts` -- is read. One of
      5,001 is refused as `invalid-answer`, `cleanSvg`'s `too-large` mapped
      to it. A probe of report-spec's build on 17 November 2026 saw 10,000
      weighted segments accepted and 10,002 refused.
    - Refused as `invalid-answer` by the field's path, never a coordinate:
      more points than `maxPoints`, a point outside the box, a coordinate
      that is no integer, and an answer of both routes.
    - formancy's unanswered answers each read as null, exactly as
      `@formancy/core`'s `answered.ts` at v0.12.0 counts them:
      `{ drawn: [] }`, `{ drawn: [[], []] }`, `{ typed: '' }` and a typed
      name of whitespace. A stroke of no points inside a mark is skipped.
    - A typed name reads as its string with the mark null, and the reverse.
  - **The box.** A box with a side under 1 or past `MAX_SVG_COORDINATE`,
    or whose longer side is more than `MAX_SIGNATURE_RATIO` times its
    shorter, is tested at each bound and one past it. At the read it makes
    the field `unsupported-field` for that version. At generation the
    field is left out under `unsupported-excluded`.
  - **Photos.** A new `files.test.ts`:
    - A PNG and a JPEG are read, each known by its bytes and never by the
      stored `contentType` or name.
    - An SVG, a GIF, a WebP, a HEIC and a PDF are refused as
      `invalid-file`.
    - Refused: bytes of another length than the stored `size`; bytes past
      `MAX_ASSET_BYTES`, before they are read; a picture past
      `MAX_ASSET_SIDE`, in `imageHeader`'s words.
    - A lookup that answers nothing is `missing-file`. One that throws is
      `file-lookup-failed`, its exception kept from the read.
    - The digest is that of the bytes returned. The bytes are copied, so a
      host that changes them afterwards prints nothing changed.
    - The read's `images` answers the images it returned, by their asset
      and digest, and nothing else.
    - `filesToRead` names exactly the stored files of the header a read
      asks for, and never a row's.
    - No message holds a file's name, its storage key or its content type.
  - **A photo's metadata.** report-spec's new `jpeg-metadata.test.ts`. The
    input is a JPEG holding an Exif block with a position and a thumbnail,
    an XMP packet, an IPTC block (APP13), a comment, an ICC profile, and a
    second image after its end that an MPF segment names. What
    `withoutJpegMetadata` writes of it:
    - holds none of those;
    - holds every segment a decoder reads, its scans and its end;
    - writes an orientation of 2 to 8 back as an Exif block of that one
      tag, and none for an upright photo;
    - keeps every scan of a progressive JPEG.
    `imageHeader` reads the output at the input's size. A PNG passes
    unchanged.
  - **Untrusted.** `untrusted.test.ts`: a stored file and a signature each
    with a getter, an own `__proto__`, a hole in a stroke, and a stroke
    nested past `MAX_DOCUMENT_DEPTH`. Each is refused as the bridge refuses
    such data now.
  - **On the PDF (0003).** report-forms' `pdf.test.ts`: a submission with
    a drawn signature, a typed one, and photos, read and rendered.
    - The mark is one painted path in its image's box under its clip, as
      the corpus's `placeDrawings` finds an SVG. It is stroked and not
      filled.
    - Each of its subpaths runs through the points of the answer's stroke,
      mapped from the `viewBox` into the box by `contain`. The tolerance
      is stated in the test, with how it was found. So the mark is known
      by its strokes, not by its size alone.
    - Nothing is painted in the band around it (`verifyInk`).
    - Each photo is an image object at its box. The two PNGs are made of
      different pixel sizes, so each is known by its size, as a drawing is.
    - The JPEG's image stream is the very bytes the bridge returned, and
      holds no Exif position. It is read by the corpus's `readPdfObjects`,
      whose `PdfImage` gains its filter and its stream's bytes.
    - A typed signature prints the name and draws nothing. An unsigned one
      prints neither.
    - A slot past the count prints nothing.
    - The manifest names the version's hash.
  - **The generator.** `generate-kinds.test.ts` and
    `generate-print.test.ts`: a signature and a file field of images in
    the header laid out as this record says, with its notes. In a
    `submissions` detail and in a repeater's rows both are left out, under
    `unsupported-excluded`. `generate-read.test.ts`, whose models gain both
    kinds, reads a submission of each generated model into its draft.
  - **The review.** `review.test.ts`:
    - Photos moved by a declared rename are offered as any field is.
    - A signature retyped to a text blocks.
    - A changed `box` reviews as compatible, the field read as it was, as
      `review.test.ts` holds a spec 5 version's help text now. formancy's
      `diffSchemas` reports it as `field.changed model.fields.<signature>`,
      and the case asserts that.
    - A widened `accept` reviews as compatible. The diff reports it as
      `field.constraintTightened`, and a file it then admits that is not a
      PNG or a JPEG is refused at the read.
  - **The install gate.** `scripts/install-fixture/forms.ts`, in the Node
    host: a submission with a drawn mark and a photo is read through the
    packed bridge and rendered. The photo's bytes are handed over through
    the host's lookup, and the read's `images` goes to the runtime.

## Context

0042 refused a file and a signature: "it would print as an image asset the
host approves, which this release does not do yet". The showcase this
record serves asked to lift that refusal. It wants an inspection or a
handover printed from a form, with the photos taken and the signature
given in it. The question was put as reading "a signature and photos from
the form's top level as images the host hands over". Reading what formancy
stores showed that half of that cannot be done, and decided the rest.

**What formancy stores** was read at 0.12.0, the release this repository
pinned then, and read again at 0.14.0, which it pins since #107: between
the two tags none of what is read here changed, spec version 6 adding a
time's precision alone (`git diff v0.12.0 v0.14.0`, 11 December 2026). It
is `@formancy/spec`'s `ANSWER_KINDS`, `StoredFile`, `SignatureAnswer`,
`isStoredFile` and the schema's descriptions. It is also in
[formancy.ai 0083](https://github.com/sharkysan/formancy.ai/blob/main/docs/decisions/0083-a-signature-is-points-or-a-name.md).

- **A file field's answer is a list of stored files, never the bytes.**
  - Each file is `{ id, name, size, contentType, storageKey }`: three
    non-empty strings, a content type and a whole number of bytes.
  - The storage key says "where the deployment keeps the bytes". It is
    "opaque to everything but the server".
  - The list is not nullable. An empty list is `[]`.
  - The field may state `accept`, media types or extensions in the HTML
    attribute's grammar, at most 50 of them. It may also state
    `maxFileSize` in bytes, and `minItems` and `maxItems`, at most 1,000.
- **A signature is points or a name, never a picture.**
  - It is either `{ drawn: [[[x, y], ...], ...] }`, strokes of
    whole-number points, or `{ typed: string }`, never both. It is null
    where it was cleared.
  - It is "Points, never a picture": formancy refused to store a PNG. It
    also refused to store stroke timing, which would make the answer
    biometric data.
  - The field may state `box`, `[width, height]`, "the coordinate space
    the points are recorded in". Each side is a number above 0, with no
    maximum and no rule that it be whole.
  - The field may state `maxPoints`, a bound across every stroke.
  - formancy's engine refuses a point that is no integer, one outside a
    stated box, and more points than `maxPoints`.
  - A field may state no box. Then its points are bounded by nothing but
    `maxPoints`, where stated. formancy's React and Angular controls then
    draw in 600 by 200, a default each control holds and the format does
    not.
- **Unsigned.** formancy's own rule for an answered signature is in
  `@formancy/core`'s `answered.ts` at v0.12.0, a package this repository
  does not depend on. A drawn answer whose strokes all hold no point is
  unanswered: "an empty canvas presented as a signature", where "a pointer
  went down and came straight back up". So is a typed name that `trim`
  leaves empty. Its validator stores both.
- **formancy's diff** compares `accept`, `maxFileSize`, `maxItems` and
  `maxPoints` as constraints. `accept` can change in either direction, so
  any change to it but its removal is `field.constraintTightened`, lossy.
  Every other change, `box` among them, is `field.changed`, lossy: "This
  diff has no rule for what that costs stored answers"
  (`COMPARED_PROPERTIES` and `residualChange`). This was read in its code
  at 0.12.0 and run on 17 November 2026. A box changed from 600 by 200 to
  400 by 200 gave `field.changed`, "box changed". A widened `accept` gave
  `field.constraintTightened`.

So a signature is no image a host could hand over. No picture of it exists
anywhere, and a host that made one would draw the mark by a rule of its
own. A photo is an image, and only the host can fetch its bytes.

**What Report has.**

- **The `image` field type** in report-spec. Its value is an approved
  asset's id and its `sha256:` digest. Its contract already says "a photo
  or a signature captured with a form arrives this way, and prints only as
  an image" (`data.ts`).
- **An image component** that draws an image field of the header dataset
  (`components.ts`).
- **No image in a detail row.** A table's cell is text (`table.ts`), and
  an expression reads no image field (0009). The `submissions` detail makes
  each submission's own top level a row (`validate-form-binding.ts`), so it
  holds no image a component prints either.
- **The runtime.** It asks the host's lookup for the bytes, and trusts it
  to answer the bytes the digest pins. It checks only their kind and size
  (`images.ts`). Where an image field's value is null, it keeps the box as
  space.
- **report-spec's image readers**: `sniffImage`, `imageHeader`,
  `assetDigest`, `cleanSvg` and `checkSvg`. Every image a person adds, and
  every image the renderer prints, goes through them already (0030,
  0033). Bounds: `MAX_ASSET_BYTES`, 20 MB, and `MAX_ASSET_SIDE`, 4,096
  pixels a side, both chosen. A cleaned drawing costs at most
  `MAX_SVG_SEGMENTS`, 10,000 weighted segments. A stroked path is weighted
  twice its moves and lines, and three times where it is filled too
  (`svg-cost.ts`, `STROKE`).
- **PDFKit embeds a JPEG file as it is**, every segment of it (pdfkit.js
  0.19.1's JPEG `embed`, `this.obj.end(this.data)`; report-render-pdf's
  `assets.ts`). Of a PNG it copies the image data, the palette and the
  transparency alone (`PNGImage`). A phone's JPEG carries an Exif block:
  where it was taken, when, and on what. It often holds an XMP packet and a
  second image after its end as well. Each would stand in the PDF unseen.

The roadmap's Documents item, in progress, prints images and PDFs as pages
of a report, "a formancy form's uploads" among them. This record is not
that. It prints a photo inside a box on a page, as an image component
does.

## Decision

**Images in the header alone.** A file field and a signature are read as
images where the bridge reads the header's answers: at the form's top, or
in a group, by its key and its own. Those are the answers of the header
dataset, binding kind `submission`.

In a detail dataset -- a repeater's rows, or one row per submission -- a
file field reads as its count alone, and a signature as its typed name
alone. Both are text a cell prints. An image reading of either is
`unsupported-field` there, because no component prints an image field of
a row. So `filesToRead` never names a row's file, and no photo is fetched
for what cannot print.

**A file field: its photos by place, and how many.** A field of the report
reads a file field's answer in one of two ways:

- As an `image` whose `member` is a place in the list: `"1"` is the
  first, a whole number written without a leading zero.
- As an `integer` with no member: the number of files attached.

A place past the list a submission holds is null. A place past the
`maxItems` its version states is `version-lacks-field` for that version,
since no submission of it can hold one. A member of any other spelling is
refused as a member is now. report-spec is unchanged: the binding's member
is already a string the bridge holds per version.

**Each photo from its bytes, read once.** The host hands the bytes over;
the bridge fetches nothing. `ReadOptions` gains `files`, a lookup the host
gives. It is called with a stored file the read reads, as the submission
stores it: its storage key, its size and its content type. It answers the
bytes or nothing, synchronously, as the runtime's lookup does. So that a
host fetches only those files, `filesToRead(report, input)` lists exactly
the stored files a read of that input will ask for, by the field and the
place that reads each. Of each answer the bridge does the following:

- It refuses bytes past `MAX_ASSET_BYTES` before reading them. It refuses
  bytes of another length than the stored `size`, which are not the file
  the submission recorded.
- It knows the picture by its bytes, by `sniffImage`, never by the stored
  `contentType` or name. A PNG or a JPEG is read. Anything else -- an SVG,
  a GIF, a WebP, a HEIC, a PDF -- is `invalid-file`.
- It reads the picture whole by `imageHeader`. That refuses what the
  renderer would refuse, a side past `MAX_ASSET_SIDE` among it, in its own
  words.
- It writes a JPEG again without its metadata, by report-spec's new
  `withoutJpegMetadata`.
  - **Kept**, up to the first image's end: the segments a decoder reads
    -- its tables, its frame, its restart interval, and each scan with its
    data. APP14 is kept too, since a decoder reads its colour transform.
  - **Dropped**: every other application segment (Exif, XMP, IPTC, an ICC
    profile, MPF), every comment, and whatever follows the first image's
    end.
  - **Orientation.** Where the first Exif block gives an orientation of 2
    to 8, it is written back as an Exif block of that one tag, so that the
    photo prints turned as it was taken.
  - `imageHeader` reads the result again.
  A PNG passes as it is, since PDFKit copies nothing of it but its image
  data, its palette and its transparency.
- It pins what it returns by `assetDigest`: a JPEG's bytes as written, a
  PNG's as read. It copies them.

The field's value is `{ asset: <the field's id>, digest }`. The read's
result gains `images`, a lookup of the runtime's shape. It answers exactly
the images this read returned, by their asset and their digest, and
nothing else. A host asks it before its own approved assets. The digest
pins what the bridge returned. The runtime still trusts the lookup it is
given: a host that answers another picture for that asset and digest
prints that picture, as with every image (`images.ts`).

A lookup that answers nothing is `missing-file`, and one that throws is
`file-lookup-failed`, its exception kept from the read. A photo the host
cannot hand over refuses the read. It is never printed as nothing.

**A drawn mark as the drawing of its own strokes.** The bridge writes a
drawn signature as an SVG:

- **The path.** One path, `fill="none"`, stroked black, with round caps
  and joins. It has a subpath for each stroke and a segment for each
  point. A stroke of one point is a line of no length to itself, which a
  round cap draws as a dot. A stroke of no points is left out.
- **The stroke's width.** `SIGNATURE_STROKE`, a fraction of the larger
  side of the version's box. Where the version states no box, it is a
  fraction of the larger side of the strokes' own extent. It is never less
  than `MIN_SIGNATURE_STROKE`, one unit of the points' space. So a mark of
  one point, or of one straight stroke, draws, and no side of its
  `viewBox` is under 1, which `cleanSvg` refuses. Both numbers are chosen
  and said to be chosen.
- **The `viewBox`.** The version's box, or the strokes' extent where it
  states none, widened on every side by half the stroke. So a point on the
  box's edge keeps its whole stroke, and nothing is clipped.

report-spec's `cleanSvg` cleans it, so its bytes are exactly the one form
`checkSvg` accepts and the renderer draws (0030). `assetDigest` pins those
bytes. A probe of report-spec's build on 17 November 2026 saw `cleanSvg`
write such a path back byte for byte, with its negative origin and its
line of no length.

The field reads the mark as an `image` with the member `drawn`. A typed
signature is read as a `string` with the member `typed`. Each is null
where the other route signed.

**Unsigned is null.** An answer formancy counts as unanswered
(`answered.ts` at v0.12.0) reads as null in both members:

- a drawn mark whose strokes all hold no point;
- a typed name that `String.prototype.trim` leaves empty.

This restates formancy core's rule, from a package this repository does
not depend on. `signature.test.ts` holds the bridge to formancy's own
cases, so that a difference shows there. A change in formancy is met when
the pin moves.

**What is refused** is `invalid-answer`, at the field's path, never
quoting a point:

- an answer of both routes, or of neither;
- a point outside the version's box, or a coordinate that is no integer;
- more points than the version's `maxPoints`;
- a mark `cleanSvg` refuses. That is one that costs more than
  `MAX_SVG_SEGMENTS` to paint. A stroke is weighted at twice its moves and
  lines, so 5,000 points where no stroke is of one point. That is the
  number `svg-cost.ts` gives, not a second bound of the bridge's.

Some boxes the bridge draws no mark in: a side under 1 or past
`MAX_SVG_COORDINATE`, or a longer side more than `MAX_SIGNATURE_RATIO`
times the shorter. Such a box makes the field `unsupported-field` for that
version, so every answer of it is left unread rather than each one
refused. `MAX_SIGNATURE_RATIO` is chosen so that the generator's box for
the mark fits the printable width at the height of one line.

**The mapping, still decided once (`kinds.ts`).**

- A file: an `image` by place in the header, or an `integer` count
  anywhere.
- A signature: an `image` by `drawn` in the header, or a `string` by
  `typed` anywhere.
- The rest is unchanged.

**The generator (0045) lays them out, in the header.**

- **A signature.** Its label's line, then the mark in an image box of the
  version's box's proportions. Where the version states no box the box is
  three to one, chosen. The mark is drawn `contain`, and hidden where the
  typed name holds one. The typed name's line goes under it.
- **A file field whose `accept` admits images alone** (`image/*`, an image
  media type, or an image's extension). Its count's line, then up to
  `MAX_GENERATED_PHOTOS` places, or the version's `maxItems` where that is
  fewer. They stand two to a row, and each shows only where the count
  reaches it.
- **New note codes** say what it assumed:
  - `signature-drawn-or-typed`;
  - `photos-shown`, where a submission may hold more files than places,
    which then print as their count alone;
  - `files-excluded`, for a file field whose `accept` is absent or admits
    anything but images, which is left out.
- **In a detail dataset**, a repeater's or the submissions', it writes
  neither, and lists both under `unsupported-excluded`. A column of typed
  names would print blank for every mark drawn, which reads as unsigned.
- `unsupported-excluded` also keeps what it held before: a ranking, and
  ticked boxes it cannot read.

**The review (0048) reads them as any field.**

- A photo or a mark is offered as any field is when it is moved by a
  declared rename, held at a path a named version reads, left out of a
  version, or removed with its readers. An image field has no other type,
  so "another type" is not offered for one.
- A version retypes the field, and blocks, when it holds a file field
  where the report reads a signature, or a text where it reads either.
- **A changed `box`.** formancy's diff reports it as `field.changed`,
  lossy, as it reports every property it has no rule for. That changes
  nothing the report reads. The review blocks only where a field no
  longer reads (0048), and it finds this one read as it was: each
  submission's mark is drawn in its own version's box.
- **A widened `accept`** reaches the review as `field.constraintTightened`,
  `accept` being a constraint of either direction. It is compatible for
  the same reason. A file it then admits that is not a PNG or a JPEG is
  refused at the read.

**Untrusted throughout**, as 0042 decided:

- own members only, and getters never run;
- an own `__proto__` refused;
- every list bounded before an item is read;
- a stroke nested past `MAX_DOCUMENT_DEPTH` refused;
- no message, path or note holds a file's name, its storage key, its
  content type or a point of a mark.

## Consequences

**What it buys.**
- **A form's photos and its signature print**, from the version that
  collected them, as every answer does. The mark is drawn from the points
  stored, in that version's box, whatever the form says today. That it is
  those points is proved on the PDF, stroke by stroke.
- **One drawing of a mark.** It is an SVG of the form 0030 decided. So the
  renderer, the PDF/A-2b and PDF/A-3b paths and the corpus's drawing
  checks take it as they take every SVG, and it prints as vectors at any
  size. 0068's Word writer, another branch's, will take it as any SVG
  once it merges.
- **What prints is what the bridge returned**, pinned by its digest.
- **A photo's place and time do not reach the PDF.**
- **A host fetches only the files the header reads.**

**What it costs.**
- **No photo per row.** A defect's own photo, in a repeater's rows, is
  refused there: no component prints an image of a row. A row that holds
  an image is a decision of its own about a table, and is not taken here.
  A form's upload printed as a page of its own is the roadmap's Documents
  item.
- **The host fetches the bytes first.** The read is synchronous, as the
  runtime's lookup is. So a host fetches the files `filesToRead` names
  before it reads, and keeps them for the render.
- **Two kinds of picture.** A HEIC, a WebP, a GIF and a PDF are refused,
  and a host converts them. A phone that saves HEIC may meet this. Whether
  a browser converts the file on upload differs between browsers, and is
  not tested here.
- **4,096 pixels a side.** A photo of more is refused, and Report decodes
  no picture to scale it. A 12-megapixel photo of 4,032 by 3,024 prints. A
  48-megapixel one of 8,064 by 6,048 is refused until the host scales it.
- **A photo's metadata is dropped, and its colour profile with it.**
  - **The colour profile.** PDFKit names the image's colour space itself
    (pdfkit.js's JPEG `ColorSpace`), so a profile in the file never chose
    the PDF's colours.
  - **The digest.** The digest is not the uploaded file's. A host matches
    a printed photo to its store by field and submission, not by digest.
  - **Photos a person adds.** An image a person adds in a builder (0033)
    keeps its metadata, as it does today. Dropping it there would change
    the bytes a host keeps by digest, and is a decision of its own.
  - **A writer in report-spec.** report-spec gains a writer of JPEG bytes
    beside its readers.
- **Memory.** The bridge holds a copy of each photo it returns, up to 20
  MiB each, for as many as the header's image fields read: at most
  `MAX_ASSETS`. Nothing here bounds the total. The renderer's
  `MAX_IMAGE_DATA` bounds what one render embeds after it.
- **A mark is a picture of a mark.** As formancy.ai 0083 says, nothing in
  formancy or here proves who drew it. A report that prints one records
  what was drawn, and is no signature in law. 0071 and 0072 are where a
  report is signed.
- **The mark's look is Report's.**
  - It is one black stroke of one width for every mark. formancy stores
    no width or colour, and its controls choose their own.
  - Where the version states no box, the mark is drawn at its own extent.
    So a small mark prints as large as its box allows, a mark of one point
    as a dot that fills it, and its place in the box it was drawn in is
    lost.
- **A typed name prints in the report's face.** It is refused where the
  face lacks a character (0043), and it is in no face that looks like
  handwriting.
- **A mark formancy stored may be refused**:
  - one past 5,000 points, in a version whose `maxPoints` allows more or
    that states none;
  - every answer of a version whose box the bridge draws no mark in.
- **formancy's rule for unsigned is restated** here, from a package this
  repository does not depend on. It is held to formancy's cases, not
  derived from formancy's code.
- **Unsigned prints empty.** A signature nothing signed keeps its box as
  space, as every null image does: the draft leaves room where nothing was
  signed.
- **A count shown, not the files.** A submission with more files than the
  report reads prints the count and the first ones. Which ones were left
  out is not said by name.
- **report-spec's contract sentence is amended.** `data.ts` says "a photo
  or a signature captured with a form arrives this way, and prints only as
  an image". It now says that a drawn mark and a photo arrive so, and a
  typed name is text.
- **Personal data passes through.** A signature and a photo of a person
  are personal data. The bridge keeps nothing between reads, and the host
  holds them.
- **Time is not measured here.** Reading, rewriting and hashing a photo of
  20 MB is measured when the code is, and written then with how it was
  measured.

**What it forecloses.**
- a picture of a signature taken from a host;
- the stored content type or a file's name trusted;
- a file fetched by its storage key;
- a photo printed as nothing because the host had no bytes;
- a photo's metadata in a PDF.

## Alternatives considered

**A signature as an image the host renders and hands over**, as the
question was put. Rejected: formancy stores points, and refused to store a
picture (formancy.ai 0083). A host would draw the mark with a canvas of its
own, each host by its own rule, and the picture would be a second drawing
of one answer.

**A PNG made of the points in the bridge.** Rejected: ES2023 has no image
encoder, and a raster does not scale, which is what storing points bought.

**A signature type in report-spec, drawn by the renderer.** Rejected: it
is a second drawing path through four packages beside 0030's, for what an
SVG of paths already is.

**A bound of the bridge's own on a mark's points**, `MAX_SVG_SEGMENTS`
read as points. Rejected: `cleanSvg` weights a stroke twice. Two bounds of
one drawing disagree, and the bridge's would pass a mark that `cleanSvg`
then refuses in words this record does not name.

**A mark nothing signed written as an empty drawing.** Rejected:
`cleanSvg` refuses a drawing that paints nothing. So a submission formancy
stores, and counts as unsigned, would refuse the report.

**A stroke width from the drawing's height.** Rejected: one straight
stroke and a mark of one point have no height, so they would get no
stroke and a `viewBox` of no side.

**The `viewBox` the box itself.** Rejected: a point on its edge, which
formancy admits, would lose half its stroke to the clip, unsaid.

**Draw in 600 by 200 where the version states no box**, as formancy's
controls do. Rejected: it is each control's default, not the format's.
Copied here, it would disagree silently the day a control changed (0002).

**Refuse a signature field that states no box.** Rejected: it refuses
every form whose author left the box alone, and the strokes' own extent
draws every point.

**A JPEG kept as it was uploaded, with its metadata said as a cost.**
Rejected: a photo's position, time and device would reach every reader of
the PDF, and the service 0072 sends it to, unseen by the person who took
it.

**A JPEG with metadata refused.** Rejected: nearly every camera writes an
Exif block.

**The metadata dropped with the orientation.** Rejected: a photo held
upright would print turned.

**The host strips the metadata.** Rejected: each host would write it, and
one that forgets prints a position.

**Trust the stored content type, or the name's extension.** Rejected: both
are what a browser said of a file a person chose.

**The renderer fetches a file by its storage key.** Rejected: nothing in a
package reaches the network, and an asset is approved by digest, never
fetched by address.

**Refuse a submission with more files than the report reads.** Rejected:
one more photo would refuse the report. The count prints how many there
were.

**A bound of the bridge's own on the bytes one read copies.** Not set.
The host holds every byte it hands over before the bridge copies it, and
the renderer's `MAX_IMAGE_DATA` bounds what one render embeds. A bound
here would be chosen with nothing measured. It is left until the code's
time and memory are measured.

**Scale a large photo down.** Rejected: it needs a decoder and an encoder
in the bridge, and a host that holds the photos scales them where it holds
them.

**A file count and a typed name refused in a row as well.** Rejected:
both are text a cell prints. What a row cannot print is an image.

**Clean an SVG uploaded through a form.** Left out. `cleanSvg` could
clean it, but a photo field that holds a drawing is not a photo. Nobody
approved the drawing where it was uploaded, as 0033 has a person approve
one. It is refused as `invalid-file`.

## Left to the user

1. **The signature's premise.** The request read the signature as an
   image the host hands over. formancy stores points or a typed name, so
   here the bridge draws the mark from its points, as a cleaned SVG, and
   the host hands over the photos alone. Recommended: accept. Storing
   points so that a mark could be drawn again at any size is what
   formancy.ai 0083 decided.

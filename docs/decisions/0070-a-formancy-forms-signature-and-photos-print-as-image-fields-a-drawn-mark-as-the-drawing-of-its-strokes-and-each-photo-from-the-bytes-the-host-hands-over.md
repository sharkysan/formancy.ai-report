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
  whose readers in report-spec every photo goes through. Built on 11
  December 2026, and changed after the branch's review on 12 December
  2026: where the code or the review proved this record wrong in a
  detail, the text says so where the detail stands, each time after
  *Changed as built*
- **Date:** 2026-11-17
- **Deciders:** Daniel Bacher
- **Verified by:** written at design, rewritten on 11 December 2026
  with what was seen once the code was, and again on 12 December 2026
  after the branch's review. Each test was written first and seen
  failing, as each item says.
  - **A photo's metadata.** report-spec's `src/jpeg-metadata.test.ts`
    builds a JPEG with an Exif block holding a position and a thumbnail,
    an XMP packet, an IPTC block, a comment, an ICC profile, and a second
    image after its end that an MPF segment names. `withoutImageMetadata`
    writes none of those and every segment a decoder reads, its scan and
    its end; writes an orientation of 2 to 8 back as an Exif block of
    that one tag, and none for an upright photo; keeps every scan of a
    progressive JPEG, its tables, its restart interval and Adobe's APP14;
    and refuses what it cannot write again whole. `imageHeader` reads its
    output at the input's size. Against a stub that returned its input,
    four of the six failed, the first on an APP0 segment where the output
    begins with its tables. After the review:
    - a photo followed by a SEF trailer or an MP4 file, which ends with no
      end marker, is cut at its first image's end and read; it failed on
      `imageHeader`'s refusal of the whole file;
    - a progressive photo's scans, a stuffed byte and a restart marker
      among them, are walked to the end before the MP4 after it is cut;
    - a photo whose end never comes is refused as cut off, in its data or
      between segments;
    - a photo with a stray end marker after its frame, which
      `imageHeader` reads whole as a segment, is refused; it was written
      as 86 bytes of tables, and is written again without the cut's read
      and the reread;
    - what was written is held to what `imageHeader` read of the image,
      by `writtenRefusal`, which no input reaches past the walk and which
      a case holds alone: those 86 bytes, another size and another turn;
    - an APP14 of another identifier than Adobe's is dropped, and one that
      names Adobe at another length refused; it failed on the other's
      APP14 kept.

    `src/png-metadata.test.ts`: a PNG's `eXIf`, `tEXt`, `zTXt`, `iTXt`,
    `tIME`, `pHYs` and a chunk of a type not named are dropped whole;
    `IHDR`, `PLTE`, `tRNS`, `gAMA`, `cHRM`, `sRGB`, `iCCP`, `sBIT`, `IDAT`
    and `IEND` are kept whole and in order, the image data byte for byte;
    and a PNG of those alone is written as it was. Against the writer
    that passed a PNG unchanged, the dropping cases failed.
  - **The mapping.** report-forms' `src/kinds.test.ts`. In the header a
    file field reads as an image by its place and as an integer by its
    count, `member: "count"`, and a signature as an image by `drawn` and
    as a string by `typed`. In a repeater's rows and in one row per submission a file
    reads as its count and a signature as its typed name, and an image
    of either is `unsupported-field`. Every other pairing is refused,
    naming the field and the version's hash, and a place past `maxItems`
    is `version-lacks-field`. The README's table of kinds is held to
    `KINDS`. Before the mapping, three failed on 0042's `unsupported-field`,
    and the table's case a fourth once the README named the new readings.
    After the review, a count is read of a file field alone and a plain
    integer of no file field, each other pairing `version-retypes-field`
    naming the version; it failed on its first read, a count named by
    its member, which the mapping before took for no count. `review.test.ts`'s case, a count whose field became a number
    and a number whose field became a file field, each blocking, failed
    with both reviewed as compatible.
  - **A drawn mark.** `src/signature.test.ts`. The SVG written of a mark
    is exactly what `cleanSvg` writes of it, and `checkSvg` accepts it:
    one path, `fill="none"`, a subpath a stroke, and a stroke of one point
    a line of no length. Its `viewBox` is the version's box, or the
    strokes' extent, widened by half the stroke on every side; its stroke
    is `SIGNATURE_STROKE` of the larger side and never under
    `MIN_SIGNATURE_STROKE`. Where the version states no box, a mark of one
    point and one of a straight stroke draw. A mark of 5,000 points is
    read and one of 5,001 refused as `invalid-answer`. Refused at the
    field's path, quoting no point: more points than `maxPoints`, a point
    outside the box, a coordinate that is no integer, an answer of both
    routes or of neither, a typed name past `MAX_STRING_LENGTH` before it
    is read, and, where the version states no box, a point past
    `MAX_SVG_COORDINATE`. formancy's unanswered answers read as null
    in both members, a stroke of no points is skipped, and a typed name
    reads with the mark null and the reverse. With the mapping taken out,
    20 of the 21 cases of this file and `files.test.ts` failed.
  - **The box.** `signature.test.ts`'s `the box`. A box of 1 by 1 draws,
    and 0.999 on either side does not. The widest box whose `viewBox`,
    side and stroke, stays within `MAX_SVG_COORDINATE`, 993,377, draws,
    and one more on either side does not. `MAX_SIGNATURE_RATIO`, 40, is
    held at 400 by 10 and 401 by 10, either way round. In each box that
    draws no mark, a submission whose mark was drawn is refused as
    `unsupported-field`, naming the version's hash, and one of the same
    report and version, both members bound, whose name was typed reads;
    it failed on the typed submission refused with the version, as the
    first build refused it. `review.test.ts` blocks on the mark of such a
    version, its message naming the box and saying that a typed
    submission prints. A mark in the widest box is drawn whole. `generate-kinds.test.ts` lists such a signature
    as left out under `unsupported-excluded`.
  - **Photos.** `src/files.test.ts`. A PNG and a JPEG are read by their
    bytes, never by the stored `contentType` or name, each written again
    without its metadata. An SVG, a GIF, a
    WebP, a HEIC and a PDF are `invalid-file`. So are bytes of another
    length than the stored `size`, a stored size past `MAX_ASSET_BYTES`
    before the host is asked, bytes past it, and a picture past
    `MAX_ASSET_SIDE` in `imageHeader`'s words. A lookup that answers
    nothing is `missing-file`, and one that throws `file-lookup-failed`,
    its words kept from the read. The digest is that of the bytes
    returned, which are a copy. The read's `images` answers the images it
    returned and nothing else. `filesToRead` names the header's stored
    files and never a row's, and refuses a file stored past
    `MAX_ASSET_BYTES` as the read would; of a submission whose row the
    read refuses, it lists the header's files, and the read asks for
    none. A `Uint8Array` subclass whose `byteLength` getter says the
    stored size over bytes of another length is `invalid-file`; it failed,
    read as the file recorded. No message holds a file's name, its storage
    key or its content type: that case was seen failing on a message made
    to name one.
  - **Untrusted.** `src/untrusted.test.ts`: a stored file and a signature
    each with a getter, an own `__proto__`, a hole in a stroke, and a
    stroke nested past `MAX_DOCUMENT_DEPTH`, each refused as the bridge
    refuses such data. Without the mapping it failed on the first, read
    as the field's `unsupported-field` before its data.
  - **The generator.** `src/generate-kinds.test.ts` lays out a signature
    as its label's line with the typed name and the mark under it, hidden
    where a name was typed, and a file field of images as its count's
    line and two places a row, each shown where the count reaches it;
    leaves out a file field of any other `accept` -- `image/*`, a HEIC's,
    a WebP's, an empty one and none among them, which failed, `image/*`
    laid out as photos, until the generator read the bridge's
    `PHOTO_TYPES` -- and both kinds in a
    repeater's rows and in a `submissions` detail; and refuses a
    signature's or a photo's field another takes or whose key leaves no
    room. Before `generate-media.ts`, five failed; the refusal's case was
    seen failing under a mutation that let two fields take one id.
    `src/generate.test.ts` holds the new notes in `NOTE_CODES`' order.
    `src/generate-read.test.ts`, whose models gain both kinds, reads a
    submission of each generated model into its draft; it found the
    first layout's `!= null` on a count that is never null, which
    report-core's compiler refuses. `src/generate-print.test.ts` prints a
    generated signature and photos and holds the widest mark, 481.89 by
    12.04 pt, over the 11.72 pt a line of the draft takes, measured on 11
    December 2026. Both failed first on the renderer's refusal of a box
    481.9 pt wide, which is how *the hundredth* below was found.
  - **The review.** `src/review.test.ts`: photos moved by a declared
    rename are followed, place and count; a signature retyped to a text
    blocks, offering no type for its mark; a changed `box` reviews as
    compatible, `field.changed model.fields.sign`, a point outside the old
    box read under the new one; a widened `accept` reviews as compatible,
    `field.constraintTightened model.fields.photos`, a PDF then refused at
    the read as `invalid-file`; and a relabelled field relabels both of a
    signature's readings and a photo's place and count. Against the review
    of the branch's base, all five failed.
  - **On the PDF (0003).** report-forms' `src/pdf.test.ts` reads a
    submission with a drawn signature and three photos and renders it.
    The corpus's `verify` and `verifyInk` find nothing wrong, the band
    around the mark white. The mark is painted inside its box's clip.
    Its strokes of more than one point are one path, stroked and not
    filled, each subpath through its stroke's points mapped by `contain`
    into the box, within 0.01 pt: the farthest was 0.0013 pt, measured on
    11 December 2026. A stroke of one point is a filled circle as wide as
    the stroke, on its point (*Changed as built*, under *A drawn mark*).
    Each photo is an image object of its box, drawn `contain`: the two
    PNGs, 40 by 30 and 30 by 40 pixels, known by their sizes, and the
    JPEG's stream the very bytes the bridge returned, with no Exif block,
    no GPS tag and no comment. The place past the three attached prints
    nothing, and the manifest names the version's hash. A typed signature
    prints the name and draws nothing; an unsigned one prints neither.
    Seen failing under two mutations: a `viewBox` not widened by the
    stroke put the strokes 2.86 pt off, and the metadata kept put the GPS
    tag, the comment and an APP1 segment in the stream.
  - **The corpus.** report-corpus's `src/objects.test.ts`: `PdfImage`
    gains `filters`, each filter an image object names, and `stream`,
    its bytes as the PDF holds them; it failed first on `filters`
    undefined. `src/fixture.test.ts` and `src/checks.test.ts`: a raster
    image drawn `contain` is expected at the size its pixels scale to in
    its box, as `drawn`, its box kept for the Word file's check; the
    fixture's case failed first (*Changed as built*, below).
  - **The install gate.** `scripts/install-fixture/forms.ts`'s
    `formsSigned`, in the Node host: an inspection's stored files listed
    by `filesToRead`, the photo's bytes handed over through the host's
    lookup, the drawn mark read as its SVG, and the read's `images` given
    to the runtime, which renders the photo as the PDF's one image.
    `scripts/readme-example.test.mjs` holds the report-forms README's
    "Print a signature and photos" to those lines; it failed with seven
    lines missing before the fixture held them. `pnpm test:e2e:install`
    passed whole on 12 December 2026, on Windows 11 under Node 24.21.0,
    the inspection's PDF 1,867 bytes.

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
  0033). Bounds: `MAX_ASSET_BYTES`, 20 MiB, and `MAX_ASSET_SIDE`, 4,096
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
- As an `integer` with the member `"count"`: the number of files
  attached.

A place past the list a submission holds is null. A place past the
`maxItems` its version states is `version-lacks-field` for that version,
since no submission of it can hold one. A member of any other spelling is
refused as a member is now. report-spec is unchanged: the binding's member
is already a string the bridge holds per version. *Changed as built*, after
the review: the record read the count as an `integer` with no member. That
is how a number field is read too, so a version that made a number a file
field went on reading, printing how many files as the number, and one that
made a file field a number printed the number as how many. A count is now
named by its member: an integer of a file field read with no member, and
`count` of any other kind, are `version-retypes-field` for that version,
and the review blocks on either.

**Each photo from its bytes, read once.** The host hands the bytes over;
the bridge fetches nothing. `ReadOptions` gains `files`, a lookup the host
gives. It is called with a stored file the read reads, as the submission
stores it: its storage key, its size and its content type. It answers the
bytes or nothing, synchronously, as the runtime's lookup does. So that a
host fetches only those files, `filesToRead(report, input)` lists the
stored files a read of that input asks for, by the field and the place
that reads each. The read asks for them only once every other answer is
read, so a read refused for another answer asks the host for nothing.
*Changed as built*: the record said `filesToRead` lists exactly the files
the read asks for. It reads the photos' answers alone, not every answer
and its labels a second time, so of a submission another answer refuses
it lists files the read then never asks for. A host that fetches them
fetches what it would have fetched once the answer was fixed. Of each
answer the bridge does the following:

- It refuses a stored file whose `size` is past `MAX_ASSET_BYTES` before
  the host is asked for it, and bytes past it before reading them. It
  refuses bytes of another length than the stored `size`, which are not
  the file the submission recorded. *Changed as built*, after the review:
  the length is the one the array's own slot holds, read by
  `TypedArray`'s getter, since a `Uint8Array` subclass's getter is the
  host's code and may say the stored size over other bytes.
- It knows the picture by its bytes, by `sniffImage`, never by the stored
  `contentType` or name. A PNG or a JPEG is read, `files.ts`'s
  `PHOTO_TYPES`, by media type and extension, the one list of what the
  bridge reads. Anything else -- an SVG, a GIF, a WebP, a HEIC, a PDF --
  is `invalid-file`.
- It reads the picture whole by `imageHeader`. That refuses what the
  renderer would refuse, a side past `MAX_ASSET_SIDE` among it, in its own
  words.
- It writes the picture again without its metadata, by report-spec's new
  `withoutImageMetadata` (`image-metadata.ts`). Of a JPEG
  (`jpeg-metadata.ts`):
  - **Kept**, up to the first image's end: the segments a decoder reads
    -- its tables, its frame, its restart interval, and each scan with its
    data. Adobe's APP14 is kept too, at Adobe's length, since a decoder
    reads its colour transform.
  - **Dropped**: every other application segment (Exif, XMP, IPTC, an ICC
    profile, MPF, an APP14 of another identifier), every comment, and
    whatever follows the first image's end: a second image, a SEF trailer,
    a motion photo's MP4.
  - **Orientation.** Where the first Exif block gives an orientation of 2
    to 8, it is written back as an Exif block of that one tag, so that the
    photo prints turned as it was taken.
  - **Refused**: an image whose end never comes, a segment past the end,
    fill bytes in a scan, a segment that is neither one a decoder reads
    nor metadata, and an APP14 that names Adobe at another length, which a
    decoder may read and which this writer cannot say is safe to drop or
    to keep.

  Of a PNG (`png-metadata.ts`): its signature and the chunks that say how
  its pixels print -- `IHDR`, `PLTE`, `tRNS`, `gAMA`, `cHRM`, `sRGB`,
  `iCCP`, `sBIT`, `IDAT` and `IEND` -- each whole and in its order, the
  image data byte for byte; every other chunk is dropped whole, `eXIf`,
  `tEXt`, `zTXt`, `iTXt`, an XMP packet in one, `tIME` and a C2PA
  manifest among them.

  What either wrote is read again by `imageHeader`, and refused unless it
  reads at the image's size and turn (`writtenRefusal`).

  *Changed as built*, after the review, in four places. First, the record
  had `imageHeader` read the JPEG whole before it was written, and
  `imageHeader` holds a file to ending with an end marker, which a SEF
  trailer or an MP4 after the image does not: the first image's end is
  now found by a walk of its own, through the segments and every scan's
  data, and the file cut there before `imageHeader` reads it. Second, the
  record said `imageHeader` reads the result again, and nothing did: a
  photo with a stray end marker after its frame came back as 86 bytes of
  tables; the walk now refuses it, and the reread is there. Third, every
  APP14 was kept, where a decoder reads Adobe's alone. Fourth, a PNG
  passed as it was, since PDFKit copies nothing of one but its image
  data, its palette and its transparency; but 0068's Word writer packs a
  picture's bytes whole, so a PNG's `eXIf`, text and `tIME` reached the
  Word file. With PNGs written too, the writer is `withoutImageMetadata`,
  where the record named `withoutJpegMetadata`.
- It pins what it returns by `assetDigest`: the bytes as written. It
  copies them.

The field's value is `{ asset: 'form-image-<n>', digest }`, `n` the
field's place in the header dataset from 1. *Changed as built*: the
record named the asset by the field's id, but a field's id is a field key,
which may hold capitals and underscores, and an asset's id may hold
neither (report-spec's `isFieldKey` and `isIdentifier`). The read's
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

On the PDF, svg-to-pdfkit paints every stroke of more than one point as
one stroked path, and the dot of a stroke of one point as a filled circle
as wide as the stroke, a path of its own. *Changed as built*: the record's
**Verified by** said the mark is stroked and not filled. The SVG is, and
the dot is still the round cap's; the converter fills it, which
`pdf.test.ts` holds.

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

Some boxes the bridge draws no mark in: a side under 1, a side that with
its stroke reaches past `MAX_SVG_COORDINATE`, 993,377 units at the most,
or a longer side more than `MAX_SIGNATURE_RATIO` times the shorter. A
submission of such a version whose mark was drawn is refused as
`unsupported-field`, naming the version's hash. One signed by typing, or
not at all, reads: the typed name, which no box draws, is read, and the
mark is null. The review blocks on the mark of such a version and says
that a typed submission prints. `MAX_SIGNATURE_RATIO` is chosen so that
the generator's box for the mark fits the printable width at the height
of one line. *Changed as built*: the record held the side itself to
`MAX_SVG_COORDINATE`, but the `viewBox` is the side widened by the
stroke, and `cleanSvg` holds that to it. And it made the whole field
`unsupported-field`, where only the mark depends on the box. The first
build then made the mark's reading `unsupported-field` for the version;
but a refused reading refuses the read, so a report that bound both
members refused every submission of that version, a typed one too. After
the review, the box is judged where a mark was drawn.

**The mapping, still decided once (`kinds.ts`).**

- A file: an `image` by place in the header, or an `integer` count,
  `member: "count"`, anywhere.
- A signature: an `image` by `drawn` in the header, or a `string` by
  `typed` anywhere.
- The rest is unchanged.

**The generator (0045) lays them out, in the header.**

- **A signature.** Its label's line, which prints the typed name after
  the label, then the mark in an image box of the version's box's
  proportions, as wide as the line where that is no higher than
  `MAX_MARK_HEIGHT`, 60 pt, chosen, and that high otherwise. Where the
  version states no box the box is three to one, chosen. The mark is
  drawn `contain`, and hidden where the typed name holds one. *Changed as
  built*: the record put the typed name on a line of its own under the
  mark. The review's relabel (0048) finds a label in the run before the
  field it prints, so the label's line has to print a field of the
  signature; and a line of its own would print empty under every mark
  drawn.
- **A file field whose `accept` admits only what the bridge reads**:
  every entry a media type or an extension of `PHOTO_TYPES`, a PNG's or a
  JPEG's, in any case. Its count's line, then up to
  `MAX_GENERATED_PHOTOS` places, or the version's `maxItems` where that is
  fewer. They stand two to a row, each half the line less `PHOTO_GAP`,
  12 pt, chosen, and four by three, and each shows only where the count
  reaches it. *Changed as built*, after the review: the record admitted
  `image/*`, any image media type and any image's extension, and the
  bridge refuses every picture but a PNG and a JPEG, so a field of
  `image/*` was laid out as photos and a HEIC attached to it refused the
  report. A field of no `accept`, or an empty one, admits any file, and
  is left out as before.
- **The hundredth.** Every box is whole hundredths of a point, the unit a
  length is stored in, and stands a hundredth inside the line. The
  renderer works a portrait A4 page's line out from the paper and the
  margins as 481.8999…, where report-spec's `printableArea` says 481.9, and
  refuses a box of 481.9 as wider than its place. So the widest mark is
  481.89 pt and a photo's place 234.94 by 176.2. *Changed as built*: the
  record named no sizes; `generate-print.test.ts` found the renderer's
  refusal, and the two numbers' disagreement is the renderer's and
  report-spec's, left as it stands and said in the architecture's
  risks.
- **New note codes** say what it assumed:
  - `signature-drawn-or-typed`;
  - `photos-shown`, where a submission may hold more files than places,
    which then print as their count alone;
  - `files-excluded`, for a file field whose `accept` is absent, empty, or
    admits anything but a PNG and a JPEG, `image/*` among it, which is
    left out.
- **In a detail dataset**, a repeater's or the submissions', it writes
  neither, and lists both under `unsupported-excluded`. A column of typed
  names would print blank for every mark drawn, which reads as unsigned.
- `unsupported-excluded` also keeps what it held before: a ranking, and
  ticked boxes it cannot read.

**The review (0048) reads them as any field.**

- A photo or a mark is offered as any field is when it is moved by a
  declared rename, held at a path a named version reads, left out of a
  version, or removed with its readers. An image field has no other type,
  so "another type" is not offered for one, and no field is offered the
  type image either.
- **A relabel** relabels each of a signature's readings, the mark and the
  typed name, and each of a file field's, its count and its places, by
  the field's own label.
- A version retypes the field, and blocks, when it holds a file field
  where the report reads a signature, or a text where it reads either;
  and a number where it reads a count, or a file field where it reads a
  number.
- A version whose signature's box no mark is drawn in blocks the mark's
  reading as `unsupported-field`, its message naming the box and saying
  that a submission signed by typing prints.
- **A changed `box`.** formancy's diff reports it as `field.changed`,
  lossy, as it reports every property it has no rule for. That changes
  nothing the report reads. The review blocks only where a field no
  longer reads (0048), and it finds this one read as it was: each
  submission's mark is drawn in its own version's box.
- **A widened `accept`** reaches the review as `field.constraintTightened`,
  `accept` being a constraint of either direction. It is compatible for
  the same reason. A file it then admits that is not a PNG or a JPEG is
  refused at the read: the generator holds a new draft's `accept` to what
  the bridge reads, and nothing holds a later version's.

**Untrusted throughout**, as 0042 decided:

- own members only, and getters never run;
- an own `__proto__` refused;
- every list bounded before an item is read;
- a stroke nested past `MAX_DOCUMENT_DEPTH` refused;
- no message, path or note holds a file's name, its storage key, its
  content type or a point of a mark.

**The corpus reads what the proof needs.** `readPdfObjects`'s `PdfImage`
gains `filters` and `stream`, an image object's filters and its bytes as
the PDF holds them. And the expectation of a raster image drawn `contain`
gains `drawn`, the size its pixels scale to in its box, beside the box
the Word file's check holds a picture to. *Changed as built*: the record
named the first alone. The corpus expected every image to fill its box,
which a photo of other proportions than its place does not, as the
renderer draws it.

## Consequences

**What it buys.**
- **A form's photos and its signature print**, from the version that
  collected them, as every answer does. The mark is drawn from the points
  stored, in that version's box, whatever the form says today. That it is
  those points is proved on the PDF, stroke by stroke.
- **One drawing of a mark.** It is an SVG of the form 0030 decided. So the
  renderer, the PDF/A-2b and PDF/A-3b paths and the corpus's drawing
  checks take it as they take every SVG, and it prints as vectors at any
  size. 0068's Word writer, merged since, holds an SVG drawn `contain` as
  it holds any; nothing here writes a form's mark into a Word file, so
  that is not proved.
- **What prints is what the bridge returned**, pinned by its digest.
- **A photo's place and time reach neither the PDF nor the Word file.**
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
- **A photo's metadata is dropped, and a JPEG's colour profile with it.**
  - **The colour profile.** PDFKit names a JPEG's colour space itself
    (pdfkit.js's JPEG `ColorSpace`), so a profile in the file never chose
    the PDF's colours. A PNG keeps its `iCCP`, which says how its pixels
    print, as the review listed: the two kinds are not alike here.
  - **The digest.** The digest is not the uploaded file's. A host matches
    a printed photo to its store by field and submission, not by digest.
  - **Photos a person adds.** An image a person adds in a builder (0033)
    keeps its metadata, as it does today. Dropping it there would change
    the bytes a host keeps by digest, and is a decision of its own.
  - **A writer in report-spec.** report-spec gains a writer of JPEG and
    PNG bytes beside its readers.
  - **A photo that cannot be written whole is refused**: a JPEG whose end
    never comes, with a segment that is neither one a decoder reads nor
    metadata, or with an APP14 that names Adobe at another length, and
    what `imageHeader` refuses of the image cut at its end. A host
    converts it.
- **A turned phone photo is the PDF's alone.** A phone's JPEG held
  sideways carries an orientation of 6 or 8, which the writer keeps so
  that the PDF prints it upright. 0068's Word writer refuses a JPEG its
  Exif block turns or mirrors (report-render-docx's `assets.ts`), so a
  report that prints such a photo is written as a PDF and refused as a
  Word file, until the host turns the pixels itself. The Word writer is
  not changed here.
- **Memory.** The bridge holds a copy of each photo it returns, up to 20
  MiB each, for as many as the header's image fields read: at most
  `MAX_DATASET_FIELDS`. Nothing here bounds the total. The renderer's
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
  - every drawn mark of a version whose box the bridge draws no mark in;
    a name typed in it reads.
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
- **Time.** A photo of `MAX_ASSET_BYTES`, read by `readSubmission`
  through report-forms' and report-spec's builds, the median of seven
  runs, of which `withoutImageMetadata` took the second number:
  - a JPEG of 4,032 by 3,024 pixels turned by its Exif block: 229 ms,
    90 ms;
  - a PNG of 4,096 by 3,072 pixels, one chunk of image data: 353 ms,
    211 ms;
  - a JPEG of over five million empty segments of four bytes, the most
    segments the size holds: 517 ms, 375 ms;
  - a PNG of 1.7 million empty image-data chunks: 441 ms, 333 ms.

  Measured on 12 December 2026 under Node 24.21.0 on the Windows 11
  workstation the branch was built on, the process holding at most
  210 MiB at the end. The writer keeps no view of a segment: it walks the
  file once to sum what it keeps and again to copy it. Before, keeping a
  view of each, the writer took 1,391 ms of that JPEG, and the process
  2,205 MiB. A read of many photos takes that for each,
  synchronously.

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
time and memory are measured. One photo's are, under *Time* above; what
a read of many holds is a copy of each, and no bound on the total is
chosen yet.

**A PNG passed as it is**, as the record first decided, since PDFKit
copies nothing of one but its pixels, its palette and its transparency.
Rejected after the review: 0068's Word writer packs a picture's bytes
whole, so a PNG's `eXIf`, its text and its `tIME` would reach every Word
file of the report.

**A PNG's every chunk but its pixels' dropped**, `gAMA`, `cHRM`, `sRGB`,
`iCCP` and `sBIT` among them. Rejected: those say how the pixels print,
and a reader that honours them would print the photo otherwise.

**`image/*` laid out as photos.** Rejected after the review: the bridge
reads a PNG and a JPEG alone, so a HEIC or a WebP attached to such a
field refused the report. A form that names its types is laid out; one
that does not is listed, and a person binds it by hand.

**A box no mark is drawn in refused for its version**, as the first build
did. Rejected after the review: a refused reading refuses the read, so a
name typed under such a box refused the report it would have printed in.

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

# 0099 — A plain QR code refuses content that opens as an EPC QR code's or a Swiss QR Code's payload, read as the standards write it and as common line readers take it: where it is written, where the data resolves it, and where an engine is handed it

- **Status:** accepted when its pull request merges. Recommended on 20
  December 2026 by a session the owner asked to add two rules to the
  format, each on a branch and in a record of its own, and built the
  same day, so that the owner can object to it before it merges; its
  open questions are under *Left to the user*, each answered by the
  recommendation built. Revised the same day after an independent
  review: the header is read leniently, failing closed, where it was
  first read as the standards write it alone, and the engines'
  comparison is held to uqr's matrix; and again after the review was
  read once more: a line ended by U+001C to U+001E is skipped before the
  tag, the refusal says what a reader reads, and what it refuses that
  is no payment is said plainly. Numbered while 0098 was held by a
  branch not yet merged. It takes the alternative
  [0095](0095-a-change-a-person-describes-in-words-is-proposed-by-a-model-as-commands-each-held-in-order-and-reviewed-row-by-row-beside-the-pdf-it-would-print.md)
  left to a record of its own and changes nothing of 0095's reach; it
  extends
  [0020](0020-a-qr-code-is-drawn-from-its-own-matrix-and-refused-where-it-may-not-scan.md),
  whose QR code printed whatever its content said, and
  [0074](0074-a-qr-code-and-an-epc-qr-code-are-written-into-a-word-file-and-what-refuses-a-code-stands-below-both-engines.md),
  whose `qrSymbol` refuses one more thing in both engines
- **Date:** 2026-12-20
- **Deciders:** Daniel Bacher
- **Verified by:**
  - **The header.** `packages/report-spec/src/payment-header.test.ts`:
    `paymentHeader` finds `BCD` in every payload report-spec's own
    `epcPayload` writes, with a BIC and without, and `SPC` in a Swiss QR
    Code's head; each ended by every line end the readers below take --
    LF, CR and LF, CR, VT, FF, U+001C to U+001E, NEL, U+2028 and U+2029
    -- and the tag alone before it; after white space, a line, a line
    ended by one of Python's separators, a byte-order mark or a
    zero-width space, in lower and mixed case, and with a space, a tab, a
    no-break space or a zero-width space before the line's end, each read
    in capitals; it finds the word alone on a first line whatever
    follows, `SPC` before "Chart 4", "notes" or nothing, `ſpc` by case
    folding and `BCD` before a site's name, and takes the word written
    on one line with what follows or after a dash; it takes the tag with no line
    end after it, `BCD-2026-0042`, `SPC 0200`, a tag followed by a word,
    the letters inside a word or after one, a link and nothing; it takes
    the codes of other schemes, an SPD, a UPNQR, an HRVHUB30 and a
    payment link; and `paymentHeaderSaid` quotes the tag and nothing
    after it.
  - **The writers.** `packages/report-runtime/src/qr-bill.test.ts`: the
    payload `qrBillPart` writes opens with `SPC`, with a QR reference and
    without; `src/lower-epc-qr-code.test.ts`: the payload the runtime
    writes of the EPC's first example, version 001 with a BIC, and of a
    code of version 002 without one, opens with `BCD`.
  - **The validator.** `packages/report-spec/src/validate-qr-code.test.ts`:
    the EPC's first example and a Swiss QR Code's head refused as
    `payment-in-qr-code` at the code's `content`, with either of the
    standards' line endings; the tag after a space, after a byte-order
    mark in lower case and ended by a carriage return alone, with a
    space before its carriage return and line feed, and ended by U+2028,
    refused; the header split over two written runs, and written before
    a value, refused; a value first, a header a value would end and a tag
    beside a parameter taken; a reference that begins with the letters,
    `SPC 0200`, the tag alone, another scheme's code and a link taken;
    the sentence, which quotes nothing after the tag.
    `validate.test.ts`'s table of every code, whose type does not
    compile without a case for each, refuses it there and nowhere else.
  - **The runtime.** `packages/report-runtime/src/lower.test.ts`: a QR
    code whose field resolves to an EPC payload, and one whose parameter
    resolves to a Swiss QR Code's head with carriage returns, refused as
    `payment-in-qr-code` at the code's `content`, naming the component,
    in a final render and in a preview, the error holding none of the
    value; written runs whose header a value ends refused; a value that
    only begins with the letters encoded. `src/qr-symbol.test.ts`:
    `qrSymbol` refuses either payload as `unsupported`, naming the code
    and the tag and no account, before anything is encoded, and draws a
    reference that begins with the letters.
  - **Both engines.** `packages/report-corpus/src/fixtures/malformed.ts`'s
    `qr-code-epc-payload` and `qr-code-swiss-payload`, documents made by
    hand, which `packages/report-render-docx/src/against-pdf.test.ts`
    holds both engines to refusing in the same words, as it holds every
    QR code of `MALFORMED`. An EPC QR code without its caption is still
    the very drawing and picture a `qrCode` is: the renderer's
    `src/epc-qr-code.test.ts` holds its white square and each dark run
    to uqr's matrix of its payload at level M, and the Word writer's
    `src/codes.test.ts` holds its picture, byte for byte, to `codePng`
    of that matrix, uqr a devDependency of that suite alone.
  - **The builders.** `packages/report-builder-core/src/properties.test.ts`:
    a QR code's text typed as an EPC payload is refused on its field in
    the validator's sentence, the typed text kept there and the report
    unchanged.
  - **Each watched failing.** The header's, the validator's and the
    runtime's cases against the code before the rule, each failing; the
    header's and the validator's lenient cases against the strict
    reading first built, the tag exactly ended by LF or CR LF, the line
    ends', the blanks' and the validator's lenient case failing; the
    taken cases against a reading that asked for no line end, the tag's
    as an element, the validator's value-after-the-tag and its taken
    cases failing; the validator against one that joined every written
    run, the cases of a value first failing; both engines against
    `qrSymbol` without the rule, both documents of `MALFORMED` and the
    comparison of their words failing; the writers' against a QR-bill
    written with another tag, its case failing, and an EPC payload
    written with another, its test failing; the engines' comparison
    against an EPC symbol with one module flipped, both failing on the
    drawing and the picture; the header's blanks' case against a reading
    that skipped white space alone before the tag, a line ended by
    U+001C failing; and the builders' against the validator without the
    rule, the edit taken.

## Context

A QR code is a component whose content is runs -- literal text, a field,
a parameter, an expression -- and it prints what they say (0020). Until
this record report-spec refused no content for what it said, so a QR code
could print a payment: content that opens with `BCD` is an EPC QR code's
payload, which a banking app initiates a SEPA credit transfer from, and
content that opens with `SPC` a QR-bill's Swiss QR Code, which it pays a
bill from. Neither was held to the rules the report holds those two codes
to where it prints them as what they are: the EPC's, in the EPC QR code
(0025), and SIX's, in the QR-bill (0022) -- an IBAN's check digits, a
creditor reference's, the characters and the lengths each standard
allows, a currency, and the account an e-invoice shares with both (0044).
A person who pasted a payload from a bank's generator into a QR code, or a
host whose data held one, printed a payment that nothing had read.

[0095](0095-a-change-a-person-describes-in-words-is-proposed-by-a-model-as-commands-each-held-in-order-and-reviewed-row-by-row-beside-the-pdf-it-would-print.md)
met this from the other side. A model's proposed change may not change
whom a payment reaches, and no list of what a scanner pays from is
complete -- HCT, UPNQR, HRVHUB30, SPD, BezahlCode, EMVCo's merchant codes,
PIX and a bank's payment link pay from other tags or none, and line ends
a lenient scanner reads past -- so report-core's `reachChanges` holds
every QR code as one that pays, and a model may change none. 0095 left
the format's rule to a record of its own, and §11.2 of the architecture
said that no record had made one yet.

**What the standards write.** Read on 20 December 2026, in the versions
the repository's other records cite:

- **SIX's Swiss Implementation Guidelines for the QR-bill**, version 2.4
  of 24 February 2026, valid from 14 November 2026. The first element is
  the QR type, fixed as `SPC`, "Swiss Payments Code" (4.2.2); the
  elements are separated by "CR (carriage return) + LF (line feed)" or
  "LF (line feed)", one kind in a document, and "the carriage return
  after the final element is eliminated" (4.1.4); and a reader, the
  scanning solution and the mobile banking app among them, checks before
  it processes the values that "the content must match a valid value;
  this applies for QR type, the version, the coding type and the
  currency" (7.1).
- **The EPC's guidelines for the QR code a SEPA credit transfer is
  initiated from, EPC069-12**, version 3.1 of 19 March 2024. The first
  element is the service tag, `BCD`; the version is `001` or `002`, the
  character set one of eight, the identification `SCT` (2.1, 2.2); "the
  elements separator is either a line feed (LF) or a carriage return line
  feed (CRLF). The last populated element is not followed by any
  character or element separator" (2.2).

So each standard writes its code with the tag at the start, ended by a
line feed or by a carriage return and a line feed.

**What common line readers take.** Neither standard says how a reader
splits a payload into its elements, and a banking app is built on its
platform's line reader. As their documentation describes them, Java's
`BufferedReader.readLine` and Kotlin's `lines()` end a line at a line
feed, a carriage return, or both; Swift's `Character.isNewline` at VT,
FF, NEL, U+2028 and U+2029 besides, a carriage return and a line feed
one `Character`; and Python's `str.splitlines` at all of those and at
U+001C to U+001E. A reader that trims its lines takes white space around
the tag, one that skips lines of nothing takes it after one, whatever
ended it, one that compares without case takes it in lower case, and
the WHATWG `TextDecoder` drops a leading byte-order mark. No banking app was
tried, so which of these readings any app pays from is not known.

## Decision

**A QR code whose content opens as an EPC QR code's payload or a Swiss
QR Code is refused,** by one test, report-spec's `payment-header.ts`:
`paymentHeader(text)` is `BCD` or `SPC` where the text begins with that
tag, read leniently and failing closed -- after any white space, any
default-ignorable code point (a byte-order mark, a zero-width space, a
soft hyphen) and any line of nothing, U+001C to U+001E ending one too,
in any case, Unicode's case folding among it, so that `ſpc` is `SPC`,
and followed, after any more blanks, by a line end any of the readers
above takes -- and nothing for any other text, the tag returned in
capitals. So it refuses any text whose first line is the word alone, as
a lenient reader reads a line, whatever follows it. The tag with no line end after it,
a tag followed by a word (`SPC 0200`) and a reference that only begins
with the letters (`BCD-2026-0042`) are no first element and are taken.
`paymentHeaderSaid` is the sentence, which names the code a reader would
take it for and the rules it escapes, and quotes the tag and nothing
after it. Its code is `payment-in-qr-code`, new in report-spec's
`REPORT_ERROR_CODES` and the runtime's `RESOLVE_ERROR_CODES`:

> its content has BCD as its first line, as a banking app might read
> it, which an EPC QR code's payload has, and a banking app could pay a
> credit transfer from it held to none of the EPC's rules; an EPC QR code
> is the component that prints one held to them

and, of `SPC`, "which a QR-bill's Swiss QR Code has, and a banking app
could pay a bill from it held to none of SIX's rules; a report's QR-bill
is what prints one held to them".

It is held in three places, each by the same function:

- **Where it is written.** The validator joins the code's written runs
  before the first run that reads a value, which every render encodes
  first, and refuses them at the code's `content` where they open so. A
  value first leaves the opening to the data, and so does a header a
  value would end: `BCD` written before a field.
- **Where the data resolves it.** The runtime's `encodedText` refuses the
  text a QR code's content resolved to, in a final render and in a
  preview alike, at the code's `content`, naming the component and never
  the value.
- **Where an engine is handed it.** `qrSymbol`, which both engines ask
  for a QR code's symbol (0074), refuses such a text as `unsupported`,
  before it is encoded, so a document made by hand prints none through
  either; `MALFORMED` holds one of each, `qr-code-epc-payload` and
  `qr-code-swiss-payload`.

**The writers hold the header.** The runtime's tests hold the payload
`qrBillPart` writes to open with `SPC` and the EPC QR code's to open
with `BCD`, so a header that stopped finding either fails where the
payload is written; the writers keep their own literals, as SIX's and
the EPC's tables give them.

**Nothing else changes.** The EPC QR code and the QR-bill write and print
their payloads as before. `reachChanges` holds every QR code as one that
pays, since other schemes remain, and report-ai sends no QR code's
content in a change's request, as before; a model's step that wrote a
payload into a QR code, which reach refused already, is refused by the
validator too. report-core's facts, which every briefing reads and whose
digest the briefings are pinned beside, are not changed. The builders
change nothing: a QR code's content field shows the validator's sentence
as it shows any refusal at or around its path (`refusalMessage`).

## Consequences

**What it buys.** The two payment codes this format writes are printed
only by the components that hold them to their rules, however a lenient
reader might take them. A payment pasted into a QR code is refused on the
field it was pasted in, in a sentence that names the component that
prints one; one that a field, a parameter or an expression resolves to
is refused at the render, preview and final; and a document a host made
by hand is refused by both engines in the same words.

**What it costs.**

- **A report saved before may now be refused.** The format is still
  `"0"`, its draft: a report whose QR code's written content opens with
  either tag and a line break, as read here, was valid and printed, and
  is now refused at the code's content. A session does not open it, so
  it is repaired in its JSON -- the content changed, or the code
  replaced by an EPC QR code or a QR-bill -- and Report's server does
  not save it until then.
- **A render whose data holds one is refused, a preview too.** A host
  that printed payment codes through a plain QR code and a field of
  payloads it wrote itself gets `payment-in-qr-code` where it got a
  PDF, and uses the EPC QR code or the QR-bill, whose rules its payloads
  may then break. A preview refuses too, since its code pays as a final
  one's does.
- **It refuses any text whose first line is the word, payload or not.**
  A QR code whose first line is `BCD` or `SPC` alone -- in any case,
  with white space or what prints as nothing around it, written or read
  from data -- is refused whatever follows it: `SPC` heading a note on
  statistical process control, `Spc` over "notes", a site's or a
  branch's code `BCD` over its name, all refused as a payment would be.
  It is repaired by writing the word on one line with what follows it
  ("SPC chart 4"), or after something that prints ("- SPC"). The data a
  host puts into a QR code is held so too, at every render.
- **A document made by hand is refused by both engines.** A host that
  hands an engine a document of its own making, with a `qrCode` of either
  payload, gets `unsupported` where it got a page.
- **The Word writer's suite depends on uqr.** Its comparison of an EPC
  QR code's picture with a plain one's is held to uqr's matrix, since a
  plain QR code may not hold the payload: uqr 0.1.3, the runtime's, is a
  devDependency of report-render-docx, as it is of the renderer, and
  neither ships it.
- **It is no complete list of payments.** Other schemes pay from other
  tags or none, and no banking app was tried, so whether one pays from a
  tag read further than this -- after a character that prints, or ended
  by what none of those readers ends a line at -- is not known; a person
  who means to print a payment past the rules can write one of those.
  This refuses the two codes this format writes and holds to their
  rules, and nothing else. A model's change is held by 0095's reach,
  which still treats every QR code as a payment, and a person's own
  edit is held by this rule alone.
- **A reference that begins with the tag prints.** `BCD-2026-0042`,
  `SPC 0200`, and `SPC` with no line end after it are no payment and
  are taken.

## Alternatives considered

- **(a) Leave it as 0095 did.** A model may not change a QR code, and a
  person may: a payment pasted into a QR code, or read into one from
  data, printed held to nothing, and the person who learned it was the
  payer whose bank refused it or paid it elsewhere.
- **(b) Read the tag as the standards write it, strictly**: the tag
  exactly, at the very start, ended by a line feed or a carriage return
  and a line feed. It was built first. It refuses every payload a
  conformant writer writes, and any text whose first line is the tag
  exactly, a note headed `SPC` among them, but it passes `BCD\r…`,
  `BCD \n…`, a leading byte-order mark and a leading line, which the
  line readers above take, and the repository fails closed. Left to the
  user, below.
- **(c) Read further: the version, the character set, the
  identification.** Stricter, and narrower: it would take the EPC's
  character sets it did not list, and a later version of either code,
  whose header a reader checks as it checks this one's, while SIX asks a
  reader to refuse a version it does not know.
- **(d) Refuse every payment scheme there is.** No list is complete, a
  bank's payment link is an address like any other, and the format holds
  rules for two codes only; a refusal it could not explain by a rule of
  its own would be a guess.
- **(e) A diagnostic, a warning.** report-core's diagnostics do not stop
  a template from being saved or printed, the server is judged by
  report-spec, and the runtime would print the payment all the same.
  The repository fails closed.
- **(f) Turn the QR code into an EPC QR code, or the report's QR-bill.**
  A builder could read the payload's elements into the component's
  fields; a reading of payloads that differ by version and character
  set is a feature of its own, and nothing asked for it yet.
- **(g) Hold it where it is written alone.** A field, a parameter or an
  expression resolves to anything, so the runtime is where most
  payloads would come from.
- **(h) Hold it in `qrSymbol` alone.** Every render would be refused
  where the editor said nothing, and the person would learn it at the
  Preview.
- **(i) Reuse `invalid-epc-qr-code` and `invalid-qr-bill`.** They name the
  rules of a component a QR code is not, and a host that reads them
  would look for an EPC QR code's field or the payment part; a new rule
  gets a new code.
- **(j) Have the writers build their payloads from `PAYMENT_HEADERS`.**
  One literal fewer each, but the EPC's and SIX's writers would read
  their first element from a list kept for refusing it; the tests that
  hold each writer's payload to `paymentHeader` find the same
  disagreement.

## Left to the user

Four questions this record answers by a recommendation, built so; each
is the owner's to change before it merges.

1. **How the header is read.** Leniently, failing closed (recommended,
   built): after white space, default-ignorable code points and lines
   of nothing, in any case, and ended by any line end Java's, Kotlin's,
   Swift's or Python's line readers take, blanks before it. The
   standards write only the tag at the start ended by LF or CR LF, but
   no banking app was tried and the readers apps are built on take
   more. The cost is that a first line of the word alone, a payload or
   not, is refused in every spelling a lenient reader takes -- `Spc`
   over a note, ` bcd ` over a site's name -- where (b) refuses it
   written exactly. Or as the standards write it, (b): it refuses a
   first line of the tag exactly, ended by LF or CR LF, and passes what
   a lenient reader might pay from.
2. **Whether both engines refuse it again.** Yes (recommended, built):
   a document a host makes by hand never passes the validator or the
   runtime, and 0074 put what refuses a code below both engines, so a
   payment escapes neither. No: a hand-made document prints it, and the
   engines' tests could compare an EPC QR code with a plain one of its
   payload without uqr's matrix.
3. **Whether a preview refuses it.** Yes (recommended, built): a
   preview's code scans and pays as a final one's, as 0022 and 0025 say
   of a bill and an EPC QR code that break a rule. No: a preview would
   print what a final render refuses, as it prints a code of nothing.
4. **Its code.** `payment-in-qr-code`, a new one (recommended, built);
   or the code of the rules it escapes, (i).

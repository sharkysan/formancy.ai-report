# 0099 — A plain QR code refuses a payment's payload, known by the header each payment code's readers read: where it is written, where the data resolves it, and where an engine is handed it

- **Status:** accepted when its pull request merges. Recommended on 20
  December 2026 by a session the owner asked to add two rules to the
  format, each on a branch and in a record of its own, and built the
  same day, so that the owner can object to it before it merges; its
  open questions are under *Left to the user*, each answered by the
  recommendation built. Numbered while 0098 was held by a branch not yet
  merged. It takes the alternative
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
    `epcPayload` writes, with a BIC and without, and `SPC` in the head of
    SIX's example; each ended by a line feed and by a carriage return and
    a line feed, and the tag alone before its line's end; it takes the
    tag after white space, a byte-order mark or a line, in lower case,
    ended by a carriage return alone or by a space or a tab before the
    line's end, inside a word or after one, a link, the tag with no line
    after it and nothing; it takes the codes of other schemes, an SPD,
    a UPNQR, an HRVHUB30 and a payment link; and `paymentHeaderSaid`
    quotes the tag and nothing after it.
  - **The validator.** `packages/report-spec/src/validate-qr-code.test.ts`:
    the EPC's first example and the head of SIX's refused as
    `payment-in-qr-code` at the code's `content`, with either line
    ending; the header split over two written runs, and written before a
    value, refused; a value first, a header a value would end and a tag
    beside a parameter taken; a reference that begins with the letters,
    the tag after a space, in lower case or alone, another scheme's code
    and a link taken; the sentence, which quotes nothing after the tag.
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
    QR code of `MALFORMED`.
  - **The builders.** `packages/report-builder-core/src/properties.test.ts`:
    a QR code's text typed as an EPC payload is refused on its field in
    the validator's sentence, the typed text kept there and the report
    unchanged.
  - **Each watched failing.** The header's, the validator's and the
    runtime's cases against the code before the rule, each failing; the
    header's against a pattern that read past white space, a space
    before the line's end and case, two failing, and against one that
    took a line feed alone, two failing; the validator's against one
    that joined every written run, the cases of a value first failing;
    both engines against `qrSymbol` without the rule, both documents of
    `MALFORMED` and the comparison of their words failing; and the
    builders' against the validator without the rule, the edit taken.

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

**How each standard's readers know the code.** Read on 20 December 2026:

- **SIX's Swiss Implementation Guidelines for the QR-bill**, version 2.3
  of 20 November 2023. The first element is the QR type, fixed as `SPC`,
  "Swiss Payments Code" (4.2.2); the elements are separated by "CR + LF"
  or "LF", one kind in a document, and "the carriage return after the
  final element is eliminated" (4.1.4); and a reader, the scanning
  solution and the mobile banking app among them, checks before it
  processes the values that "the content must match a valid value; this
  applies for QRType, the version, the coding type and the currency"
  (7.1).
- **The EPC's guidelines for the QR code a SEPA credit transfer is
  initiated from, EPC069-12**, read in version 3.0 of 13 September 2022;
  the repository's other records cite version 3.1, which this session
  did not obtain. The first element is the service tag, `BCD`; the
  version is `001` or `002`, the character set one of eight, the
  identification `SCT` (2.1, 2.2); "the elements separator is either a
  line feed (LF) or a carriage return line feed (CRLF). The last
  populated element is not followed by any character or element
  separator" (2.2).

So each code is known by its first element, the tag exactly, ended by a
line feed or by a carriage return and a line feed. What follows -- a
version, a character set, an identification -- differs between the
versions each standard has had.

## Decision

**A QR code whose content opens as a payment's payload is refused,** by
one test, report-spec's `payment-header.ts`: `paymentHeader(text)` is
`BCD` or `SPC` where the text begins with that tag followed by a line feed
or by a carriage return and a line feed, and nothing for any other text;
`paymentHeaderSaid` is the sentence, which names the code a reader would
take it for and the rules it escapes, and quotes the tag and nothing
after it. Its code is `payment-in-qr-code`, new in report-spec's
`REPORT_ERROR_CODES` and the runtime's `RESOLVE_ERROR_CODES`:

> its content begins with BCD and a line break, as an EPC QR code's
> payload does, and a banking app would pay a credit transfer from it
> held to none of the EPC's rules; an EPC QR code is the component that
> prints one held to them

and, of `SPC`, "as a QR-bill's Swiss QR Code does, and a banking app would
pay a bill from it held to none of SIX's rules; a report's QR-bill is what
prints one held to them".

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
  either; `MALFORMED` holds one of each.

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
only by the components that hold them to their rules. A payment pasted
into a QR code is refused on the field it was pasted in, in a sentence
that names the component that prints one; one that a field, a parameter
or an expression resolves to is refused at the render, preview and final;
and a document a host made by hand is refused by both engines in the
same words.

**What it costs.**

- **A report saved before may now be refused.** The format is still
  `"0"`, its draft: a report whose QR code's written content opens with
  either tag and a line break was valid and printed, and is now refused
  at the code's content. A session does not open it, and Report's server
  does not save it, until the content is changed or the code replaced by
  an EPC QR code or a QR-bill.
- **A render whose data holds one is refused, a preview too.** A host
  that printed payment codes through a plain QR code and a field of
  payloads it wrote itself gets `payment-in-qr-code` where it got a
  PDF, and uses the EPC QR code or the QR-bill, whose rules its payloads
  may then break. A preview refuses too, since its code pays as a final
  one's does.
- **A document made by hand is refused by both engines.** A host that
  hands an engine a document of its own making, with a `qrCode` of either
  payload, gets `unsupported` where it got a page.
- **Two engine tests lost a comparison.** The renderer's and the Word
  writer's tests held an EPC QR code without its caption to be the very
  drawing a plain QR code of its payload is; a plain QR code may not hold
  it now, so each holds it to a plain QR code of the same version -- the
  example with its tag in lower case, which no banking app pays -- by its
  square, its quiet zone and its module, its dark modules no longer
  compared.
- **It is no complete list of payments.** Other schemes pay from other
  tags or none, a reader may read past what neither standard writes, and
  a person who means to print a payment past the rules can write one of
  those: this refuses the two codes this format writes and holds to their
  rules, written as their standards write them, and nothing else. A
  model's change is held by 0095's reach, which still treats every QR
  code as a payment, and a person's own edit is held by this rule alone.
- **A reference that begins with the tag prints.** `BCD-2026-0042`, and
  `SPC` with no line after it, are no payment and are taken.

## Alternatives considered

- **(a) Leave it as 0095 did.** A model may not change a QR code, and a
  person may: a payment pasted into a QR code, or read into one from
  data, printed held to nothing, and the person who learned it was the
  payer whose bank refused it or paid it elsewhere.
- **(b) Read the tag leniently**, as a scanner might: after white space
  or a byte-order mark, in any case, ended by any line terminator a
  reader might split on -- a carriage return alone, a line tabulation, a
  form feed, NEL, U+2028, U+2029 -- or by white space. It would refuse
  texts neither standard writes and that no generator a bank or SIX
  offers produces, and still not be complete: a person crafting a
  payment past the rules has the other schemes. Left to the user, below.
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

## Left to the user

Four questions this record answers by a recommendation, built so; each
is the owner's to change before it merges.

1. **How the header is read.** As each standard's readers read it: the
   tag exactly, at the start, ended by a line feed or a carriage return
   and a line feed (recommended, built); or leniently, (b), refusing too
   the tag after white space or a byte-order mark, in any case, and
   ended by any line terminator a reader might split on. The first
   refuses every payload a conformant writer writes and nothing either
   standard does not; the second refuses a little more that a lenient
   reader might pay, at a cost near none, and is still not complete.
2. **Whether both engines refuse it again.** Yes (recommended, built):
   a document a host makes by hand never passes the validator or the
   runtime, and 0074 put what refuses a code below both engines, so a
   payment escapes neither. No: two engine tests keep their comparison
   with a plain QR code of the very payload, and a hand-made document
   prints it.
3. **Whether a preview refuses it.** Yes (recommended, built): a
   preview's code scans and pays as a final one's, as 0022 and 0025 say
   of a bill and an EPC QR code that break a rule. No: a preview would
   print what a final render refuses, as it prints a code of nothing.
4. **Its code.** `payment-in-qr-code`, a new one (recommended, built);
   or the code of the rules it escapes, (i).

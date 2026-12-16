# 0096 — A payment code's text that reads data is held where it is written to the length its literal runs already hold, and a QR-bill's text drops only the two blanks SIX allows around it

- **Status:** accepted when its pull request merges. Recommended on 16
  December 2026 by the session the owner asked to "do the next
  features", which took this gap from the re-review of 29 November 2026,
  still open on `main`, and built it the same day, so that the owner can
  object to it before it merges. It extends
  [0022](0022-a-report-carries-one-swiss-qr-bill-at-the-foot-of-its-last-page.md),
  whose validator left every text that reads data to the render and
  whose blanks were the engine's, and
  [0025](0025-a-report-prints-an-epc-qr-code-held-to-the-epc-rules-beside-the-qr-bill.md),
  whose free texts it holds the same way
- **Date:** 2026-12-16
- **Deciders:** Daniel Bacher
- **Verified by:**
  - **The rules.** `packages/report-spec/src/qr-bill.test.ts`: a space
    and a no-break space dropped around a text, and its length counted
    without them; a tab, a line feed, a line tabulation, a form feed, a
    carriage return, U+1680, U+2000, U+200A, U+2028, U+2029, U+202F,
    U+205F, U+3000 and U+FEFF at either edge refused, each named by its
    position; `checkQrBillTextAtLeast` refusing literal runs past their
    field's length, counted without the blanks around them, and holding
    their length alone, billing information without its `//` and a
    country of one letter taken; each text it is shown measured as
    `checkQrBillText` measures it, taken by both or refused by both with
    the same count; and the message and the billing information held
    together on their literal runs, in a sentence of their own.
    `epc-payload.test.ts`: `checkEpcTextAtLeast` for the name, the text
    and the information, at each length and one past it, in characters,
    and literal runs of blanks past it holding nothing.
  - **The validator.** `validate-payment-part.test.ts`: a message of a
    literal run and the customer's name taken at 140 characters and
    refused at 141, in SIX's words and the count, never the text; its
    literal runs counted without the blanks around the whole, wherever
    the runs stand; the creditor's name, the debtor's town and billing
    information that read data refused past their lengths, and billing
    information without its `//` taken; a message that reads data
    refused with the fixture's billing information of 50 characters past
    the 140 they share, and either may be the one that reads data; and
    the message's French word refused at its translation's entry past
    the same bound. `validate-epc-qr-code.test.ts`: a text, a name and
    information that read data refused past their lengths, and a text
    whose literal runs are blanks taken.
  - **One rule, before the data and after.**
    `packages/report-runtime/src/lower-payment-part.test.ts`: eight
    texts of literal runs and a value -- a message at 140 characters and
    one past it, its value inside it, wrapped in blanks, beside billing
    information within and past what the two share, and a debtor's name
    at and past its length -- each refused by the validator on exactly
    the paths on which the runtime refuses the text those runs print
    with every value empty, read whole from data, where the validator
    cannot see into it; a message at 140 that its value takes past it
    refused by the render alone; and a town read from data with a line
    ending, a tab or a byte-order mark around it refused by its
    position, and one with a space and a no-break space around it
    printed without them. `lower-epc-qr-code.test.ts`: the same of six
    free texts, among them a text whose literal runs are blanks, which
    the runtime leaves unused.
  - **In the builders.** `packages/report-builder-core/src/payment-part.test.ts`:
    a bill whose message is a literal run and the customer's name, the
    run typed to 141 characters refused on its own field in the
    validator's sentence, the bill unchanged, and 140 taken. The field
    says it by the path every payment part's refusal takes,
    `refusalMessage`, which picks the error at the message for a field
    inside it; no word, control or rule of the builders was added.
  - **Seen failing, on 16 December 2026**, on Windows 11 and Node
    24.21.0: against `main`'s report-spec, nine of the report-spec cases
    above, the runtime's two comparisons and its case of white space
    around a value, and the builder's edit, taken whole; the render's
    own refusal of a value passed there as it passes here. And against
    four faults put into the rule one at a time, each failing the
    report-spec cases that name it and one of the runtime's cases: the
    literal runs counted with the blanks around them; the blanks
    `trim()`'s again; the EPC's literal runs of blanks held to the
    length; and the message and the billing information held together
    only where both are literal.
  - **The format's worst message.** `packages/report-mcp/src/translation.test.ts`
    proves every missing_words answer fits a client's stdio line on
    the worst payment part the format admits, which was literal runs of
    `MAX_TEXT_LENGTH` beside an expression; it is now literal runs that
    hold the 140 between blanks, and expressions between them, each a
    word, the line still within the proof's.

## Context

A payment code's text is runs: literal text, a field, a parameter, an
expression. The validator applies the code's rules to a text whose every
run is literal, where it is written, and the runtime applies the same
functions to every text once the data has resolved it (0022, 0025,
`validate-payment-text.ts`). A text with one run that reads data was
left to the render whole: `literal()` gives nothing as soon as one run
is not literal text, and the validator said nothing of it.

**What the re-review of 29 November 2026 found**, still open on `main`
on 16 December 2026:

- A QR-bill's message that reads any value escaped the rule that the
  message and the billing information hold at most 140 characters
  together (IG Table 8, AddInf: "Unstructured message and billing
  information may contain a common total of up to 140 characters";
  Ustrd and StrdBkgInf: "Maximum 140 characters permitted"). So a
  report could be saved whose literal runs alone were longer than SIX
  allows, and no render of it could ever print. The same held for every
  text of the bill whose rule is a length -- each part of an address,
  the message, the billing information -- and for the EPC QR code's
  free texts: the name at most 70 characters, the text 140 and the
  information 70 (EPC069-12 2.2).
- A literal text was measured after `text.trim()`, so the blanks around
  it were bounded only by `MAX_TEXT_LENGTH`, and `trim()` also drops
  U+000B, U+FEFF and U+3000.

**What the runtime encodes and prints.** `lower-payment-part.ts` holds
each text the data resolved to report-spec's `checkQrBillText`, the very
function the validator applies to a literal, and hands the value it
returns to `qrBillPart`, which writes it into the code and the slip. So
the code and the slip hold the text without the blanks around it, and
the validator and the runtime drop the same characters on one engine.
They need not on two: `trim()` drops what ECMAScript calls white space
and line terminators, every code point of the general category Zs of
the Unicode version the engine implements among them, and the editor's
engine, a person's browser, and the render's, a server's Node, are not
the same program.

**What SIX says.** The Swiss Implementation Guidelines for the QR-bill,
read in version 2.3 of 20 November 2023, which `qr-bill.ts` cites, and
version 2.4 of 24 February 2026, which the runtime's tests cite, the
same in substance: "The field lengths specified represent the maximum
lengths for the individual elements. It is not permitted to fill in the
elements with blanks up to the maximum length" (4.1.3, "Line lengths"
in 2.4); the characters allowed are Basic Latin from U+0020, Latin-1
Supplement from U+00A0, Latin Extended-A, Ș ș Ț ț and the euro sign
(4.1.1); and a blank in its words is a space: "A blank (space) should
be used as the thousands separator" (3.5.3). SIX speaks of the element
the code holds, not of what a sender types, and says nothing of
trimming. Of the characters it allows, a space and a no-break space
print as nothing; every other character `trim()` drops is one it does
not allow.

**The EPC's.** An EPC QR code's text is not trimmed (0025,
`checkEpcText`: "the EPC asks for nothing of the kind"), and its length
is counted in characters. An optional text that prints blank is its
element unused (`epcBlank`), a nullable field's way of saying "none".

**An e-invoice's.** Its texts are read by the same reader, and EN
16931's rules that report-spec holds give a free text no length, so
there is nothing of this kind to hold there.

## Decision

**A text that reads data is held where it is written to what its literal
runs already hold.** `validate-payment-text.ts`'s `literalAlone` is the
text a text's runs print with every run that reads a value printing
nothing; `readPaymentText` hands it to the code's rule for what such a
text holds at least, where the code has one, and refuses on the field
what it refuses. A value only adds characters to it, so past the
field's length on those alone no data can make a code of the text:

- **A QR-bill's text**, by `qr-bill.ts`'s `checkQrBillTextAtLeast`, for
  every text whose rule is a length: measured as `checkQrBillText`
  measures a whole text, without the blanks around it, since a
  character put anywhere never makes a text shorter once they are
  dropped; and the message and the billing information held to their
  140 characters together on what each holds so, refused on the message
  in a sentence that says it is their literal runs alone.
- **An EPC QR code's free texts**, the name, the text and the
  information, by `epc-payload.ts`'s `checkEpcTextAtLeast`, counted in
  characters as `checkEpcText` counts the whole; literal runs that are
  blank hold nothing at least, since a value that leaves them blank
  leaves an optional text's element unused.

Its length is all that is held: a value may yet begin billing
information with its `//` or make a country's two letters, and the
account, the reference and the BIC are shapes a value completes, so
they have no such rule. The whole text is still the render's to check.

**A QR-bill's blanks are a space and a no-break space.** `qr-bill.ts`'s
`blank` names them, and `checkQrBillText` drops them around a text and
nothing else; any other white space at either edge -- a tab, a line
ending, U+3000, U+FEFF -- is a character SIX does not allow, refused by
its position as any other, in a literal where it is written and in a
value at the render, by the one function both call.

**The blanks around a text are not bounded beyond any run's own**,
`MAX_TEXT_LENGTH`. They are not in the code, and SIX's lengths are the
code's.

## Consequences

**What it buys.** A template whose text can never print is refused when
it is saved, on the field that breaks the rule, in the rule's words and
its count, where before every render of it was refused and the editor
said nothing. The editor's refusal is the runtime's own measure: the
same text, written as literal runs beside a value that prints nothing
or read whole from data, is taken or refused alike, so the two cannot
part without a test failing. Which characters a QR-bill drops no longer
depends on the engine that ran the rule, and none SIX does not allow is
dropped unseen.

**What it costs.**

- **A value with other white space around it is refused.** A QR-bill's
  text read from data that ends in a line ending or a tab, or begins
  with a byte-order mark, printed before, the character dropped; it is
  refused at the render now, naming its position, in a preview as in a
  final render, since a bill SIX refuses is refused in either. A host
  whose system leaves such characters on its values cleans them before
  it hands them over.
- **A floor, not the length.** The validator holds what the literal
  runs write; what the data adds is the render's to refuse, so a bill
  the editor takes may still be refused by its data, as before.
- **Only the length.** A literal run of a text that reads data may hold
  a character SIX does not allow, a Greek letter that a paragraph
  prints, and is refused only at the render, as before; so are billing
  information that does not begin with `//` and an account or a
  reference that reads data.
- **A report saved before may now be refused.** A report whose text's
  literal runs already pass the length, which no release could print,
  was valid to the validator and is not now: Report's server refuses
  to save it, and a session refuses to open it, until the words are
  shortened.
- **Blanks the code never holds are kept.** A literal text may carry up
  to `MAX_TEXT_LENGTH` characters of spaces around it that no code or
  slip prints, and the builder's field shows them.

## Alternatives considered

- **(a) Leave a text that reads data to the render.** What 0022 and 0025
  did. A template no data could print could be saved and shared, and
  the first person to learn it was the one who rendered it.
- **(b) Count the blanks around a text into its length.** The text as
  written, held to 140. In the runtime too, it would refuse a value a
  system pads with spaces that SIX's code never holds; in the validator
  alone, the two would disagree, refusing a literal of 140 characters
  and a space that prints.
- **(c) Refuse blanks around a literal text.** A person typing a message
  in a builder's field types a space before the next word; every such
  space would be refused as it is typed, and the validator would be
  stricter than the runtime, which takes the same text from data.
- **(d) Keep `trim()`.** The engine's white space, which follows the
  Unicode version it implements, so the editor and the render could
  drop different characters, and it drops characters SIX does not allow
  from what a person wrote, unseen.
- **(e) Hold every rule to the literal runs.** A value may complete a
  syntax: billing information's `//`, a country's two letters, an
  IBAN's digits. Their characters could be held -- a QR-bill's blanks
  are now characters SIX allows, so a literal character it does not
  allow always reaches the code -- but nothing found asked for it, and
  it is left for a change of its own.
- **(f) Bound what the data adds**, by a length declared for each
  field. A report's dataset declares no length for a field, and the
  data a host hands over is held to the contract it has.

# 0096 — A payment code's text that reads data is held where it is written to the length its literal runs already hold, and a QR-bill's text drops a space, a no-break space, a tab and a line's ending around it, by one list in every engine

- **Status:** accepted when its pull request merges. Recommended on 16
  December 2026 by the session the owner asked to "do the next
  features", which took this gap from the re-review of 29 November 2026,
  still open on `main`, and built it the same day, so that the owner can
  object to it before it merges; its one open question, which characters
  a QR-bill's text drops around it, the owner decided on 17 December
  2026, under *Decided*. It extends
  [0022](0022-a-report-carries-one-swiss-qr-bill-at-the-foot-of-its-last-page.md),
  whose validator left every text that reads data to the render and
  whose blanks were the engine's, and
  [0025](0025-a-report-prints-an-epc-qr-code-held-to-the-epc-rules-beside-the-qr-bill.md),
  whose free texts it holds the same way
- **Date:** 2026-12-16
- **Deciders:** Daniel Bacher
- **Verified by:**
  - **The rules.** `packages/report-spec/src/qr-bill.test.ts`: a space,
    a no-break space, a tab, a carriage return and a line feed dropped
    around a text, and its length counted without them; a tab or a
    line's ending inside a text refused by its position; a line
    tabulation, a form feed, U+0085, U+1680, U+2000, U+200A, U+2028,
    U+2029, U+202F, U+205F, U+3000 and U+FEFF at either edge refused,
    each named by its position; of every UTF-16 unit standing before a
    text, and of every one standing after it, those five dropped and no
    other; `checkQrBillTextAtLeast` refusing literal runs past their
    field's length, counted without the
    blanks around them, and holding their length alone, billing
    information without its `//` and a country of one letter taken; each
    text it is shown measured as `checkQrBillText` measures it, taken by
    both or refused by both with the same count; and the message and the
    billing information held together on their literal runs, in a
    sentence of their own. `epc-payload.test.ts`: `checkEpcTextAtLeast`
    for the name, the text and the information, at each length and one
    past it, in characters, and literal runs of blanks past it holding
    nothing in the text and the information and counted in the name.
  - **The validator.** `validate-payment-part.test.ts`: a literal message
    begun with a tab and ended by a line's ending, and a street begun
    with a tab, taken; each white space `trim()` dropped but the five --
    U+FEFF, U+3000, a line tabulation, a form feed, U+2028, U+2029,
    U+202F, U+205F, U+1680, U+2000 and U+200A -- refused at either end of
    a street, and a line's ending inside it; a message of a literal run
    and the customer's name taken at 140 characters and refused at 141, in SIX's words and the count,
    never the text; its literal runs counted without the blanks around
    the whole, wherever the runs stand; the creditor's name, the debtor's
    town and billing information that read data refused past their
    lengths, and billing information without its `//` taken, whether its
    value comes first and may yet give it or its literal runs come first
    and no value can; a message whose literal runs hold a character SIX
    does not allow taken, the render's to refuse; a message
    that reads data refused with the fixture's billing information of 50
    characters past the 140 they share, and either may be the one that
    reads data; and the message's French word refused at its
    translation's entry past the same bound.
    `validate-epc-qr-code.test.ts`: a text, a name and information that
    read data refused past their lengths, a name of blanks past its
    length refused, and a text whose literal runs are blanks taken.
  - **One rule, before the data and after.**
    `packages/report-runtime/src/lower-payment-part.test.ts`: ten texts
    of literal runs and a value -- a message at 140 characters and one
    past it, its value inside it, wrapped in blanks, begun with a tab,
    ended by a line break, beside billing information within and past
    what the two share, and a debtor's name at and past its length --
    each refused by the validator on exactly the paths on which the
    runtime refuses the text those runs print with every value empty,
    read whole from data, where the validator cannot see into it; a
    message at 140 that its value takes past it refused by the render
    alone; a town read from data ended by a line's ending, begun with a
    tab or wrapped in spaces and no-break spaces printed without them,
    and one with a byte-order mark or U+3000 around it, or a line's
    ending inside it, refused by its position; and a message read from
    data ended by a line's ending written into the code as SIX's
    example 2 holds it and printed as its text.
    `lower-epc-qr-code.test.ts`: the same of seven free texts, among
    them a text whose literal runs are blanks, which the runtime leaves
    unused, and a name of blanks past its length, which the validator
    refuses by its count and the runtime as empty.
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
    only where both are literal. **On 17 December 2026**, the same
    machine: against the space and the no-break space alone, five
    report-spec cases -- the list held whole seeing two of its five, a
    tab and a line's ending taken by the validator, refused -- and the
    runtime's case of white space and its comparison; against `trim()`'s
    set, three, the list held whole seeing 25 units dropped by that
    engine, and the byte-order mark and U+3000 taken. Later that day,
    against the floor holding the name's blank runs to nothing, as it
    first did, the two EPC cases of report-spec and the runtime's
    comparison; and against `held()` without its loop from a text's
    end, the list held whole from after it, which saw nothing dropped
    there.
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

**What a value carries.** A form's text field of several lines ends its
answer with a line's ending as often as not, and a spreadsheet's cell
keeps a tab or a line's ending a person typed or pasted at its ends.
`trim()` dropped them, so such a value printed; it prints the same text
without them.

**The EPC's.** An EPC QR code's text is not trimmed (0025,
`checkEpcText`: "the EPC asks for nothing of the kind"), and its length
is counted in characters. Its elements are separated by line feeds, and
"the last populated element is not followed by any character or element
separator" (EPC069-12 2.2), so a tab or a line's ending anywhere in a
text, its ends among them, is refused as a control character that would
end its element early, as it was before this record. An optional text
that prints blank is its element unused (`epcBlank`), a nullable
field's way of saying "none".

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
  dropped, whichever characters the blanks are; and the message and the
  billing information held to their 140 characters together on what
  each holds so, refused on the message in a sentence that says it is
  their literal runs alone.
- **An EPC QR code's free texts**, the name, the text and the
  information, by `epc-payload.ts`'s `checkEpcTextAtLeast`, counted in
  characters as `checkEpcText` counts the whole; an optional text's
  literal runs that are blank hold nothing at least, since a value that
  leaves them blank leaves its element unused, and the name's are
  counted, blanks and all, since a name the data leaves blank is
  refused as empty and one it fills holds every one of them.

Its length is all that is held: a value may yet begin billing
information with its `//` or make a country's two letters, and the
account, the reference and the BIC are shapes a value completes, so
they have no such rule. The whole text is still the render's to check.

**A QR-bill's text drops five characters around it, by one list.**
`qr-bill.ts`'s `blank` names them, the same in every engine: a space and
a no-break space, the two characters SIX allows that print as nothing,
and a tab, a carriage return and a line feed, which a form's field and a
spreadsheet's cell leave at a value's ends and which print as nothing
there. `checkQrBillText` drops them around a text and nothing else, in
a literal where it is written and in a value at the render, by the one
function both call. Any other white space at either edge -- a line
tabulation, a form feed, U+FEFF, U+3000, U+2028 -- is a character SIX
does not allow, refused by its position as any other; and a tab or a
line's ending inside a text is refused by its position, as before.

**The EPC's texts are not trimmed.** Its standard says nothing of
trimming and makes a line's ending its separator, so the QR-bill's list
is not the EPC's: a text's ends are held as the rest of it, and
`epcBlank` answers only whether a text prints nothing a payer reads.

**The blanks around a text are not bounded beyond any run's own**,
`MAX_TEXT_LENGTH`. They are not in the code, and SIX's lengths are the
code's.

## Consequences

**What it buys.** A template whose text's literal runs alone already
pass its length is refused when it is saved, on the field that breaks
the rule, in the rule's words and its count, where before every render
of it was refused and the editor said nothing. The editor's refusal is
the runtime's own measure: the same text, written as literal runs beside
a value that prints nothing or read whole from data, is taken or refused
alike, so the two cannot part without a test failing. Which characters a
QR-bill drops no longer depends on the engine that ran the rule; a value
a form or a spreadsheet ends with a tab or a line's ending prints as it
did, and no other character SIX does not allow is dropped unseen.

**What it costs.**

- **A value with other white space around it is refused.** A QR-bill's
  text read from data that begins or ends with a byte-order mark, an
  ideographic space, a line tabulation, a form feed or another white
  space `trim()` dropped, but for the five, printed before, the
  character dropped; it is refused at the render now, naming its
  position, in a preview as in a final render, since a bill SIX refuses
  is refused in either. A host whose system leaves such characters on
  its values cleans them before it hands them over.
- **A template with other white space around a written text is
  refused.** Before this record the validator trimmed a literal text of
  the bill as the runtime trimmed a value, so a template whose written
  text began or ended with U+FEFF, U+3000, a line tabulation, a form
  feed, U+2028, U+2029, U+202F, U+205F, U+1680 or U+2000 to U+200A was
  valid. It is refused now, on its field, by the character's position:
  a session does not open it, and Report's server does not save it,
  until the character is taken out.
- **A form's line's ending is still refused in an EPC QR code.** A value
  of an EPC QR code's text that ends with a line's ending or a tab is
  refused at the render, as it was before this record: the EPC trims
  nothing, and a line's ending is its separator.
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
  to `MAX_TEXT_LENGTH` characters of the five around it that no code or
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
- **(e) Drop SIX's two blanks alone, a space and a no-break space.** What
  this record first built, on 16 December 2026: the one list SIX's words
  name, every other character around a text refused. It cost a form's
  text field of several lines, whose answer ends with a line's ending,
  and a spreadsheet's cell ended by a tab: such a value printed under
  `trim()`, and was refused at the render, though the slip prints the
  same text without it. The owner chose the five on 17 December 2026.
- **(f) Hold every rule to the literal runs.** A value may complete a
  syntax: billing information's `//`, a country's two letters, an
  IBAN's digits. Their characters could be held -- a character SIX does
  not allow in the literal runs reaches the code, but for a tab or a
  line's ending at their ends, which a value may leave at the text's --
  but nothing found asked for it, and it is left for a change of its
  own.
- **(g) Bound what the data adds**, by a length declared for each
  field. A report's dataset declares no length for a field, and the
  data a host hands over is held to the contract it has.

## Decided

One question this record left open, put to the owner with a
recommendation. He answered on 17 December 2026 through the question
dialog.

1. **Which characters a QR-bill's text drops around it.** The question
   as he saw it: SIX allows no tab, line break or byte-order mark in a
   QR-bill's text; the runtime dropped such characters at a data
   value's ends by `trim()`, which depends on the engine; this record's
   first build made only a space and a no-break space droppable, so a
   form's text field of several lines ending in a line break would be
   refused at render where it printed before, though the printed text
   is the same. Decided: «Drop fixed list (Recommended)» -- "At a
   value's ends, drop space, no-break space, tab, CR and LF by one fixed
   rule, the same in browser and Node, and refuse anything else (BOM,
   U+3000 …). Old reports keep printing; the engine dependence is gone."
   Not (d), the engine's set, and not (e), SIX's two blanks alone. The
   EPC QR code keeps its rule, which trims nothing: the two standards do
   not agree there. "Old reports keep printing" holds for a tab and a
   line's ending, which a value or a template's written text may carry
   at its ends; it does not hold for the other characters `trim()`
   dropped, which the validator now refuses in a template's written
   text as the render refuses them in a value, under the same answer's
   "refuse anything else".

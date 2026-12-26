# 0042 — A report reads a formancy form's submissions against the exact version that collected them, as the host hands them over: a package of its own, `@formancy/report-forms`, fetching nothing; the version validated by the pinned `@formancy/spec` and named by the hash computed of it; every answer under a data path of that version; formancy's kinds mapped once to the report's types, a number by its digits or refused; labels from that version in the report's locale; the binding inside the report; host-captured; a fetching client, a trusted hash, a binding beside the report, rounding and today's labels lost

- **Status:** accepted; numbered while 0039 and 0040 were other branches'; extends [0004](0004-three-version-lines-each-refused-when-unknown.md), whose form line is read now, [0007](0007-a-report-definition-is-its-own-versioned-document.md), whose dataset contract carries the binding, [0010](0010-the-runtime-resolves-a-report-into-a-renderer-neutral-document.md) and [0041](0041-a-renders-manifest-names-where-its-data-came-from-by-identifiers-alone.md), whose form source the bridge fills; extended by [0045](0045-a-report-generated-from-a-formancy-form-is-a-deterministic-first-draft-and-what-it-left-out-is-listed.md), whose report generated from a form version writes this binding and reads a kind by this mapping, and by [0048](0048-a-form-version-that-removes-moves-or-retypes-a-field-a-report-reads-blocks-that-reports-submissions-of-it-until-reviewed-anything-else-prints.md), whose review writes an override per version on this binding and lifts this record's refusal, and by [0063](0063-a-reports-own-words-are-written-in-each-language-it-declares-and-a-render-names-the-one-it-prints-in.md), under which a choice's label is read in the locale a render names, held to the languages the report declares, and data whose labels were read in another locale than the render's is refused; and by [0070](0070-a-formancy-forms-signature-and-photos-print-as-image-fields-a-drawn-mark-as-the-drawing-of-its-strokes-and-each-photo-from-the-bytes-the-host-hands-over.md), which lifts this record's refusal of a file field and a signature: in the header a file is read as its photos by place, from the bytes the host hands over, and as its count, and a signature as the drawing of its strokes and as its typed name, and in a row as the count and the typed name alone
- **Date:** 2026-10-22
- **Deciders:** Daniel Bacher
- **Verified by:**
  - **The binding's shape.** `packages/report-spec/src/validate-form-binding.test.ts`,
    and a case for each of the three new codes in `validate.test.ts`: a
    header read from a submission and a detail from a repeater, a group's
    child, a member and `read: 'value'`, and the binding in the hash; one
    row per submission beside no header; each kind in its role; a dataset
    read whole and both datasets or neither; a path of field keys and
    dots, at most `MAX_FORM_PATH_KEYS`; a member of 1 to
    `MAX_FORM_MEMBER_LENGTH` characters, the bound held to the pinned
    formancy's validator; `read` on a string field alone, and `read:
    'label'`, the default spelled out, refused. Written before the code, on
    22 October 2026: 15 of the 126 tests of the two files failed, and all
    passed once it was; the spelled-out default and the longest path, added
    after review, each failed with its rule broken.
  - **The mapping and the reads.** `packages/report-forms/src/kinds.test.ts`,
    `read.test.ts`, `many.test.ts` and `untrusted.test.ts`, written before
    the package had code, each kind read as it maps and every other
    pairing refused naming the field and the version's hash; a version-1
    and a version-2 visit, each with its own version's labels; the hash
    computed and a differing one refused; an answer the version has no
    path for refused by its path and never its value; a field the version
    lacks, moved or retyped; forms at spec 1, 2, 3, 4, 5 and 6 and one Formancy
    Data generated at spec 3; a spec 7 form refused naming both versions;
    a time and a date and time read at the width their precision gives;
    a version whose pattern backtracks read, its pattern never run, and one
    that does not compile with the `u` flag refused;
    getters never run, an own `__proto__`, keys called `constructor`, the
    row bound, the depth bound and the error bound. `kinds.test.ts` also
    reads every formancy kind at every report type and holds what is read
    to the README's table, which restates the mapping. Every read a test
    makes that hands data over is held to the runtime's `checkData`, which
    refuses nothing of it but a null the report's contract does not allow
    (`test-support.ts`). Each rule was then
    broken on its own, 22 of them -- a hash trusted, no answer key
    checked, labels in the form's default locale, a field or a matrix row
    read through inheritance, rows unbounded, a getter run, no spec
    version of the bridge's own, a number handed over as a double, any
    kind read as any type, an integer read from fractional steps, no
    runtime reading of the value, one refusal for every version, an own
    `__proto__` copied, the depth unbounded, a member unchecked, an
    unknown option read, a sourced label taken as its value, an id
    unchecked, a null row dropped, a ranking read as text, a path naming
    any key -- and each failed at least one test. Two failed none at
    first, a matrix row read through inheritance and one refusal for
    every version; each gained its case and failed it. Each file was
    written back as it was read before its break. After review, 28 more
    were broken one at a time, among them a kind widened, the depth bound
    lowered to 12, a list's hole read, a field id assigned, answers read
    before the version's refusal, a page scoping its fields, a host's
    exception let through, a matrix's other rows unread, a long string
    parsed, an option list scanned per answer and the 15 digits lowered to
    14; each failed a test. One failed none at first, a refusal inside an
    answer named at the copy's own path, and failed once a hole in a list
    answer was among the cases.
  - **The number rule.** `packages/report-forms/src/numbers.test.ts`, by
    fast-check, its decimal properties at 20,000 runs each, the 15 written
    into the test rather than read from the module: every decimal of at
    most 15 significant digits from 10^-300 to below 10^15 comes back
    through a double as its digits; any other double is accepted exactly
    when it is a safe integer, or nearer zero than 2^53 and a 15-digit
    decimal is that double, held against `toPrecision` rather than the
    rule's own way, and what is accepted is the double. Watched failing
    with the bound at 17 digits (counterexample 2.2254951312028104e-308),
    with the smallest normal double's guard removed (counterexample
    5e-324), with the bound at 14 and at 10, and, after review, with a
    double past 2^53 read into a decimal field (counterexample
    10000000000000000).
  - **On the PDF (0003).** `packages/report-forms/src/pdf.test.ts`: a
    version-1 visit, read against version 1 and rendered, prints version
    1's "Hoch" on every finding of high severity and version 2's
    "Kritisch" nowhere, every finding a row in its place by the corpus's
    `verify`, and its manifest names version 1's hash. Watched failing
    with the visit read against version 2, and with the bridge dropping
    the last row.
  - **One rule for a submission's id.** `packages/report-runtime/src/data.test.ts`:
    the runtime's `isSubmissionId`, which the bridge reads, accepts
    exactly what a source accepts. Failed before it existed. The bridge's
    refusal says the rule in the runtime's own words,
    `SUBMISSION_ID_SYNTAX` (`read.test.ts`).
  - **The version's scopes are formancy's paths.** `packages/report-forms/src/version.test.ts`:
    the scopes a version is read by give exactly the paths
    `modelDataPaths` writes, for the corpus's forms and, by fast-check,
    500 models of groups, repeaters and pages. Watched failing with a page
    scoping its fields.
  - **Linear in what it is handed.** `packages/report-forms/src/linear.test.ts`:
    ticked boxes and a select of 40,000 options and a group of 10,000
    fields, answered in 40,000 or 20,000 rows, each read in under five
    seconds. Read per answer, as before review, they took 174, 13 and 16
    seconds, and failed; indexed once, each case took under half a second,
    on 22 October 2026 on the machine the measurement below names, at a
    third to a half of its load from other workflows.
  - **The fixture.** `packages/report-corpus/src/forms/site-visit.test.ts`:
    the site visit's report is one the runtime reads and an editor warns
    nothing of, and its two versions differ in one label alone.
  - **The install gate.** `scripts/install-fixture/forms.ts`, in the Node
    host: a form validated by the `@formancy/spec` the packed bridge
    brings, a submission read against it and rendered, its manifest naming
    the version's hash, a moved field and a wrong hash refused, and two
    submissions read by `readSubmissions`, one a row. Watched failing once,
    with one expected label changed, and passing once it was put back. The
    package README's example is its lines (`scripts/readme-example.test.mjs`,
    watched failing with one argument changed in the README). Release gate
    G1 counts `read.test.ts` among its evidence (`docs/release/gates.json`).

## Context

Plan items R11 and R12 ask for a report printed from a formancy form's
submission, against the exact form version that collected it, and a
report that refuses a submission whose version moved or retyped a field
it prints. 0041 gave the manifest somewhere to name a submission and its
version; nothing read one.

What formancy offers, read at 0.7.0, the release this repository pins:

- **A version is its document, and its identity its `schemaHash`.**
  formancy's server keeps each version's schema and hash beside its
  submissions. A submission is the answers formancy's engine stored:
  nested by group, a repeater's rows a list whose rows carry `_id`, an
  answer pruned when a rule hides its field, a list answer `[]` when
  empty.
- **Its API serves the current version.** `GET /f/:path` answers the
  current version's schema; `/versions` lists versions without schemas;
  `/submissions` lists every submission, unpaginated, with the version's
  number and no hash. There is no route for one submission or for an old
  version's schema, and no published client.
- **A number is a double.** The engine checks `typeof value === 'number'`
  and stores what the control gave it. A report prints exact digits, and
  the runtime refuses a decimal as a number (0010).
- **Labels are text of the version**, a string or a message of its
  catalogue, which `resolveText` and `resolvedLocale` read as their own
  (formancy.ai 0185, released in 0.7.0).
- **Untrusted.** A form and a submission are untrusted even from the
  host's own store, and 0004 decided that a form is read through
  upstream's validator at the pinned version, adding no reading of its
  own.

0.3.0's plan answered the questions this record turns on: one package,
`report-forms` (FB-Q1); submissions as JSON from the host, Report never
fetching (FB-Q2); the binding inside the report, on the dataset contract
(FB-Q4); a number a safe integer, else a decimal of at most 15
significant digits, else refused, never rounded (FB-Q7); a matrix and
ticked boxes in, a ranking refused, one repeater the detail table (FB-Q8,
Q9).

## Decision

**A package of its own.** `@formancy/report-forms` reads a report's data
from a formancy form's submissions. It depends on `report-spec`,
`report-runtime` and `@formancy/spec` at the exact release the rest of
the repository pins, the DOM's globals and no `@types/node`. It fetches
nothing: `readSubmission(report, { form, formHash?, submission: { id,
data } }, options)` reads a report of one submission, its answers in the
header and one repeater's rows in the detail; `readSubmissions(report, {
forms, submissions, complete }, options)` one row per submission, each
paired with its version by that version's hash.

**The binding is the report's** (report-spec, draft `'0'`). A dataset
says what it reads -- the header `{ kind: 'submission' }`, the detail `{
kind: 'repeater', repeater }` or `{ kind: 'submissions' }` -- and each of
its fields where: `form: { path, member?, read? }`, a data path in the
dataset's scope of field keys and dots, a matrix row's or an option's
value as its member, and `read: 'value'` where a choice prints its
stored value rather than its label; the label, the default, has no
spelling of its own, so one binding has one hash. A dataset is read
whole, and both or neither; a report of one row per submission has no
header and reads at least one submission. The binding names no form.

**The version is computed.** Each form is copied as data through its
descriptors, a `specVersion` the pinned validator does not know refused
naming both versions, validated by `validateSchema`, and named by
`schemaHash` of exactly that copy. A hash the host gives is compared with
it, never used for it.

**Checked before an answer is read, per render and per version.** The
report, the input's shape, each submission's id by the runtime's own
`isSubmissionId`, each version, and each field the report reads against
each version: a field at its path in its scope, of a kind its type reads,
with the member it names. A field the version lacks is `version-lacks-
field`; one held as another kind, or as no answer, `version-retypes-
field`; a ranking, a file, a signature and ticked boxes of a resolved
source `unsupported-field`. Each names the field and the version's hash.
A path is never guessed from a name, and a version that changed nothing
the report reads prints.

**Every answer under a data path of its version**, walked by the model
and never by the data's keys, each scope indexed once and holding exactly
the paths formancy's `modelDataPaths` writes: an answer the version has
no field for is `unknown-answer`, by its path, the key named where it is
a field key; so is a matrix's answer that holds a row the version has
none of, whichever row the report reads.

**The mapping, decided once (`kinds.ts`).** Text, a hidden value: a
string, or an integer or a decimal held to its one spelling, which is
how Formancy Data writes a decimal. A long text and a time of day: a
string. Rich text: its plain text, by formancy's `richTextToPlain`. A
number: by the number rule. A tick box: a boolean. A select and a radio:
the chosen option's label in the report's locale, from the submission's
own version, or its value; a resolved source's label from the host's
`labels`. A date: a date; a date and time: an instant. A matrix: one row,
the chosen column's label or value. Ticked boxes: one option, ticked or
not. Groups by their key, pages looked through, one repeater the detail.

**The number rule.** An integer field reads a safe integer, as its
digits, and refuses a number field whose version steps through
fractions. A decimal field reads a safe integer, or, nearer zero than
2^53, the shortest decimal that is the double when it has at most 15
significant digits and the double is normal; anything else is
`inexact-number`, never rounded, a double past 2^53 among it, which has
lost its last digits for a decimal field as for an integer one. The
double already in the submission becomes digits; digits never become a
double.

**Absent is null; the version's absence refused.** An answer the
submission does not have is null, and its field's contract decides
whether a final render prints it. Each answer is copied once as data,
read as its kind stores it, and held to its field's type by the
runtime's own `readValue`, at its path in the submission.

**Host-captured, and named.** The data says `host-captured`; a report of
one submission is complete, a list as complete as the host says. Its
source names each submission with the form's id and the hash of the
version that collected it (0041).

**Untrusted throughout.** Getters are refused and never run; own members
only; an own `__proto__` refused in a form and unknown in a submission;
lists bounded by the runtime's `MAX_DETAIL_ROWS` before an item is read;
a string answer by its `MAX_STRING_LENGTH` before it is read, and a rich
text before formancy's parser, whose time grows faster than its input,
reads it; a form or an answer nested past `MAX_DOCUMENT_DEPTH` refused;
a host's `labels` that throws or gives no string `unresolved-label`, its
exception kept from the read; errors bounded by report-spec's
`MAX_ERRORS`, each said once; no message or path holds an answer, and a
refusal of what an answer holds, its keys as much as its values, stands
at the field's own path. Each version's scopes and option lists are
indexed once, so a read takes time linear in what it is handed.

## Consequences

**What it buys.**
- **A reprint of what was collected.** A submission prints the labels,
  the paths and the kinds of the version that collected it, whatever the
  form says today, and the PDF's manifest names that version.
- **Nothing printed wrong while a form moves on.** A version that moved
  a field the report reads is refused by name before an answer is read,
  and one that touched nothing the report reads prints.
- **One reading of each thing.** formancy's validator, hash, labels and
  rich text are formancy's, and the paths the bridge walks are held to
  formancy's `modelDataPaths` by a test; a value's type is the runtime's;
  a submission's id and the words that say its rule are the runtime's;
  the mapping is `kinds.ts`'s, and the README's table is held to it.
- **A Data-generated form reads.** Its decimals written as text read as
  decimals; plan 25.1's regression case is a test.

**What it costs.**
- **The host keeps every version.** formancy 0.7.0 serves the current
  version's schema alone, so a host that did not keep a version's
  document cannot print its submissions against it.
- **The wrong version is caught only by its paths.** A submission paired
  with another version is refused only where one of its answers has no
  field there. Two versions with the same paths and other labels print
  the labels of the one handed over.
- **A computed number is refused.** A total a form computed, a double
  whose shortest decimal has more than 15 significant digits, or one past
  2^53, is `inexact-number`, and the report does not print it; the
  remedy is a text field under a decimal pattern, which a report reads as
  a decimal. An integer field over a number that steps through fractions
  is refused for the version.
- **A number rounded before the bridge saw it prints rounded.** A number
  typed with more than 15 significant digits was rounded when formancy
  stored it as a double, and where the double's shortest decimal is
  short, it prints as that: a typed 0.10000000000000001 prints 0.1.
  Nothing in the double says otherwise.
- **Every field nullable but the proven.** An answer formancy pruned is
  null, so a field declared not nullable refuses a final render of any
  submission that left it out.
- **No review yet.** A version that moved a field is refused until the
  report is changed by hand; the review that resolves it is later work.
- **Refused, not read.** A file, a signature and a ranking; ticked boxes
  whose options a deployment resolves; a radio of `"true"` and `"false"`
  as a boolean; a second repeater; a row formancy nulled, in any repeater
  the submission holds, read by the report or not; a rich text whose
  markup is longer than `MAX_STRING_LENGTH`, however short its words; a
  report of many read from a list of no submissions.
- **A choice that offers nothing is unchecked.** A select or a radio with
  no options in the document and no source takes any value, as
  formancy's engine does (formancy.ai 0076), and its stored value prints
  with `read: 'value'`; its label is refused.
- **The format grows.** The binding is in the draft format, so a report
  that carries one is refused whole by 0.2.0, as `unknown-property`, and
  a review that changes it is a new template release.
- **Time, measured.** Reading one visit with 100,000 findings of six
  fields took a median of 966 ms, and the runtime's `checkData` of the
  same data 497 ms; 100,000 submissions of eleven fields each, one a row,
  2,135 ms (runs two to six of six, and two to four of four, from the
  built package, Node 24.21.0, an Intel i9-10900K at 7 to 13 % load from
  other workflows, 22 October 2026, after review's changes; before them,
  at 34 % load, 927, 483 and 2,794 ms).

**What it forecloses.** A form fetched by address; a version named by a
hash the host gave; a label of another version than the submission's; a
number rounded to fit.

**Added 2026-10-22: the binding written by a generator.** [0045](0045-a-report-generated-from-a-formancy-form-is-a-deterministic-first-draft-and-what-it-left-out-is-listed.md)
generates a report from a form version, `generateReport` in this
package, and writes the binding this record decides: a field at its data
path in its dataset's scope, a matrix row's or an option's value as its
member, `read: 'value'` for a choice that offers no option and names no
source, the detail a repeater's rows or one row per submission. It reads
a kind by `KINDS`, an integer as `planField` reads one, the detail's
repeater by `planRepeater` and a version by `readVersion`, so the draft
binds only what a read of that version finds; `generate-read.test.ts`
reads a submission of the version into every draft of 400 generated
models, and the corpus's version-2 visit into the Studio's starter. The
reading itself is unchanged: `readParts`, which reads what a host hands
over, moved from `read.ts` to `json.ts`, where the generator's options
are read by it too, and `planRepeater` hands over the repeater it found.
A field's id stays the report's, never one made from its path: the
generator gives a field its own key, which formancy holds unique in the
form, and a member its field's key and its value or its place, and
refuses two fields of one id rather than rename either. 0045's review
found one change to the reading: `readVersion` named a refusal of
formancy's validator at the pointer it wrote, whole, and that pointer
may end in a catalogue's locale or a message's id, which may be a name.
It is cut now before its first segment that is neither an index nor a
field key, as a submission's path is cut, each of formancy's codes said
once there, and the 512-character bound it had is gone, since what is
left is bounded by `MAX_DOCUMENT_DEPTH` segments of a key's length
(`read.test.ts`).

**Added 2026-10-22: the review, and the binding overridden per version.**
[0048](0048-a-form-version-that-removes-moves-or-retypes-a-field-a-report-reads-blocks-that-reports-submissions-of-it-until-reviewed-anything-else-prints.md) reviews a new version for a report and lifts the refusal
this record makes, "No review yet" no longer a cost. The binding gains
overrides, keyed by a version's `schemaHash`: a field read at another path
in that version, `{ path }`, or nothing of it from that version, `{ omit:
true }`, and the detail's rows from another repeater, `{ repeater }`,
which report-spec holds in shape alone. The per-render check reads them:
`planField` reads a field where its override for the version says, or
hands it null, and `planRepeater` the detail's rows from its override's
repeater (`repeaterIn`), a field of them refused naming those rows; every
version they do not name reads the binding's own path, which a review
that follows a rename moves to where the field is now. A refusal of a
field names what lifts it, a review of that version by
`reviewFormVersion`, where anything does, and a refusal of the detail's
repeater says that the review offers nothing but a rename of it
(`overrides.test.ts`). The package now depends on `report-core` besides,
since a review's resolutions are its commands and the compiler judges
them; it still fetches nothing and reaches no network.

**Added 2026-10-30: formancy 0.11.0.** The repository moved
`@formancy/spec` from 0.7.0 to 0.11.0. Nothing this record decides
changed; what reached the bridge:
- **Spec 5 is read**, by [0004](0004-three-version-lines-each-refused-when-unknown.md)'s
  rule, a version of it read, drafted and reviewed as its spec 4 twin. A
  default left alone is stored as the person's answer, indistinguishable
  from one chosen
  ([formancy.ai 0197](https://github.com/sharkysan/formancy.ai/blob/main/docs/decisions/0197-a-default-is-where-something-fresh-starts.md)),
  and prints as one.
- **An answer has the shape its type says** from formancy 0.8.0, whose
  engine refuses any other before it stores one
  ([formancy.ai 0189](https://github.com/sharkysan/formancy.ai/blob/main/docs/decisions/0189-every-answer-has-the-shape-its-type-says.md)).
  The bridge already refused, for each kind it prints, an answer of
  another JSON type than the kind stores (`kinds.test.ts`), so nothing
  0.8.0 stores reads otherwise. A submission stored before, which
  formancy does not examine again, reads as it did: a group, a repeater,
  ticked boxes or a matrix held as null among it, where 0.8.0 stores an
  object or a list, read as unanswered (`kinds.test.ts`). But for one
  shape: an empty string is no choice, which 0.8.0's engine refuses and
  an unanswered choice never was, so the bridge refuses it as
  `invalid-answer` for every choice, where one that offers no options
  printed it as its value and a field declared never null printed blank
  (`kinds.test.ts`).
- **A computed repeater's rows carry an `_id`** from 0.11.0, and did not
  before
  ([formancy.ai 0218](https://github.com/sharkysan/formancy.ai/blob/main/docs/decisions/0218-a-computed-repeater-is-the-rules-row-by-row.md)).
  A row is read by its place and never keyed by its id, so both print
  (`read.test.ts`).
- **"The host keeps every version" holds only beside a formancy server
  before 0.8.0.** From 0.8.0, `GET /f/:path/versions/:version` answers a
  version's document and hash by its number
  ([formancy.ai 0207](https://github.com/sharkysan/formancy.ai/blob/main/docs/decisions/0207-a-versions-document-can-be-read.md)),
  which a host can hand over. The bridge still fetches nothing.
- **A version's hash is the one it was.** `schemaHash`'s code is 0.7.0's,
  and the starter that names the corpus's version 2 by its hash still
  names it (`starter.test.ts`).

**Added 2026-10-31: formancy 0.12.0.** The repository moved
`@formancy/spec` from 0.11.0 to 0.12.0. Nothing this record decides
changed; what reached the bridge:
- **A version whose pattern backtracks is read.** formancy published a
  `pattern` that backtracks only with the `u` flag its engine runs it
  with, such as `(\p{L}+)+`, from 0.2.0 to 0.11.0. 0.12.0's server
  refuses one at publish, but analyses a stored version again only when
  its form is published again, and tells a host to publish every form
  with a pattern again
  ([formancy.ai 0226](https://github.com/sharkysan/formancy.ai/blob/main/docs/decisions/0226-a-pattern-is-analysed-as-it-runs.md)).
  The validator analyses no pattern, at 0.12.0 as at 0.11.0, so such a
  version is read by [0004](0004-three-version-lines-each-refused-when-unknown.md)'s
  rule: its submissions print (`read.test.ts`), a report drafts from it,
  and the version that rewrites its pattern, a tightened constraint in
  formancy's diff, reviews as compatible with that report
  (`review.test.ts`).
- **The bridge runs no pattern.** It holds an answer to the JSON type
  and the shape its field's kind stores, and never to the field's
  `pattern`, so a version whose pattern backtracks costs a render
  nothing, and an answer the pattern refuses, which formancy's engine
  never stores, prints (`read.test.ts`; it failed with the bridge made to
  match a text answer against its pattern). A reading that did match one
  would compile it as `@formancy/spec` now says a pattern runs,
  `anchoredPattern` with `PATTERN_FLAGS`, and would meet on every version
  published before 0.12.0 the backtracking formancy's server refuses only
  at publish.
- **A version's hash is the one it was.** `schemaHash`'s code is 0.11.0's,
  and the starter still names version 2 by its hash (`starter.test.ts`).

**Added 2026-11-27: formancy 0.14.0.** The repository moved
`@formancy/spec` from 0.12.0 to 0.14.0. Nothing this record decides
changed; what reached the bridge:
- **Spec 6 is read**, by [0004](0004-three-version-lines-each-refused-when-unknown.md)'s
  rule, and with it a time's and a date and time's `precision`
  ([formancy.ai 0238](https://github.com/sharkysan/formancy.ai/blob/main/docs/decisions/0238-a-time-or-an-instant-declares-its-precision.md)):
  an answer to such a field has seconds and that many digits after them,
  `09:50:12.250` at precision 3, and formancy's engine refuses one of
  another width. The bridge held every temporal answer to version 5's
  shape, which would have refused each such answer as `invalid-answer`;
  it now holds one to the shape at its field's width, by upstream's
  `temporalShapeRegExp`, and a field without a precision to version 5's
  shape as before (`kinds.test.ts`; it failed with version 5's shape).
- **A time of day prints as stored, at its width.** A version that gives
  one a precision prints its seconds and their digits beside an earlier
  version's minutes. A date and time is an instant at any width, which
  the runtime reads with up to nine digits after the seconds.
- **A precision changes no kind.** A version that gives a field the
  report reads one reviews as compatible, though formancy's diff calls
  the field changed, and each version's answers are read at its own width
  and refused at another (`review.test.ts`; it failed likewise); a draft
  of such a version is the one drafted without it, but for the version it
  names (`generate.test.ts`).
- **A version's hash is the one it was.** `schemaHash`, `diffSchemas` and
  `modelDataPaths` are 0.12.0's code in the built package, and the starter
  still names version 2 by its hash (`starter.test.ts`). formancy's server
  adds no route at 0.13.0 or 0.14.0.

**Added 2026-12-20: formancy 0.15.0.** The repository moved
`@formancy/spec` from 0.14.0 to 0.15.0. Nothing this record decides
changed, and no code of the bridge; what reached it:
- **Spec 7 is read**, by [0004](0004-three-version-lines-each-refused-when-unknown.md)'s
  rule. It adds what a form shows and when it fills a field, and nothing
  an answer holds
  ([formancy.ai 0269](https://github.com/sharkysan/formancy.ai/blob/main/docs/decisions/0269-spec-7-freezes-with-the-rule-kinds-properties-and-calls-it-gained.md)),
  so every answer is read as before. A number's `grouping` and `decimals`
  show an answer and store the number
  ([formancy.ai 0254](https://github.com/sharkysan/formancy.ai/blob/main/docs/decisions/0254-a-number-field-shows-grouping-and-places-and-stores-the-number.md)):
  the bridge reads `1234.5` by the number rule, and the text the form
  shows, `1'234.50`, is no answer. A `suggest` rule's value, kept, is
  stored as an answer
  ([formancy.ai 0249](https://github.com/sharkysan/formancy.ai/blob/main/docs/decisions/0249-a-field-can-suggest-a-value-until-somebody-answers-it.md))
  and read as one; nothing tells it from one typed. An `offered` rule
  withdraws an option from what can be newly chosen and keeps a value
  chosen before
  ([formancy.ai 0262](https://github.com/sharkysan/formancy.ai/blob/main/docs/decisions/0262-a-rule-can-withdraw-an-option-and-a-value-already-chosen-stays.md)),
  an option the version still lists, so it prints by its label.
  `optionsReads` tells a sourced list's source other answers
  ([formancy.ai 0252](https://github.com/sharkysan/formancy.ai/blob/main/docs/decisions/0252-a-list-from-a-source-can-be-told-the-answers-it-depends-on.md)),
  and stores the value chosen as before, which the host's `labels` still
  label. They are told `{ source, value, locale }` (`OptionLabels`) and
  none of the answers the list reads, where formancy's own `labels`
  request carries them, so a source whose values are unique only beside
  an answer it reads, room 101 in each building, cannot be labelled
  right: each value prints by the one label the host gives it, whichever
  building it was chosen in, a limitation. Telling the host those
  answers is a change of its own, to the read's options and to every
  host that labels. A rule's new calls
  ([formancy.ai 0255](https://github.com/sharkysan/formancy.ai/blob/main/docs/decisions/0255-a-double-becomes-an-exact-decimal-and-rounding-takes-a-mode.md),
  [0261](https://github.com/sharkysan/formancy.ai/blob/main/docs/decisions/0261-a-rule-can-ask-who-is-filling-the-form-in.md))
  compute what formancy stores, a decimal into a number field as the
  number it writes (`kinds.test.ts`, which failed on 0.14.0, refusing
  the form).
- **A computed number is read with every place formancy kept.** formancy
  shows a value a computed rule writes rounded to its field's
  `decimals` and keeps, sends and computes with every digit, so the
  bridge reads `1334.4945` where the form showed `1'334.49`, and a
  report prints what it reads, a limitation.
- **None of it is a kind or a hiding.** A version that moves to spec 7 to
  show a number to places and to suggest an answer reviews as
  compatible, though formancy's diff calls the field changed and the rule
  added, and so does one that tells a sourced list another answer, which
  the diff calls the list changed (`review.test.ts`); a draft of version
  2 at spec 7, its numbers grouped and shown to places, a suggestion and
  an offered rule added, is the one drafted without them, but for the
  version it names, and so is a draft of a version whose sourced list
  reads another answer: the generator gives a number the scale its
  `step` gives and never its `decimals`, which pad and never cut, prints a
  sourced choice by the host's labels whatever its list reads, and reads a `visible` and a `skip`
  rule alone as hiding a field (`generate.test.ts`). Each failed on
  0.14.0, the two of `optionsReads` with report-forms' `@formancy/spec`
  set back to 0.14.0 on 20 December 2026, refused as
  `unsupported-spec-version`, its manifest and `pnpm-lock.yaml` put back
  byte for byte after.
- **A version's hash is the one it was.** `schemaHash`, `canonicalize`
  and `modelDataPaths` are 0.14.0's code in the built package, and the
  starter still names version 2 by its hash (`starter.test.ts`).
  `diffSchemas` differs in comparing rules alone, an `offered` rule keyed
  and named by its option, and the review reads no rule's change.
- **What formancy stores changed, at every spec version.** Three of
  0.15.0's engine changes leave an answer out where one was stored, and
  the bridge reads each as it reads any answer a submission does not
  have, by this record's *absent is null*, its field's contract deciding
  whether a final render prints it. A page a skip walks past is left out
  of what a response stores, each field, group and list on it, unless its
  own `clearOnHide` is false
  ([formancy.ai 0246](https://github.com/sharkysan/formancy.ai/blob/main/docs/decisions/0246-a-skipped-pages-answers-are-left-out-of-what-is-stored.md)):
  the generator already reads a `skip` as hiding the fields of the page
  it targets, so a draft declares each of them nullable, and a report
  written by hand that declares one not nullable meets the runtime's
  `unexpected-null` in a final render. A response stored before keeps
  what it was stored with, so one version's submissions may print a
  skipped page's answer and then not; and what the page's answers
  computed or showed is still stored, a fee printed beside no passport
  number it was worked out from. A computed rule that cannot be worked
  out leaves its field with nothing
  ([formancy.ai 0251](https://github.com/sharkysan/formancy.ai/blob/main/docs/decisions/0251-a-computed-rule-that-cannot-be-worked-out-holds-nothing.md)):
  formancy's server, whose replay works every computed value out again,
  stored nothing there already, so what changes is the browser, and a
  host that stores what a binding hands it without that replay now stores
  nothing where it stored the last value worked out. A sourced choice is
  cleared when a person changes an answer its list reads
  ([formancy.ai 0253](https://github.com/sharkysan/formancy.ai/blob/main/docs/decisions/0253-a-choice-is-cleared-when-a-person-changes-an-answer-its-list-reads.md)),
  which reaches spec 7 alone, the version that gives a list answers to
  read: a canton chosen under one country is never stored under another.
  0.15.0's other engine changes, formancy.ai 0240, 0247, 0248, 0250 and
  0260, change when and in what order the rules work answers out and when
  a list a rule hides is given its first rows, and
  0258 opens a form read-only, which stores nothing. No test here holds
  any of it, since the bridge reads what is handed over and no code of it
  changed; each is read from formancy's records at `v0.15.0` on
  20 December 2026. The rest is not the engine's: 0263, 0266, 0267 and
  0268 are formancy's server's, 0264 its MCP's tools against that server,
  and 0265 its playground's; the bridge fetches nothing.

**Added 2026-12-25: what formancy keeps aside is no answer.** A draft begun on
one version, resumed on a later one and sent, is stored with what the later
version no longer asks for under `__orphaned`: beside the submission's own
answers, and from formancy 0.17.0 beside a row's too
([formancy.ai 0294](https://github.com/sharkysan/formancy.ai/blob/main/docs/decisions/0294-one-match-says-which-field-is-which-and-a-drafts-answers-follow-it.md)).
This bridge read that name as an answer to a field the version lacks and
refused the submission, `unknown-answer`, so a response somebody had sent
never printed, at any release until this one. It is read past at those two
places, as a row's `_id` is, and nowhere else: formancy keeps nothing aside
within a group, and there the name still says another form. Nothing under it
is printed, or said: the version that collected the submission asked no such
question, and a report is of that version
(`read.test.ts`, watched failing at both places).

formancy 0.17.0 changes nothing else the bridge reads: no spec version, no
answer's shape, and `schemaHash` gives the starter's version the hash it had.

**Added 2026-12-26: a form version formancy no longer takes is not read.** The
bridge validates each version by the `@formancy/spec` it pins, and 0.18.0 refuses an
option's picture whose address begins with `/\`, which a browser reads as another
site's and 0.17.0 took. The submissions of a version published with one are refused,
and a report prints them no more (`version.test.ts`). A document nested more than a
hundred levels deep, which 0.18.0 refuses too, was refused here before, by
`MAX_DOCUMENT_DEPTH`. A pattern formancy cannot analyse is refused where a form is
published and not here: such a version reads as before. Nothing that is answered
changed its shape, and no hash changed.

## Alternatives considered

**Read formancy's server with a client of Report's own.** Rejected (FB-Q2):
the API has no route for one submission or an old version's schema, lists
submissions without their hash, and publishes no client; one written here
would be a second reading of formancy's rules (0002). From formancy 0.8.0
an old version's schema has a route (formancy.ai 0207); the rest still
stands at 0.14.0 -- no route for one submission, a listing without
hashes, no published client -- and nothing in a package here reaches the
network.

**Trust the hash the host passes.** Rejected: the host's record and its
document can disagree, and either could be wrong; computed here, the hash
names the document that is read.

**A binding beside the report, as the Data provider's.** Rejected (FB-Q4):
an undo in the editor could leave it saying what the report no longer
does, caught only at the next render, and the report's hash would not say
which binding it was reviewed against.

**A form named in the binding.** Rejected: a version may rename the form,
which 0041 and FB-Q5 let print; which form a report was made from is its
provenance's.

**Map a field by its key alone, as the Data provider does.** Rejected: a
key is unique in a formancy form, but a matrix row and a ticked option are
no key at all, and a key alone cannot say whether an answer is the
submission's or a row's, which a version can move it between unseen.

**Round a double to 15 digits, or print it as JavaScript writes it.**
Rejected (FB-Q7): either prints a number the form never held.

**Integers only.** Rejected: it refuses every decimal a person typed into
a number field, which the rule shows reads exactly.

**Today's labels, or labels the host passes.** Rejected: plan 12.2 asks a
reprint for the labels of the version that collected the answers, which
the version handed over holds.

**Validate the submission with formancy's engine in server mode.**
Rejected for now: it adds `@formancy/core` to the production closure and
re-judges answers formancy already accepted; the bridge checks what it
reads by kind and by the runtime's reading, and every answer's path.

**Refuse an absent answer.** Rejected: formancy prunes a hidden answer, so
a refusal would refuse every submission whose form hid a field.

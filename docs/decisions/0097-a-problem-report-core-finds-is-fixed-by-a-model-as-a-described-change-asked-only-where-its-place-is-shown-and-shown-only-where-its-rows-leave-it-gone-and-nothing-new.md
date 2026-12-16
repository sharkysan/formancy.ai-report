# 0097 — A problem report-core finds is fixed by a model as a described change, asked only where its place is shown and shown only where its rows leave it gone and nothing new

- **Status:** accepted, on the owner's answers of 16 December 2026 under
  *Decided at the build*, with the build to come: three pull requests,
  of which the first, report-ai's rule, description and verdict, is
  built, and the builders' and the browser gate's are not; the text
  says what each is to build until it is. Drafted as 0096, and numbered
  0097 once the fix of a QR-bill's message bound, on a branch of its own
  to merge first, took 0096. It is the fourth of the model
  features in the order the owner chose on 27 November 2026: a
  language's missing words (0085 to 0087), the MCP server beside them
  (0088, 0089), a change described in words (0095), then this. It adds no
  kind to
  [0083](0083-the-models-turn-is-held-in-report-ai-in-formancys-shapes-until-formancy-releases-one-other-products-may-brief.md)'s
  `REQUEST_KINDS`. It asks
  [0095](0095-a-change-a-person-describes-in-words-is-proposed-by-a-model-as-commands-each-held-in-order-and-reviewed-row-by-row-beside-the-pdf-it-would-print.md)'s
  `change`, through
  [0084](0084-a-model-is-asked-through-the-host-and-reports-server-asks-the-completer-its-embedder-gives-under-the-briefing-it-writes.md)'s
  one route, under the change's briefing unchanged. It is to be reviewed
  by 0095's review, which is
  [0086](0086-a-person-reviews-a-models-translation-word-by-word-in-either-builder-and-applies-what-they-accepted-as-one-undo-step.md)'s,
  and carried by
  [0087](0087-in-the-studio-a-person-carries-the-models-turn-and-the-same-reader-reads-the-pasted-answer.md)'s
  relay. Its judge is the compiler of
  [0009](0009-an-expression-is-checked-and-bound-member-by-member.md)
  together with report-core's diagnostics.
- **Date:** 2026-12-16
- **Deciders:** Daniel Bacher
- **Verified by:** each case is written before the pull request that
  builds what it holds, and watched failing; the first pull request's
  are built, and *Watched failing* below says how each was seen to fail.
  - **Which problems are offered**, built: report-ai's
    `src/change/fix.test.ts`:
    - `FIX_CODES` typed over every `DiagnosticCode`, so a code
      report-core adds fails the build until it is decided, and naming
      each code once;
    - each code's decision, by its group;
    - no problem a report the corpus holds carries today offered one;
    - over every report the corpus holds, each condition and expression
      run broken by a typo: offered exactly where a change's request
      shows the broken expression as written, found by a walk of the
      request of its own, and each offered mend standing as a row the
      verdict calls fixed or refused as reaching, as report-core's reach
      rule says, each outcome met at least once;
    - a QR-bill's amount, a QR code's content, an aggregate that
      computes and a condition whose literals hold an account each
      refused as not shown;
    - a component whose id holds an account refused; the problem's own
      strings read alone, the description read whole finding an account
      across its pointer in a starter;
    - a problem naming a language refused, and a code not offered refused
      by its group;
    - the description past `MAX_TEXT_LENGTH` refused as the change
      refuses one.
  - **What is asked**, built, the same file: the description pinned for
    an expression with a hint, its component, its column and its
    characters, and for one with no component, at its end; the
    problem's component and column selected, and nothing for an
    aggregate's.
  - **The verdict**, built, the same file:
    - an answer that leaves the problem gone and nothing new, fixed;
    - one that leaves it, still there;
    - one that gives another error and one a new warning, each not fixed
      with the diagnostic;
    - a language's `word-missing` given by a fix allowed and said;
    - a problem about no component counted by its pointer.
  - **The install gate**, built: `scripts/install-fixture/fix.ts`, the
    packed report-ai fixing the quotation's broken condition through a
    scripted server, its row applied as one step, and one undo bringing
    the problem back; the package README's example is its lines
    (`scripts/readme-example.test.mjs`).
  - **The builders**, to be built: report-builder-core's
    `scenario-fix.ts` among `BUILDER_SCENARIOS`, run by the core against
    the model alone and by each builder with axe, in three languages:
    - a condition typed broken, and its problem listed with Fix;
    - Fix asking the change with the problem's sentence;
    - the mend's row accepted and applied as one step, the problem gone,
      and one undo bringing it back;
    - an answer that does not fix, said, with no row;
    - the invoice's `example-payment-part` with no Fix;
    - Fix unavailable while a translation waits.
    - The relay's what-leaves sentence is pinned beside its claims, each
      checked against a fix's request (`relay-turn.test.ts`).
    - The two builders' trees are held to each other with a fixable
      problem listed and its run waiting: `apps/studio/src/parity.test.tsx`
      and the browser gate's `gate-parity.mjs`.
  - **The browser gate**, to be built: `apps/studio/scripts/gate-fix.mjs`,
    in each builder on the invoice:
    - a condition typed broken, Fix pressed and the turn carried by hand;
    - the clipboard holding report-core's sentence and none of the
      invoice's data or its QR-bill;
    - the mend applied, *With the accepted changes* printing the report
      held by the corpus's `verify`, while *As it is* is refused;
    - the problem gone, undone, and nothing sent.
  - **The start page**, to be read again: `apps/pages/src/limits.test.ts`,
    which fails once report-builder-core takes the fix's values, until
    its sentence is read again.

## Context

report-core diagnoses a valid report in 29 codes (`diagnostics/codes.ts`):

- **Errors** the runtime refuses to render: an expression that does not
  compile or reads what is not there, a cycle among aggregates, a total
  rounded twice, an e-invoice's total its page does not print, a word a
  language lacks.
- **Warnings** for what an author probably did not mean.

The builders list them as Problems, each a button that selects what it
is about and is described by report-core's sentence, written "for a
person: what is wrong, in the author's terms". An expression's diagnostic
carries the compiler's hint, "what `@formancy/expressions` suggests
writing instead", where it gives one.

0095 asks a model for a change a person describes, as commands each held
in order to the registry, the validator, the reach rule, the characters a
report prints and `diagnoseByLanguage`. A step that gives an error the
report did not give is refused. A change whose description is a problem's
sentence is therefore already held to the judge R4 named: a fix that
does not compile is never a row. What 0095 does not hold is that the rows
fix the problem they were asked for, and give nothing else.

Measured on `main` at `0f15bc0` on 16 December 2026, under Node 24.21.0
on Windows 11, by a script that read the packages' sources unbuilt:

- **No report definition the corpus holds carries a problem a fix would
  be offered for.** Of 44 distinct definitions, 19 carry
  `example-payment-part`, SIX's example bill, and the five bill reports
  `empty-body`; no definition carries an error. A problem is met once
  someone makes one: a person in a builder, a form version reviewed
  (0048), an agent through report-mcp.
- **Of the corpus's 231 expression sites, 130 are shown to a change's
  model as the report holds them.** 48 are withheld under 0095's account
  rule, every one an expression that computes: every aggregate's, every
  VAT line's. 53 are not shown at all: the e-invoice's terms and the
  payment codes' amounts.
- **The 59 conditions and expression runs of the 13 starters**, each
  broken by a typo and mended by restoring it, held as 0095 holds a step:
  - 17 mends stand as a row;
  - 40 are refused as reaching, all in the two e-invoice starters, whose
    page totals and the conditions on them are a person's;
  - the 2 runs that compute are withheld by the request, and so offered
    no fix.

Measured again on the first pull request's branch on the same day, by
a script that runs `fix.test.ts`'s loop over the sources unbuilt and
counts what it meets: over every report the corpus holds, 129
places, 127 offered a fix, 27 mends standing as rows, each fixed, 100
refused as reaching, every one in the five definitions that carry an
e-invoice, and the same 2 runs not offered. `fixRefusal`, which builds
the change's request, took a median of 4.3 ms and at most 10.4 ms a
problem over those 129, on an Intel i9-10900K.

## Decision

**A problem report-core finds is offered a fix where report-ai's table
lets its code be fixed and a change's request shows its place as the
report holds it. Fix asks 0095's change with the problem's own sentence
as its description, and the person reviews the answer as 0095's review
draws it. It is shown only where the answer's rows together leave the
problem gone and give nothing new. The explanation is report-core's
sentence and the compiler's hint, never a model's words.**

### Which problems

`FIX_CODES`, in report-ai's `change/fix.ts`, is a table over every
`DiagnosticCode`.

**Offered** (16):

- the compiler's twelve `expression-*` codes;
- `aggregate-cycle`, `format-rounds-again` and `rounding-not-decimal`,
  each mended by a command `CHANGE_COMMANDS` offers;
- `total-of-every-row`.

**Not offered**, each group with its reason in `NOT_FIXABLE` (13):

- **`e-invoice`**: `e-invoice-total-unprinted` and
  `e-invoice-format-differs`. 0095's reach rule holds what an e-invoice's
  page prints of its totals to a person.
- **`payment`**: `example-payment-part`. The QR-bill's terms are never
  shown.
- **`language`**: `word-missing`, `translation-differs` and
  `unused-translation`. These belong to the translation's request (0085)
  or to a person.
- **`assets`**: `unused-asset`.
- **`data`**: `unused-parameter` and `unused-field`.
- **`choice`**: `unused-style`, `unused-aggregate`, `empty-body` and
  `empty-text`. Using or removing one, and what to write, is the
  person's; removing needs no model.

A problem whose code is offered is refused, by `fixRefusal(report,
diagnostic)`, in this order, where:

- it names a language, as group `language`;
- a string of its own that the description carries -- report-core's
  sentence, which may quote more than its place, the compiler's hint,
  its component's id and its column's -- holds an account, each read
  alone by report-spec's `holdsAccount` within `MAX_ACCOUNT_READINGS`,
  as the request reads each of its strings. The description is sent as
  written. Read whole, the detector found an account across a pointer
  and the words beside it in 11 of the 127 descriptions of the loop
  above, which nobody wrote: one of them is the service inspection's
  defects, which a test holds;
- the report's change request is refused, its refusal carried: a
  description past `MAX_TEXT_LENGTH`, a request past its bound, or one
  whose accounts could not be read within theirs;
- the value at its pointer in the request's `report` is not the value
  the report holds at that pointer. That one comparison, read from the
  request itself, covers the payment part and the e-invoice's terms, a
  code's content and terms, a string withheld for an account, and an
  expression that computes. The request copies what it shows member by
  member in the report's order, so the two are compared as JSON: a value
  it showed otherwise reads as not shown, and is refused.

### What a fix is

`fixDescription(diagnostic)` is model-facing English, four lines at
most:

```
Fix this problem the designer found in the report, and change nothing else.
The problem: <report-core's sentence>
The designer suggests: <the compiler's hint, where it gives one>
Where: the value at "<pointer>" in "report", in the component "<id>", its column "<id>", its characters <first> to <last>, counted from 0.
```

A problem at an expression's end, where no character is, is placed
"just before its character" one past its last. `fixRequest(report,
diagnostic)` is `changeRequest` with
that description and the problem's component, and column, as
`selected`, once nothing refuses it. The answer is 0095's, read by
`checkChange` and held by `holdChange`, every command of
`CHANGE_COMMANDS` and no other.

`fixVerdict(before, after, diagnostic)` diagnoses both reports again. A
fix is **fixed** where both hold:

- the report gives fewer diagnostics of the problem's code about its
  subject than it did: its component and column, or its pointer where it
  has none;
- it gives nothing new by 0095's identity, counted, which `proposal.ts`'s
  `newDiagnostics` holds and `fix.ts` shares within the package, but a
  language's `word-missing` and `unused-translation`, which the verdict
  lists, as 0095 says what each language lacks.

Otherwise it says **still there**, or **gives another**, with the
diagnostic. An answer whose rows together are not fixed is to land no
row: the part says why, and still says what reaches and what was
refused.

### The builders

To be built in the second pull request. A `DiagnosticEntry` carries
`fix`: *Ask a model to fix: Error: Title* in each editor's words, or
`null` where no model is given or `fixRefusal` refuses. It is
unavailable while a run waits or a review is held, of either kind.

`editor.askFix(key)`:

1. asks the refusal again;
2. writes the description into the change part's box;
3. selects the problem's subject;
4. runs the change, held with the problem.

0095's review draws the answer, its status saying whether the accepted
rows leave the problem gone. Apply is one batch, one undo step, labelled
as a fix.

### What does not change

- The change's briefing and its digest.
- Report's server.
- report-mcp.
- The Studio, but for its gate.
- report-core.

The relay's what-leaves sentence for `change` is to add the problem's
sentence.

## Consequences

**What it buys.** A person who made a mistake an expression cannot hold
gets, beside the problem, a fix proposed by the commands a person would
use. It is held by every rule 0095 holds a change to, and shown only
where report-core, diagnosing again, says the problem is gone and
nothing new came. What it would change is said row by row, beside the
PDF it would print. The report as it stands is refused by the runtime, so
*As it is* says so where *With the accepted changes* prints. Nothing new
leaves, no kind is added, and the server, its digest and report-mcp stay
as they are. The fix is a description, a table, a rule and a verdict over
0095's machinery.

**What it costs.**

- **Most computing expressions are out of reach.**
  - 0095 withholds an expression that computes from the request, so a
    problem in one -- every aggregate's in the corpus, every VAT line --
    is never offered a fix.
  - `expression-inexact`, the problem most likely in a computing
    expression, is the least often fixable.
  - Relaxing that is a decision about what leaves, not this record's.
- **On an e-invoice, a fix is mostly refused after the model answered.**
  - In the two e-invoice starters, 40 of 46 places cannot be fixed by a
    model.
  - Fix is offered there, a turn is spent, and the review says first that
    the change would reach the e-invoice.
  - No pre-check by report-core's own rule predicts it: one tried
    predicted every condition and none of the runs, because a broken
    expression has no reads to compare.
- **An account split between the problem's own strings is not found.**
  Each is read alone, as the request reads its strings, so an account
  whose first half is in a component's id and the rest in report-core's
  sentence leaves with the description, as 0095 says of two strings of
  one report.
- **English in every editor.** The description is report-core's English,
  and a model's decline of it is English in every editor.
- **The box is overwritten.** Fix replaces what the change part's box
  holds, and undo does not bring it back.
- **One answer per Ask.** An answer that does not fix lands nothing, and
  the turn is not told why, so asking again is a new turn.
- **"Fewer" is not "none".** Where an expression gives two diagnostics
  of one code, a fix of either is fixed while the other stands, and the
  Problems list still shows it.
- **The demo needs a mistake.** No starter carries a fixable problem, so
  the Studio shows Fix only once a visitor breaks something, and the
  browser gate breaks the invoice first.
- **The model's words are not checked**, and so they are not shown: the
  "explained" of R4 is report-core's sentence and the compiler's hint,
  which a person already sees.

## Alternatives considered

- **A third request kind, `fix`.**
  - A briefing and its digest, which every host's server must carry
    before a page asks it.
  - A reader, a what-leaves sentence and the start page's guard, for a
    request whose rules are the change's.
  - Rejected. It is the way back if a host must tell a fix from a change
    at its server.
- **A new expression for one place**, the command built by code from the
  pointer.
  - No package maps every expression site to the command that writes it.
  - Four of the codes offered are mended in a declaration, a format or a
    footer cell.
  - Rejected.
- **A model's explanation**, an answer member shown labelled as
  unchecked.
  - It changes the change's briefing and digest.
  - It is the one text in the feature nothing can check.
  - Rejected by the owner on 16 December 2026: Report's sentence alone.
- **Every step held to the problem's subject.**
  - A scope a person could trust at a glance.
  - But a cycle or a format may be mended in a second subject.
  - Rejected with recommendation 6.
- **An answer that does not fix shown as a change**, said so.
  - It breaks "a row in a fix's review is part of a fix". Rejected.
- **The description read whole for an account.** Measured, it refused 11
  of 127 problems for an account nobody wrote, found across a pointer
  and the words beside it. Rejected for each string of the problem's own
  read alone.
- **A pre-check for the e-invoice**, the place taken out and held to
  `reachChanges`.
  - On the corpus it predicted all 26 conditions and none of the 28
    runs. Rejected.
  - A rule of its own over the e-invoice's totals would be a second reach
    rule.
- **Fix every problem at once.** Later, once one problem's fix is
  measured.
- **Fixes with no model**, removing an unused style or aggregate. Worth
  having, and not a model's: noted for later.

## Decided at the build

Ten recommendations were put to the owner with the design, each with
what it costs and its alternative. He answered through a question
dialog on 16 December 2026, and each answer below is his, as the dialog
put it:

- **The record, which the dialog named 0096, the number it was drafted
  under: «Yes, as recommended».** That takes all ten:
  1. a fix is 0095's `change`, not a third request kind;
  2. a fix offered for the 16 codes, and only where the request shows the
     problem's place as the report holds it;
  3. the explanation report-core's sentence and the compiler's hint;
  4. rows shown only where all of them together leave the problem gone
     and give nothing new, but a language's missing or unused word;
  5. one answer per Ask, the turn not told that an answer did not fix;
  6. no scope rule: a fix's steps may touch more than the problem's
     subject;
  7. Fix drawn in the builders' Problems list alone, the server,
     report-mcp, report-core and the Studio gaining nothing but the gate;
  8. on the start page, "No AI at print time" in place of "No problem
     explained with a fix in its place", in the second pull request;
  9. on an e-invoice, Fix offered, and a fix of the page's totals
     refused after the model answers;
  10. this record, in three pull requests, each merged on green.
- **The explanation: «Report's sentence alone».** No model is asked to
  explain a problem or its fix; the change's briefing and its digest
  stay as they are.
- **Separately: «Yes, own small PR»**, to example descriptions a person
  can click in the Studio's change box. That is a pull request of its
  own and no part of this record.

At the first pull request's build, one rule was found to differ from the
design: the design read the description whole for an account. Measured,
that refused 11 of the loop's 127 offered problems for an account the
detector found across a pointer and the words beside it, so each string
of the problem's own is read alone, as *Which problems* says.

### Watched failing

On 16 December 2026, under Node 24.21.0 on Windows 11 on an Intel
i9-10900K, each fault below was put into `change/fix.ts` alone, report-ai's
`src/change/fix.test.ts` run with `--maxWorkers=1`, and the file put back
and compared byte for byte before the next. Every fault failed at least
one case; the cases it failed:

| Fault | Cases that failed |
| --- | --- |
| `example-payment-part` offered | the codes decided code by code; none of an e-invoice's, the QR-bill's or a language's offered; a code not offered refused by its group |
| The place's comparison taken out | the corpus's typos offered exactly where shown; the QR-bill's amount; a code's content, a computing aggregate and a withheld condition |
| A problem naming a language not refused | a problem that names a language |
| The problem's own strings not read for an account | a component whose id holds an account |
| The description read whole for an account | the corpus's typos offered exactly where shown; a code's content, a computing aggregate and a withheld condition; each string read alone; the description pinned with its hint, its component and its column |
| The verdict counting the code over the whole report, not its subject | a problem about no component counted by its pointer |
| The verdict blind to what is new | another error or a new warning said |
| The verdict refusing a language's missing word | a language's missing word allowed and said |
| The verdict fixed where the count did not fall | still there; a problem about no component counted by its pointer |
| The problem's component and column not selected | the description pinned with its hint, its component and its column |
| The compiler's hint left out of the description | the description pinned with its hint, its component and its column |

## The build

1. **report-ai's fix**, built: `change/fix.ts`, its table,
   `fixRefusal`, `fixDescription`, `fixRequest` and `fixVerdict`,
   exported from the package; `proposal.ts`'s `newDiagnostics` shared
   within it; their tests over the corpus; the install gate's `fix.ts`
   and the README's example of its lines; this record and its entries.
2. **The builders**, to be built:
   - in report-builder-core: the entry's Fix, `askFix`, the run held with
     the problem, the verdict and the status, the words in
     `text-change-*.ts`, the relay's sentence, and `scenario-fix.ts`;
   - both builders drawing Fix;
   - parity in jsdom;
   - the start page's absence reworded in four languages.
3. **The browser gate**, to be built: `gate-fix.mjs` and the parity state
   in Chromium; this record's Status marked built.

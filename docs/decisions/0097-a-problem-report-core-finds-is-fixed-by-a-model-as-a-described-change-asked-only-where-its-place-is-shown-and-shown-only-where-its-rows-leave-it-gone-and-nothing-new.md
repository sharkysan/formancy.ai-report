# 0097 — A problem report-core finds is fixed by a model as a described change, asked only where its place is shown and shown only where its rows leave it gone and nothing new

- **Status:** accepted, on the owner's answers of 16 December 2026 under
  *Decided at the build*, and built in three pull requests: the first,
  report-ai's rule, description and verdict, the second, the builders'
  Fix, and the third, the browser gate's. Drafted as 0096, and numbered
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
  builds what it holds, and watched failing; all three pull requests'
  are built, and *Watched failing* below says how each one's were seen
  to fail.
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
      rule says, each outcome met at least once, and every mend refused
      refused as reaching the e-invoice of a report that carries one;
    - a QR-bill's amount, a QR code's content, an aggregate that
      computes and a condition whose literals hold an account each
      refused as not shown;
    - a component whose id holds an account refused, a column whose id
      does, and a rounding's problem whose sentence quotes an aggregate's
      id that does, and a hint faked to hold one, each the one string of
      the problem's that holds it;
      the problem's own strings read alone, the description read whole
      finding an account across its pointer in a starter;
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
    - a language's `word-missing` and `unused-translation` given by a fix
      allowed and said;
    - a component's condition found again by its sentence where a run of
      the same component is broken otherwise and only the run is mended;
    - still there where the component gives the problem's sentence twice
      and the one asked about is mended;
    - fixed where the rows remove the component or the aggregate the
      problem was in;
    - a problem about no component found again by its pointer, and an
      aggregate's at its aggregate, by id, where the rows remove an
      aggregate before it or remove it and put it again after the
      rest, and nowhere once they remove it, whatever moves into its
      place.
  - **The install gate**, built: `scripts/install-fixture/fix.ts`, the
    packed report-ai fixing the quotation's broken condition through a
    scripted server, its row applied as one step, and one undo bringing
    the problem back, and `fixProblemIn` finding it gone after the edit
    and back after the undo; the package README's example is its lines
    (`scripts/readme-example.test.mjs`).
  - **The problem followed**, built: report-ai's `fix.test.ts`, an
    aggregate's problem at its pointer in the report as it stands, a
    component's by its sentence where the component moved, and nothing
    where the problem is gone.
  - **The builders**, built: report-builder-core's `scenario-fix.ts`
    among `BUILDER_SCENARIOS`, run by the core against the model alone
    and by each builder with axe, in three languages:
    - a condition typed broken, and its problem listed with Fix, a
      warning report-ai offers none for listed without;
    - Fix asking the change with the problem's sentence in the box, its
      subject selected and the keyboard on Ask;
    - the mend's row accepted and applied as one step, the problem gone,
      and one undo bringing it back;
    - an answer that does not fix, said, with no row;
    - a QR-bill's `example-payment-part` with no Fix;
    - Fix refused while a translation waits, the keyboard kept on it;
    - a fix's turn carried by hand, Fix taking the keyboard to Copy.
    - report-builder-core's `change-fix.test.ts`: which problems are
      offered Fix and when it is unavailable, `fixRefusal` asked once a
      report, `askFix` and its refusals, the status as rows are accepted,
      Apply's undo label, no row where the rows do not fix the problem,
      and the problem followed while the report moves.
    - The relay's what-leaves sentence is pinned beside its claims, each
      checked against a fix's request (`relay-turn.test.ts`).
    - The install gate's `structure-fix.ts` holds what both builders draw
      of a Fix, offered and asked, to the core's README.
    - The two builders' trees are held to each other with a fixable
      problem listed and its run waiting, then stopped:
      `apps/studio/src/parity.test.tsx`, and in Chromium the browser
      gate's `gate-parity.mjs`, on every starter; the Studio's
      `journey.test.tsx` audits the Fix and its turn with axe.
  - **The browser gate**, built: `apps/studio/scripts/gate-fix.mjs`,
    in each builder on the invoice:
    - the title's condition typed broken, the Preview refusing the
      invoice, and its problem listed with Fix, the QR-bill's example
      account without one, the state measured with axe as the journey's
      are;
    - Fix pressed, report-ai's description in the change's box, the
      title selected and the keyboard on Copy, and the turn carried by
      hand;
    - the clipboard holding report-core's sentence and none of the
      invoice's data or its QR-bill's terms, its account among them;
    - an answer that leaves the problem there said, with no row, and
      the Fix available again;
    - the mend's row accepted, *With the accepted changes* printing the
      report held by the corpus's `verify`, while *As it is* is refused;
    - applied, the problem gone with its Fix, two undos back to the
      invoice as it was, and nothing sent.
  - **The start page**, read again: "No AI at print time", held by
    `apps/pages/src/limits.test.ts` to the runtime, either renderer and
    report-signing installing no report-ai, to the packages that take it,
    none of them one an application prints with, report-mcp drawing a
    PDF for its render check, at design time, for an agent,
    report-builder-core's values of it, a fix's among them, and each
    builder calling `askFix`.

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
  defects, which a test holds. Report-core's sentence is read because it
  may name what its pointer does not hold: a rounding's problem stands at
  the rounding and quotes the aggregate's id. The hint is read as
  written too. Every hint report-core and `@formancy/expressions` 0.13.0
  give is a fixed sentence or quotes the expression, which the place
  rule below already holds, so no hint holds an account today; the read
  is for a release that words one otherwise, which no bump of formancy
  would check, and a case holds it with a hint faked to hold one;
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

- the report gives none of the problem: none of 0095's identity of it,
  its code, its component and column and report-core's sentence, which
  `proposal.ts`'s `identity` is and `fix.ts` shares within the package;
  or, where it has no component, none of its code at its aggregate,
  found by id, since every aggregate's syntax error is one identity and
  its pointer counts its place among the aggregates, which a removal
  before it, or a removal and a put of it again, moves; an aggregate
  the rows remove gives it nowhere. Report-core gives every
  expression of a component, and of a column, one subject -- a
  component's condition and each of its runs, a table's condition, its
  sort, its group and its total rows, a chart's series -- so a count of
  the problem's code there would read the mend of another expression as
  the fix of this one. Found by its sentence, a problem is told from
  another of its code in its subject wherever the two are said
  otherwise; where they are said alike, nothing tells them apart, and the
  verdict says still there while either stands;
- it gives nothing new by that identity, counted, which `newDiagnostics`
  holds and `fix.ts` shares too, but a language's `word-missing` and
  `unused-translation`, which the verdict lists, as 0095 says what each
  language lacks.

A fix has no scope (recommendation 6), so rows that remove the component
or the aggregate the problem was in leave nothing to give it, and are
fixed; the review shows the person that row.

Otherwise it says **still there**, or **gives another**, with the
diagnostic. An answer whose rows together are not fixed is to land no
row: the part says why, and still says what reaches and what was
refused.

### The builders

Built in the second pull request. A `DiagnosticEntry` carries `fix`: the
word *Fix* its button shows, its name, *Ask a model to fix: Error:
Title* in each editor's words, and whether it is available; or `null`
where no model is given or `fixRefusal` refuses. `fixRefusal` is asked
of each problem once a report, not once a state. It is unavailable
while a run waits or a review is held, of either kind.

`editor.askFix(key)`:

1. asks the refusal again;
2. writes the description into the change part's box, in place of what
   was typed;
3. selects the problem's subject, and shows the properties, where the
   part stands;
4. runs the change, held with the problem.

0095's review draws the answer, its status saying whether the accepted
rows leave the problem gone. Apply is one batch, one undo step, labelled
as a fix. The problem is followed into the report as it stands by
report-ai's `fixProblemIn`, the verdict's own rule, wherever the report
moved while the model answered or under the review; where it is gone,
the fix ends and says so. Both builders draw the Fix after the
problem's own button, and a run started takes the keyboard where 0095's
Ask leaves it: on Ask, then Copy as a turn arrives.

### What does not change

- The change's briefing and its digest.
- Report's server.
- report-mcp.
- The Studio, but for its gate.
- report-core.

The relay's what-leaves sentence for `change` adds the problem's
sentence and where it stands, as the box shows them.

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
- **An account found only across the problem's own strings is not
  looked for.** Each is read alone, as the request reads its strings,
  and the description is sent as written: an account the detector would
  find only across a component's id, report-core's sentence, the pointer
  and the words between them leaves with it, as 0095 says of two strings
  of one report.
- **English in every editor.** The description is report-core's English,
  and a model's decline of it is English in every editor.
- **The box is overwritten.** Fix replaces what the change part's box
  holds, and undo does not bring it back.
- **One answer per Ask.** An answer that does not fix lands nothing, and
  the turn is not told why, so asking again is a new turn.
- **Ask after a fix asks a change.** Where a fix lands no row, or ends
  "The problem is gone already", its description stays in the box and
  the change's Ask is available: Ask sends those words as a described
  change, whose rows are shown with no verdict on the problem. Fix asks
  again as a fix; Ask asks the box's words as a described change.
- **A problem whose sentence changed reads as gone.** A fix ends "The
  problem is gone already" wherever the problem's identity changes, so
  a typo edited by hand into another error, with another sentence, reads
  as gone: that is the identity rule's, by which the verdict tells one
  problem from another. The new error is still listed in Problems.
- **One sentence twice in one subject.** Where a component, or a
  column, gives the problem's sentence twice -- its condition and a run
  each left unfinished, which the parser says alike -- a fix of the one
  asked about is still there while the other stands, and lands no row,
  though it mended what it was asked to: the verdict fails closed, since
  nothing a diagnostic carries tells the two apart.
- **A fix may remove what is broken.** Rows that remove the component
  or the aggregate the problem was in are fixed, as recommendation 6
  allows; the review shows the removal as its row, and it is the person
  who accepts it or not.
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
- **A problem counted in its subject, fixed where fewer are left.** As
  first built, the verdict counted the problem's code in its component
  and column and called a fix fixed where the count fell. Report-core
  gives every expression of a component one subject, so a mend of a run
  read as the fix of the component's condition while the condition stood
  broken. Rejected at the first pull request's review for its identity,
  its sentence among it, and none left.
- **The description read whole for an account.** Measured, it refused 11
  of 127 problems for an account nobody wrote, found across a pointer
  and the words beside it. Rejected for each string of the problem's own
  read alone.
- **A pre-check for the e-invoice**, the place taken out and held to
  `reachChanges`.
  - Measured on 16 December 2026 on `main` at `0f15bc0` over the 13
    starters' 59 places of *Context*, each broken and mended as there:
    each place was also taken out -- the condition removed, the run left
    out of its text -- and that report held to `reachChanges` alone
    against the broken one. Taking it out reached where the mend reached
    for all 26 conditions, 12 reaching and 14 not, and for none of the 28
    runs whose mend reaches: taking out a broken run reached nothing.
    Rejected.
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

An independent review of the first pull request, on 17 December 2026,
found one rule wrong and the evidence of others thin, and each was put
right before it merged:

- **The verdict.** As first built, it counted the problem's code in its
  component and column and called a fix fixed where the count fell, and
  report-core gives every expression of a component one subject: a mend
  of a run beside the broken condition read as the condition's fix. It
  now finds the problem by 0095's identity, its sentence among it, and is
  fixed only where none is left, as *What a fix is* says; the cost it
  leaves, one sentence twice in one subject, is said under
  *Consequences*.
- **Each string's account read** is held by a case of its own: a
  column's id, and report-core's sentence quoting an aggregate's id at a
  rounding, beside the component's id. The hint's read, which no hint
  reaches today, is held by a case whose hint is faked to hold an
  account, as *Which problems* says.
- **A removal is fixed**, and said; a translation a fix leaves unused is
  allowed and held by a case; the e-invoice's cost is held by the corpus
  loop, every mend refused there refused as reaching the e-invoice.
- **The pre-check's figure** names its set, its method and its date.
- **An aggregate's problem**, found where the verdict was first built
  by its pointer, which counts its place among the aggregates: rows
  that removed an aggregate before it, or removed it and put it again
  after the rest, left it broken at another place, and the verdict
  said fixed. It is found at its aggregate, by id, and nowhere once its
  aggregate is removed, as *What a fix is* says. A second review, the
  same day, found it.

At the second pull request's build, on 17 December 2026, four things the
design did not settle were settled:

- **The problem followed.** The design held the problem at the report
  it was asked of. A report edited, undone or redone while the model
  answers, or under the review, moves it: an aggregate's pointer counts
  its place. report-ai exports `fixProblemIn`, its verdict's rule for
  finding the problem again, so that the builder asks the verdict of the
  report as it stands and ends the fix where the problem is gone,
  rather than state that rule a second time. The rule and the briefing
  are unchanged.
- **The undo label** is *Fix a problem as a model proposed: 2*, by the
  count, not the problem's words: every label the history says is the
  catalogue's, bounded, and a problem's sentence quotes the report.
- **The box** shows the description in place of what was typed: the
  relay's sentence says what leaves "as the box shows them", and a
  person reads what the model is asked before it answers.
- **The start page's sentence.** As approved with the recommendations,
  "no AI writes, reads or checks what a PDF or a Word file prints", it
  was found untrue as written by this pull request's review: only the
  heading, "No AI at print time", carried the time; the page's next
  sentence says the builders' model writes words that print; and
  report-mcp's render check reads a drawn PDF's lines back to an agent,
  at design time. Asked, the owner chose on 18 December 2026 the wording
  scoped to the application's printing, "No AI at print time: when your
  application prints a PDF or a Word file, no AI writes, reads or checks
  what it prints", in all four languages, the rest of the paragraph as
  approved. report-mcp takes report-ai and draws a PDF with the
  renderer, for an agent, and is no package an application prints with;
  the guard holds that none of those -- the runtime, either renderer,
  report-signing -- installs report-ai.

### Watched failing

On 17 December 2026, under Node 24.21.0 on Windows 11 on an Intel
i9-10900K, after the second review, report-ai's `src/change/fix.test.ts`
was run with `--maxWorkers=1` against `change/fix.ts` as the review's
first correction built it, then against each fault below put into the
file alone, the file put back and compared byte for byte before the
next. Every fault failed at least one case; the cases each failed:

| Fault | Cases that failed |
| --- | --- |
| The verdict as the review's first correction built it, the new cases run against it | an aggregate's problem found where the rows remove an aggregate before it, where they remove it and put it again, and nowhere once they remove it |
| `example-payment-part` offered | the codes decided code by code; none of an e-invoice's, the QR-bill's or a language's offered; a code not offered refused by its group |
| The place's comparison taken out | the corpus's typos offered exactly where shown; the QR-bill's amount; a code's content, a computing aggregate and a withheld condition |
| A problem naming a language not refused | a problem that names a language |
| None of the problem's own strings read for an account | a component's id, a column's id, a sentence quoting an account and a hint holding one |
| The description read whole for an account | the corpus's typos offered exactly where shown; a code's content, a computing aggregate and a withheld condition; each string read alone; the description pinned with its hint, its component and its column |
| The problem found again by its code in its component and column, not its identity | the problem found again by its sentence |
| The verdict blind to what is new | another error or a new warning said |
| The verdict refusing a language's word | a language's missing word allowed and said; a translation left unused allowed and said |
| The verdict fixed where fewer of the problem are left, not none | still there where its subject gives its sentence twice; fixed where the rows remove what the problem was in; nowhere once the rows remove its aggregate |
| The problem's component and column not selected | the description pinned with its hint, its component and its column |
| The compiler's hint left out of the description | the description pinned with its hint, its component and its column |
| Report-core's sentence not read for an account | a sentence quoting an account |
| The compiler's hint not read for an account | a hint holding an account |
| The component's id not read for an account | a component's id |
| The column's id not read for an account | a column's id |
| A language's unused translation refused | a translation left unused allowed and said |
| A problem about no component found again by its code alone, not where it points | a problem about no component found again by its pointer |
| An aggregate's pointer not followed to its aggregate by id | an aggregate's problem found where the rows remove an aggregate before it, where they remove it and put it again, and nowhere once they remove it |
| A removed aggregate looked for at its old place | nowhere once the rows remove its aggregate |

The first correction's verdict failed the third aggregate case too: it
found the removed aggregate's problem where another broken one had
moved into its place, and said still there. The faults of the first
commit and of the first correction were watched failing the same way
on 16 and 17 December 2026; the table above replaces theirs, since the
verdict they put faults into is no longer the one built.

On 17 December 2026, under Node 24.21.0 on Windows 11 on an Intel
i9-10900K, the second pull request's cases were run with
`--maxWorkers=1` against each fault below, put into the file alone and
the file put back before the next; each builder's after its package was
built again where the suite reads it built:

| Fault | Suite | Cases that failed |
| --- | --- | --- |
| `fixProblemIn` looking for the problem in the moved report by the moved report's own pointers | report-ai's `fix.test.ts` | an aggregate's problem found at its pointer in the report as it stands |
| `fixProblemIn` giving back the problem as asked | report-ai's `fix.test.ts` | an aggregate's problem at its pointer; a component's problem by its sentence where the component moved |
| `fixOffers` asking `fixRefusal` again for every state | report-builder-core's `change-fix.test.ts` | report-ai asked once a report |
| A fix's rows kept where together they do not fix it | report-builder-core's `change-fix.test.ts` | no row where the problem is left there; no row where another is given |
| The problem not followed into the report as it stands | report-builder-core's `change-fix.test.ts` | the problem followed, and the fix ended where it is gone |
| The status silent while no row is accepted | report-builder-core's `change-fix.test.ts` | the status as rows are accepted; the problem followed |
| The properties not shown by `askFix` | report-builder-core's `change-fix.test.ts` | the description, the selection and the properties |
| The Fix not taking the keyboard to the change's Ask, in React | report-builder-react's scenarios | the condition typed broken, fixed and undone, in three languages |
| The same, in Angular | report-builder-angular's scenarios | the condition typed broken, fixed and undone, in three languages |
| The Fix named as the problem's own button, in React | the Studio's `journey.test.tsx` | a problem's Fix in the Studio |
| `diagnostic-fix` listed and drawn by no state the parts test draws | report-builder-angular's `parts.test.ts` | every part listed, and no other |
| `askFix` not writing the description into the box | report-builder-core's `change-fix.test.ts`, `relay-turn.test.ts` and its scenarios against the model alone | every case that asks a fix and has it answered, in each suite and, for the scenarios, each language; the relay's sentence checked against a fix's request |
| Every problem offered Fix | report-builder-core's `change-fix.test.ts` and its scenarios against the model alone | no Fix beside a problem report-ai offers none for; report-ai asked once a report; the condition typed broken, its warning listed without Fix, and the QR-bill that pays SIX's example account, in three languages |
| Apply labelled as a described change's | report-builder-core's `change-fix.test.ts` | rows that fix it applied as one step labelled for a fix |
| The Fix named as the problem's own button, in React | the install gate's `structure-fix.ts`, run against the React builder's source from a test written for it and deleted | a Fix offered, and a Fix unavailable while one is asked |
| The start page's guard as the first pull request left it | the pages' `limits.test.ts` | the absence of AI held to the packages that take report-ai, report-builder-core's values of it now holding a fix's |
| Fix available while a review of either kind is held, only a waiting run making it unavailable | report-builder-core's `change-fix.test.ts` | unavailable while a run waits or a review is held, of either kind |
| The answer judged against the report the fix was asked of, not the report as it stands | report-builder-core's `change-fix.test.ts` | the problem followed, a problem of its own made by hand while the model answered |
| `fixOffers()` made again in every state | report-builder-core's `change-fix.test.ts` | report-ai asked once a report, counted through an editor |
| The change's Ask asking again as the fix the box was written for | report-builder-core's `change-fix.test.ts` | the description left in the box asked as a described change |
| The problem followed by its code and its component, not its identity | report-builder-core's `change-fix.test.ts` | an error edited into another sentence ending the fix as gone |
| report-ai in report-signing's manifest, then report-builder-core in the runtime's | the pages' `limits.test.ts` | the absence of AI, naming the package that installs report-ai |

On 20 December 2026, under Node 24.21.0 on Windows 11 on an Intel
i9-10900K, the third pull request's gate was run in Chromium in both
builders against the built Studio served as the browser gate serves
it, the translation's and the change's checks before it, at 1440, 1366
and 320 pixels wide, and every check held; its checks took 7.3 to 9.9
seconds in each builder at each width. Then its checks alone were run at
1440 pixels against each fault below, put into the file alone, the
Studio built again over it, and the file put back before the next; the
last fault, in a sentence the gate reads from the catalogue the builder
draws, was run against the test that pins that sentence:

| Fault | Suite | Cases that failed |
| --- | --- | --- |
| `fixVerdict` saying an answer that leaves the problem fixed, its still-there line taken out | the browser gate's `gate-fix.mjs`, in both builders | an answer that leaves the problem there said so and offered as no row: the part offered it as one step to review, with every step accepted the problem gone; the gate stopped at its next press |
| `fixOffers` offering every problem a Fix | `gate-fix.mjs`, in both builders | the QR-bill's example account listed without a Fix, two problems offering one; the problem gone from Problems with its Fix, one still offering one |
| `askFix` not writing the description into the change's box | `gate-fix.mjs`, in both builders | Fix asking a model, its turn drawn: with the box as it was, empty, no turn was drawn, and the gate stopped there |
| The turn's sentence of what leaves no longer naming a fix's problem, in English | report-builder-core's `relay-turn.test.ts` | the sentence pinned in English; the gate, which reads it from the same catalogue, cannot fail on a reword of it |

## The build

1. **report-ai's fix**, built: `change/fix.ts`, its table,
   `fixRefusal`, `fixDescription`, `fixRequest` and `fixVerdict`,
   exported from the package; `proposal.ts`'s `identity` and `newDiagnostics` shared
   within it; their tests over the corpus; the install gate's `fix.ts`
   and the README's example of its lines; this record and its entries.
2. **The builders**, built:
   - in report-ai: `fixProblemIn`, and the install gate's `fix.ts`
     following the problem through an edit and its undo;
   - in report-builder-core: the entry's Fix, `askFix`, the run held with
     the problem (`change-fix.ts`), the verdict and the status, the words
     in `text-change-*.ts`, the relay's sentence, `scenario-fix.ts` and
     the README's structure;
   - both builders drawing Fix, and the install gate's `structure-fix.ts`
     holding what both draw to that README;
   - parity in jsdom, and the journey's audit of a Fix;
   - the start page's absence reworded in four languages.
3. **The browser gate**, built: `gate-fix.mjs`, the steps it shares with
   `gate-change.mjs` and `gate-translate.mjs` moved into `gate-carry.mjs`,
   and the parity states in Chromium; this record's Status marked built.

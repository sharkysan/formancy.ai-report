# 0087 — In the Studio a person carries the model's turn, and the same reader reads the pasted answer

- **Status:** accepted when its pull request merges; numbered while 0083 to 0086 were held for the branches that bring a model's turn, and merged after [0088](0088-an-agent-gets-reports-checks-over-the-model-context-protocol-from-a-server-of-reports-own.md), [0089](0089-the-mcps-render-check-reads-the-pdf-back-with-pdfjs-at-the-corpuss-pin-the-first-published-package-that-carries-it.md) and [0090](0090-a-preview-opens-a-report-that-carries-a-qr-bill-with-its-slip-in-view-and-nothing-moves-the-paper-after.md); the Studio's chat, Claude at its front door, the owner's decision of 28 November 2026; extends [0013](0013-the-studio-is-the-same-room-and-its-pictures-are-taken-by-a-script.md), whose Studio it gives a model, and [0086](0086-a-person-reviews-a-models-translation-word-by-word-in-either-builder-and-applies-what-they-accepted-as-one-undo-step.md), whose `ReportEditorOptions.model` it widens to a relay; reads again the start page's guard of [0056](0056-the-start-page-leads-with-a-card-for-each-topic-report-is-built-around-every-card-on-the-site-names-the-tests-it-rests-on-and-no-page-compares-report-with-another-product.md), under which report-builder-core makes a relay and reads a request for the scenario that carries a turn by hand; keeps [0023](0023-the-studio-and-the-pages-serve-their-own-faces-and-ask-no-other-site-for-anything.md) and [0051](0051-the-demo-is-served-under-a-content-security-policy-that-admits-its-own-files-alone.md) as they are; follows formancy.ai 0160, 0163 and 0167; extended by [0092](0092-every-narrow-no-break-space-intl-writes-into-a-formatted-value-prints-as-a-no-break-space.md), under which the runtime prints every U+202F Intl writes as U+00A0, so that the Preview prints the invoice in French in Chromium, and the gate checks its heading on the paper
- **Date:** 2026-11-29
- **Deciders:** Daniel Bacher
- **Verified by:**
  - **The relay.** report-ai's `turn/relay.test.ts` and
    `turn/against-formancy.test.ts` (0083): one turn at a time, a second
    ending `busy`; a paste with no object keeping the turn waiting unless
    sent anyway; a stop clearing the turn; the same answers as formancy's
    relay for the same pastes.
  - **What leaves, said.** `packages/report-builder-core/src/relay-turn.test.ts`
    pins the relay's sentence for a translation, in English, Swiss German
    and Swiss French, beside the list of what it claims, and checks each
    claim against the request the run builds: every word the language
    lacks by its source, each with where it stands, an expression's type
    and the names it reads, and the language's words so far, are in it;
    the run is handed the report and the language alone, by type, and no
    parameter's value, no text of the payment part and no text of the
    e-invoice is in it, a bill's message among them left for a person.
  - **What a turn shows.** The same file: the request as one text, the
    briefing, a blank line and the user part, Copy copying it, and which
    turn of how many; on a retry what was wrong alone, the whole request
    the second choice, and the answer box empty again; a paste with no
    object refused as `no-object`, the turn kept, said by the relay's own
    live region and not the editor's, Use it anyway offered until the
    paste is edited and refused where it is not offered, and sent anyway
    telling the model; Check with nothing pasted unavailable and refused;
    a copy made said, a refused one showing in the request box what it was
    to write, and one of no turn waiting changing nothing and said
    nowhere; an answer pasted held for review, the turn gone; a stop taking
    the turn; the turn drawn only under its run's language; each turn
    counted from 1; the chat a link carrying nothing of the request, none
    where the host names none; a chat that is no http or https link, a
    relay of another shape and an ask beside a relay refused as the editor
    is made; what a listener throws as a turn arrives thrown by
    `askTranslation` once its run ends, the turn kept and the answer then
    pasted held for review; a relay that tells of one turn twice not
    starting it over, and one that finds nothing waiting when Check
    reaches it said so; `relayTurnArrived`, a gap with none no new turn; a
    relay holding another turn than the editor's handed nothing by Check;
    a host's `ask` drawing no turn and refusing a
    turn's actions; and a disposed editor following its relay no more.
  - **Both builders.** The scenario of `scenario-translation.ts` that
    carries a turn by hand, `{ relay: true, chat }` its model, run by
    `report-builder-react`'s and `report-builder-angular`'s
    `scenarios.test` with axe over the end in three languages, and by the
    core's `scenarios.test.ts` against the model: French asked for, the
    keyboard on Copy, described by which turn it is, the report's own
    language chosen and French again from the switch, the turn found again
    and the keyboard left on the switch, the request read from its box,
    what leaves said, the chat's link, a paste with no object and
    Use it anyway offered until it is edited, the answer pasted with
    `fill`, Check this answer, the review with the keyboard on Apply,
    Apply and Undo. Each builder's
    `relay.test` names the turn, its boxes, its buttons and its live region
    in the catalogue's words in each language, the link opening in a new
    tab with `noopener noreferrer`; presses every Copy, the first turn's
    and a retry's two, with `fetch`, `XMLHttpRequest`,
    `navigator.sendBeacon` and `window.open` spied, none called, the
    clipboard holding what each copies; a refused clipboard selecting the
    request's text and saying so, and a second refusal of the same text
    selecting it again; Use it anyway drawn only after a paste with no
    object and gone once the paste is edited, and pressed, the next turn
    asking for what was wrong; and a turn arriving taking
    the keyboard to Copy, where one found waiting as the pane is shown
    again leaves it on the control the person used (formancy.ai 0163),
    and the properties shown from the toolbar putting it on their form's
    first field, never a box of the turn above it.
    The Angular builder's `relay.test` holds the turn's host hidden, with
    no hook and no name, while no turn waits, so that it takes no room in
    the part's row, where React's draws nothing; `css.test.ts` the turn's
    live region drawn muted, out of reach of the rule for its sentences.
    The Angular builder's `parts.test.ts` holds the relay's hooks to
    `REPORT_PARTS`; the install gate's `structure-translation.ts` what
    both draw on a server of a turn waiting, from the tarballs, to
    report-builder-core's README.
  - **The Studio.** `apps/studio/src/workspace.test.ts`: each starter's
    editor a relay of its own, naming the chat, two starters' turns
    waiting at once and neither ended busy. `studio.test.tsx`: a turn
    asked in React, Copy putting the request on the clipboard, the turn
    waiting in Angular after the switch with the keyboard left on the
    switch, the answer pasted there, reviewed, applied, printed in French
    and undone, and from the Copy to the answer checked no `fetch`, no
    request, no beacon and no window opened. `parity.test.tsx` compares
    the two trees with the turn waiting, a copy the browser refused, a
    paste with no object and Use it anyway, and the answer pasted, each
    held of the editor before the comparison; `journey.test.tsx` audits
    both builders with the turn waiting and the review held, carried
    through the Studio's own relay.
  - **The start page.** `apps/pages/src/limits.test.ts` holds what
    report-builder-core's source calls of report-ai to `createRelay`,
    `createStop`, `proposeTranslation`, `translateMissing` and
    `translationRequest`: the run, its proposal and a stop, and for the
    shared scenario that carries a turn by hand a relay, which asks
    nothing of its own, and the request it shows, which asks nothing at
    all.
  - **In Chromium.** `apps/studio/scripts/gate-translate.mjs`, run by the
    browser gate's journey in each builder on the invoice: French added,
    the turn asked for and the keyboard on Copy, the request copied and
    read back from the clipboard, holding the invoice's title and none of
    the values of its data or its QR-bill, the chat's link at its front
    door and opening in a new tab, an answer pasted, the review applied,
    French lacking no word, as the bar's switch names it, and undone; and
    no request, the page's or a window's, but GETs without a query of the
    files the build wrote, no window opened, no WebSocket and no connection
    hint, through all of it. Seen failing, on 29 November 2026, with the
    React builder's Copy made to open the chat itself: the check named the
    window opened at `https://claude.ai/new` and the requests it made. The
    Preview printing the French heading is checked by none yet, and the
    gate says why (`PRINTS_IN_CHROMIUM`): Chromium groups fr-CH's digits
    with U+202F, where Node writes an apostrophe, and the Studio's Roboto
    has no glyph for it, so the renderer refuses the French invoice's
    amounts of a thousand or more, a gap of the runtime's formatting and
    the renderer's faces that the gate found, and no gap of the turn. `gate-parity.mjs` compares the two
    builders' trees in every starter, a language added, with the turn
    waiting, a paste with no object and Use it anyway, and the review the
    answer pasted brings.
  - **Seen failing on 29 November 2026**, each fault planted in the
    source and the file put back: the request box showing what is asked
    without the briefing (three `relay-turn.test.ts` cases); an edit that
    kept Use it anyway (the paste with no object's case); what a listener
    threw as a turn arrived thrown into the relay, which ended the run as
    a model not reached (the listener's case, once it waited for the
    run's turn to settle, which it first did not); the English sentence of
    what leaves saying the request carries the report's data (the English
    pin); one relay for the page, given to every starter's editor
    (`workspace.test.ts`'s case); in React and in Angular, a Copy that
    opened the chat itself (the Copy case), every turn taking the keyboard
    to Copy, a turn found waiting among them (the two focus cases), a
    refused copy selecting nothing (the refusal case), and the keyboard
    handed on to Ask as the checked turn went, before the review was drawn
    (the scenario that carries a turn, in each language); in React, the
    properties' first field any field of the pane, the request box among
    them (the case of the pane shown from the toolbar); in Angular, the
    turn's live region drawn without its hook (`parts.test.ts`); and the
    start page's guard with report-builder-core's old list of what it
    calls of report-ai.

## Context

The Studio, online at formancy.ai/report/, asks no site for anything:
the browser gate fails on any request or connection hint to another origin
(0023), and the demo's policy refuses every connection (0051). A real model
behind a key would break both and put a vendor, a key and a call on every
visitor's behalf into a static page, which formancy.ai rejected for its own
playground (formancy.ai 0109, 0160).

Without a model, 0086's review is a feature in a package and nowhere a
visitor can reach. formancy's answer is a relay: the page shows the exact
request, the visitor carries it to a chat of their own and pastes the answer
back, and every check after the paste runs in the tab (0160). The relay is
an `AskModel` like any host's, so the run asks it, races it against the stop
and reads what comes back as it would a model's. Report's relay is
formancy's, held to it (0083), and 0083 left what a builder shows of a turn
-- formancy's `relayLeaves`, `RelayChat` and their words -- to the builders
for when one draws a turn.

## Decision

**In the Studio a person carries the model's turn through a relay, and
nothing after the paste differs from a host's model: the same run, the same
reader, the same review.**

- **A model may be a relay.** `ReportEditorOptions.model` is `{ ask }`, or
  `{ relay, chat? }`: report-ai's `createRelay`, which the run asks, and
  the chat the host names. A relay that is not report-ai's shape, a chat
  that is no http or https link, and an `ask` beside a relay are refused
  as the editor is made.
- **builder-core decides what a turn shows** (`relay-turn.ts`), as the
  state's `translation.relay` while the run waits under its language and
  the relay holds a turn: the request as one text, the briefing, a blank
  line and the user part, verbatim; on a retry the follow-up alone, with
  the whole request as the second choice; which turn of how many; the
  answer box's text, which `editRelayAnswer` holds for that turn alone;
  `answerRelay`, Check this answer or, once a paste was found to hold no
  object, Use it anyway, refused as `no-object` until then; `copyRelay`,
  what Copy wrote and whether the browser let it, a refusal shown in the
  request box for the person to copy by hand; and **what leaves with it**,
  a sentence for each kind of `REQUEST_KINDS` -- for a translation, the
  words the language lacks, of an expression among them its type and the
  names it reads, where each stands and its words so far, and none of the
  report's data, nothing of its payment part and nothing of its e-invoice.
  Each turn is numbered, so that a builder tells one arriving from one
  found waiting. What the editor's listeners throw as a turn arrives,
  which no action calls, is thrown by `askTranslation` once its run ends,
  never into the relay. Every word is in the three catalogues.
- **Both builders draw it**, inside the part, after its live region: a
  region named by its heading, which turn it is and what to do, what
  leaves, a read-only request box, Copy, a retry's whole request, the
  chat's link, an answer box, *Check this answer*, *Use it anyway* only
  after a paste with no object, and its own live region. Copy writes the
  clipboard; refused, the request's text is selected and the live region
  says so. A turn the part has not drawn takes the focus to Copy,
  described by the turn; one found waiting when the part is drawn, or
  drawn before another language hid it, leaves the focus where the person
  put it (formancy.ai 0163): a gap with no turn is no new turn, the rule
  decided once in report-builder-core's `relayTurnArrived`, which both
  builders and the core's run of the scenarios keep. Once the answer is checked, the
  keyboard waits for what the run comes to -- the review's Apply, or the
  next turn's Copy -- rather than land on Ask first; and the properties'
  first field is their form's, never a box of the turn above it.
- **A chat is the host's to name**, a link opened in a new tab with
  `noopener noreferrer`, carrying nothing of the request; a host that names
  none gets no link. **The Studio names Claude at `https://claude.ai/new`**,
  as formancy.ai's playground does, `STUDIO_CHAT` in `workspace.ts`: the
  owner's answer of 28 November 2026, "Ja, wie formancy.ai".
- **Each starter's editor has its own relay** (`workspace.ts`), so a turn
  waiting on one starter never makes another's busy, and a turn asked in
  React waits in Angular, since the editor outlives the switch.
- **Nothing is sent.** The Studio's policy and gate are unchanged, and the
  gate carries a turn through each builder while it counts.

## Consequences

**What it buys.** A visitor can try a model's translation on the Studio with
a model of their own, and watch every check run on its answer: the format's,
the compiler's, the review. A host whose page may not call a model has the
same: a relay, and a chat of its own or none.

**What it costs.** **The request leaves with the person**: Copy puts the
report's words, their places, an expression's names and the language's
words so far on the clipboard, and pasting it into a chat gives them to
that service under the visitor's account and terms. The Studio says so in
the sentence of what leaves; it does not call it private. **A pasted answer
is not bound to the request it answers**: an answer from another chat,
another report or a person's hand is read like any, and only the review and
the keys -- a key the request did not hold is dropped -- defend against it.
Each turn is two pastes by hand, and up to three turns a run. **The
sentence is pinned, not parsed**: reworded in any language, its case fails
and the list of claims has to be read again, which makes the reading
unavoidable and not correct. The clipboard needs the browser's leave and a
secure context, measured in Chromium alone. A link to a chat is a page on
another site, whose records of the visit are its own. The answer box hands
the editor every keystroke, which builds the state again each time, cheap
next to the run it ends in. Once an answer is checked, the keyboard stands
on the page for as long as the run takes to read it, before it goes to
Apply, or to the next turn's Copy. The part, which a model's
editor draws at the top of the properties pane whatever language is edited
(0086), is now in every starter's properties in the Studio, an empty group
with its silent live region where the report's own language is edited.
report-builder-core's source now calls report-ai's `createRelay` and
`translationRequest`, for the shared scenario alone, and the start page's
guard lists them.

**What it forecloses.** A model the Studio calls itself, and a request put in
a link's address.

## Alternatives considered

**A model behind a key in the Studio.** Lost, as formancy lost it (0109,
0160): a vendor, a key and a call on every visitor's behalf, from a page
that promises none.

**A proxy on the Studio's own origin.** Same-origin, so the gate would pass;
lost because the site would then operate a model service, with a key to
keep and calls to pay for and limit.

**One relay for the page.** formancy's playground has one; here a turn
waiting on one starter would make every other starter busy, for a page that
keeps a session per starter.

**The answer box the builder's own**, as formancy's pane holds its paste.
Lost because whether Use it anyway is offered, and when an edit takes it
back, would then be decided in each builder; held by the editor for the
turn, it is decided once and the core's run of the scenarios reaches it.

**The request in the chat's address.** A report's words in a browser's
history, a server's log and a referrer, and a long one does not fit.

**A dialog that asks the visitor to play the model.** formancy's first
stand-in (0109), superseded by its relay (0160): a line of the request, a
line of an answer, and nothing a visitor could carry to a real model.

**No chat named.** The owner's to choose; named as formancy.ai's playground
names it, so a visitor who used one Studio finds the other's link where it
was.

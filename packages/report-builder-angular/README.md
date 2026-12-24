# @formancy/report-builder-angular

Formancy Report Studio's report editor for Angular, written natively: standalone
components, signals and `OnPush`, running without zone.js. It renders
[`@formancy/report-builder-core`](../report-builder-core/README.md)'s state and
sends that package's actions back. It decides nothing of its own about a
report: which key does what, what may go where, what is available, how a field
is labelled and what it is called in German are all report-builder-core's. The
React builder renders the same state, and neither builder depends on the other
([0012](../../docs/decisions/0012-the-builders-are-native-and-share-one-session.md)).
Nothing of React is in this package's dependency closure (plan 21). The package
suite walks the installed tree to show it, and
`scripts/finalize-angular-dist.test.mjs` reads the built code.

## Use

```ts
import { Component, OnDestroy } from '@angular/core'
import { ReportBuilder } from '@formancy/report-builder-angular'
import { createReportEditor } from '@formancy/report-builder-core'
import { openReportSession } from '@formancy/report-core'

const opening = openReportSession(definition)
if (!opening.ok) throw new Error('not a report')

@Component({
  selector: 'app-studio',
  imports: [ReportBuilder],
  template: `<report-builder [editor]="editor" />`,
})
export class Studio implements OnDestroy {
  // The host makes the editor and disposes of it. The builder only listens.
  readonly editor = createReportEditor(opening.session, { locale: 'de-CH' })

  ngOnDestroy(): void {
    this.editor.dispose()
  }
}
```

The host page dresses it. It imports `@formancy/themes`' `workbench.css`
first, then `@formancy/report-builder-core/report-builder.css`. This package
ships no stylesheet and no component styles. Its elements carry only the
`data-report-part` hooks, their `data-*` states and the workbench's classes
that the core's stylesheet selects by, so the Angular and React builders are
dressed by the same rules.

**The document and its undo history are the session's.** A builder subscribes
to its editor while it is mounted and unsubscribes when it is destroyed. A
builder destroyed and made again over the same editor shows the same document
and can undo what the first one did, and the editor's `listenerCount()` is back
where it started. Given another `[editor]`, the builder draws and acts on the
new one and lets the old one go. Plan 21's switch (edit, put the builder and
its editor away, undo in a builder in another language, switch back, redo)
runs in `src/builder.test.ts` over one session. Its React half is the React
builder's suite and report-builder-core's model test.

## What it renders

Exactly the structure report-builder-core's README sets out under *What a
builder renders*, which the React builder renders too: a region named
"Report editor" with a bar above the panes (the title, the switch between
the report's languages where it is written in more than one, and the
toolbar, in the core's four groups), the outline and the data the report
reads (0106) sharing the first column, with the place chooser floating over
it, the design view -- or the host's view in its place -- the
properties and the problems sharing the third column, and a bar below with
the live region. Every name comes from the core's catalogue in English,
Swiss German and Swiss French.

What is Angular's own:

- **The element is the editor's root.** `<report-builder>` carries the
  root's role, name, hooks and `data-panel` through a host directive,
  `ReportEditorRoot`.
- **The page edited on itself** ([0108](../../docs/decisions/0108-a-texts-words-are-typed-and-a-width-is-drawn-in-the-design-view-through-the-properties-own-fields.md)) is drawn by
  `ReportCanvas`, so a host that arranges the parts itself has it with the
  design view: an edge follows the pointer on the window until it lets go,
  and a word is written as its field is left.
- **Focus moves after a render.** An action that moves focus asks the root,
  and the root moves it in `afterEveryRender`, once what the action changed
  is in the document. Every action comes from one of the builder's own
  listeners, which marks the view for check, so a render follows even an
  action that changed nothing.
- **The host's view is a template.** A host whose editor was made with a
  view of its own gives it as `<ng-template reportHostView>`, and the builder
  stamps it into the design view's place while the editor's `view` is the
  host's
  ([0029](../../docs/decisions/0029-the-preview-stands-in-the-design-views-place-where-it-does-not-fit-beside-the-builder.md)):

  ```html
  <report-builder [editor]="editor">
    <ng-template reportHostView><app-preview /></ng-template>
  </report-builder>
  ```

  A template, not projected content, because Angular makes projected
  content once whether its slot is drawn or not: the host's view lives only
  while it is drawn, and the toolbar's Design view destroys it. The builder
  stamps it with `@angular/core` alone, since `NgTemplateOutlet` is
  `@angular/common`'s, which is not this package's peer. A key pressed in
  it is the host's.
- **Images a person adds** need nothing of the host but the editor's
  store (`createReportEditor`'s `images`, [0033](../../docs/decisions/0033-a-person-adds-an-image-in-either-builder-and-the-host-keeps-its-bytes.md)): the insert menu draws Add
  image… after Image, and beside the menu stands the hidden file input, an `<input>` the
  `ReportImageChooser` directive holds, which Add image… opens in the same
  click once `chooseImage` is done; the file chosen is taken, the input
  cleared, and handed to `editor.addImage`. The report's own properties
  list its images, each with its Remove, which puts the keyboard on the
  first field only once the image is gone (`ReportEditorRoot.attempt`).
- **A report's QR-bill is selected and edited like a component**
  ([0039](../../docs/decisions/0039-a-person-selects-a-reports-qr-bill-and-edits-it-field-by-field-in-either-builder.md)): its row stands in the outline after the regions, its band
  on the canvas selects it with a click, and the properties draw its
  fields and its parties as groups, each a `group` named in the editor's
  words with its one button, which keeps the keyboard as its words change.
  A field is `ReportPropertyRow`, drawn by itself or in a group from one
  template, since `NgTemplateOutlet` is not this package's to use. Add
  QR-bill takes its own button away, and the keyboard goes to the bill's
  IBAN, the first field, as it does when a Remove takes its row.
- **A report's e-invoice is selected and edited the same way**
  ([0044](../../docs/decisions/0044-a-person-edits-a-reports-e-invoice-in-either-builder-one-term-a-field-in-groups.md)): its row stands after the bill's, and its properties
  are groups -- the parties, the seller's contact, each VAT category, the
  list's Add, the lines, the payment instructions, an XRechnung's own
  terms -- each with its buttons, one with nowhere to go `aria-disabled`
  and still sent. Where a button's action says where the keyboard goes
  once it is done (`then`), the root puts it there after the render
  (`ReportEditorRoot.attempt`, a `group` focus): a category moved keeps
  it on the same button of the group it went to, one removed hands it to
  the list's Add, and one added to its first field.
- **A report written in several languages**
  ([0063](../../docs/decisions/0063-a-reports-own-words-are-written-in-each-language-it-declares-and-a-render-names-the-one-it-prints-in.md))
  has a switch between them in `<report-builder>`'s bar, a native
  `<select>` beside the title that dispatches `setLanguage`, drawn only
  while the report declares more than one; a language is added from the
  report's own properties, its Languages group's Add language. In another
  language than the report's own, a field at a word writes its
  translation, `ReportPropertyRow` drawing its note under it and
  describing it by it, and a box or a field whose word is missing there
  is marked `data-missing`, the box described as missing by its `title`.
- **A text's words and values are one field** (`sentence.ts`,
  [0118](../../docs/decisions/0118-a-texts-words-and-the-values-among-them-are-typed-as-one-sentence-a-value-one-character-of-it.md)): an
  element the browser edits, each value in it a chip, and a menu of the
  values that may be put in. The builder reads the string from the DOM after
  each input and says where the caret is; what a key, a paste or a value
  makes of it is report-builder-core's.
- **What is selected is set below or above the line from its group**
  ([0061](../../docs/decisions/0061-a-paragraphs-run-may-be-set-below-or-above-the-line-in-any-character-its-face-draws-and-prints-only-beside-a-run-on-the-line.md)): the sentence and each value are a group with two
  buttons, Subscript and Superscript, each showing its word, named after its
  group by `aria-label` ("Text, subscript") and `aria-pressed` as it is set.
  Pressed, one adds what its group's field has selected and the text it is of
  to the action, by what the report holds at that moment, which Angular may
  not have drawn yet; the editor decides what it sets, and
  `ReportEditorRoot.attempt` puts the keyboard where the outcome's `then`
  says. A value's field is a select, and the value is set whole.
- **A change described in words, reviewed step by step** ([0095](../../docs/decisions/0095-a-change-a-person-describes-in-words-is-proposed-by-a-model-as-commands-each-held-in-order-and-reviewed-row-by-row-beside-the-pdf-it-would-print.md)),
  where the host gives the editor a model: `ReportChange`, at the foot of
  the properties pane under a model's translation, a group named by its
  label holding the box the change is described in, Ask, which calls
  `editor.askChange()`, Stop while the model is asked and the part's own
  live region; and `ReportChangeAnswer`, above the form while an answer is
  held ([0104](../../docs/decisions/0104-the-properties-stand-first-in-their-pane-a-model-is-asked-at-its-foot-and-answers-above-them-and-the-problems-are-counted-in-the-bar.md)), which a host that arranges the parts itself
  places too: what a proposal never changes, a list said before the rows, the
  review -- a region named by its heading, a list of the rows, each its
  step, its summary, what it changes and its new warnings, with a toggle
  named by its step and its summary, `aria-pressed` as it is accepted and
  described by why it was refused, Accept all, Apply and Review again --
  the notes under it and Discard. Its rows are a list, not a table, since
  a step has no column in common with another. A toggle's focus, and a
  click on it, select what the row changes where the report holds it
  already. Over an editor given no model it draws nothing. Once the
  button the keyboard stood on there is gone, the root puts the keyboard
  on Apply, else an Ask that asks, else the box, which Apply clears for
  the next change (`ReportEditorRoot`'s `change` focus).
- **A problem's Fix** ([0097](../../docs/decisions/0097-a-problem-report-core-finds-is-fixed-by-a-model-as-a-described-change-asked-only-where-its-place-is-shown-and-shown-only-where-its-rows-leave-it-gone-and-nothing-new.md)), where the host gives the editor a
  model: after a problem's own button in `ReportProblems`, a button
  showing *Fix*, named for the problem ("Ask a model to fix: Error:
  Introduction") and described by its sentence, `aria-disabled` while a
  model's run waits or its review is held. It calls the root's `askFix`,
  which calls `editor.askFix(key)` and, once a run started, puts the
  keyboard on the change's Ask, then on Copy as a turn arrives; a Fix
  refused keeps it.
- **A model's translation, reviewed word by word** ([0086](../../docs/decisions/0086-a-person-reviews-a-models-translation-word-by-word-in-either-builder-and-applies-what-they-accepted-as-one-undo-step.md)),
  where the host gives the editor a model (`createReportEditor`'s
  `model`): `ReportTranslation`, at the foot of the properties pane, a
  group named by its label holding Ask, which calls
  `editor.askTranslation()`, Stop while the model is asked and the part's
  own live region; and `ReportTranslationAnswer`, above the form while an
  answer is held (0104), which a host that arranges the parts itself places
  too: the review -- a region named by its heading, a table of the
  rows, each with a toggle named by both texts and `aria-pressed` as it is
  accepted, Accept all, Apply and Review again -- the notes under it, a
  list named by the state, and Discard. The focus moving to a row's toggle
  selects where its word stands, and so does a click on it, which Safari
  and Firefox on macOS do not follow with a focus: the toggle takes the
  focus itself, so that the keyboard stays on it. Over an editor given no
  model it draws nothing, not even its group, so a host that places it
  itself places nothing there. Once the button the keyboard stood on there
  is gone -- Apply done, Stop as the run ends, Review again, Discard --
  the root puts the keyboard on Apply, else Ask, else the language switch,
  else the first field, after the render (`ReportEditorRoot`'s
  `translation` focus).
- **A turn a person carries** ([0087](../../docs/decisions/0087-in-the-studio-a-person-carries-the-models-turn-and-the-same-reader-reads-the-pasted-answer.md)),
  where the editor's model is a relay: `ReportRelay`, inside the part
  whose run waits on it, a translation's or a described change's, which
  hands it the turn as `[reportRelay]`, after the part's live region, a
  region named "Take this request to a model"
  holding which turn it is and what to do, what leaves with the request,
  the request in a read-only box, Copy -- on a retry what was wrong, and
  the whole request beside it -- the link to the chat the host names,
  opened in a new tab with `noopener noreferrer`, the answer box, Check
  this answer, Use it anyway once a paste held no object, and its own live
  region. Its host element is the region itself, drawn with the part
  whether or not a turn waits, so that it tells a turn arriving, which
  takes the keyboard to Copy, from one found waiting or drawn before
  another language hid it, which leaves it where it was, by
  report-builder-core's `relayTurnArrived`; while none waits it is
  `hidden`, with no name and no hook, and takes no room in the part.
  Copy writes the clipboard and tells the editor; refused, the request's
  text is selected after the render. Once an answer is checked the root
  waits for the review's Apply or the next turn's Copy. It sends nothing
  anywhere.
- **Drag and drop is HTML's**, from the insert menu, from a canvas box or from an
  outline row, onto the sheet (the nearest place, `targetNear`, read inside
  the sheet's border) or onto a row (before or after it, `targetBeside`). A
  drag the editor did not start -- a file from the desktop -- is not
  accepted. React drags with pointer events instead, over the same places.

## A layout of your own

`<report-builder>` is the root directive and the parts in the workbench's
panes. A host that wants another arrangement puts the root on its own element
and the parts inside it:

```html
<div [reportEditor]="editor">
  <div reportToolbar></div>
  <div reportPalette></div>
  <div reportOutline></div>
  <div reportData></div>
  <section reportCanvas></section>
  <form reportProperties></form>
  <div reportProblems></div>
  <p reportStatus></p>
  <div reportPlaces></div>
</div>
```

`reportPalette` is Insert and its menu ([0109](../../docs/decisions/0109-what-a-person-inserts-stands-in-a-menu-of-four-groups-behind-one-button-in-the-outline-panes-header.md)), and `reportPlaces` the
place chooser: both float, so the element they stand in, or one around it, is
`position: relative`, as the workbench's pane is.

Each part is an attribute on the element it is, so the DOM has no wrapper
elements the React builder lacks. The bars, the switch between languages,
the panes' headers, the Report button and the problems' count are
`<report-builder>`'s template, not parts;
a host that arranges the parts itself writes its own, and draws its own
view where the state's `view` says, in place of `reportCanvas`. The parts inject
`ReportEditorRoot`, which holds the state as a signal and the editor's words.
It also routes key presses through `actionForKey`, dispatches, and moves
focus. `injectEditorState(editorSignal)` is the same signal for a host's own
views. It is set on each of the editor's notifications, not built with
`toSignal`, so no RxJS is needed. Its subscription is an effect's: it follows
the editor the input names, and is let go when the view is destroyed.

## Building

`pnpm --filter @formancy/report-builder-angular build` runs ng-packagr, which
compiles in partial mode into `dist/`, and then
[`scripts/finalize-angular-dist.mjs`](../../scripts/finalize-angular-dist.mjs).
An Angular library publishes from `dist/`, and ng-packagr's `dist/package.json`
is wrong there in four ways. The script fixes each of them:

- it rewrites `workspace:` ranges as pnpm publishes them;
- it sets `files` to what `dist/` holds, where the source's `["dist", …]`
  would pack no code;
- it drops the redirect into `dist/` from `publishConfig` and keeps `access`;
- it copies `LICENSE.md` and `NOTICE` into `dist/` as part of the build, so
  turbo's cache restores them.

It refuses a manifest whose `license` is not the source-available one.

ng-packagr type-checks the published sources against its own configuration,
with the library ES2018 and strict templates, and the build passes it no other.
So the sources stay within ES2018's library: no `flatMap`, no `Object.hasOwn`.
`pnpm typecheck` reads them with ES2023 and does not see this; the build does.

## Tests

`pnpm --filter @formancy/report-builder-angular test:coverage` runs them
under jsdom with zoneless change detection, as an application on Angular 22
runs.

- **Every `BUILDER_SCENARIOS` scenario**, in English, Swiss German and Swiss
  French. Each step finds elements by role and accessible name only, but an
  `upload`, which finds the hidden file input beside Add image… in the DOM,
  since it has no role, and a `selectText`, which selects characters with
  the field's own `setSelectionRange`, as this runner's keys move no caret
  (0061); and each scenario ends with axe over the whole page at WCAG 2.2 AA, as formancy.ai's
  conformance suite audits. A scenario left out, or a kind of step never
  taken, fails the file.
- **The accessible tree:** every element a person operates or reads is
  named, with every row of every kind selected in turn; the editor is a
  landmark with everything inside it (axe's `region` rule); boxes and places
  are pictures named as the outline and the chooser name them; rows say
  where they stand among their siblings. Each group, the form, the list,
  the statuses and the place chooser are named in the editor's words, never
  after text on the page, which Chromium would read in the stylesheet's
  capitals; jsdom applies no stylesheet, so that test reads from the DOM
  how each name is given, and a run's buttons' word beside their name and
  their pressed state (0061). The Studio compares this tree with the React
  builder's, in jsdom and in Chromium.
- **The builder's life:** destroyed and made again, given another editor, and
  plan 21's switch over one session.
- **Keyboard, panes, pointer and properties** behaviour beyond the
  scenarios, the keyboard kept on a problem when another is listed before
  it among them. Each property of every component kind is found by its role
  and name, and axe runs on each selection in turn.
- **The stylesheet's hooks:** the parts rendered are exactly `REPORT_PARTS`,
  the design view's and the host's view's together, since the two are never
  drawn at once, and a model's translation's, held for review by an editor
  given a scenario's model, whose notes say what was refused; the `data-*` states are exactly those `REPORT_ATTRIBUTES`
  lists, and the classes are only the workbench's.
- **The host's view**: a bare region in the design view's place, with the
  middle pane's `data-pane`, its own part, no workbench class and only the
  host's view in it, stamped while the region is drawn and destroyed with
  it. That test reads the DOM, for the reason the hooks' tests do.
- **Images**: `image-chooser.test.ts` gives the file input `files` and a
  `value` that behave as a browser's, where clearing the value empties the
  files, and holds the file taken before the input is cleared, the input
  cleared, a chooser closed without a file doing nothing, the keyboard on
  Add image… while an image is added and after, Enter and a click opening
  the chooser, no chooser where the editor takes no file, nothing drawn
  without a store, and the host's types offered; `properties.test.ts` holds
  the image rows. Space is not fired here; the Studio's browser gate
  presses it (`apps/studio/scripts/gate-images.mjs`).
- **A model's translation**: `translation.test.ts` holds every name the
  part gives -- its group, its live region, the review's region, each
  row's toggle and the word it shows, the columns -- to the catalogue's
  words in each language, read from the catalogue rather than the state,
  nothing drawn without a model, placed by a host over an editor given
  none drawing nothing at all, a click that focuses nothing selecting
  where a row's word stands, a toggle pressed counted on Apply, and
  Discard, and an undo that takes the review's language, sending the
  keyboard to Ask and to the first field.
  The scenarios walk the review with a scripted model (0086).
- **A described change**: `change.test.ts` holds every name the part
  gives -- its group, its live region, the box, its two lists, the
  review's region, each row's toggle and the word it shows -- to the
  catalogue's words in each language, read from the catalogue rather than
  the state; each row's step, summary, lines and warnings drawn in it;
  the part above the translation's and the form; a click that focuses
  nothing selecting what a row changes, and nothing for a row whose
  subject the report does not hold; the box held by the editor as it is
  typed into, Ask unavailable while it is blank; a relay's turn drawn
  inside the change's part; and nothing drawn without a model, nor by the
  part a host places over one. `parts.test.ts` holds its hooks to
  `REPORT_PARTS` with a review held, a toggle refused; the scenarios walk
  the review with a scripted model (0095).
- **A problem's Fix**: the scenarios hold it beside a problem a model may
  fix and nowhere else, its name and its description, the keyboard on
  Ask once it asked and on Copy where a turn arrives, and the fix applied
  and undone, with a scripted model; `parts.test.ts` holds its hook to
  `REPORT_PARTS` (0097).
- **A turn carried by hand**: `relay.test.ts` holds every name the turn
  gives to the catalogue's words in each language, the chat's link and
  its `target` and `rel`; presses every Copy, the first turn's and a
  retry's two, with `fetch`, `XMLHttpRequest`, `navigator.sendBeacon` and
  `window.open` spied, none called, a stand-in clipboard holding what each
  copies, since jsdom has none; a refused clipboard selecting the
  request's text and saying so, a second refusal of the same text too;
  Use it anyway drawn only after a paste with no object and gone once it
  is edited; and a turn arriving taking the keyboard to Copy, where one
  found waiting does not. `parts.test.ts` holds its hooks to
  `REPORT_PARTS`; the scenarios carry a turn with a relay (0087).
- **The dependency closure:** the manifest, the installed tree and every
  import the published entry reaches. No React anywhere, and nothing imported
  that is not declared.

Each test was seen to fail with the behaviour it guards taken out, except
three:

- The two that walk the installed tree for React could only fail if React
  were installed under this package, which this work did not do.
- The one that keeps a click's focus from arriving late passes whatever the
  builder does, because Angular renders after every listener. It guards
  against that changing.

The scenarios name user-event, but this package's devDependencies do not
include it yet. Until they do, `src/test-user.ts` fires the events user-event
fires for the steps the scenarios take, using Testing Library's `fireEvent`.
It does not type keystroke by keystroke, follow a pointer's path, or activate
on Space's key up.

What this package's tests do not show: layout, colour and contrast, which
jsdom does not compute; drag and drop with a real pointer, which is
dispatched as synthetic events; and focus as a real browser moves it on Tab.
The Studio's browser gate (`apps/studio/scripts/browser-test.mjs`) measures
those in Chromium for this builder in the Studio's page, a real pointer's
drag included, and the root README's pictures of it are taken by a script
and held to the text they show
([0013](../../docs/decisions/0013-the-studio-is-the-same-room-and-its-pictures-are-taken-by-a-script.md));
a host's own page is its own to measure.

## What it does not do

- **Nothing draws it in a browser yet.** The install gate compiles it into
  an Angular host ahead of time with strict templates, links it as the
  Angular CLI does, draws it on a server with `@angular/platform-server` and
  bundles it for a browser, at the newest and the oldest Angular 22 its peer
  range admits. What happens after the markup -- focus, keys, a pointer, a
  re-render after an edit -- is this package's suite, in jsdom.
- **Text that is not a number never reaches the editor from a number field.**
  A browser empties an `<input type="number">` holding "tall" before any
  change event fires, so the field says "This cannot be empty." rather than
  "Enter a number.", and an optional one is emptied: the rows a group
  header is kept with, emptied, are 1 again, the member's absence (0059).
- **Most touch browsers fire no HTML drag and drop.** There, as everywhere,
  the place chooser is the path to every place.
- **No measured cost.** Rendering a long report's outline and design view has
  not been timed.

Source-available, not open source: see [`LICENSE.md`](../../LICENSE.md).

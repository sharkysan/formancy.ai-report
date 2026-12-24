# 0114 — The Studio opens in the visitor's language, and the editor changes the one it speaks while a person works

- **Status:** accepted; its cost that the problems' sentences are English is ended by [0115](0115-a-problem-is-said-in-the-editors-language-from-the-sentence-and-values-its-diagnostic-carries.md), which writes each in the editor's language
- **Date:** 2026-12-24
- **Deciders:** Daniel Bacher
- **Verified by:**
  - **report-builder-core,** `src/scenarios.test.ts`: every scenario over an
    editor made in another language and then told this one, its whole state
    after each step that of one made in it; `src/editor-locale.test.ts`: the
    state as a whole, what can be undone, a refused value let go of, and the
    numbers in an announcement and a refusal.
  - **`BUILDER_SCENARIOS`:** `scenario-editor-locale.ts`, a host changing the
    language and changing it back, run by the core and by each builder.
  - **The Studio,** `src/language.test.tsx`: the bar, the Preview and the
    builder in the one language the bar says, in React and in Angular, with
    axe over the page in each; `src/text/text.test.ts` and
    `src/starters/words.test.ts`: every word in every language, and which
    language a browser's list opens.
  - **The browser gate,** `apps/studio/scripts/gate-editor-locale.mjs`: the
    page in German and in French at every pass, laid out, coloured and
    targeted as in English, and no further down past the window's foot.

## Context

Both builders have spoken Swiss German and Swiss French since
[0012](0012-the-builders-are-native-and-share-one-session.md), and nobody who
opened the Studio could tell: it made every editor in English, its bar and its
Preview had no other words, and nothing on the page offered another. The
language was an option of `createReportEditor`, read once. A host that lets a
person choose had to make a new editor, which lost what they had selected, an
answer of a model's waiting to be reviewed, and the refused value in a field.

The plan for the Studio's everyday use, which the owner approved on 24 December
2026, is for people in small firms here, and comes with a handbook in German
first. A handbook that names buttons nobody sees is worse than none, so the
owner put this before it the same day.

## Decision

**The editor's language is changed by an action, and the Studio opens in the
visitor's.**

- **`setEditorLocale`** changes every word, number and list the editor says from
  then on. The report, its history, the selection, the zoom, the panes, a
  model's run and an answer held for review stay. A refused value goes with its
  reason, which was a sentence of the language before. The live region says it,
  in the new language. It is no undo step, and it is not `setLanguage`, which
  chooses which of the report's own languages is edited.
- **The words are read where they are said.** Every action is handed one
  `EditorWords`, whose `t`, `locale`, `number` and `list` answer in the language
  of the moment (`words.ts`), and none keeps one of them.
- **A host's view may have a name in each language,** since the builder names
  the region it draws it in: `hostView.name` is a string, or one for each.
- **The Studio opens in the first of the browser's languages the editor speaks,**
  in any country's form, and in English where it speaks none of them. A choice
  at the bar's end changes the bar, the Preview, the starters' names, their
  example changes and every editor open or opened later, at once.
- **The page says its language** in `<html lang>`, so that a screen reader
  pronounces it so.

## Consequences

**What it buys.**
- **A person who reads German or French uses the Studio in it,** without
  finding a setting first.
- **A host changes the editor's language in one call,** and nobody loses what
  they had open.

**What it costs.**
- **The words of the Studio are written three times,** and the starters' two
  more, by hand.
- **The choice is not kept.** A reload asks the browser again, since the page
  stores nothing.
- **What the packages below the builder word is still English:** the problems'
  sentences, the validator's refusals, the runtime's in the Preview's list and
  the Word writer's note. The problems' come next.
- **What a starter shows is said more briefly in German and French** than in
  English, whose sentence is the corpus's and names what the starter proves.
- **An Italian browser opens in English.** The builders have no Italian.
- **The bar has one control more,** with no visible label: the language's own
  name says what it is.

## Alternatives considered

- **A new editor over the same session.** The history is the session's and
  would stay; the selection, the zoom, a relay's turn and a held review would
  not, and each host would have to carry them across.
- **An address for each language,** as the product's pages have. The Studio
  keeps a visitor's edits in the page alone, and going to another address drops
  them.
- **A switch in the builder.** The language is the host's to know: an
  application that is in German has a place where its people choose it, and a
  second one inside the builder would disagree with it.
- **English until somebody chooses.** It is what a page does that does not know
  its reader; the browser says who that is.

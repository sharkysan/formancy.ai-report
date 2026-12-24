# 0115 — A problem is said in the editor's language, from the sentence and values its diagnostic carries

- **Status:** accepted
- **Date:** 2026-12-24
- **Deciders:** Daniel Bacher
- **Verified by:**
  - **report-core,** `src/diagnostics/sentences.test.ts`: the English written
    from the one table, a language that orders, quotes and joins otherwise
    written from the same data, and `message` the same sentence again; the
    diagnostics' own tests hold each English sentence to the words it had.
  - **report-builder-core,** `src/problem-words.test.ts`: every sentence in
    German and in French, naming only values it has; the problem on its field
    and in the list; and the reports broken in many ways, written with no brace
    left. The two tables do not compile without a sentence report-core gains.
  - **`BUILDER_SCENARIOS`:** `scenario-fix.ts` finds the problem by its sentence
    in each of the three languages, in the core and in both builders.
  - **report-mcp,** `src/tools.test.ts`: an agent is told the English sentence
    alone.

## Context

A German or French builder said its own words in German or French and every
problem in English: "text "valid" prints a gap where "Gültig bis" has no value".
The sentences are report-core's, and
[0012](0012-the-builders-are-native-and-share-one-session.md) left their
translation to a later step, "keyed by their codes". With
[0114](0114-the-studio-opens-in-the-visitors-language-and-the-editor-changes-the-one-it-speaks-while-a-person-works.md)
the Studio opens in the visitor's language, and the first problem on its screen,
the example account in the invoice's payment part, was English in a German page.

A code is not enough to say a problem by. `unused-asset` is two sentences, one
for an image and one for a font; `expression-unknown-name` is eight; and each
names values that a code does not carry.

## Decision

**A diagnostic carries what it says as data, and each language writes it.**

- **`Diagnostic.sentence`** is which sentence, one of report-core's `SENTENCES`,
  and the value at each name in it: a text or a number of the report's, a word
  of `SENTENCE_WORDS`, a language by its tag, a term of EN 16931 with its
  number, a list with how it is joined, or another sentence whole.
- **`message` is its English,** written from that table and nowhere else, word
  for word what it was. `writeSentence` writes the same data in any
  `SentenceLanguage`.
- **report-builder-core has a table for Swiss German and one for Swiss French,**
  every sentence and every word, for the person who edits: what is wrong and
  what to do about it, without the id of what the problem already stands beside.
- **What the compiler says is not translated.** `@formancy/expressions` words
  its own errors in English. The editor says in its language that the expression
  cannot be computed, that the exact message is English, and then the message.
- **An agent and a model are told the English alone.** report-mcp leaves
  `sentence` out of what it answers, and report-ai's description of a problem
  is written from `message`, as before.

## Consequences

**What it buys.**
- **A person reads what is wrong in the language they work in.**
- **A sentence is changed in one place,** and a new one does not compile until
  it is written in every language.

**What it costs.**
- **A diagnostic is larger,** by the same thing said twice, and a host that
  compares whole diagnostics finds a member more.
- **A sentence report-core gains is written three times.**
- **The German and French say it shorter than the English,** which names the id
  and the rule behind it; who wants both changes the editor's language.
- **Three things are still English in a German or French editor:** the
  validator's refusals on a field, the runtime's list under the Studio's Preview
  with the reason a Word file was not written, and the description a Fix puts
  into the change's box, which is for a model.

## Alternatives considered

- **A table by code.** It cannot say which of a code's sentences it is, nor
  which style, field or language.
- **Reading the values back out of the English.** A text of the report's that
  holds a quote or a colon would be read wrong, and a comma changed in the
  English would break two languages with no test to say so.
- **The languages in report-core.** An editor's languages are the editor's: the
  runtime, the server and an agent all read report-core and need none.
- **Sentences by the severity alone,** "There is a problem here". It sends a
  person to look for what the program already knows.

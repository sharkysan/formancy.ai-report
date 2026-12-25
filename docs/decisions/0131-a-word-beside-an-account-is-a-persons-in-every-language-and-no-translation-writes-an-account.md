# 0131 — A word beside an account is a person's in every language, and no translation writes an account

- **Status:** accepted; extends [0085](0085-a-model-is-asked-only-for-the-words-a-language-lacks-and-its-answer-is-one-batch-held-to-the-format-and-the-compiler-before-a-person-sees-it.md)'s rule for the payment part's words, and [0088](0088-an-agent-gets-reports-checks-over-the-model-context-protocol-from-a-server-of-reports-own.md)'s, to the accounts a page prints as text, which [0095](0095-a-change-a-person-describes-in-words-is-proposed-by-a-model-as-commands-each-held-in-order-and-reviewed-row-by-row-beside-the-pdf-it-would-print.md) already holds for a described change
- **Date:** 2026-12-25
- **Deciders:** Daniel Bacher
- **Verified by:**
  - `packages/report-core/src/diagnostics/words.test.ts`: every word of a component that
    prints an account, over the runs of one text, and the same word elsewhere, given to a
    person; a title that holds one; an expression that computes; and neither a plural nor
    the words beside it.
  - `packages/report-ai/src/translation/request.test.ts`: over every starter, what is
    asked for and what of the language is sent, against a list of the corpus's bank lines
    stated by hand.
  - `packages/report-ai/src/translation/proposal.test.ts`: an account in one text, in
    parts with a choice between them, in the title, made of digits already there, and in
    an expression by a call, refused at its entry, and the rest kept.

## Context

A model is asked for the words a language lacks, and never for those of the payment part
(0085): what the slip prints and its code encodes is a person's to write. An invoice
prints its account a second time, as a line of text beside the code. A change described
in words may touch no such line (0095). A translation is a change of the same words.

## Decision

**One rule says which words are a person's**, report-core's `wordsForPerson`: those of the
payment part, every word of a component in whose texts an account is found, a title that
holds one, and an expression that computes what it prints. report-ai's request and
register, report-mcp's verdict and its prompts read it. `MissingWords.paymentPart` is
`forPerson` now.

**An account found, not one that cannot be ruled out.** 0095 takes a text that prints a
conditional beside any digit for one that may hold an account. That is right for a change,
which a person can still make by hand, and wrong here: it would keep every header of a
quotation's table from a model for the "0.00" in one of its cells. A choice is read by what each
branch prints beside the text around it, `celTexts`; where that is more than
`MAX_CHOICE_WAYS` ways together, or more characters than four reports may hold, a text
that prints a digit is a person's.

**No translation writes an account.** None was asked for, so any that comes back is
refused at its entry: found in a text, or in the texts of one component together. And
**a translation keeps its source's digits**, in their order. An account cannot be written
without digits, and the parts of a text print together in more ways than a reading of them
can follow, so no part of one may come in. A translated expression may not compute what it
prints, and one that chooses among its parts keeps its source's frame, `celFrame`: the words
it prints are another language's, and nothing else is, a word it compares not among them.

**The reading has a bound for the report whole**, `MAX_HOLDER_READINGS`: past it a text
that holds a digit is a person's, unread.

## Consequences

**What it buys.** Where to pay is a person's in every language, whoever translates the
rest.

**What it costs.**
- **A person translates the line by hand**, "IBAN: …" in each language, and the words that
  share its component. Of the corpus's starters that is one or two lines of an invoice.
- **A letterhead may be read as an account.** A post code, a town and a VAT number that run
  together are one to the detector (0095), and stay a person's.
- **An expression that rounds or cuts what it prints** is a person's too, though most hold
  no account.
- **A number a language would write otherwise is refused**: "zwei" for "2", or a sum in
  words. A person writes it.
- **What the detector does not find is not held**, as 0095 lists: an account read from a
  field, one an image prints, words in a component of their own that point at one.
- **`missingWords` answers `forPerson`** where it answered `paymentPart`: a host that reads
  it renames one member.

## Alternatives considered

- **Withhold the account and ask for the words around it**, as a change's request does
  with a marker. A translation is keyed by its exact source, so the marker would be one
  more word to put back right.
- **0095's own reading, unchanged.** Measured on the corpus on 25 December 2026: it keeps
  eleven of a quotation's twenty-two entries for a person, and this rule none.
- **The person who reviews the rows sees it.** In a builder there is one; an agent that
  asks over the Model Context Protocol applies what stands.

import type {
  Cancellation as FormancyCancellation,
  Completer as FormancyCompleter,
  Completion as FormancyCompletion,
  CompletionPrompt as FormancyCompletionPrompt,
} from '@formancy/server-core'
import { describe, expectTypeOf, test } from 'vitest'
import type { Cancellation, Completer, Completion, CompletionPrompt } from './model.js'

/**
 * The model's port held to formancy's, `@formancy/server-core` at exactly
 * 0.14.0, a devDependency of this suite alone (0084). report-server-core
 * holds `CompletionPrompt`, `Cancellation`, `Completion` and `Completer` in
 * formancy's shapes member for member, so that a completer formancy's
 * adapters make is one this server takes, until formancy releases a
 * completer port other products may take; this is what says when the two
 * stop agreeing.
 *
 * **Types alone.** Every import here is `import type`, erased before the
 * suite runs, so nothing of formancy's server-core is loaded, and with it
 * none of recheck, which that package takes and whose platform builds
 * pnpm-workspace.yaml keeps out of the install (`ignoredOptionalDependencies`).
 * `expectTypeOf` holds each pair equal for `pnpm typecheck`, which checks
 * this file through the package's tsconfig.json; vitest runs it as nothing.
 */
describe("the completer's port is formancy's", () => {
  // A shape that drifted -- a failure added to `Completion`, `cause` made
  // optional, a member given to `Cancellation` -- would leave an embedder's
  // completer, written against formancy's port or made by its adapters,
  // refused by their compiler, or a new failure read here as unavailable,
  // and nothing in this repository would fail.
  test('each of the four types is formancy server-core 0.14.0’s own', () => {
    expectTypeOf<CompletionPrompt>().toEqualTypeOf<FormancyCompletionPrompt>()
    expectTypeOf<Cancellation>().toEqualTypeOf<FormancyCancellation>()
    expectTypeOf<Completion>().toEqualTypeOf<FormancyCompletion>()
    expectTypeOf<Completer>().toEqualTypeOf<FormancyCompleter>()
    // A guard on the guard: the matcher every case above rests on tells an
    // optional member from a required one. Were it ever to take the pair,
    // this directive would be unused, and `pnpm typecheck` fails on that.
    // @ts-expect-error -- toEqualTypeOf refuses a required member for an optional one
    expectTypeOf<{ readonly a?: string }>().toEqualTypeOf<{ readonly a: string }>()
  })
})

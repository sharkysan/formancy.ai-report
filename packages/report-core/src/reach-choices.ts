/**
 * What the choices of a component's words may print beside the text around
 * them, read by `accountHolders` alone (0131): a conditional prints one of
 * its answers, and which one no reading knows, so each is read in turn. A
 * file of its own because it changes with how a choice is read, where
 * `reach-accounts.ts` changes with what holds an account.
 */
import { celTexts, MAX_REPORT_BYTES } from '@formancy/report-spec'

/**
 * How many ways the choices of one list of runs are read together, each
 * printing one of its words or nothing: four choices of two words each.
 * Past it a list that prints a digit is taken for one that holds an account.
 */
const MAX_CHOICE_WAYS = 81

/**
 * How many characters those ways write for one report, every list together:
 * four times what the report may hold, so that three texts as long as the
 * format allows may hold four choices each. Every list is read again for
 * each way, and a report of such texts would otherwise be read 81 times
 * over. Past it a list is read as one past `MAX_CHOICE_WAYS` is.
 */
export const MAX_CHOICE_CHARACTERS = 4 * MAX_REPORT_BYTES

/**
 * Each way `choices` may print together, by the run: one of the texts it
 * may print (`celTexts`), or nothing. Read as its literals joined, a choice
 * prints words that never stand together, which may part an account the
 * text around it holds, or hide the one a branch completes. None where no
 * run chooses, and undefined past `MAX_CHOICE_WAYS`.
 */
export function waysOf(choices: ReadonlyMap<unknown, string>): readonly ReadonlyMap<unknown, string>[] | undefined {
  if (choices.size === 0) return []
  let ways: readonly ReadonlyMap<unknown, string>[] = [new Map()]
  for (const [run, cel] of choices) {
    const texts = celTexts(cel, MAX_CHOICE_WAYS)
    const prints = texts === undefined ? undefined : [...new Set(['', ...texts])]
    if (prints === undefined || ways.length * prints.length > MAX_CHOICE_WAYS) return undefined
    ways = ways.flatMap((way) => prints.map((text) => new Map([...way, [run, text]])))
  }
  return ways
}

/** The source of the expression `run` prints, or undefined where it is no expression run. */
export function expressionOf(run: unknown): string | undefined {
  if (typeof run !== 'object' || run === null) return undefined
  const { kind, expression } = run as { readonly kind?: unknown; readonly expression?: { readonly cel?: unknown } }
  return kind === 'expression' && typeof expression?.cel === 'string' ? expression.cel : undefined
}

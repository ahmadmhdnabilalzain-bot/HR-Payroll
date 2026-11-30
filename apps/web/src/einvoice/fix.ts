import type { Finding } from "./model";
import type { Say, WordKey } from "./words";

/** What to fix for one finding, in words (never an amount). */
export const fixText = (say: Say, f: Finding): string =>
  say(`fix.${f.code}` as WordKey, { n: f.n, other: f.other ?? "" });

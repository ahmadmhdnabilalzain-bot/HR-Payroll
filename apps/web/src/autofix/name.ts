import { findNamed, words } from "../shell/actions/text";
import type { Fix } from "./types";

/**
 * A "Fix to ..." proposal for a name typed a little off a name on the
 * list (a department): offered only when exactly one name fits every
 * word typed, so it never picks between two. Null for an exact match
 * (ignoring case and spacing) and for no single fit.
 */
export function suggestName(raw: string, names: readonly string[]):
  Fix | null {
  const typed = words(raw);
  if (typed.length === 0) return null;
  const same = (a: string): boolean => words(a).join(" ") === typed.join(" ");
  if (names.some(same)) return null;
  const hits = findNamed(typed, names.map((n) => ({ id: n, names: [n] })));
  if (hits.length !== 1) return null;
  const to = hits[0]!.item.id;
  return { label: `Fix to ${to}`, text: to,
    why: `Read "${raw.trim()}" as ${to}.` };
}

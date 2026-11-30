import { chainFor } from "../asks/model";
import type { AskDraft, AsksSlice } from "../demo/asks-state";
import type { DemoData } from "../demo/data/types";
import type { DemoState } from "../demo/state";
import { personFor } from "../demo/time-off";
import { render, type Part } from "./engine";
import { knownKeys, PAY_KEYS, valuesFor } from "./fields";
import type { BatchRow, MergeTemplate, Reason } from "./state";

/**
 * Bulk generation, pure: for each chosen person, fill the template or
 * say why not. A person lacking a required field is a failure with the
 * field named, never a letter with a blank in it. A letter that names
 * a pay field is written with the placeholder that draws Money, so Hide
 * amounts still masks it when the letter is opened later; the figure is
 * never copied into the text.
 */
export interface PlanRow {
  employeeId: string;
  name: string;
  reason: Reason | null;
  /** The request to send, when the letter can be made. */
  draft: AskDraft | null;
}

type S = Pick<DemoState, "role" | "hideAmounts"> & AsksSlice;

/** Braces in a value could pose as a placeholder: make them inert. */
export const inert = (text: string): string =>
  text.replace(/\{/g, "｛").replace(/\}/g, "｝");

/** The text to freeze on the request: pay becomes its placeholder. */
export function frozenText(parts: readonly Part[]): string {
  return parts.map((p) => p.kind === "field" && PAY_KEYS.includes(p.key)
    ? "{salary}" : inert(p.text)).join("");
}

const fail = (code: Reason["code"], keys: string[] = []): Reason =>
  ({ code, keys });

function reasonOf(a: ReturnType<typeof render>, b: ReturnType<typeof
  render>): Reason | null {
  const unknown = [...new Set([...a.unknown, ...b.unknown])];
  if (unknown.length > 0) return fail("unknown", unknown);
  const missing = [...new Set([...a.missing, ...b.missing])];
  return missing.length > 0 ? fail("missing", missing) : null;
}

export function planOne(d: DemoData, s: S, t: MergeTemplate, id: string)
  : PlanRow {
  const p = d.people.person(id);
  const name = p === null ? id : p.name[t.lang];
  const values = valuesFor(d, s.role, id, t.lang);
  if (p === null || values === null || p.status === "left") {
    return { employeeId: id, name, reason: fail("gone"), draft: null };
  }
  const opts = { known: knownKeys(s.role) };
  const body = render(t.body, values, opts);
  const to = render(t.addressee, values, opts);
  const reason = reasonOf(body, to);
  if (reason !== null) return { employeeId: id, name, reason, draft: null };
  const chain = chainFor(d, s, t.signing, id);
  if (chain.steps.length === 0) {
    return { employeeId: id, name, reason: fail("no-chain"), draft: null };
  }
  const draft: AskDraft = { templateId: t.id, name: t.name,
    body: frozenText(body.parts), letterhead: t.letterhead,
    showsPay: body.used.some((k) => PAY_KEYS.includes(k)), type: t.signing,
    employeeId: id, choices: {}, addressee: inert(to.text),
    chain: chain.steps, workingDays: chain.workingDays,
    sentOn: d.signing.asOf, by: personFor(d, s.role), role: s.role };
  return { employeeId: id, name, reason: null, draft };
}

export const planBatch = (d: DemoData, s: S, t: MergeTemplate,
  ids: readonly string[]): PlanRow[] =>
  ids.map((id) => planOne(d, s, t, id));

/**
 * The rows of the batch record, given the id the request store will
 * give the first letter (`ask-<nextAsk>`, one more for each after it).
 */
export function batchRows(plan: readonly PlanRow[], nextAsk: number)
  : BatchRow[] {
  let n = nextAsk;
  return plan.map((r) => ({ employeeId: r.employeeId, name: r.name,
    askId: r.draft === null ? null : `ask-${n++}`, reason: r.reason }));
}

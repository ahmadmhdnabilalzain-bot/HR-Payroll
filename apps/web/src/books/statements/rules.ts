import type { BooksDraftEvent, BooksEvent } from "../types";
import { STATEMENTS_OUTPUTS, STATEMENTS_STATEMENTS } from "./events";

type Draft = Extract<BooksDraftEvent, { kind: "statements-run" }>;

const PERIOD = /^\d{4}-(0[1-9]|1[0-2])$/;

/**
 * Why a statement run may not be recorded, or null when it may. The
 * codes are stable; each has an English and an Arabic word (words.ts,
 * "why.<code>"). Producing a statement changes no figure, so there is
 * no period or role rule here: the page's own guard says who may see it.
 */
export function whyNotStatements(_log: readonly BooksEvent[],
  e: BooksDraftEvent): string | null {
  if (e.kind !== "statements-run") return "not-statements";
  const r: Draft = e;
  if (!PERIOD.test(r.period)) return "bad-period";
  if (!STATEMENTS_STATEMENTS.includes(r.statement)) return "bad-statement";
  if (!STATEMENTS_OUTPUTS.includes(r.output)) return "bad-output";
  if ((r.statement === "account" || r.statement === "supplier") &&
    (r.subject === null || r.subject.trim() === "")) return "no-subject";
  return null;
}

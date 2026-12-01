import {
  dueRuns,
  recurKey,
  recurProblem,
  recurReverseKey,
  type RecurTemplate,
} from "@payroll/engine";
import { accountOf } from "../../ledger/accounts";
import type { BooksDraftEvent, BooksEvent } from "../types";
import type { RecurringEvent } from "./events";
import { recurringSeed } from "./seed";

export type RecurStatus = "active" | "paused" | "ended";

export interface RecurState {
  template: RecurTemplate;
  status: RecurStatus;
  /** The periods run so far (one entry each, in the books log). */
  ran: ReadonlySet<string>;
  /** The periods whose run has been reversed (one entry each). */
  reversed: ReadonlySet<string>;
  /** Each run's period and the ledger number of the journal it made. */
  journals: ReadonlyMap<string, number>;
}

const mine = (e: { kind: string }): e is RecurringEvent & { kind: string } =>
  e.kind.startsWith("recurring-");

/**
 * Every template as the log leaves it, in the order first saved. The
 * demonstration's seeded templates come first and are read beside the
 * log (they are not in it: the books log stays plain data).
 */
export function recurStates(log: readonly { kind: string }[])
  : RecurState[] {
  const by = new Map<string, { template: RecurTemplate;
    status: RecurStatus; ran: Set<string>; reversed: Set<string>;
    journals: Map<string, number> }>();
  for (const e of [...recurringSeed(), ...log].filter(mine)) {
    switch (e.kind) {
      case "recurring-save": {
        const t = (e as Extract<RecurringEvent,
          { kind: "recurring-save" }>).template;
        const old = by.get(t.id);
        by.set(t.id, { template: t, status: old?.status ?? "active",
          ran: old?.ran ?? new Set(), reversed: old?.reversed ?? new Set(),
          journals: old?.journals ?? new Map() });
        break;
      }
      case "recurring-run": {
        const r = e as Extract<RecurringEvent, { kind: "recurring-run" }>;
        by.get(r.templateId)?.ran.add(r.period);
        by.get(r.templateId)?.journals.set(r.period, r.ledgerSeq);
        break;
      }
      case "recurring-reverse": {
        const r = e as Extract<RecurringEvent,
          { kind: "recurring-reverse" }>;
        by.get(r.templateId)?.reversed.add(r.period);
        break;
      }
      default: {
        const x = by.get((e as { templateId: string }).templateId);
        if (x === undefined) break;
        if (e.kind === "recurring-pause" && x.status === "active") {
          x.status = "paused";
        } else if (e.kind === "recurring-resume" &&
          x.status === "paused") x.status = "active";
        else if (e.kind === "recurring-end") x.status = "ended";
      }
    }
  }
  return [...by.values()];
}

export const recurStateOf = (log: readonly { kind: string }[], id: string)
  : RecurState | undefined => recurStates(log).find((x) =>
  x.template.id === id);

/** The periods a template may run on `today`: none unless it is active. */
export function recurDue(x: RecurState, today: string): string[] {
  return x.status === "active" ? dueRuns(x.template, today, x.ran) : [];
}

/**
 * Why a recurring step may not be added, or null when it may. The
 * codes are stable; words.ts says each in English and Arabic. A date in
 * a closed month is the ledger's to refuse (whyNotPlace), checked by the
 * screen before a run, so nothing is created.
 */
export function whyNotRecurring(log: readonly BooksEvent[],
  e: BooksDraftEvent): string | null {
  switch (e.kind) {
    case "recurring-save": {
      const t = e.template;
      const old = recurStateOf(log, t.id);
      if (old?.status === "ended") return "rec-ended";
      const p = recurProblem(t);
      if (p !== null) return `rec-${p}`;
      return t.lines.some((l) => accountOf(l.account) === undefined)
        ? "rec-no-account" : null;
    }
    case "recurring-pause": {
      const x = recurStateOf(log, e.templateId);
      return x === undefined ? "rec-unknown"
        : x.status === "active" ? null : "rec-not-active";
    }
    case "recurring-resume": {
      const x = recurStateOf(log, e.templateId);
      return x === undefined ? "rec-unknown"
        : x.status === "paused" ? null : "rec-not-paused";
    }
    case "recurring-end": {
      const x = recurStateOf(log, e.templateId);
      return x === undefined ? "rec-unknown"
        : x.status === "ended" ? "rec-ended" : null;
    }
    case "recurring-reverse": {
      const x = recurStateOf(log, e.templateId);
      if (x === undefined) return "rec-unknown";
      if (e.key !== recurReverseKey(e.templateId, e.period)) {
        return "rec-bad-key";
      }
      if (!x.ran.has(e.period)) return "rec-not-run";
      if (x.reversed.has(e.period) || log.some((y) =>
        y.kind === "recurring-reverse" && y.key === e.key)) {
        return "rec-already-reversed";
      }
      return null;
    }
    case "recurring-run": {
      const x = recurStateOf(log, e.templateId);
      if (x === undefined) return "rec-unknown";
      if (e.key !== recurKey(e.templateId, e.period)) return "rec-bad-key";
      if (log.some((y) => y.kind === "recurring-run" && y.key === e.key)) {
        return "rec-already-run";
      }
      if (x.status !== "active") return "rec-not-active";
      return dueRuns(x.template, e.on, x.ran).includes(e.period)
        ? null : "rec-not-due";
    }
    default: return null;
  }
}

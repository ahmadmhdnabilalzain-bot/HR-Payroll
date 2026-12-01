import { count, type Explanation } from "../components/explain";
import type { T } from "../i18n/t";
import type { ReaderHealth } from "./model";
import type { ReaderRunRec } from "./state";

/**
 * Why these reader figures: each a count working that adds up (the
 * explain panel's sum check), in the reader's language. The rules are
 * the demo's own conventions, never a law.
 */
const n = (v: number) => count(v, String(v));

const rule = (t: T) => [{ text: t("readersync.exRule"),
  status: "convention" as const, statusLabel: null,
  citation: t("readersync.exCitation") }];

/** The IT tile's error count: punch errors plus failed runs waiting. */
export function errorsExplanation(h: ReaderHealth, t: T): Explanation {
  return {
    id: "readersync:errors",
    title: t("readersync.exErrTitle"),
    subject: t("readersync.exSubject"),
    summary: t("readersync.exErrSummary"),
    result: { label: t("readersync.healthErrors"), value: n(h.errorCount) },
    inputs: [{ label: t("readersync.exPunchErrors"),
      value: n(h.punchErrors), from: t("readersync.exFromLog") }],
    rules: rule(t),
    steps: [
      { text: t("readersync.exPunchErrors"), value: n(h.punchErrors),
        op: "add" },
      { text: t("readersync.exFailedWaiting"), value: n(h.failedWaiting),
        op: "add" },
      { text: t("readersync.healthErrors"), value: n(h.errorCount),
        op: "total" },
    ],
    notComputed: [],
    scope: t("readersync.exScope"),
  };
}

/** Punches booked from the reader: what each run booked, added. */
export function bookedExplanation(runs: readonly ReaderRunRec[],
  booked: number, t: T): Explanation {
  return {
    id: "readersync:booked",
    title: t("readersync.exBookedTitle"),
    subject: t("readersync.exSubject"),
    summary: t("readersync.exBookedSummary"),
    result: { label: t("readersync.booked"), value: n(booked) },
    inputs: [{ label: t("readersync.exRuns"), value: n(runs.length),
      from: t("readersync.exFromLog") }],
    rules: rule(t),
    steps: [
      ...runs.map((r) => ({ text: t("readersync.exRunBooked",
        { id: r.id }), value: n(r.matched), op: "add" as const })),
      { text: t("readersync.booked"), value: n(booked), op: "total" },
    ],
    notComputed: [],
    scope: t("readersync.exScope"),
  };
}

/** What one run pulled: booked, to match, repeats and errors. */
export function runExplanation(r: ReaderRunRec, t: T): Explanation {
  return {
    id: `readersync:run:${r.id}`,
    title: t("readersync.exRunTitle"),
    subject: t("readersync.exRunSubject", { id: r.id }),
    summary: t("readersync.exRunSummary"),
    result: { label: t("readersync.colPulled"), value: n(r.pulled) },
    inputs: [{ label: t("readersync.colPulled"), value: n(r.pulled),
      from: t("readersync.exFromReader") }],
    rules: rule(t),
    steps: [
      { text: t("readersync.colMatched"), value: n(r.matched), op: "add" },
      { text: t("readersync.colUnmatched"), value: n(r.unmatched),
        op: "add" },
      { text: t("readersync.colDuplicates"), value: n(r.duplicates),
        op: "add" },
      { text: t("readersync.colErrors"), value: n(r.errors.length),
        op: "add" },
      { text: t("readersync.colPulled"), value: n(r.pulled), op: "total" },
    ],
    notComputed: [],
    scope: t("readersync.exScope"),
  };
}

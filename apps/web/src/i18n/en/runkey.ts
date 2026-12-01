import type { EnNamespace } from "../types";

/** Repeat-safe pay-run creation: the start page and its messages. */
export const runkey = {
  title: "Start a pay run",
  lede: "One run for each month. Ask twice, or press twice, and you " +
    "still get one run.",
  outside: "Starting a pay run is for HR and the General Manager.",
  readOnly: "This seat can look but not start a run.",
  month: "Pay month",
  start: "Start the {month} run",
  starting: "Starting the run",
  keyLabel: "Request key",
  keyHelp: "The same key goes with every retry, so a retry cannot make " +
    "a second run.",
  created: "Started the {month} run. Its number is {id}.",
  repeat: "This run already exists. Opened it for you.",
  exists: "A run for {month} already exists. Opened it for you.",
  conflict: "That key was already used for a different request, so " +
    "nothing was created. Start the run again from this page.",
  open: "Open the run",
  absorbed: "Repeats absorbed so far: {n}",
  void: "Void this draft",
  voided: "Voided. {month} is free for a new run.",
  none: "Runs started from this page are listed here.",
  listHead: "Runs started here",
  monthsHead: "Pay months",
  monthFree: "{month}: no run started yet",
  monthHas: "{month}: a run is already started",
} as const satisfies EnNamespace;

declare module "../types" {
  interface EnCatalogParts { runkey: typeof runkey }
}

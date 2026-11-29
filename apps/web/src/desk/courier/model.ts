import { askRows } from "../../asks/model";
import {
  PAPER_JOBS,
  PAPER_STEPS,
  WET_INK_KINDS,
  type PaperStep,
} from "../data";
import { addDaysIso, isOffice, type DeskCtx, type Viewer } from "../ctx";
import { entriesOf, type DeskSlice } from "../log";

export const IDEA = "desk-courier";

/** The company's own target: days from "ready" to delivered. */
export const TARGET_DAYS = 3;

export type JobState = "waiting" | "late" | "delivered";

export interface Job {
  /** `ask-<id>` for a signed letter, else the sample job's id. */
  id: string;
  title: string;
  employeeId: string;
  destination: string;
  signer: string;
  dueOn: string;
  by: "hand" | "courier";
  source: "letter" | "sample";
  /** The steps done so far, in order, with the day each was done. */
  done: { step: PaperStep; on: string }[];
  /** The step that comes next, or null once it is delivered. */
  next: PaperStep | null;
  state: JobState;
}

const ORDER: readonly PaperStep[] = PAPER_STEPS.map((x) => x.id);

export const stepWord = (s: PaperStep): string =>
  PAPER_STEPS.find((x) => x.id === s)!.word;

/** What a person does to take a job to the given step. */
export const ACTION_WORD: Record<PaperStep, string> = {
  printed: "Mark printed", signed: "Mark signed in ink",
  stamped: "Mark stamped", sent: "Mark sent", delivered: "Mark delivered" };

/** Every paper job: signed letters of a wet-ink kind first, then the
 * company's sample jobs. Each carries its own progress from the log. */
export function jobsOf(c: DeskCtx, s: DeskSlice): Job[] {
  const steps = entriesOf(s, IDEA, "paper-step");
  const make = (j: Omit<Job, "done" | "next" | "state">): Job => {
    const mine = steps.filter((e) => e.ref === j.id);
    const done = ORDER.flatMap((step) => {
      const e = mine.filter((x) => x.data["step"] === step).at(-1);
      return e === undefined ? [] : [{ step, on: e.on }];
    });
    // A step counts only when every step before it is done.
    const ok: Job["done"] = [];
    for (const d of done) {
      if (ORDER.indexOf(d.step) === ok.length) ok.push(d);
    }
    const next = ok.length === ORDER.length ? null : ORDER[ok.length]!;
    return { ...j, done: ok, next, state: next === null ? "delivered"
      : j.dueOn < c.asOf ? "late" : "waiting" };
  };
  const live = askRows(c.s).filter((a) => a.progress.state === "ready" &&
    WET_INK_KINDS.includes(a.type)).map((a) => make({
    id: `ask-${a.id}`, title: `${a.name}, original`,
    employeeId: a.employeeId, destination: a.addressee === ""
      ? "As addressed on the letter" : a.addressee,
    signer: a.chain.at(-1)?.name ?? "The signer",
    dueOn: addDaysIso(a.progress.readyOn ?? a.sentOn, TARGET_DAYS),
    by: "courier", source: "letter" }));
  const sample = PAPER_JOBS.map((j) => make({ ...j, source: "sample" }));
  return [...live, ...sample].sort((a, b) =>
    Number(a.state === "delivered") - Number(b.state === "delivered") ||
    a.dueOn.localeCompare(b.dueOn) || a.id.localeCompare(b.id));
}

/** Who works the queue: HR and the General manager. */
export const mayOpen = (v: Viewer): boolean => !v.readOnly && isOffice(v);

/** Jobs a courier would collect now: stamped, not yet sent. */
export const readyToSend = (jobs: readonly Job[]): Job[] =>
  jobs.filter((j) => j.next === "sent");

/** One log entry to take a job to the next step. */
export const stepEntry = (j: Job): { idea: string; kind: string;
  ref: string; data: { step: PaperStep } } | null =>
  j.next === null ? null : { idea: IDEA, kind: "paper-step", ref: j.id,
    data: { step: j.next } };

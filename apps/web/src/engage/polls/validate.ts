import { MIN_GROUP, minGroupOf } from "../../intel/people/data";
import type { Poll } from "./types";
import type { PollWord } from "./words";

/**
 * What may be saved, pure. Each problem names its word key (with its
 * numbers), so the screen says it in the reader's language. A draft and
 * a published poll are checked alike, except that a published poll's
 * closing date may not already have passed.
 */
export interface PollProblem {
  key: PollWord;
  vars?: Record<string, number>;
}

const MAX_OPTIONS = 8;
const dayRe = /^\d{4}-\d{2}-\d{2}$/;

const p = (key: PollWord, vars?: Record<string, number>): PollProblem =>
  vars === undefined ? { key } : { key, vars };

/** Wording trimmed and blank option lines out, before anything is saved. */
export const tidyPoll = (d: Poll): Poll => ({ ...d,
  question: d.question.trim(),
  options: d.options.map((o) => o.trim()).filter((o) => o !== "") });

export function pollProblems(d: Poll, today: string, publish: boolean):
  PollProblem[] {
  const out: PollProblem[] = [];
  const opts = d.options.map((o) => o.trim()).filter((o) => o !== "");
  if (d.question.trim() === "") out.push(p("pl.pb.question"));
  if (opts.length < 2) out.push(p("pl.pb.options"));
  else if (new Set(opts).size !== opts.length) out.push(p("pl.pb.dupes"));
  if (opts.length > MAX_OPTIONS) {
    out.push(p("pl.pb.max", { n: MAX_OPTIONS }));
  }
  if (d.audience.kind === "department" && d.audience.departmentId === "") {
    out.push(p("pl.pb.dept"));
  }
  if (d.audience.kind === "list" && d.audience.ids.length === 0) {
    out.push(p("pl.pb.people"));
  }
  if (!dayRe.test(d.opensOn) || !dayRe.test(d.closesOn)) {
    out.push(p("pl.pb.dates"));
  } else if (d.closesOn < d.opensOn) {
    out.push(p("pl.pb.order"));
  } else if (publish && d.closesOn < today) {
    out.push(p("pl.pb.past"));
  }
  if (d.minGroup !== minGroupOf(d.minGroup)) {
    out.push(p("pl.pb.min", { n: MIN_GROUP }));
  }
  return out;
}

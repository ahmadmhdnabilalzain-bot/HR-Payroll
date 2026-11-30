import { minGroupOf } from "../intel/people/data";
import type { Answers, Kudo, SurveyDef } from "./types";
import type { Say, WordKey } from "./words";

/**
 * What may be saved, pure. Every check names what is wrong as a word key
 * (with its numbers), so the screen says it in the reader's language and
 * a test can name the case.
 */
export interface Problem {
  key: WordKey;
  vars?: Record<string, string | number>;
}

const p = (key: WordKey, vars?: Record<string, string | number>): Problem =>
  vars === undefined ? { key } : { key, vars };

/** The problems in the reader's words. */
export const tell = (say: Say, list: readonly Problem[]): string[] =>
  list.map((x) => say(x.key, x.vars));

export const KUDO_MAX = 240;
export const REASON_MIN = 5;

/** A post must carry no cash value: no amount, price, voucher or points. */
const CASH = new RegExp("(\\b(aed|dhs?|usd|eur|gbp|dirhams?|dollars?|" +
  "cash|bonus|voucher|prize|reward|points?|price|cost)\\b|[$€£]|" +
  "\\d\\s*(k|%)?\\s*(aed|dhs?))", "i");

export const hasCashValue = (text: string): boolean => CASH.test(text);

export function kudoProblems(k: Omit<Kudo, "id">): Problem[] {
  const out: Problem[] = [];
  if (k.to === "") out.push(p("pb.who"));
  if (k.to !== "" && k.to === k.from) out.push(p("pb.self"));
  const m = k.message.trim();
  if (m.length < 5) out.push(p("pb.short"));
  if (m.length > KUDO_MAX) out.push(p("pb.long", { n: KUDO_MAX }));
  if (hasCashValue(m)) out.push(p("pb.cash"));
  return out;
}

const dayRe = /^\d{4}-\d{2}-\d{2}$/;

/** Problems that stop a survey being saved as a draft. */
export function draftProblems(d: SurveyDef): Problem[] {
  const out: Problem[] = [];
  if (d.title.trim() === "") out.push(p("pb.title"));
  if (!dayRe.test(d.opensOn) || !dayRe.test(d.closesOn)) {
    out.push(p("pb.dates"));
  } else if (d.closesOn < d.opensOn) {
    out.push(p("pb.order"));
  }
  if (d.minGroup !== minGroupOf(d.minGroup)) out.push(p("pb.min"));
  return out;
}

/** Problems that stop a survey being published (the draft's, and more). */
export function publishProblems(d: SurveyDef, today: string): Problem[] {
  const out = draftProblems(d);
  if (d.questions.length === 0) out.push(p("pb.none"));
  d.questions.forEach((q, i) => {
    const n = i + 1;
    if (q.text.trim() === "") out.push(p("pb.wording", { n }));
    const choice = q.kind === "single" || q.kind === "multi";
    if (choice && q.options.filter((o) => o.trim() !== "").length < 2) {
      out.push(p("pb.options", { n }));
    }
  });
  if (dayRe.test(d.closesOn) && d.closesOn < today) out.push(p("pb.past"));
  return out;
}

const blank = (v: unknown): boolean => v === undefined || v === "" ||
  (Array.isArray(v) && v.length === 0);

/** Problems with a person's answers (nothing is required but one). */
export function answerProblems(d: SurveyDef, a: Answers): Problem[] {
  const out: Problem[] = [];
  const given = d.questions.filter((q) => !blank(a[q.id]));
  if (given.length === 0) out.push(p("pb.one"));
  for (const q of given) {
    const v = a[q.id];
    if (q.kind === "rating" && !(typeof v === "number" && v >= 1 &&
      v <= 5)) out.push(p("pb.rating"));
    const bad = (q.kind === "single" && !(typeof v === "string" &&
      q.options.includes(v))) || (q.kind === "multi" &&
      !(Array.isArray(v) && v.every((x) => q.options.includes(x))));
    if (bad) out.push(p("pb.choice"));
  }
  return out;
}

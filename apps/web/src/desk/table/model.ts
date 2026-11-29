import type { Person } from "../../demo/data/people-types";
import { isOffice, type DeskCtx, type Viewer } from "../ctx";
import { wordsOf } from "../concierge/model";

import { IDEA } from "./id";

export { IDEA };

/** The staff list with names and dates, no pay: HR and the General
 * manager, as for the People list. */
export const mayOpen = (v: Viewer): boolean => !v.readOnly && isOffice(v);

const MONTHS = ["january", "february", "march", "april", "may", "june",
  "july", "august", "september", "october", "november", "december"];

export interface Built {
  /** What was understood, in words the person can check. */
  filters: string[];
  /** Words in the question no rule used. */
  unread: string[];
  /** True when at least one filter (or "everyone") was found. */
  understood: boolean;
  people: Person[];
}

/** Sentences to try, made from this company's own departments, roles
 * and people, so no company's words are written into the screen. */
export function examplesOf(c: DeskCtx): string[] {
  const depts = [...new Set(c.staff.map((p) => p.department.en))].sort();
  const month = MONTHS[Number(c.asOf.slice(5, 7)) - 1] ?? "";
  const boss = c.staff.find((p) => c.staff.some((q) =>
    q.approverId === p.id));
  const out = [`Everyone in ${depts[0] ?? "a department"}`,
    "People on probation", "Managers who joined after 1 July 2018",
    `Joined in ${month[0]?.toUpperCase() ?? ""}${month.slice(1)} ` +
      c.asOf.slice(0, 4), "More than 2 years with the company"];
  if (boss !== undefined) out.push(`Who reports to ${boss.name.en}`);
  return out;
}

const near = (q: string, w: string): boolean => q === w ||
  (q.length >= 4 && w.startsWith(q));

const yearsBetween = (from: string, to: string): number => {
  const [fy = 0, fm = 0, fd = 0] = from.split("-").map(Number);
  const [ty = 0, tm = 0, td = 0] = to.split("-").map(Number);
  return ty - fy - (tm < fm || (tm === fm && td < fd) ? 1 : 0);
};

export const tenureOf = (p: Person, asOf: string): number =>
  yearsBetween(p.joinedOn, asOf);

const dateOf = (y: number, m: number, d: number): string =>
  `${String(y).padStart(4, "0")}-${String(m + 1).padStart(2, "0")}-` +
  String(d).padStart(2, "0");

/**
 * A table from a question, by rules, over the staff list this seat may
 * see. Each rule is a filter the page shows back, so nothing is hidden
 * in the answer. A word that matches no rule is listed as not read.
 * It reads names, departments, roles, status and dates; never pay.
 */
export function buildTable(c: DeskCtx, question: string): Built {
  const text = question.trim();
  const low = text.toLowerCase();
  const asOf = c.asOf;
  const filters: string[] = [];
  const used = new Set<string>();
  const use = (re: RegExp): RegExpExecArray | null => {
    const m = re.exec(low);
    if (m !== null) wordsOf(m[0]).forEach((w) => used.add(w));
    return m;
  };
  let pool = [...c.everyone];
  const keep = (label: string, f: (p: Person) => boolean): void => {
    filters.push(label);
    pool = pool.filter(f);
  };
  // Status words.
  let statusSet = false;
  const statusRules: [RegExp, string, Person["status"]][] = [
    [/\bprobation\w*\b/, "Status: on probation", "probation"],
    [/\b(leavers?|left|former|ex-staff)\b/, "Status: left", "left"],
    [/\b(joining|starters?|not yet started)\b/, "Status: joining",
      "joining"]];
  for (const [re, label, st] of statusRules) {
    if (use(re) !== null) {
      keep(label, (p) => p.status === st);
      statusSet = true;
    }
  }
  if (!statusSet) pool = pool.filter((p) => p.status !== "left");
  // Time words.
  const named = use(new RegExp(`\\bjoined (?:in )?(${MONTHS.join("|")}) ` +
    "(\\d{4})\\b"));
  if (named !== null) {
    const m = MONTHS.indexOf(named[1]!);
    const y = Number(named[2]);
    keep(`Joined in ${named[1]![0]!.toUpperCase()}${named[1]!.slice(1)} ` +
      String(y), (p) => p.joinedOn.startsWith(`${String(y)}-` +
      String(m + 1).padStart(2, "0")));
  }
  const after = use(new RegExp(`\\b(after|since|before) (\\d{1,2}) ` +
    `(${MONTHS.join("|")}) (\\d{4})\\b`)) ?? use(new RegExp(
    `\\b(after|since|before) (${MONTHS.join("|")}) (\\d{4})\\b`));
  if (after !== null) {
    const full = after.length === 5;
    const day = full ? Number(after[2]) : 1;
    const mi = MONTHS.indexOf(full ? after[3]! : after[2]!);
    const y = Number(full ? after[4] : after[3]);
    const at = dateOf(y, mi, day);
    keep(`Joined ${after[1]} ${at}`, (p) => after[1] === "before"
      ? p.joinedOn < at : p.joinedOn > at);
  }
  const yearOnly = use(/\b(after|since|before) (\d{4})\b/);
  if (yearOnly !== null && after === null) {
    const at = dateOf(Number(yearOnly[2]), 0, 1);
    keep(`Joined ${yearOnly[1]} ${at}`, (p) => yearOnly[1] === "before"
      ? p.joinedOn < at : p.joinedOn >= at);
  }
  const more = use(/\b(?:more than|over|at least) (\d+) years?\b/);
  if (more !== null) {
    keep(`More than ${more[1]!} years with the company`,
      (p) => tenureOf(p, asOf) >= Number(more[1]));
  }
  const less = use(/\b(?:less than|under|fewer than) (\d+) years?\b/);
  if (less !== null) {
    keep(`Less than ${less[1]!} years with the company`,
      (p) => tenureOf(p, asOf) < Number(less[1]));
  }
  // Departments: a word that belongs to one department only.
  const deptWords = new Map<string, string>();
  const clash = new Set<string>();
  for (const p of c.everyone) {
    for (const w of wordsOf(p.department.en).filter((x) => x.length >= 4)) {
      const was = deptWords.get(w);
      if (was !== undefined && was !== p.departmentId) clash.add(w);
      deptWords.set(w, p.departmentId);
    }
  }
  const q = wordsOf(text);
  const depts = new Set<string>();
  for (const w of q) {
    for (const [dw, id] of deptWords) {
      if (!clash.has(dw) && near(w, dw)) {
        depts.add(id);
        used.add(w);
      }
    }
  }
  for (const id of depts) {
    const name = c.everyone.find((p) => p.departmentId === id)!
      .department.en;
    filters.push(`Department: ${name}`);
  }
  if (depts.size > 0) pool = pool.filter((p) => depts.has(p.departmentId));
  // Reports to a named person.
  const boss = /\b(?:reports? to|under|team of) ([a-z' -]+)/.exec(low);
  if (boss !== null) {
    const tail = wordsOf(boss[1]!);
    const who = c.everyone.find((p) => {
      const w = wordsOf(p.name.en);
      return w.length > 0 && w.every((x) => tail.includes(x));
    });
    if (who !== undefined) {
      keep(`Reports to ${who.name.en}`, (p) => p.approverId === who.id);
      wordsOf(who.name.en).forEach((w) => used.add(w));
      ["report", "to", "under", "team", "of"].forEach((w) => used.add(w));
    }
  }
  // Role words: any word of a role title, and all of them must be in it.
  const roleWords = new Set(c.everyone.flatMap((p) =>
    wordsOf(p.role.en)));
  const roles = q.filter((w) => !used.has(w) &&
    [...roleWords].some((r) => w === r));
  if (roles.length > 0) {
    roles.forEach((w) => used.add(w));
    keep(`Role has: ${roles.join(" and ")}`, (p) => {
      const have = wordsOf(p.role.en);
      return roles.every((r) => have.includes(r));
    });
  }
  const everyone = new RegExp("\\b(everyone|everybody|all staff|" +
    "all people|staff|people|employees)\\b").test(low);
  if (filters.length === 0 && everyone) filters.push("Everyone");
  const filler = new Set(["everyone", "all", "staff", "people", "employee",
    "who", "joined", "in", "with", "company", "year", "month"]);
  const unread = q.filter((w) => !used.has(w) && !filler.has(w) &&
    !wordsOf("the").includes(w));
  const understood = filters.length > 0;
  const people = understood ? pool.sort((a, b) =>
    a.name.en.localeCompare(b.name.en)) : [];
  return { filters, unread, understood, people };
}

import { count, text, type ExplainStep, type Explanation }
  from "../components/explain";
import { formatDate } from "../i18n/format";
import type { T } from "../i18n/t";
import type { Lang } from "../i18n/types";
import { daysBetween } from "./dates";
import type { Enrol, LearnView } from "./model";
import { byCourse, expiringRows, overdueRows, reviewRows, tallyOf }
  from "./select";
import type { Cert } from "./types";

/**
 * "How is this worked out" for every Learning figure: the courses that
 * add up to it, line by line, then the rule in plain words. The sum
 * check of the explain panel runs on every count (each line is added,
 * the total must equal the figure). Nothing here is pay.
 */
export interface Ctx { t: T; lang: Lang; view: LearnView;
  /** Who the figure is about: "Whole company", "Your team", a name. */
  subject: string }

const num = (n: number): string => String(n);
const people = (rows: readonly Enrol[]): number =>
  new Set(rows.map((e) => e.personId)).size;

function build(c: Ctx, id: string, title: string, summary: string,
  rule: string, lines: readonly { text: string; n: number }[],
  rows: readonly Enrol[], note: string[] = []): Explanation {
  const total = lines.reduce((a, l) => a + l.n, 0);
  const steps: ExplainStep[] = lines.filter((l) => l.n > 0).map((l) =>
    ({ text: l.text, value: count(l.n, num(l.n)), op: "add" as const }));
  steps.push({ text: title, value: count(total, num(total)),
    op: "total" });
  return { id, title, subject: c.subject, summary,
    result: { label: title, value: count(total, num(total)) },
    inputs: [{ label: c.t("learning.xAsOf"), value: text(formatDate(
      c.view.asOf, c.lang)), from: c.t("learning.xFromCalendar") },
    ...(rows.length === 0 ? [] : [{ label: c.t("learning.xPeople"),
      value: count(people(rows), num(people(rows))),
      from: c.t("learning.xFromRecords") }])],
    rules: [{ text: rule, status: "convention", statusLabel: null,
      citation: c.t("learning.xCitation") }],
    steps, notComputed: note, scope: c.t("learning.xScope") };
}

const lineFor = (c: Ctx, rows: readonly Enrol[],
  pick: (e: Enrol) => boolean): { text: string; n: number }[] =>
  byCourse(c.view, rows).map((g) => ({ text:
    g.key.title[c.lang], n: g.rows.filter(pick).length }));

/** A figure counted over enrolments, one line per course. */
export function enrolFigure(c: Ctx, kind: "total" | "overdue" | "review" |
  "valid", rows: readonly Enrol[]): Explanation {
  const set = kind === "overdue" ? new Set(overdueRows(c.view, rows))
    : kind === "review" ? new Set(reviewRows(c.view, rows))
      : kind === "valid" ? new Set(rows.filter((e) => e.state ===
        "completed" && tallyOf(c.view, [e]).valid === 1)) : new Set(rows);
  return build(c, `learning:${kind}:${c.subject}`,
    c.t(`learning.fig_${kind}`), c.t(`learning.sum_${kind}`),
    c.t(`learning.rule_${kind}`),
    lineFor(c, rows, (e) => set.has(e)), rows);
}

/** Mandatory completions that lapse inside the window (or already). */
export function expiringFigure(c: Ctx, window: number,
  rows: readonly Enrol[]): Explanation {
  const hit = expiringRows(c.view, rows, window);
  const ids = new Set(hit.map((x) => x.enrol.id));
  return build(c, `learning:expiring-${num(window)}:${c.subject}`,
    c.t("learning.fig_expiring", { days: window }),
    c.t("learning.sum_expiring", { days: window }),
    c.t("learning.rule_expiring", { days: window }),
    lineFor(c, rows, (e) => ids.has(e.id)), rows,
    [c.t("learning.note_expiring")]);
}

/** The share of enrolments that are confirmed and in date. */
export function rateFigure(c: Ctx, rows: readonly Enrol[]): Explanation {
  const t = tallyOf(c.view, rows);
  const pct = `${num(t.rate)}%`;
  return { id: `learning:rate:${c.subject}`,
    title: c.t("learning.fig_rate"), subject: c.subject,
    summary: c.t("learning.sum_rate"),
    result: { label: c.t("learning.fig_rate"), value: text(pct) },
    inputs: [{ label: c.t("learning.xAsOf"), value: text(formatDate(
      c.view.asOf, c.lang)), from: c.t("learning.xFromCalendar") }],
    rules: [{ text: c.t("learning.rule_rate"), status: "convention",
      statusLabel: null, citation: c.t("learning.xCitation") }],
    steps: [{ text: c.t("learning.xValid"), value: count(t.valid,
      num(t.valid)) }, { text: c.t("learning.xEnrolments"),
      value: count(t.total, num(t.total)) },
    { text: c.t("learning.xShare", { a: t.valid, b: t.total }),
      value: text(pct) }],
    notComputed: [c.t("learning.note_rate")],
    scope: c.t("learning.xScope") };
}

/** A person's progress along a path: one line per course in date. */
export function pathFigure(c: Ctx, pathId: string, personId: string,
  inDate: readonly string[]): Explanation | undefined {
  const path = c.view.path(pathId);
  if (path === undefined) return undefined;
  const lines = path.courseIds.map((id) => ({ text:
    c.view.course(id)?.title[c.lang] ?? id, n: inDate.includes(id) ? 1 : 0 }));
  const e = build(c, `learning:path:${pathId}:${personId}`,
    c.t("learning.fig_path"), c.t("learning.sum_path"),
    c.t("learning.rule_path"), lines, []);
  return { ...e, subject: `${path.title[c.lang]}` };
}

/** The catalogue: how many courses, by category. */
export function catalogueFigure(c: Ctx, mandatoryOnly: boolean)
  : Explanation {
  const list = c.view.courses.filter((x) => !mandatoryOnly || x.mandatory);
  const cats = [...new Set(list.map((x) => x.category[c.lang]))];
  const lines = cats.map((cat) => ({ text: cat, n: list.filter((x) =>
    x.category[c.lang] === cat).length }));
  const key = mandatoryOnly ? "required" : "courses";
  return build(c, `learning:catalogue-${key}`,
    c.t(`learning.fig_${key}`), c.t(`learning.sum_${key}`),
    c.t(`learning.rule_${key}`), lines, []);
}

/** Certificates on file, or those that lapse within 90 days, by title. */
export function certFigure(c: Ctx, certs: readonly Cert[],
  lapsing: boolean): Explanation {
  const list = certs.filter((x) => !lapsing || (x.expiresOn !== null &&
    daysBetween(c.view.asOf, x.expiresOn) <= 90));
  const titles = [...new Set(list.map((x) => x.title))].sort();
  const key = lapsing ? "certsLapsing" : "certs";
  return build(c, `learning:${key}:${c.subject}`, c.t(`learning.fig_${key}`),
    c.t(`learning.sum_${key}`), c.t(`learning.rule_${key}`),
    titles.map((x) => ({ text: x, n: list.filter((y) =>
      y.title === x).length })), []);
}

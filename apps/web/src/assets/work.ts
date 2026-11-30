// NEEDS NATIVE REVIEW: the Arabic text here is authored by Claude and
// checked by the advisor method, not native reviewed.
import type { DemoData } from "../demo/data/types";
import { hrefOf } from "../demo/route";
import type { DemoState } from "../demo/state";
import { sessionNote, sessionTask } from "../home/inbox/session-rows";
import type { NoteRow, TaskRow } from "../kernel/define";
import { meOf } from "../payrun/flow/view";
import { maySign, mayView, seatOfState } from "./access";
import { catOf, type CatChange, type Run } from "./model";
import { runMonths, runFor, world } from "./world";

/**
 * What waits for a person. One selector read by the navigation count,
 * the To-do and the bell. Own counts, not an approvals decision: none of
 * these rows is in the approvals inbox, so "Waiting for a decision"
 * never moves. Nothing exists in the untouched demo: before the first
 * run is prepared the register only lists months to run (a count, no
 * bell row). Titles and links hold no amount.
 */
export interface Waiting {
  /** Depreciation runs a second person must sign off. */
  runs: Run[];
  /** Category changes a second person must sign off. */
  changes: CatChange[];
  /** Months nobody has prepared a run for yet. */
  months: string[];
}

const touched = (s: DemoState): boolean => s.assets.assets.length > 0 ||
  s.assets.runs.length > 0 || s.assets.changes.length > 0 ||
  Object.keys(s.assets.edits).length > 0;

const NONE: Waiting = { runs: [], changes: [], months: [] };

export function waitingFor(s: DemoState, me: string, today: string)
  : Waiting {
  const seat = seatOfState(s);
  if (!mayView(seat)) return NONE;
  const w = world(s.assets);
  // The untouched demo has a month to run but no row anywhere: the
  // months only count once someone has acted in the register.
  const open = !touched(s) ? [] : runMonths(today).filter((m) =>
    runFor(w, m) === undefined);
  return {
    runs: maySign(seat) ? w.runs.filter((r) => r.state === "waiting" &&
      r.by !== me) : [],
    changes: maySign(seat) ? w.changes.filter((c) =>
      c.state === "waiting" && c.by !== me) : [],
    months: open,
  };
}

const RUN = (id?: string): string => hrefOf("assets", "run",
  ...(id === undefined ? [] : [id]));
const CATS = (): string => hrefOf("assets", "categories");

export function assetsTasks(d: DemoData, s: DemoState): TaskRow[] {
  const me = meOf(d, s);
  const today = d.payCalendar().asOf;
  const x = waitingFor(s, me, today);
  return [
    ...x.runs.map((r) => sessionTask(me, `fa-run-task:${r.id}`,
      `Sign off the depreciation run for ${r.month}`,
      `${r.lines.length} asset${r.lines.length === 1 ? "" : "s"}`, r.on,
      RUN(r.id), { title: `وقّع على إهلاك شهر ${r.month}`,
        text: `${r.lines.length} أصل` })),
    ...(x.months.length === 0 ? [] : [sessionTask(me,
      `fa-months-task:${x.months[0]}`, "Run the monthly depreciation",
      `${x.months.length} month${x.months.length === 1 ? "" : "s"} waiting`,
      today, RUN(), { title: "شغّل الإهلاك الشهري",
        text: `${x.months.length} شهر بانتظار التشغيل` })]),
    ...x.changes.map((c) => sessionTask(me, `fa-cat-task:${c.id}`,
      `Sign off a change to ${catOf(c.category).en}`,
      "Useful life and residual percentage", c.on, CATS(), {
        title: `وقّع على تغيير فئة ${catOf(c.category).ar}`,
        text: "العمر الإنتاجي ونسبة القيمة المتبقية" })),
  ];
}

export function assetsNotes(d: DemoData, s: DemoState): NoteRow[] {
  const me = meOf(d, s);
  if (!mayView(seatOfState(s))) return [];
  const today = d.payCalendar().asOf;
  const x = waitingFor(s, me, today);
  const out: NoteRow[] = [];
  for (const r of x.runs) {
    out.push(sessionNote(me, `fa-run-ask:${r.id}:${me}`, r.on,
      "A depreciation run waits for your sign-off",
      `${r.month}. Open Fixed assets, Depreciation run.`, RUN(r.id), {
        title: "إهلاك شهري بانتظار توقيعك",
        text: `${r.month}. افتح الأصول الثابتة ثم الإهلاك.` }));
  }
  for (const c of x.changes) {
    out.push(sessionNote(me, `fa-cat-ask:${c.id}:${me}`, c.on,
      "An asset category change waits for your sign-off",
      `${catOf(c.category).en}. It affects assets added afterwards.`,
      CATS(), { title: "تغيير فئة أصول بانتظار توقيعك",
        text: `${catOf(c.category).ar}. يسري على الأصول المضافة لاحقاً.` }));
  }
  const first = x.months[0];
  if (first !== undefined) {
    out.push(sessionNote(me, `fa-months:${first}:${me}`, today,
      `${x.months.length} month${x.months.length === 1 ? "" : "s"} of ` +
      "depreciation to run", `From ${first}. Open Fixed assets.`, RUN(), {
        title: `${x.months.length} شهر إهلاك بانتظار التشغيل`,
        text: `ابتداءً من ${first}.` }, "info"));
  }
  return out;
}

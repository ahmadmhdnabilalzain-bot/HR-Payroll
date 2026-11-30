import type { Fils } from "@payroll/engine";
import { settlementTotal, type Figures } from "../../demo/figures";
import type { DemoState, Verdict } from "../../demo/state";
import type { MoreSource } from "./source";
import { salaryFile } from "../../tenant/say";

type OwnerBrief = MoreSource["brief"];
type BriefItem = OwnerBrief["items"][number];
type BoardPack = MoreSource["board"];

/** The brief's live inputs: the shared figures and the run's verdict. */
export interface BriefLiveInput {
  fig: Figures;
  verdict: Verdict | undefined;
  /** Other dues HR added to a settlement (shared state). */
  dues: Pick<DemoState, "otherDues">;
}

export interface LiveRow {
  item: string;
  text: string;
  amount: Fils | null;
  count: number | null;
  next: string;
}

/** One brief row as the demo stands now; the package wrote the rest. */
export function briefLive(i: BriefItem, x: BriefLiveInput): LiveRow {
  const same: LiveRow = { item: i.item, text: i.text,
    amount: i.amount, count: i.count, next: i.next };
  switch (i.live) {
    case "issues-open":
      return { ...same, count: x.fig.open, next: x.fig.open === 0
        ? "Nothing left to fix." : x.fig.signedOff ? "Signed off; " +
          "these are left to review in the next run." : i.next };
    case "held":
      return { ...same, amount: x.fig.heldNetFils,
        next: x.fig.heldNetFils === 0n ? "Nothing is held out now."
          : i.next };
    case "settlement": {
      if (i.amount === null) return same;
      const added = i.subjectId !== null &&
        x.dues.otherDues[i.subjectId] !== undefined;
      return { ...same, amount: settlementTotal(i.amount, x.dues,
        i.subjectId), text: added ? i.text.replace(/: .*$/, ": gratuity, " +
        "leave pay and the other dues HR added.") : i.text,
        item: added ? "Gratuity, leave pay and other dues" : i.item };
    }
    case "approvals-waiting":
      if (x.verdict === "approve") return { ...same,
        next: `Signed off. The ${salaryFile()} can be made.` };
      if (x.verdict === "decline") return { ...same,
        next: "Declined. The run goes back to be corrected." };
      return same;
    default: return same;
  }
}

/** The owner brief's table rows: item, what next, figure. */
export function briefRows<C = string>(brief: OwnerBrief,
  x: BriefLiveInput, m: (f: Fils) => C): (string | C)[][] {
  const rows = brief.items.map((i) => {
    const n = briefLive(i, x);
    const figure: string | C = n.amount !== null ? m(n.amount)
      : n.count !== null ? String(n.count) : "";
    return [`${i.area}: ${n.item}`, `${n.text} ${n.next}`, figure];
  });
  return [...rows, ...brief.dates.map((d) =>
    [`Dates: ${d.label}`, d.text, ""])];
}

type ItDashboard = MoreSource["it"];
type ItRow = ItDashboard["rows"][number];

/** The IT dashboard's audit row follows the check run in this session:
 * "Not checked yet" until someone runs it, never "OK" unchecked. */
export function itRows(it: ItDashboard, check: { ok: boolean;
  brokenAt: number | null; checked: number } | null,
  entries: number): ItRow[] {
  return it.rows.map((r) => {
    if (r.id !== "chain") return r;
    if (check === null) return { ...r, state: "check",
      stateText: "Check", text: `Not checked yet in this session ` +
        `(${entries} entries). Press Check the chain.` };
    return check.ok ? { ...r, state: "ok", stateText: "OK",
      text: `Checked in this session: all ${check.checked} entries fit ` +
        "the one before them." }
      : { ...r, state: "check", stateText: "Check",
        text: `Checked in this session: entry ${check.brokenAt} does ` +
          "not match the one before it." };
  });
}

/** The board pack's rows, the live ones read from the shared figures. */
export function boardRows<C = string>(board: BoardPack, fig: Figures,
  m: (f: Fils) => C): (string | C)[][] {
  return board.rows.map((r) => {
    const text = r.live === "issues-open" ? String(fig.open) : r.text;
    return [`${r.topic}: ${r.measure}`, r.note,
      r.amount !== null ? m(r.amount) : (text ?? "")];
  });
}

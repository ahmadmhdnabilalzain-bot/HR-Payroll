// @vitest-environment node
import { describe, expect, it } from "vitest";
import { waitingCount } from "../../src/demo/approvals";
import { auditFor } from "../../src/demo/audit-actions";
import { buildDemoData } from "../../src/demo/data/adapter";
import { INITIAL, reduce, type Action, type DemoState, type Role }
  from "../../src/demo/state";
import { personFor } from "../../src/demo/time-off";
import { inboxNotes, inboxTasks } from "../../src/home/inbox/model";
import { ALL_AREAS } from "../../src/nav/areas";
import { buildLedger, trialOf } from "../../src/ledger/derive";
import { assetPostings, assetsOpening, postingsOf }
  from "../../src/assets/postings";
import { ASSETS_INITIAL, type AssetInput } from "../../src/assets/model";
import type { AssetsAction } from "../../src/assets/state";
import { totalsOf, inLedger } from "../../src/assets/totals";
import { world } from "../../src/assets/world";

const d = buildDemoData();
const A = personFor(d, "hr");
const B = personFor(d, "gm");
const DAY = d.payCalendar().asOf;
const as = (role: Role, s: DemoState = INITIAL): DemoState =>
  ({ ...s, role });

interface Walk { s: DemoState; trail: string[] }
/** One action as the app does it: the state, then its audit line. */
function go(w: Walk, role: Role, a: AssetsAction): Walk {
  const before = as(role, w.s);
  const next = reduce(before, a as Action);
  const entry = next === before ? null : auditFor(a as Action, before, d);
  const s = entry === null ? next : reduce(next, { type: "audit-append",
    entry });
  return { s, trail: entry === null ? w.trail : [...w.trail,
    entry.action] };
}

const input = (over: Partial<AssetInput> = {}): AssetInput => ({
  tag: "FA-0005", description: "Laptop, walk", category: "computer",
  acquired: "2026-10-05", cost: 500_000, residual: 50_000, life: 36,
  location: "Office", supplier: "Gulf Peak", ...over });

const src = (s: DemoState, mode: "B" | "S", log = s.ledgerLog) => ({
  today: DAY, mode, run: "2026-10", runSigned: false, payLines: null,
  headcounts: new Map<string, number>(), settlements: [], claims: [],
  recon: { loaded: false, signed: false, file: null }, log,
  books: assetPostings(s, mode), opening: assetsOpening(s, mode) });

const walk = (): Walk => {
  let w: Walk = { s: INITIAL, trail: [] };
  const step = (role: Role, a: AssetsAction): void => { w = go(w, role, a); };
  step("hr", { type: "fa-asset-add", input: input(), by: A, on: DAY });
  step("hr", { type: "fa-asset-add", input: input({ tag: "FA-0006",
    category: "vehicles", cost: 9_000_000, residual: 1_800_000, life: 60 }),
  by: A, on: DAY });
  step("hr", { type: "fa-run-prepare", month: "2026-10", by: A, on: DAY });
  step("gm", { type: "fa-run-decide", id: "run-1", verdict: "sign-off",
    by: B, on: DAY, reason: "" });
  return w;
};

describe("the untouched story does not move", () => {
  it("posts nothing and keeps the headline figures", () => {
    for (const mode of ["B", "S"] as const) {
      expect(assetPostings(INITIAL, mode)).toEqual([]);
      expect(buildLedger(src(INITIAL, mode)).journals
        .filter((j) => j.source === "assets")).toEqual([]);
    }
    const h = d.headline();
    expect(waitingCount(d, as("hr"))).toBe(4);
    expect(String(h.netTotalFils)).toBe("93373094");
    expect(String(h.grossTotalFils)).toBe("93868094");
    expect(String(h.sifTotalFils)).toBe("90843094");
    expect(String(h.heldNetFils)).toBe("2530000");
  });

  it("adds no row, task or count before anyone acts", () => {
    for (const role of ["hr", "gm", "it", "manager", "employee"] as const) {
      const id = /^fa-/;
      expect(inboxNotes(d, as(role)).filter((n) => id.test(n.id)))
        .toEqual([]);
      expect(inboxTasks(d, as(role)).filter((n) => id.test(n.id)))
        .toEqual([]);
      for (const a of ALL_AREAS.filter((y) => y.id.startsWith("assets."))) {
        expect(a.count?.({ data: d, state: as(role) }) ?? null).toBeNull();
      }
    }
    expect(() => JSON.stringify(INITIAL.assets)).not.toThrow();
    expect(INITIAL.assets).toEqual(ASSETS_INITIAL);
  });
});

describe("the register in the ledger", () => {
  it("posts an acquisition and a run once each, balanced, in the "
    + "trial balance", () => {
    const { s } = walk();
    for (const mode of ["B", "S"] as const) {
      const posts = assetPostings(s, mode);
      expect(posts.map((p) => p.id)).toEqual(["auto:assets:acq:fa-1",
        "auto:assets:acq:fa-2", "auto:assets:run:2026-10"]);
      const l = buildLedger(src(s, mode));
      expect(l.journals.filter((j) => j.source === "assets"))
        .toHaveLength(3);
      expect(l.exceptions).toEqual([]);
      expect(trialOf(l.journals, mode, true).balanced).toBe(true);
    }
  });

  it("the acquisition is Dr cost, Cr 2020 Accrued expenses", () => {
    const [a] = assetPostings(walk().s, "B");
    expect(a!.lines).toEqual([{ account: "1210", debit: 500_000n,
      credit: 0n }, { account: "2020", debit: 0n, credit: 500_000n }]);
  });

  it("the whole register equals the trial balance for 1210 to 1235, "
    + "the brought-forward part in the demo opening", () => {
    const { s } = walk();
    const tb = trialOf(buildLedger(src(s, "B")).journals, "B", true);
    const bal = (code: string): bigint => {
      const r = tb.rows.find((x) => x.accountCode === code);
      return r?.closing ?? 0n;
    };
    const t = totalsOf(world(s.assets));
    const pairs = [["computer", "1210", "1215"], ["vehicles", "1220",
      "1225"], ["furniture", "1230", "1235"]] as const;
    for (const [c, cost, acc] of pairs) {
      const l = inLedger(t.cats[c]);
      expect(bal(cost)).toBe(BigInt(l.cost));
      expect(bal(acc)).toBe(-BigInt(l.acc));
    }
    expect(t.all.openAcc).toBeGreaterThan(0);
    expect(inLedger(t.all)).toEqual({ cost: t.all.cost, acc: t.all.acc });
  });

  it("a disposal posts one balanced journal with its gain or loss", () => {
    let w = walk();
    w = go(w, "hr", { type: "fa-dispose", id: "fa-1", date: DAY,
      proceeds: 600_000, method: "sold", by: A, on: DAY });
    const posts = assetPostings(w.s, "B");
    const disp = posts.find((p) => p.id === "auto:assets:disp:fa-1")!;
    const sum = (k: "debit" | "credit") => disp.lines.reduce((n, l) =>
      n + l[k], 0n);
    expect(sum("debit")).toBe(sum("credit"));
    expect(disp.lines.map((l) => l.account)).toEqual(["1010", "1215",
      "1210", "4910"]);
    const loss = go(walk(), "hr", { type: "fa-dispose", id: "fa-1",
      date: DAY, proceeds: 0, method: "scrapped", by: A, on: DAY });
    const lp = assetPostings(loss.s, "S").find((p) =>
      p.id === "auto:assets:disp:fa-1")!;
    expect(lp.lines.map((l) => l.account)).toEqual(["1215", "6140",
      "1210"]);
    const l = buildLedger(src(loss.s, "S"));
    expect(trialOf(l.journals, "S", true).balanced).toBe(true);
    const tb = trialOf(l.journals, "S", true);
    const row = (c: string) => tb.rows.find((x) => x.accountCode === c);
    // FA-0001 left 1210; the brought-forward computers (the demo
    // opening, G2) stay, as the register holds them.
    const held = totalsOf(world(loss.s.assets)).cats.computer.cost;
    expect(row("1210")?.closing ?? 0n).toBe(BigInt(held));
    expect(held).toBe(2_625_500);
  });

  it("takes the run's journal away with its take-back, and honours a "
    + "closed month", () => {
    let w: Walk = { s: INITIAL, trail: [] };
    w = go(w, "hr", { type: "fa-run-prepare", month: "2026-10", by: A,
      on: DAY });
    expect(assetPostings(w.s, "B")).toEqual([]);
    w = go(w, "hr", { type: "fa-run-withdraw", id: "run-1", by: A });
    expect(assetPostings(w.s, "B")).toEqual([]);
    // The ledger itself still moves a posting out of a closed month.
    const posted = walk().s;
    const closed = [{ kind: "period-ask", seq: 1, by: A, on: DAY,
      period: "2026-10", to: "soft-closed", reason: "close", posted: [] },
    { kind: "period-decide", seq: 2, by: B, on: DAY, of: 1,
      verdict: "sign", note: "" },
    { kind: "period-ask", seq: 3, by: A, on: DAY,
      period: "2026-10", to: "closed", reason: "close", posted: [] },
    { kind: "period-decide", seq: 4, by: B, on: DAY, of: 3,
      verdict: "sign", note: "" }] as never;
    const l = buildLedger(src(posted, "B", closed));
    const mine = l.journals.filter((j) => j.source === "assets");
    // Moved to the next open month (or an exception), never into October.
    expect(mine.every((j) => j.period !== "2026-10")).toBe(true);
    expect(mine.length + l.exceptions.length).toBe(3);
    expect(trialOf(l.journals, "B", true).balanced).toBe(true);
    expect(postingsOf(posted.assets, "B").length).toBe(3);
  });

  it("a reversal in the ledger undoes the posted run", () => {
    const { s } = walk();
    const log = [{ kind: "reverse", seq: 1, by: B, on: DAY,
      of: "auto:assets:run:2026-10", reason: "Wrong list" }] as never;
    const l = buildLedger(src(s, "B", log));
    const tb = trialOf(l.journals, "B", true);
    expect(tb.balanced).toBe(true);
    const dep = tb.rows.find((x) => x.accountCode === "6130");
    expect(dep?.closing ?? 0n).toBe(0n);
  });
});

describe("what waits, and the audit trail", () => {
  it("rows exist only for the other person, with no amount", () => {
    let w: Walk = { s: INITIAL, trail: [] };
    w = go(w, "hr", { type: "fa-asset-add", input: input(), by: A,
      on: DAY });
    w = go(w, "hr", { type: "fa-run-prepare", month: "2026-10", by: A,
      on: DAY });
    const mine = (role: Role) => ({
      notes: inboxNotes(d, as(role, w.s)).filter((n) => /^fa-/.test(n.id)),
      tasks: inboxTasks(d, as(role, w.s)).filter((n) => /^fa-/.test(n.id)) });
    const gm = mine("gm");
    expect(gm.tasks.some((t) => t.id.startsWith("fa-run-task:"))).toBe(true);
    expect(gm.notes.some((n) => n.id.startsWith("fa-run-ask:"))).toBe(true);
    expect(mine("hr").tasks.some((t) => t.id.startsWith("fa-run-task:")))
      .toBe(false);
    expect(mine("it")).toEqual({ notes: [], tasks: [] });
    for (const x of [...gm.notes, ...gm.tasks]) {
      expect(JSON.stringify(x)).not.toMatch(/AED|\d,\d{3}/);
    }
    expect(waitingCount(d, as("hr", w.s))).toBe(4);
  });

  it("writes one audit line per action and none for a refused one", () => {
    const w = walk();
    expect(w.trail).toEqual(["assets.asset-added", "assets.asset-added",
      "assets.run-prepared", "assets.run-signed-off"]);
    const again = go(w, "hr", { type: "fa-run-prepare", month: "2026-10",
      by: A, on: DAY });
    expect(again.trail).toEqual(w.trail);
    const bad = go(w, "hr", { type: "fa-asset-add", input: input({
      tag: "FA-0005" }), by: A, on: DAY });
    expect(bad.trail).toEqual(w.trail);
    const refused = go(w, "it", { type: "fa-asset-add", input: input({
      tag: "FA-0099" }), by: A, on: DAY });
    expect(refused.trail).toEqual(w.trail);
    expect(w.s.auditAdded).toHaveLength(4);
  });

  it("an audit line holds names and numbers, never an amount", () => {
    const text = JSON.stringify(walk().s.auditAdded);
    expect(text).not.toMatch(/500,000|5,000\.00|AED/);
  });
});

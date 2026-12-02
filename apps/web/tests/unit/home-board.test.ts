import { describe, expect, it } from "vitest";
import { buildDemoData } from "../../src/demo/data/adapter";
import { waitingCount } from "../../src/demo/approvals";
import { INITIAL, type DemoState, type Role } from "../../src/demo/state";
import { expiryCounts } from "../../src/people/expiry/model";
import {
  byPriority,
  documentItems,
  gmBoard,
  hrBoard,
  managerBoard,
  needsToday,
  type Tile,
} from "../../src/home/board/tiles";

const d = buildDemoData();
const as = (role: Role, more: Partial<DemoState> = {}): DemoState =>
  ({ ...INITIAL, role, ...more });
const tile = (ts: Tile[], id: Tile["id"]): Tile => {
  const t = ts.find((x) => x.id === id);
  if (t === undefined) throw new Error(`no tile ${id}`);
  return t;
};
const BANNED = /\b(compliant|approved|certified|guaranteed)\b/i;

describe("home priority board", () => {
  const hr = hrBoard(d, as("hr"));

  it("covers-every-daily-job-of-hr", () => {
    expect(hr.map((t) => t.id).sort()).toEqual(["compliance", "documents",
      "government", "hiring", "insurance", "kpis", "leave", "letters",
      "moments", "recognition", "requests", "reviews", "today"]);
    expect(hr.every((t) => t.href !== null)).toBe(true);
  });

  it("puts-overdue-first-then-needs-action-watch-ok", () => {
    const late = hr.filter((t) => t.due !== null && t.due < 0);
    expect(hr.slice(0, late.length)).toEqual(late);
    const rank = { action: 0, watch: 1, ok: 2 };
    const rest = hr.slice(late.length).map((t) => rank[t.status]);
    expect(rest).toEqual([...rest].sort((a, b) => a - b));
    expect(hr[0]?.id).toBe("documents");
    expect(hr.at(-1)?.status).toBe("ok");
  });

  it("orders-by-the-rule-not-by-input-order", () => {
    const mk = (id: Tile["id"], status: Tile["status"], due: number | null)
      : Tile => ({ id, title: id, status, count: 1, unit: "", worst: "",
      facts: [], href: null, link: "", due });
    const out = byPriority([mk("today", "ok", null),
      mk("leave", "watch", 3), mk("documents", "action", 12),
      mk("insurance", "watch", -2), mk("requests", "action", -9),
      mk("kpis", "action", 1)]);
    expect(out.map((t) => t.id)).toEqual(["requests", "insurance", "kpis",
      "documents", "leave", "today"]);
  });

  it("reads-the-figures-from-the-data", () => {
    const docs = tile(hr, "documents");
    expect(docs.worst).toBe("Maria Santos: Passport, expired");
    expect(docs.facts[0]).toBe(
      "Expired 4 · Next 30 days 8 · 31 to 60 days 6");
    expect(docs.count).toBe(18);
    expect(tile(hr, "today").count).toBe(d.board.today().present);
    expect(tile(hr, "compliance").facts[0]).toBe("2 stop pay, 6 to check");
    expect(tile(hr, "insurance").worst)
      .toBe("Kavya Iyer: card not issued yet");
    expect(tile(hr, "hiring").worst)
      .toBe("Payments officer, Operations: waits for you");
  });

  it("counts-documents-as-documents-expiring-does", () => {
    // One definition: the Home tile and the Documents expiring screen
    // both read the expiry feed's buckets (people/expiry/model.ts).
    const c = expiryCounts(d).byBucket;
    const docs = tile(hr, "documents");
    // Figure = the named bands it shows (no 90-day band in it).
    expect(docs.facts[0]).toBe(`Expired ${c.expired} · Next 30 days ` +
      `${c["30"]} · 31 to 60 days ${c["60"]}`);
    expect(docs.count).toBe(c.expired + c["30"] + c["60"]);
    expect(documentItems(d).length).toBe(expiryCounts(d).total);
  });

  it("never-changes-the-waiting-for-a-decision-count", () => {
    expect(waitingCount(d, as("hr"))).toBe(4);
  });

  it("follows-what-happens-in-the-demo", () => {
    const marked = as("hr", { safetyMarks: { "card:emp-009": {
      status: "issued", by: "emp-029", role: "hr", on: "2026-10-27" } } });
    const ins = tile(hrBoard(d, marked), "insurance");
    expect(ins.count).toBe(0);
    expect(ins.worst).toBe("Everyone employed is covered");
  });

  it("gm-sees-decisions-first-and-the-company-today", () => {
    const gm = gmBoard(d, as("gm"));
    expect(gm[0]?.id).toBe("decisions");
    expect(gm.map((t) => t.id)).toEqual(expect.arrayContaining(["team",
      "payrun", "budget", "kpis"]));
    expect(tile(gm, "payrun").facts[0]).toBe("2 stop pay, 6 to check");
  });

  // Updated (walkfix-4): the manager's decisions are split by type, so
  // overtime is its own card, and the key results to check in are a
  // Watch card (not a decision). Nothing else on the board changed.
  it("manager-sees-their-team-their-requests-and-reviews", () => {
    const m = managerBoard(d, as("manager"));
    expect(m.map((t) => t.id).sort()).toEqual(["my-checkins",
      "my-overtime", "my-purchase", "my-requests", "my-reviews", "my-team",
      "recognition"]);
  });

  it("chips-are-the-needs-action-tiles", () => {
    const chips = needsToday(hr);
    expect(chips.map((c) => c.id)).toEqual(hr.filter((t) =>
      t.status === "action" && t.count > 0).map((t) => t.id));
  });

  it("says-no-claim-words", () => {
    const all = [...hr, ...gmBoard(d, as("gm")),
      ...managerBoard(d, as("manager"))];
    const text = all.flatMap((t) => [t.title, t.unit, t.worst, t.link,
      ...t.facts]).join(" ");
    expect(BANNED.test(text)).toBe(false);
  });
});

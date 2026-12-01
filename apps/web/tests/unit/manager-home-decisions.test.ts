import { beforeAll, describe, expect, it } from "vitest";
import { buildDemoSource } from "../../src/demo/data/adapter";
import { loadTimeSource, peekTime } from "../../src/demo/data/time-load";
import { waitingCount } from "../../src/demo/approvals";
import { INITIAL, type DemoState, type Role } from "../../src/demo/state";
import { personFor } from "../../src/demo/time-off";
import {
  decisionTotal,
  managerDecisions,
  managerHeadline,
  type ManagerDecisions,
} from "../../src/home/board/decisions";
import { hrBoard, managerBoard, type Tile } from "../../src/home/board/tiles";
import { teamReviewCounts } from "../../src/home/extra/TeamReviews";
import { waitingRows } from "../../src/home/waiting";
import { railCount, railFor } from "../../src/nav/rail";
import { asSeat, seatOf } from "../../src/nav/seats";
import { reviewsToDo } from "../../src/people/appraisal/progress";
import { claimsToDecide } from "../../src/time/counts";

/**
 * Walkfix-4: the team manager's Home says what waits for their decision,
 * and that number is the rail's decision count (Operations, Requests,
 * Pay and Me). Each decision is counted once, is "Needs action", and the
 * reviews number reads the same on Home and on the reviews page.
 */
const d = buildDemoSource().at({});
const as = (role: Role): DemoState => ({ ...INITIAL, role });
/** The Home cards that hold something to decide. */
const DECISION_CARDS = ["my-requests", "my-overtime", "my-purchase",
  "my-reviews"];

beforeAll(async () => {
  await loadTimeSource();
});

/** The rail's decision count for a seat: every entry, summed. */
function railTotal(role: Role): number {
  const s = as(role);
  const seat = asSeat(seatOf(s));
  const c = { data: d, state: s };
  return railFor(seat).filter((e) => e.id !== "home" && e.id !== "inbox")
    .reduce((sum, e) => sum + (railCount(e, seat, c) ?? 0), 0);
}

/** One rail entry's count for a seat (0 when it shows none). */
function badge(role: Role, id: string): number {
  const s = as(role);
  const seat = asSeat(seatOf(s));
  const entry = railFor(seat).find((e) => e.id === id);
  if (entry === undefined) throw new Error(`no rail entry ${id}`);
  return railCount(entry, seat, { data: d, state: s }) ?? 0;
}

function tile(tiles: Tile[], id: Tile["id"]): Tile {
  const t = tiles.find((x) => x.id === id);
  if (t === undefined) throw new Error(`no tile ${id}`);
  return t;
}

describe("manager Home: what waits for the manager's decision", () => {
  it("the total is the sum of the decision cards", () => {
    const tiles = managerBoard(d, as("manager"));
    const cards = DECISION_CARDS.reduce((sum, id) =>
      sum + tile(tiles, id as Tile["id"]).count, 0);
    const total = decisionTotal(managerDecisions(d, as("manager")));
    expect(cards).toBe(total);
    expect(total).toBe(7);
  });

  it("the total is the rail's decision count, each badge exact", () => {
    const total = decisionTotal(managerDecisions(d, as("manager")));
    expect(railTotal("manager")).toBe(total);
    expect(badge("manager", "time")).toBe(2);
    expect(badge("manager", "requests")).toBe(1);
    expect(badge("manager", "pay")).toBe(2);
    expect(badge("manager", "me")).toBe(2);
  });

  it("counts each leave request once, under Requests", () => {
    expect(badge("manager", "requests")).toBe(1);
    expect(badge("manager", "time")).toBe(2);
    expect(managerDecisions(d, as("manager")).leave).toBe(1);
  });

  it("counts the claims of the manager's team, never the manager's own", () => {
    const m = managerDecisions(d, as("manager"));
    expect(m.overtime).toBe(2);
    expect(m.crew).toBe(0);
    const me = personFor(d, "manager");
    const claims = claimsToDecide(peekTime()!, d, as("manager"));
    expect(claims.length).toBe(2);
    for (const c of claims) {
      expect(c.employeeId).not.toBe(me);
      expect(d.people.approverOf(c.employeeId)).toBe(me);
    }
  });

  it("a decision card that has something to decide is Needs action", () => {
    const tiles = managerBoard(d, as("manager"));
    for (const id of DECISION_CARDS) {
      const t = tile(tiles, id as Tile["id"]);
      expect(t.count).toBeGreaterThan(0);
      expect(t.status).toBe("action");
    }
    expect(tile(tiles, "my-requests").status).toBe("action");
  });

  it("Watch is only for what nothing waits to decide", () => {
    const tiles = managerBoard(d, as("manager"));
    const watch = tiles.filter((t) => t.status === "watch");
    expect(watch.map((t) => t.id)).toEqual(["my-checkins"]);
    for (const t of watch) expect(DECISION_CARDS).not.toContain(t.id);
    expect(tile(tiles, "my-checkins").count).toBe(3);
  });

  it("the reviews number is the same on Home and on the reviews page", () => {
    const home = tile(managerBoard(d, as("manager")), "my-reviews");
    const page = teamReviewCounts(d, as("manager"));
    expect(home.count).toBe(reviewsToDo(d, as("manager"), "team"));
    expect(home.count).toBe(page.rateNow);
    expect(page.toDo).toBe(home.count);
    expect(home.count).toBe(2);
    expect(home.unit).toBe("to rate now");
  });

  it("reviews the employee has not started are waiting on them", () => {
    const home = tile(managerBoard(d, as("manager")), "my-reviews");
    const page = teamReviewCounts(d, as("manager"));
    expect(page.waiting).toBe(2);
    expect(home.facts[0]).toBe("2 waiting on the employee's self review");
    expect(page.rows.length).toBe(4);
    expect(home.count + page.waiting).toBe(page.rows.length);
  });

  it("the headline reads the total, or names the one item", () => {
    const m = managerDecisions(d, as("manager"));
    expect(managerHeadline(m)).toEqual({ key: "home.teamTitle", count: 7 });
    const zero: ManagerDecisions = { leave: 0, overtime: 0, crew: 0,
      purchase: 0, reviews: 0 };
    const one = (x: Partial<ManagerDecisions>) =>
      managerHeadline({ ...zero, ...x });
    expect(one({})).toEqual({ key: "home.teamNoneAny", count: 0 });
    expect(one({ leave: 1 })).toEqual({ key: "home.teamTitleOne",
      count: 1 });
    expect(one({ overtime: 1 })).toEqual({ key: "home.teamOneOvertime",
      count: 1 });
    expect(one({ crew: 1 })).toEqual({ key: "home.teamOneCrew", count: 1 });
    expect(one({ purchase: 1 })).toEqual({ key: "home.teamOnePurchase",
      count: 1 });
    expect(one({ reviews: 1 })).toEqual({ key: "home.teamOneReview",
      count: 1 });
  });

  it("a seat that decides none of these shows no decision badge", () => {
    expect(badge("employee", "time")).toBe(0);
    expect(badge("employee", "me")).toBe(0);
    expect(railTotal("employee")).toBe(0);
  });
});

describe("HR's Home is unchanged", () => {
  it("the HR Home count stays 4", () => {
    expect(waitingCount(d, as("hr"))).toBe(4);
    expect(waitingRows(d, as("hr")).total).toBe(4);
  });

  it("the HR board keeps its tiles", () => {
    expect(hrBoard(d, as("hr")).map((t) => t.id).sort()).toEqual([
      "compliance", "documents", "government", "hiring", "insurance", "kpis",
      "leave", "letters", "moments", "recognition", "requests", "reviews",
      "today"]);
  });
});

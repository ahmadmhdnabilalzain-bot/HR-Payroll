import { beforeEach, expect, it } from "vitest";
import {
  MONTH_END_RULES,
  fils,
  type AccrualPerson,
} from "@payroll/engine";
import { setAccrualMethod } from "../../src/ledger/accrual-store";
import {
  bookMonthEnd,
  declineMonthEnd,
  prepareMonthEnd,
  signOffMonthEnd,
} from "../../src/ledger/month-end";
import type { MonthEndInput } from "../../src/ledger/month-end-plan";
import { proposeRule, signOffRule } from "../../src/ledger/rules-store";
import { openControlWorld, type ControlWorld, type Person }
  from "./control-world";
import { companyKey } from "./journal-world";
import { COMPANY_A, type DbPair } from "./test-db";

const D1 = "00000000-0000-4000-8000-0000000000d1";

const P = (ref: string, o: Partial<AccrualPerson> = {}): AccrualPerson =>
  ({ ref, department: D1, joiningDate: "2019-01-01",
    lastWorkingDate: null, basicMonthly: fils(10_000_00n),
    workerClass: "expat-full-time", unpaidLeaveDays: 0, leaveHalves: 20,
    ...o });

const PEOPLE = [P("e1"), P("e2"), P("e3")];
const settle = <T>(ps: Promise<T>[]) => Promise.allSettled(ps);
const codeOf = (r: PromiseSettledResult<unknown>) =>
  r.status === "rejected" ? (r.reason as { code?: string }).code : null;

/**
 * The month end under real concurrency (PostgreSQL only: pglite runs one
 * transaction at a time, so it cannot show a race). Every step takes the
 * entity's posting lock; these cases prove the lock does its job when
 * two requests really do arrive together.
 */
export function monthEndRaceCases(open: () => Promise<DbPair>): void {
  let w: ControlWorld;
  let maker: Person;
  let checker: Person;
  let second: Person;
  const key = companyKey(COMPANY_A);
  const input = (period: string): MonthEndInput => ({ period,
    people: PEOPLE, payroll: [] });
  const prepare = (period: string, who = maker) => who.as((tx, p, s) =>
    prepareMonthEnd(tx, key, p, s, input(period)));
  const signOff = (id: string, hash: string, who = checker) => who.as(
    (tx, p, s) => signOffMonthEnd(tx, p, s, id, hash), { mfa: true });
  const book = (id: string, period: string, who = checker) => who.as(
    (tx, p, s) => bookMonthEnd(tx, key, p, s, id, input(period)),
    { mfa: true });
  const ready = async (period: string) => {
    const { id, view } = await prepare(period);
    await signOff(id, view.hash);
    return id;
  };
  const count = async (sql: string) => Number((await w.admin.query<{
    n: string }>(`SELECT count(*)::text AS n FROM ${sql}`))[0]!.n);

  beforeEach(async () => {
    w = await openControlWorld(open);
    await w.person("worker", "hr", "service");
    await w.admin.query(
      `INSERT INTO departments (id, company_id, name, created_at)
       VALUES ($1, $2, 'Ops', '2026-03-01T08:00:00.000Z')`, [D1,
        COMPANY_A]);
    maker = await w.person("maker");
    checker = await w.person("checker");
    second = await w.person("second");
    await w.give(maker, "prepare", "manage-rules");
    await w.give(checker, "approve", "manage-rules", "post",
      "close-period");
    await w.give(second, "approve", "post");
    for (const r of MONTH_END_RULES) {
      const v = await maker.as((tx, p, s) => proposeRule(tx, p, s, {
        ruleId: r.id, event: r.event, series: r.series,
        effectiveFrom: "2026-01-01", lines: r.lines }));
      await checker.as((tx, p, s) => signOffRule(tx, p, s, r.id, v),
        { mfa: true });
    }
    await checker.as((tx, p, s) => setAccrualMethod(tx, p, s,
      "statutory-entitlement"), { mfa: true });
  });

  it("two prepares of one month at once: one wins, one is refused",
    async () => {
      const rs = await settle([prepare("2026-03"), prepare("2026-03")]);
      expect(rs.filter((r) => r.status === "fulfilled")).toHaveLength(1);
      expect(rs.map(codeOf).filter((c) => c !== null))
        .toEqual(["MONTH_END_EXISTS"]);
      expect(await count("month_end_runs WHERE status <> 'declined'"))
        .toBe(1);
    });

  it("two bookings of one signed-off month: booked once, posted once",
    async () => {
      const id = await ready("2026-03");
      const rs = await settle([book(id, "2026-03"),
        book(id, "2026-03", second)]);
      expect(rs.every((r) => r.status === "fulfilled")).toBe(true);
      const posted = rs.map((r) => (r as PromiseFulfilledResult<{
        posted: number }>).value.posted).sort();
      // One request books; the other finds it booked and does nothing.
      expect(posted).toEqual([0, expect.any(Number)]);
      expect(posted[1]).toBeGreaterThan(0);
      expect(await count("month_end_runs WHERE status = 'booked'"))
        .toBe(1);
      expect(await count("journals")).toBe(1);
      expect(await count("posting_events")).toBe(1);
      expect(await count("audit_events WHERE action = " +
        "'ledger.month-end-booked'")).toBe(1);
    });

  it("a sign-off and a decline at once leave one clear answer",
    async () => {
      const { id, view } = await prepare("2026-03");
      const rs = await settle([signOff(id, view.hash),
        second.as((tx, p, s) => declineMonthEnd(tx, p, s, id))]);
      // Either order ends declined: a decline may follow a sign-off, and
      // a sign-off after a decline is refused. Never booked, never both.
      const [row] = await w.admin.query<{ status: string }>(
        "SELECT status FROM month_end_runs");
      expect(row!.status).toBe("declined");
      for (const c of rs.map(codeOf).filter((x) => x !== null)) {
        expect(c).toBe("MONTH_END_NOT_WAITING");
      }
      expect(await count("journals")).toBe(0);
    });

  it("two months booked at once never book out of order", async () => {
    const feb = await ready("2026-02");
    const mar = await ready("2026-03");
    const rs = await settle([book(feb, "2026-02"),
      book(mar, "2026-03", second)]);
    const ok = rs.filter((r) => r.status === "fulfilled");
    // Booking February moves the opening balance, so March (signed off
    // against the old one) is stale; March first makes February blocked.
    expect(ok).toHaveLength(1);
    expect(rs.map(codeOf).filter((c) => c !== null)).toHaveLength(1);
    expect(["DRY_RUN_STALE", "MONTH_END_BLOCKED"]).toContain(
      rs.map(codeOf).find((c) => c !== null));
    expect(await count("month_end_runs WHERE status = 'booked'")).toBe(1);
    expect(await count("journals")).toBe(1);
    const [booked] = await w.admin.query<{ period_month: number }>(
      "SELECT period_month FROM month_end_runs WHERE status = 'booked'");
    // If March booked, February must not follow it.
    if (booked!.period_month === 3) {
      await expect(book(feb, "2026-02")).rejects.toMatchObject({
        code: "MONTH_END_BLOCKED" });
      expect(await count("journals")).toBe(1);
    }
  });
}

import { randomUUID } from "node:crypto";
import { beforeEach, describe, expect, it } from "vitest";
import type { Payslip } from "@payroll/contract";
import {
  MONTH_END_RULES,
  fils,
  provisionTargets,
  type AccrualPerson,
  type PayrollAccrualPerson,
} from "@payroll/engine";
import {
  provisionRollForward,
  provisionTieOut,
  setAccrualMethod,
} from
  "../../src/ledger/accrual-store";
import {
  bookMonthEnd,
  declineMonthEnd,
  dryRunMonthEnd,
  prepareMonthEnd,
  signOffMonthEnd,
} from "../../src/ledger/month-end";
import type { MonthEndInput } from "../../src/ledger/month-end-plan";
import { settlementWithProvision } from
  "../../src/ledger/payroll-events";
import { payloadOf, writePostingEvent } from
  "../../src/ledger/outbox";
import { runPosting } from "../../src/ledger/posting-run";
import { proposeRule, signOffRule } from "../../src/ledger/rules-store";
import {
  decideSchedule,
  prepareSchedule,
} from "../../src/ledger/schedules";
import { openControlWorld, stamp, type ControlWorld, type Person }
  from "./control-world";
import { AT, companyKey } from "./journal-world";
import { COMPANY_A, USER_A, type DbPair } from "./test-db";

const code = (c: string) => expect.objectContaining({ code: c });
const D1 = "00000000-0000-4000-8000-0000000000d1";
const D2 = "00000000-0000-4000-8000-0000000000d2";
const MAKER = "00000000-0000-4000-8000-0000000000a1";
const CHECKER = "00000000-0000-4000-8000-0000000000a2";

const P = (ref: string, department: string, o: Partial<AccrualPerson> = {})
  : AccrualPerson => ({ ref, department, joiningDate: "2019-01-01",
  lastWorkingDate: null, basicMonthly: fils(10_000_00n),
  workerClass: "expat-full-time", unpaidLeaveDays: 0, leaveHalves: 20,
  ...o });

const PEOPLE: AccrualPerson[] = [P("e1", D1), P("e2", D1),
  P("e3", D1, { basicMonthly: fils(12_000_00n) }),
  P("e4", D2, { joiningDate: "2022-05-01" }),
  P("n1", D2, { workerClass: "uae-national" })];

const PAY: PayrollAccrualPerson[] = PEOPLE.map((p, i) => ({ ref: p.ref,
  department: p.department, joiningDate: p.joiningDate,
  lastWorkingDate: null, components: [
    { term: "earnings.basic", amount: p.basicMonthly },
    { term: "earnings.housing-transport",
      amount: BigInt(300_000 + i * 1000) }] }));

/** The bank's leaver: joined 10 Mar 2019, left 15 Oct 2026, 191,702.27. */
const LEAVER = P("lv", D2, { joiningDate: "2019-03-10",
  basicMonthly: fils(28_500_00n), leaveHalves: 40 });

const slip = (ref: string, gratuity: string, leave: string, total: string)
  : Payslip => ({ employeeId: ref, settlement: { status: "computed",
  outcome: "paid", gratuity, leavePay: leave, total } } as unknown as
  Payslip);

export function accrualCases(open: () => Promise<DbPair>,
  part: 1 | 2): void {
  const suite = (n: 1 | 2) => (part === n ? describe : describe.skip);
  let w: ControlWorld;
  let maker: Person;
  let checker: Person;
  let cost: Person;
  let plain: Person;
  const key = companyKey(COMPANY_A);
  const input = (period: string, o: Partial<MonthEndInput> = {})
    : MonthEndInput => ({ period, people: PEOPLE, payroll: [], ...o });
  const prepare = (i: MonthEndInput) => maker.as((tx, p, s) =>
    prepareMonthEnd(tx, key, p, s, i));
  const signOff = (id: string, hash: string, who = checker) =>
    who.as((tx, p, s) => signOffMonthEnd(tx, p, s, id, hash),
      { mfa: true });
  const book = (id: string, i: MonthEndInput, who = checker, mfa = true) =>
    who.as((tx, p, s) => bookMonthEnd(tx, key, p, s, id, i), { mfa });
  const monthEnd = async (i: MonthEndInput) => {
    const { id, view } = await prepare(i);
    await signOff(id, view.hash);
    return { id, hash: view.hash, booked: await book(id, i) };
  };
  const run = () => w.as(COMPANY_A, USER_A, (tx) => runPosting(tx, key,
    stamp(AT), COMPANY_A, w.entityId, USER_A));
  const method = (m: Parameters<typeof setAccrualMethod>[3]) =>
    checker.as((tx, p, s) => setAccrualMethod(tx, p, s, m),
      { mfa: true });
  const sum = async (account: string, side: "debit" | "credit") =>
    BigInt((await w.admin.query<{ n: string }>(
      `SELECT COALESCE(sum(${side}), 0)::text AS n FROM journal_lines
       WHERE account_code = $1`, [account]))[0]!.n);
  const bal = async (a: string) => (await sum(a, "credit")) -
    (await sum(a, "debit"));
  const rules = async (skip: string[] = []) => {
    for (const r of MONTH_END_RULES) {
      if (skip.includes(r.id + r.version)) continue;
      const v = await maker.as((tx, p, s) => proposeRule(tx, p, s, {
        ruleId: r.id, event: r.event, series: r.series,
        effectiveFrom: "2026-01-01", lines: r.lines }));
      await checker.as((tx, p, s) => signOffRule(tx, p, s, r.id, v),
        { mfa: true });
    }
  };
  const tie = () => w.as(COMPANY_A, USER_A, (tx) => provisionTieOut(tx,
    key, COMPANY_A, w.entityId));
  const expected = (people: AccrualPerson[], date: string) => {
    const t = provisionTargets(people, date, "statutory-entitlement");
    return { gratuity: t.people.reduce((n, x) => n + x.gratuity, 0n),
      leave: t.people.reduce((n, x) => n + x.leave, 0n) };
  };

  beforeEach(async () => {
    w = await openControlWorld(open);
    await w.person("worker", "hr", "service");
    for (const [d, n] of [[D1, "Ops"], [D2, "Sales"]]) {
      await w.admin.query(
        `INSERT INTO departments (id, company_id, name, created_at)
         VALUES ($1, $2, $3, $4)`, [d, COMPANY_A, n, AT]);
    }
    maker = await w.person("maker");
    checker = await w.person("checker");
    cost = await w.person("cost");
    plain = await w.person("plain");
    await w.give(maker, "prepare", "manage-rules");
    await w.give(checker, "approve", "manage-rules", "post",
      "close-period");
    await w.give(cost, "prepare", "view-pay-cost");
    await w.give(plain, "prepare");
  });

  suite(1)("blocked until it is set up", () => {
    it("names the missing rule and the missing method", async () => {
      const err = await prepare(input("2026-03")).catch((e: unknown) => e);
      expect(err).toMatchObject({ code: "MONTH_END_BLOCKED" });
      const why = JSON.stringify((err as { detail: unknown }).detail);
      expect(why).toContain("ACCRUAL_METHOD_NOT_SET");
      await rules();
      const again = await prepare(input("2026-03")).catch(
        (e: unknown) => e);
      expect(JSON.stringify((again as { detail: unknown }).detail))
        .toContain("ACCRUAL_METHOD_NOT_SET");
      await method("statutory-entitlement");
      const ok = await prepare(input("2026-03"));
      expect(ok.view.blocked).toEqual([]);
    });

    it("a method needs a close-period holder in a step-up session",
      async () => {
        await expect(plain.as((tx, p, s) => setAccrualMethod(tx, p, s,
          "statutory-entitlement"), { mfa: true }))
          .rejects.toThrow(code("GRANT_REQUIRED"));
        await expect(checker.as((tx, p, s) => setAccrualMethod(tx, p, s,
          "statutory-entitlement"))).rejects.toThrow(code("MFA_REQUIRED"));
      });

    it("with no rule signed off, nothing posts", async () => {
      await method("statutory-entitlement");
      await expect(prepare(input("2026-03"))).rejects.toThrow(
        code("MONTH_END_BLOCKED"));
      expect(await w.admin.query("SELECT 1 FROM journals")).toHaveLength(0);
    });
  });

  suite(1)("the provision movement", () => {
    beforeEach(async () => {
      await rules();
      await method("statutory-entitlement");
    });

    it("dry run hides pay from a reader without view-pay-cost",
      async () => {
        const as = (who: Person) => who.as((tx, p, s) =>
          dryRunMonthEnd(tx, key, p, s, input("2026-03")));
        const seen = await as(cost);
        const hidden = await as(plain);
        expect(seen.masked).toBe(false);
        expect(seen.items[0]!.total).not.toBeNull();
        expect(seen.closing).not.toBeNull();
        expect(hidden.masked).toBe(true);
        expect(hidden.items[0]!.total).toBeNull();
        expect(hidden.items[0]!.lines.every((l) => l.debit === null &&
          l.credit === null)).toBe(true);
        expect(hidden.closing).toBeNull();
        expect(hidden.hash).toBe(seen.hash);
        expect(await w.admin.query("SELECT 1 FROM journals"))
          .toHaveLength(0);
        const nobody = await w.person("nobody");
        await expect(nobody.as((tx, p, s) => dryRunMonthEnd(tx, key, p, s,
          input("2026-03")))).rejects.toThrow(code("GRANT_REQUIRED"));
      });

    it("names the nationals, finishes the month and posts as the worker",
      async () => {
        const i = input("2026-03");
        const { id, view } = await prepare(i);
        // The maker has no view-pay-cost: the person and the reason are
        // hidden, the flag and its code stay. The pay-cost reader sees all.
        expect(view.flags.map((f) => f.ref)).toEqual([null]);
        expect(view.flags.map((f) => f.reason)).toEqual([null]);
        const seen = await cost.as((tx, p, s) => dryRunMonthEnd(tx, key,
          p, s, i));
        expect(seen.flags.map((f) => f.ref)).toEqual(["n1"]);
        expect(seen.flags[0]!.code).toBe(view.flags[0]!.code);
        await signOff(id, view.hash);
        const booked = await book(id, i);
        expect(booked).toMatchObject({ posted: 1, reversed: 0 });
        const want = expected(PEOPLE, "2026-03-31");
        expect(await sum("5210", "debit")).toBe(want.gratuity);
        expect(await sum("2210", "credit")).toBe(want.gratuity);
        expect(await sum("5220", "debit")).toBe(want.leave);
        expect(await sum("2220", "credit")).toBe(want.leave);
        const [j] = await w.admin.query<{ rule_id: string;
          rule_version: number; origin: string; prepared_by: string;
          signed_off_by: string; created_by: string }>(
          "SELECT * FROM journals");
        expect(j).toMatchObject({ rule_id: "accrual-provision",
          rule_version: 1, origin: "system", prepared_by: maker.id,
          signed_off_by: checker.id });
        expect(j!.created_by).not.toBe(maker.id);
        const lines = await w.admin.query<{ employee_ref: string | null }>(
          "SELECT employee_ref FROM journal_lines");
        expect(lines.every((l) => l.employee_ref === null)).toBe(true);
        const [d] = await w.admin.query<{ n: string }>(
          "SELECT count(*)::text AS n FROM journal_detail");
        expect(d!.n).toBe("1");
        for (const t of await tie()) expect(t.difference).toBe(0n);
      });

    it("the figure for a six-year employee on 10,000 is 45,000", async () => {
      const six = [P("six", D1, { joiningDate: "2020-04-01" }),
        P("s2", D1, { joiningDate: "2020-04-01" }),
        P("s3", D1, { joiningDate: "2020-04-01" })];
      await monthEnd(input("2026-03", { people: six }));
      expect(await sum("2210", "credit")).toBe(3n * 45_000_00n);
    });

    it("a second month books only the movement and ties to the ledger",
      async () => {
        await monthEnd(input("2026-03"));
        const first = await bal("2210");
        const fewer = PEOPLE.slice(0, 3);
        await monthEnd(input("2026-04", { people: fewer }));
        const want = expected(fewer, "2026-04-30").gratuity;
        expect(await bal("2210")).toBe(want);
        expect(want < first).toBe(true);
        for (const t of await tie()) expect(t.difference).toBe(0n);
        const [r] = await w.admin.query<{ gratuity_opening: string;
          gratuity_closing: string }>(
          `SELECT gratuity_opening, gratuity_closing FROM month_end_runs
           WHERE period_month = 4`);
        expect(BigInt(r!.gratuity_opening)).toBe(first);
        expect(BigInt(r!.gratuity_closing)).toBe(want);
      });

    it("a month booked is booked once, however often it is asked",
      async () => {
        const i = input("2026-03");
        const { id, hash } = await monthEnd(i);
        expect(await book(id, i)).toMatchObject({ posted: 0 });
        expect(await run()).toMatchObject({ posted: 0 });
        await expect(prepare(i)).rejects.toThrow(code("MONTH_END_EXISTS"));
        expect(await w.admin.query("SELECT 1 FROM journals"))
          .toHaveLength(1);
        expect(hash).toMatch(/^[0-9a-f]{64}$/);
      });

    it("sign off is a second person, stepped up, on that hash",
      async () => {
        const { id, view } = await prepare(input("2026-03"));
        await expect(signOff(id, view.hash, maker)).rejects.toThrow();
        await expect(checker.as((tx, p, s) => signOffMonthEnd(tx, p, s,
          id, view.hash))).rejects.toThrow(code("MFA_REQUIRED"));
        await expect(signOff(id, "0".repeat(64))).rejects.toThrow(
          code("DRY_RUN_STALE"));
        await expect(book(id, input("2026-03"))).rejects.toThrow(
          code("NOT_SIGNED_OFF"));
        await signOff(id, view.hash);
        await expect(book(id, input("2026-03"), checker, false))
          .rejects.toThrow(code("MFA_REQUIRED"));
        expect(await w.admin.query("SELECT 1 FROM journals"))
          .toHaveLength(0);
      });

    it("figures that moved since sign off do not post", async () => {
      const { id, view } = await prepare(input("2026-03"));
      await signOff(id, view.hash);
      await expect(book(id, input("2026-03", { people: PEOPLE.slice(0, 4) })))
        .rejects.toThrow(code("DRY_RUN_STALE"));
      expect(await w.admin.query("SELECT 1 FROM journals")).toHaveLength(0);
      await checker.as((tx, p, s) => declineMonthEnd(tx, p, s, id));
      const again = await prepare(input("2026-03",
        { people: PEOPLE.slice(0, 4) }));
      expect(again.id).not.toBe(id);
    });

    it("an earlier month cannot be booked after a later one", async () => {
      await monthEnd(input("2026-04"));
      await expect(prepare(input("2026-03"))).rejects.toThrow(
        code("MONTH_END_BLOCKED"));
    });

    it("the database keeps a booked month fixed", async () => {
      const { id } = await monthEnd(input("2026-03"));
      await expect(w.admin.query(
        "UPDATE month_end_runs SET gratuity_closing = 1 WHERE id = $1",
        [id])).rejects.toThrow(/keeps its figures/);
      await expect(w.admin.query(
        "UPDATE month_end_runs SET status = 'declined' WHERE id = $1",
        [id])).rejects.toThrow(/cannot move/);
      await expect(w.admin.query("DELETE FROM month_end_runs"))
        .rejects.toThrow();
    });
  });

  suite(1)("the actuarial method", () => {
    it("books the auditor's difference as its own journal", async () => {
      await rules();
      await method("actuarial-supplied");
      await expect(prepare(input("2026-03"))).rejects.toThrow(
        code("MONTH_END_BLOCKED"));
      const want = expected(PEOPLE, "2026-03-31").gratuity;
      const supplied = want + 50_000_00n;
      await monthEnd(input("2026-03", { suppliedGratuity: supplied }));
      expect(await bal("2210")).toBe(supplied);
      const js = await w.admin.query<{ rule_id: string }>(
        "SELECT rule_id FROM journals ORDER BY chain_seq");
      expect(js.map((j) => j.rule_id).sort()).toEqual([
        "accrual-actuarial", "accrual-provision"]);
      for (const t of await tie()) expect(t.difference).toBe(0n);
      await monthEnd(input("2026-04", { suppliedGratuity: want }));
      expect(await bal("2210")).toBe(want);
      for (const t of await tie()) expect(t.difference).toBe(0n);
    });
  });

  suite(2)("payroll accrual and its reversal", () => {
    beforeEach(async () => {
      await rules();
      await method("statutory-entitlement");
    });

    it("accrues at period end and reverses itself next month", async () => {
      await monthEnd(input("2026-03", { people: [], payroll: PAY }));
      const total = PAY.reduce((n, p) => n + p.components.reduce((m, c) =>
        m + c.amount, 0n), 0n);
      expect(await bal("2110")).toBe(total);
      expect(await sum("5010", "debit")).toBeGreaterThan(0n);
      const view = await maker.as((tx, p, s) => dryRunMonthEnd(tx, key, p,
        s, input("2026-04", { people: [], payroll: PAY })));
      expect(view.reversals).toBe(1);
      const out = await monthEnd(input("2026-04",
        { people: [], payroll: PAY }));
      expect(out.booked.reversed).toBe(1);
      const rev = await w.admin.query<{ reverses_id: string;
        posting_date: string }>(
        `SELECT reverses_id, posting_date::text AS posting_date
         FROM journals WHERE reverses_id IS NOT NULL`);
      expect(rev).toHaveLength(1);
      expect(rev[0]!.posting_date).toBe("2026-04-01");
      // March reversed, April accrued: one month of pay stands.
      expect(await bal("2110")).toBe(total);
      const may = await maker.as((tx, p, s) => dryRunMonthEnd(tx, key, p,
        s, input("2026-05", { people: [], payroll: PAY })));
      expect(may.reversals).toBe(1);
    });

    it("keeps no accrual when the month's pay run is already posted",
      async () => {
        await w.as(COMPANY_A, USER_A, (tx) => writePostingEvent(tx, key, {
          companyId: COMPANY_A, entityId: w.entityId,
          sourceType: "pay-run", sourceId: randomUUID(), revision: 1,
          event: "pay-run", entryDate: "2026-03-31",
          payload: payloadOf([{ department: null, headcount: 1,
            terms: { "earnings.basic": 10n, "net.file": 10n } }]),
          preparedBy: MAKER, signedOffBy: CHECKER, at: AT,
          newId: () => randomUUID() }));
        const v = await maker.as((tx, p, s) => dryRunMonthEnd(tx, key, p,
          s, input("2026-03", { people: [], payroll: PAY })));
        expect(v.items.map((i) => i.kind)).not.toContain("payroll");
      });

    it("names a part-month joiner instead of guessing", async () => {
      const v = await maker.as((tx, p, s) => dryRunMonthEnd(tx, key, p, s,
        input("2026-03", { people: [], payroll: [...PAY, { ref: "late",
          department: D1, joiningDate: "2026-03-20", lastWorkingDate: null,
          components: [{ term: "earnings.basic", amount: 5000n }] }] })));
      expect(v.skipped.map((x) => x.ref)).toEqual([null]);
      expect(v.skipped.map((x) => x.code)).toEqual(["PART_MONTH"]);
      const all = await cost.as((tx, p, s) => dryRunMonthEnd(tx, key, p,
        s, input("2026-03", { people: [], payroll: [...PAY, { ref: "late",
          department: D1, joiningDate: "2026-03-20", lastWorkingDate: null,
          components: [{ term: "earnings.basic", amount: 5000n }] }] })));
      expect(all.skipped.map((x) => x.ref)).toEqual(["late"]);
    });
  });

  suite(2)("prepaid and accrued expense schedules", () => {
    const sched = (o: Partial<Parameters<typeof prepareSchedule>[3]> = {}) =>
      maker.as((tx, p, s) => prepareSchedule(tx, p, s, { kind: "prepaid",
        klass: "software", amount: 1000_00n, startPeriod: "2026-03",
        months: 3, description: "Licence", ...o }));
    const activate = async (id: string) => checker.as((tx, p, s) =>
      decideSchedule(tx, p, s, id, "sign-off"));
    const only = (period: string) => input(period, { people: [] });

    beforeEach(async () => {
      await rules();
      await method("statutory-entitlement");
    });

    it("needs a second person; the maker cannot decide", async () => {
      const id = await sched();
      await expect(maker.as((tx, p, s) => decideSchedule(tx, p, s, id,
        "sign-off"))).rejects.toThrow(code("GRANT_REQUIRED"));
      await w.give(maker, "approve");
      await expect(maker.as((tx, p, s) => decideSchedule(tx, p, s, id,
        "sign-off"))).rejects.toThrow(code("SOD_REFUSED"));
      const v = await maker.as((tx, p, s) => dryRunMonthEnd(tx, key, p, s,
        only("2026-03")));
      expect(v.items).toEqual([]);
    });

    it("releases a prepaid amount in full over its months, once each",
      async () => {
        await activate(await sched());
        for (const m of ["2026-03", "2026-04", "2026-05"]) {
          await monthEnd(only(m));
        }
        expect(await sum("1120", "credit")).toBe(1000_00n);
        expect(await sum("6120", "debit")).toBe(1000_00n);
        const after = await maker.as((tx, p, s) => dryRunMonthEnd(tx, key,
          p, s, only("2026-06")));
        expect(after.items).toEqual([]);
        const [n] = await w.admin.query<{ n: string }>(
          "SELECT count(*)::text AS n FROM schedule_postings");
        expect(n!.n).toBe("3");
      });

    it("an accrued expense reverses next month and nets to the last",
      async () => {
        await activate(await sched({ kind: "accrued",
          klass: "government-fees", amount: 500_00n, months: 2 }));
        await monthEnd(only("2026-03"));
        expect(await bal("2020")).toBe(500_00n);
        await monthEnd(only("2026-04"));
        expect(await bal("2020")).toBe(500_00n);
        await monthEnd(only("2026-05"));
        expect(await bal("2020")).toBe(0n);
        // The expense is the invoice's to book: accruals net out.
        expect(await sum("6410", "debit")).toBe(1000_00n);
        expect(await bal("6410")).toBe(0n);
      });
  });

  suite(2)("the settlement clears the provision", () => {
    const settle = async (slips: Payslip[], sourceId = randomUUID()) => {
      await w.admin.query(
        `INSERT INTO pay_runs (id, company_id, year, month, status,
           idempotency_key, request_hash, input_hash, snapshot_enc, gross,
           employee_count, created_by, created_at)
         VALUES ($1, $2, 2026, 10, 'approved', $3, $4, $4, 'x', 0, 1, $5,
           $6) ON CONFLICT DO NOTHING`, [sourceId, COMPANY_A,
          `k${sourceId}`, "0".repeat(64), MAKER, AT]);
      const p = await w.as(COMPANY_A, USER_A, async (tx) => {
        const out = await settlementWithProvision(tx, key, {
          companyId: COMPANY_A, entityId: w.entityId, runId: sourceId,
          at: AT, newId: () => randomUUID() }, slips);
        if (out !== null) {
          await writePostingEvent(tx, key, { companyId: COMPANY_A,
            entityId: w.entityId, sourceType: "final-settlement", sourceId,
            revision: 1, event: "final-settlement",
            entryDate: "2026-10-31", payload: out, preparedBy: MAKER,
            signedOffBy: CHECKER, at: AT, newId: () => randomUUID() });
        }
        return out;
      });
      return p;
    };
    const LV = [slip("lv", "173928.08", "17774.19", "191702.27")];

    it("with no provision it is the journal it always was", async () => {
      await rules();
      await settle(LV);
      expect(await run()).toMatchObject({ posted: 1, exceptions: [] });
      expect(await sum("2110", "credit")).toBe(19170227n);
      expect(await sum("5210", "debit")).toBe(17392808n);
      expect(await sum("5220", "debit")).toBe(1777419n);
      expect(await sum("2210", "debit")).toBe(0n);
    });

    it("a provision is released first; the settlement stays 191,702.27",
      async () => {
        await rules();
        await method("statutory-entitlement");
        const people = [...PEOPLE, LEAVER];
        await monthEnd(input("2026-09", { people }));
        const held = expected([LEAVER], "2026-09-30");
        await settle(LV);
        expect(await run()).toMatchObject({ posted: 1, exceptions: [] });
        expect(await sum("2110", "credit")).toBe(19170227n);
        expect(await sum("2210", "debit")).toBe(held.gratuity);
        expect(await sum("2220", "debit")).toBe(held.leave);
        expect(await sum("5210", "debit")).toBe(
          expected(people, "2026-09-30").gratuity + 17392808n -
          held.gratuity);
        // What stands is the others' provision, and it ties.
        expect(await bal("2210")).toBe(
          expected(PEOPLE, "2026-09-30").gratuity);
        for (const t of await tie()) expect(t.difference).toBe(0n);
        // The next month end does not accrue the leaver again.
        const next = await monthEnd(input("2026-10", { people: [
          ...PEOPLE, { ...LEAVER, lastWorkingDate: "2026-10-15" }] }));
        expect(next.booked.posted).toBeLessThanOrEqual(1);
        expect(await bal("2210")).toBe(
          expected(PEOPLE, "2026-10-31").gratuity);
      });

    it("the roll-forward closes every month and ties to the ledger",
      async () => {
        await rules();
        await method("statutory-entitlement");
        await monthEnd(input("2026-08", { people: [...PEOPLE, LEAVER] }));
        await monthEnd(input("2026-09", { people: [...PEOPLE, LEAVER] }));
        await settle(LV);
        await run();
        await monthEnd(input("2026-10", { people: [...PEOPLE,
          { ...LEAVER, lastWorkingDate: "2026-10-15" }] }));
        const rows = await w.as(COMPANY_A, USER_A, (tx) =>
          provisionRollForward(tx, key, COMPANY_A, w.entityId));
        expect(rows.map((r) => r.period)).toEqual(["2026-08", "2026-09",
          "2026-10"]);
        const held = expected([LEAVER], "2026-09-30");
        expect(rows[2]!.gratuity.paid).toBe(held.gratuity);
        for (const r of rows) {
          const g = r.gratuity;
          expect(g.opening + g.charge - g.paid + g.adjustment)
            .toBe(g.closing);
        }
        expect(rows[1]!.gratuity.opening).toBe(rows[0]!.gratuity.closing);
        expect(rows[2]!.gratuity.opening).toBe(rows[1]!.gratuity.closing);
        expect(rows[2]!.gratuity.closing).toBe(await bal("2210"));
        expect(rows[2]!.leave.closing).toBe(await bal("2220"));
      });

    it("a provision above the settlement gives the rest back", async () => {
      await rules();
      await method("statutory-entitlement");
      await monthEnd(input("2026-09", { people: [...PEOPLE, LEAVER] }));
      const held = expected([LEAVER], "2026-09-30");
      await settle([slip("lv", "1000.00", "500.00", "1500.00")]);
      await run();
      expect(await sum("2110", "credit")).toBe(1500_00n);
      expect(await sum("5210", "credit")).toBe(held.gratuity - 1000_00n);
      expect(await sum("2210", "debit")).toBe(held.gratuity);
    });

    it("a settlement is released once, however often it is approved",
      async () => {
        await rules();
        await method("statutory-entitlement");
        await monthEnd(input("2026-09", { people: [...PEOPLE, LEAVER] }));
        const id = randomUUID();
        await settle(LV, id);
        await settle(LV, id);
        const [n] = await w.admin.query<{ n: string }>(
          "SELECT count(*)::text AS n FROM provision_releases");
        expect(n!.n).toBe("1");
        expect(await run()).toMatchObject({ posted: 1 });
        expect(await sum("2210", "debit")).toBe(
          expected([LEAVER], "2026-09-30").gratuity);
      });

    it("holds the settlement until a rule that clears the provision",
      async () => {
        await rules(["final-settlement2"]);
        await method("statutory-entitlement");
        await monthEnd(input("2026-09", { people: [...PEOPLE, LEAVER] }));
        await settle(LV);
        const r = await run();
        expect(r.exceptions[0]).toMatchObject({ code: "RULE_UNUSED_TERM" });
        expect(await w.admin.query(
          "SELECT 1 FROM journals WHERE source_type = 'final-settlement'"))
          .toHaveLength(0);
        const s = MONTH_END_RULES.find((x) => x.id === "final-settlement")!;
        const v = await maker.as((tx, p, st) => proposeRule(tx, p, st, {
          ruleId: s.id, event: s.event, series: s.series,
          effectiveFrom: "2026-01-01", lines: s.lines }));
        await checker.as((tx, p, st) => signOffRule(tx, p, st, s.id, v),
          { mfa: true });
        expect(await run()).toMatchObject({ posted: 1, exceptions: [] });
        expect(await sum("2110", "credit")).toBe(19170227n);
      });
  });
}

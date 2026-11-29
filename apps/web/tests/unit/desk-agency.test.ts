import { describe, expect, it } from "vitest";
import { fils } from "@payroll/engine";
import { buildReferralSource } from "../../src/demo/data/referrals";
import { placementsDoc } from "../../src/desk/agency/doc";
import { agencyItem } from "../../src/desk/agency/item";
import { agencyFeeOf } from "../../src/desk/data";
import { claimTask, IDEA, mayOpen, onHold, placementsOf, totalOnHold }
  from "../../src/desk/agency/model";
import { csvOfSheets, sheetsFor } from "../../src/lib/exportData";
import { demoCompany } from "../../src/tenant/company";
import { ctx, d, log, start, t } from "../helpers/desk";

const rows = buildReferralSource().rows;
const co = demoCompany();
const basicOf = (id: string): bigint | null =>
  co.employees.find((e) => e.id === id)?.basicMonthly ?? null;

describe("agency placements", () => {
  const c = ctx(start("hr"));
  const all = placementsOf(c, c.s, rows, basicOf);
  const by = (k: string) => all.find((x) => x.key === k)!;
  it("holds every agency hire: the ledger's and the extra ones", () => {
    expect(all.map((x) => x.key).sort())
      .toEqual(["pl-earlier-1", "pl-emp-009", "ref-emp-007"]);
  });
  it("counts the guarantee from the start date by the agreement", () => {
    const ayesha = by("ref-emp-007");
    expect(ayesha.guaranteeDays).toBe(60);
    expect(ayesha.guaranteeEnds).toBe("2025-12-07");
    expect(ayesha.state).toBe("over");
    expect(ayesha.fee).toBe(fils(624_000n));
    const kavya = by("pl-emp-009");
    expect(kavya.state).toBe("inside");
    expect(kavya.guaranteeEnds).toBe("2027-01-03");
    expect(kavya.daysLeft).toBe(68);
    expect(kavya.role).toBe("Teller");
    // The same terms as the ledger: 8 percent of twelve months' basic.
    expect(kavya.fee).toBe(agencyFeeOf(fils(450_000n)));
    expect(kavya.fee).toBe(fils(432_000n));
  });
  it("a leaver inside the guarantee is flagged, after it is not", () => {
    const rana = by("pl-earlier-1");
    expect(rana.state).toBe("left-inside");
    expect(rana.employeeId).toBeNull();
    const late = placementsOf({ ...c, asOf: "2027-06-01" }, c.s, rows,
      basicOf);
    expect(late.find((x) => x.key === "pl-emp-009")!.state).toBe("over");
  });
  it("holds the fee only when a person says so, and settles from the log",
    () => {
      expect(onHold(by("pl-earlier-1"))).toBe(false);
      const s1 = log(c.s, { idea: IDEA, kind: "agency-hold",
        ref: "pl-earlier-1" });
      const a1 = placementsOf(ctx(s1), s1, rows, basicOf);
      expect(onHold(a1.find((x) => x.key === "pl-earlier-1")!)).toBe(true);
      expect(totalOnHold(a1)).toBe(fils(499_200n));
      const s2 = log(s1, { idea: IDEA, kind: "agency-claim",
        ref: "pl-earlier-1", data: { taskId: "task-new-1" } });
      expect(placementsOf(ctx(s2), s2, rows, basicOf).find((x) =>
        x.key === "pl-earlier-1")!.claimTaskId).toBe("task-new-1");
      const s3 = log(s2, { idea: IDEA, kind: "agency-settle",
        ref: "pl-earlier-1", data: { outcome: "replacement" } });
      const a3 = placementsOf(ctx(s3), s3, rows, basicOf);
      expect(a3.find((x) => x.key === "pl-earlier-1")!.outcome)
        .toBe("replacement");
      expect(totalOnHold(a3)).toBe(fils(0n));
    });
  it("words the follow-up as a proposal that points at the agreement", () => {
    const task = claimTask(by("pl-earlier-1"), c.asOf);
    expect(task.title).toMatch(/credit note or a replacement/);
    expect(task.note).toMatch(/AGR-2025-031/);
    expect(task.note).toMatch(/Check the agreement/);
    expect(task.dueDate).toBe("2026-11-03");
  });
  it("only HR and the General manager open it", () => {
    expect(mayOpen(c.viewer)).toBe(true);
    for (const role of ["manager", "employee", "it"] as const) {
      expect(mayOpen(ctx(start(role)).viewer), role).toBe(false);
    }
    expect(mayOpen(ctx({ ...start("gm"), readOnly: true }).viewer))
      .toBe(false);
  });
  it("masks every fee in the files when amounts are hidden", () => {
    const doc = placementsDoc(all, c.asOf);
    const shown = csvOfSheets(sheetsFor(doc, undefined));
    expect(shown).toMatch(/6,?240/);
    const hidden = csvOfSheets(sheetsFor(doc, { hideAmounts: true,
      role: "hr" }));
    expect(hidden).not.toMatch(/6,?240|4,?992|4,?320/);
    expect(doc.sections.at(-1)!.paragraphs!.join(" "))
      .toContain("changes no payment");
  });
  it("is an item page for HR, missing for everyone else", () => {
    const item = agencyItem({ d, s: c.s, time: t }, "pl-earlier-1",
      c.viewer);
    expect(item?.pay).toBe(true);
    expect(item?.stateWord).toBe("Needs a decision");
    const mgr = ctx(start("manager"));
    expect(agencyItem({ d, s: mgr.s, time: t }, "pl-earlier-1",
      mgr.viewer)).toBeNull();
  });
});

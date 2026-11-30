import { describe, expect, it } from "vitest";
import { EINVOICING_PACKS, einvoicingDeadlines, fils }
  from "@payroll/engine";
import { contractProblems } from "../../src/components/explain/types";
import { runChecks } from "../../src/einvoice/checks";
import { checkExplanation, dateExplanation, valueText }
  from "../../src/einvoice/explain";
import { DATE_KEYS, bandFor, dateRows } from "../../src/einvoice/readiness";
import { say as sayIn } from "../../src/einvoice/words";
import { SEED_SALES } from "../../src/einvoice/seed";

const TODAY = "2026-10-27";
const en = (k: never, v?: Record<string, string | number>): string =>
  sayIn("en", k, v);
const day = (iso: string): string => iso;

describe("the readiness dates", () => {
  const rows = dateRows(TODAY);
  const pack = EINVOICING_PACKS[0]!;

  it("lists every rule of the pack, in order, as the pack holds it", () => {
    expect(rows.map((r) => r.key)).toEqual([...DATE_KEYS]);
    for (const r of rows) {
      expect(r.value).toBe(pack.params[r.key]?.value ?? null);
      expect(r.packVersion).toBe(pack.version);
    }
  });

  it("gives each sourced rule its source and status", () => {
    const go = rows.find((r) => r.key === "largeGoLive")!;
    expect(go.value).toBe("2027-01-01");
    expect(go.status).toBe("official");
    expect(go.note).toMatch(/Ministerial Decision 244/);
    const win = rows.find((r) => r.key === "issueWindowBusinessDays")!;
    expect(win.status).toBe("secondary");
  });

  it("computes nothing the engine marks unsourced", () => {
    const r = rows.find((x) => x.key === "ftaReportingDeadline")!;
    expect(r.value).toBeNull();
    expect(r.status).toBe("unsourced");
    expect(r.note).toBeNull();
    expect(valueText(r, day, en)).toBe("Not computed: no source found");
    const ex = dateExplanation(r, valueText(r, day, en), en);
    expect(ex.rules[0]?.citation).toBeNull();
    expect(ex.notComputed.join(" ")).toMatch(/No source was found/);
  });

  it("works a band out only from an entered revenue", () => {
    expect(bandFor(null, TODAY).band).toBe("unknown");
    expect(bandFor(null, TODAY).goLive).toBeNull();
    const large = bandFor(fils(5_000_000_000n), TODAY);
    expect(large).toEqual(einvoicingDeadlines(fils(5_000_000_000n), TODAY)
      .value);
    expect(large.band).toBe("large");
    expect(bandFor(fils(4_999_999_999n), TODAY).band).toBe("small");
  });

  it("explains every row and every check to the explain contract", () => {
    for (const r of rows) {
      const ex = dateExplanation(r, valueText(r, day, en), en);
      expect(contractProblems(ex)).toEqual([]);
    }
    const c = runChecks(SEED_SALES, TODAY);
    for (const r of c.rows) {
      expect(contractProblems(checkExplanation(r, en))).toEqual([]);
    }
  });
});

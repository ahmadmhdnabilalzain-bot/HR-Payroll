import fc from "fast-check";
import { describe, expect, it } from "vitest";
import {
  PaymentError,
  channelFor,
  fils,
  type ChannelId,
} from "@payroll/engine";
import { generateSif, type SifBatch } from "@payroll/wps";
import { fileHashOf, readFigures } from "../src/payments/file-lines";

/**
 * Package totals equal file totals (LEDGER 24cb), on real files. The
 * file is made by the SIF generator, whose own total is one side; the
 * package's lines are read back from the file's text by the API's
 * reader, the other. The two never share a step, so a package that
 * agrees is not agreeing with itself.
 */
const amount = fc.bigInt({ min: 0n, max: 99_999_999n });
/** Variable pay needs an EVP line, and an EVP line needs variable pay. */
const person = fc.record({ fixed: amount, variable: amount,
  withVar: fc.boolean() }).map((p) => ({ fixed: p.fixed,
  variable: p.withVar ? p.variable + 1n : 0n }));

function batch(ps: { fixed: bigint; variable: bigint }[]): SifBatch {
  return { employerId: "0000000123456", bankRoutingCode: "802420101",
    createdDate: "2026-03-27", createdTime: "113000",
    month: { year: 2026, month: 3 },
    employees: ps.map((p, i) => {
      const personId = String(i + 1).padStart(14, "0");
      const routingCode = "802420101";
      const edr = { personId, routingCode,
        account: "AE400240043520123456701", payStart: "2026-03-01",
        payEnd: "2026-03-31", days: 31, fixed: fils(p.fixed),
        variable: fils(p.variable), unpaidLeaveDays: 0 };
      return p.variable > 0n ? { edr, evp: { personId, routingCode,
        housing: fils(0n), conveyance: fils(0n), medical: fils(0n),
        passage: fils(0n), overtime: fils(0n),
        otherAllowances: fils(0n), leaveEncashment: fils(0n) } }
        : { edr };
    }) } as unknown as SifBatch;
}

const IDS: ChannelId[] = ["file-download", "email-to-branch", "sandbox"];

describe("package totals equal the file's", () => {
  it("property: every channel's manifest matches the generator's total",
    () => {
      fc.assert(fc.property(fc.array(person, { minLength: 1, maxLength: 25 }),
        fc.constantFrom(...IDS), (ps, id) => {
          const out = generateSif(batch(ps));
          const fig = readFigures(out.text);
          const ch = channelFor({ id, name: "" });
          const pkg = ch.prepare({ name: out.fileName, text: out.text,
            sha256: fileHashOf(out.text), lines: fig.lines },
          { id: "run", count: ps.length, total: out.total });
          expect(pkg.manifest.total).toBe(out.total);
          expect(pkg.manifest.count).toBe(ps.length);
          expect(fig.scrCount).toBe(ps.length);
          expect(fig.scrTotal).toBe(out.total);
          // Each line is that person's fixed plus variable pay, in order.
          ps.forEach((p, i) => expect(pkg.manifest.lines[i]!.fils)
            .toBe(p.fixed + p.variable));
          expect(pkg.text).toBe(out.text);
        }), { numRuns: 60 });
    });

  it("property: a file edited after the run was made is refused", () => {
    fc.assert(fc.property(fc.array(person, { minLength: 1, maxLength: 12 }),
      fc.nat(), (ps, at) => {
        const out = generateSif(batch(ps));
        const rows = out.text.split("\r\n");
        const edrs = rows.map((r, i) => [r, i] as const)
          .filter(([r]) => r.startsWith("EDR,"));
        const [row, i] = edrs[at % edrs.length]!;
        const f = row.split(",");
        f[7] = (Number(f[7]!.replace(".", "")) + 1).toString()
          .padStart(3, "0").replace(/(\d{2})$/, ".$1");
        rows[i] = f.join(",");
        const text = rows.join("\r\n");
        const fig = readFigures(text);
        const ch = channelFor({ id: "sandbox", name: "" });
        expect(() => ch.prepare({ name: out.fileName, text,
          sha256: fileHashOf(text), lines: fig.lines },
        { id: "run", count: ps.length, total: out.total }))
          .toThrow(PaymentError);
      }), { numRuns: 40 });
  });
});

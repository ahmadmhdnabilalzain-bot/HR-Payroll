import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { PACKS, resolvePack, type TenantConfig } from "@payroll/tenant";
import { afterEach, describe, expect, it } from "vitest";
import { statusWord } from "../../src/recon/model";
import { areaHref } from "../../src/reports/dash/itemSeam";
import { notSent } from "../../src/recruiting/words";
import {
  payrollBank,
  PayrollBank,
  salaryFile,
  SalaryFile,
  theEmployer,
  TheEmployer,
} from "../../src/tenant/say";
import { setTenantConfig } from "../../src/tenant/tenant";

/**
 * Client words in screens (spec step 14): a screen says the tenant's
 * word, read when it is shown. The demo bank's text is the text it
 * always had; the other tenants read their own words, and the two
 * senses of "bank" (the client itself, the bank that receives the file)
 * stay apart: the insurer cannot be told apart from the payroll bank
 * under the bank's own tenant, so these checks run on the others too.
 */
const config = (id: string): TenantConfig => {
  const r = resolvePack(PACKS[id]!);
  if (!r.ok) throw new Error(JSON.stringify(r.problems));
  return r.config;
};
const use = (id: string): void => setTenantConfig(config(id));

afterEach(() => setTenantConfig(null));

describe("the tenant words, said by function", () => {
  it("the bank is both senses, with its own capital letters", () => {
    use("zarqan");
    expect([theEmployer(), TheEmployer(), payrollBank(), PayrollBank(),
      salaryFile(), SalaryFile()]).toEqual(["the bank", "The bank",
      "the bank", "The bank", "salary file", "Salary file"]);
  });

  it("the insurer and the company keep the two senses apart", () => {
    use("najma");
    expect([theEmployer(), TheEmployer(), payrollBank(), PayrollBank()])
      .toEqual(["the insurer", "The insurer", "the payroll bank",
        "The payroll bank"]);
    use("mirsal");
    expect([theEmployer(), payrollBank()])
      .toEqual(["the company", "the payroll bank"]);
  });

  it("a switch of tenant is followed (nothing is read at load)", () => {
    use("najma");
    const first = theEmployer();
    use("zarqan");
    expect([first, theEmployer()]).toEqual(["the insurer", "the bank"]);
  });
});

describe("screens that build their text when shown", () => {
  it("the reconciliation says the payroll bank's statement", () => {
    use("zarqan");
    expect(statusWord("waiting", 0))
      .toBe("Waiting for the bank statement");
    use("najma");
    expect(statusWord("waiting", 0))
      .toBe("Waiting for the payroll bank statement");
    use("mirsal");
    expect(statusWord("waiting", 0))
      .not.toMatch(/\bthe bank\b/);
  });

  it("a candidate message says the employer, not the payroll bank", () => {
    use("zarqan");
    expect(notSent()).toContain("copy it into the bank's own mail.");
    use("najma");
    expect(notSent()).toContain("copy it into the insurer's own mail.");
    expect(notSent()).not.toMatch(/\bthe bank\b/);
  });
});

describe("a label made from a word still finds its page", () => {
  // The bundled tenants share one salary-file word, so build a tenant
  // whose word differs and check the links that read the label text.
  const other = (): TenantConfig => {
    const c = config("zarqan");
    return { ...c, words: { ...c.words, salaryFile: "salary payment file",
      SalaryFile: "Salary payment file" } };
  };

  it("the dashboard's held-out row opens the same page", () => {
    use("zarqan");
    const want = areaHref(`Held out of the ${salaryFile()}`);
    expect(want).toBeDefined();
    setTenantConfig(other());
    expect(salaryFile()).toBe("salary payment file");
    expect(areaHref(`Held out of the ${salaryFile()}`)).toBe(want);
  });

  it("the brief's dated rows keep their own words (not converted)", () => {
    setTenantConfig(other());
    // These come from the report source, which still says the word the
    // matcher reads; they must not move with the tenant's word.
    expect(areaHref("Dates: Salary file sent")).toBeDefined();
  });
});

/** Source files under `src`, without the demo and the catalogues. */
function files(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const p = join(dir, e.name);
    return e.isDirectory() ? files(p) : /\.tsx?$/.test(e.name) ? [p] : [];
  });
}

describe("words are read when shown, never when a module loads", () => {
  it("no line at the top level of a module calls a word", () => {
    const src = join(__dirname, "..", "..", "src");
    const call = new RegExp("\\b(?:theEmployer|TheEmployer|payrollBank|" +
      "PayrollBank|salaryFile|SalaryFile)\\(\\)");
    const bad: string[] = [];
    for (const f of files(src)) {
      if (f.endsWith(join("tenant", "say.ts"))) continue;
      readFileSync(f, "utf8").split("\n").forEach((l, i) => {
        // A line that starts in column 0 is a top-level statement.
        if (/^\S/.test(l) && !l.startsWith("//") && !l.startsWith("*") &&
          !l.startsWith("/*") && call.test(l)) {
          bad.push(`${f}:${i + 1}`);
        }
      });
    }
    expect(bad).toEqual([]);
  });

  it("the check sees a planted top-level call", () => {
    const call = /^\S.*\btheEmployer\(\)/;
    expect(call.test("const LEDE = `Where ${theEmployer()} stands`;"))
      .toBe(true);
    expect(call.test("  lede: `Where ${theEmployer()} stands`,")).toBe(false);
  });
});

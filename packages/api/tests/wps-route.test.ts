import {
  Company,
  REIMBURSEMENT_WPS_NOTE,
  SALARY_FILE_STATEMENT,
  SalaryFile,
  SIF_STATEMENT,
  SifFile,
  WPS_ROUTES as CONTRACT_ROUTES,
} from "@payroll/contract";
import { WPS_ROUTES, type WpsRoute } from "@payroll/engine";
import { beforeAll, describe, expect, it } from "vitest";
import type { Db } from "../src/db/db";
import { withTenant } from "../src/db/tenant";
import { wpsRouteOf } from "../src/tenant/wps-route";
import {
  as,
  claimOf,
  MARCH,
  slipOf,
  world,
  type World,
} from "./helpers/reimb-world";
import { postRun } from "./helpers/seed";

/**
 * Step 10 of the tenant spec on the API: one full pay flow for each of
 * the three salary-file routes. The route changes the names, the notes
 * and the settings, never a figure. The product states no value as
 * lawful, so none of these tests says one is.
 */
const AT = "2026-03-01T08:00:00.000Z";
const SECTOR: Record<WpsRoute, string> = { required: "sme", excluded: "bank",
  unconfirmed: "insurer" };
const WPS = { employerId: "0000000123456", bankRoutingCode: "802420101" };

/** The wording a tenant without the WPS route must never be shown. */
const FORBIDDEN = /Wage Protection|\bWPS\b|\bSIF\b|MOHRE|Resolution 340/;

interface Flow {
  w: World;
  runId: string;
  company: { status: number; body: Record<string, unknown> };
  run: Record<string, unknown>;
  slip: Record<string, unknown>;
  runs: unknown;
  sif: { status: number; text: string };
  salary: { status: number; body: Record<string, unknown>; text: string };
  download: { status: number; text: string; disposition: string };
  audit: string;
  put: { status: number; text: string };
}

async function setRoute(w: World, route: WpsRoute): Promise<void> {
  await withTenant(w.ctx.deps.db, { companyId: w.s.companyId, userId: null },
    (tx) => tx.query(
      `INSERT INTO tenant_profile (company_id, kind, sector, base_version,
         sector_version, created_at, updated_at, wps_route)
       VALUES ($1, 'production', $2, '1', '1', $3, $3, $4)`,
      [w.s.companyId, SECTOR[route], AT, route]));
}

async function flow(route: WpsRoute): Promise<Flow> {
  const w = await world(`route-${route}`);
  await setRoute(w, route);
  const put = await as(w, w.s.owner, "PATCH", "/v1/company",
    { wps: WPS });
  await claimOf(w, "250.00", "11.90");
  const created = await postRun(w.ctx, w.s.hr, w.s, "route-1", MARCH);
  const runId = created.body.id as string;
  await as(w, w.o2, "POST", `/v1/pay-runs/${runId}/approve`);
  const company = await as(w, w.s.hr, "GET", "/v1/company");
  const slip = await slipOf(w, runId, w.s.emp.report);
  const sif = await as(w, w.s.hr, "POST", `/v1/pay-runs/${runId}/sif`);
  const salary = await as(w, w.s.hr, "POST",
    `/v1/pay-runs/${runId}/salary-file`);
  const run = (await as(w, w.s.hr, "GET", `/v1/pay-runs/${runId}`)).body;
  const runs = (await as(w, w.s.hr, "GET", "/v1/pay-runs")).body;
  const id = (salary.body as { id?: string }).id ?? "";
  const dl = await as(w, w.s.hr, "GET", `/v1/salary-files/${id}/download`);
  const audit = await as(w, w.s.owner, "GET", "/v1/audit-events?limit=100");
  return { w, runId, company, run, slip, runs, put,
    sif: { status: sif.status, text: sif.text },
    salary: { status: salary.status, body: salary.body, text: salary.text },
    download: { status: dl.status, text: dl.text,
      disposition: dl.headers.get("content-disposition") ?? "" },
    audit: audit.text };
}

const flows = {} as Record<WpsRoute, Flow>;

describe("the three salary-file routes through the API", () => {
  beforeAll(async () => {
    for (const r of WPS_ROUTES) flows[r] = await flow(r);
  }, 120_000);

  it("the three lists of route names are the same list", () => {
    expect([...CONTRACT_ROUTES]).toEqual([...WPS_ROUTES]);
  });

  describe("required: everything is shown, as before", () => {
    it("shows the settings, the note and the SIF file", () => {
      const f = flows.required;
      expect(f.put.status, f.put.text).toBe(200);
      expect(f.company.body).toMatchObject({ wpsRoute: "required",
        wps: WPS });
      expect(Company.safeParse(f.company.body).success).toBe(true);
      expect(f.run["reimbursementNote"]).toBe(REIMBURSEMENT_WPS_NOTE);
      expect(f.slip["reimbursementNote"]).toBe(REIMBURSEMENT_WPS_NOTE);
      expect(f.sif.status).toBe(201);
      expect(SifFile.parse(JSON.parse(f.sif.text)).statement)
        .toBe(SIF_STATEMENT);
      expect(f.run["sifFileId"]).not.toBeNull();
      expect(f.audit).toContain("sif.generated");
      expect(f.audit).not.toContain("salary-file");
    });

    it("has no neutral salary file: the path answers 404", () => {
      const f = flows.required;
      expect(f.salary.status).toBe(404);
      expect(f.download.status).toBe(404);
    });
  });

  for (const route of ["excluded", "unconfirmed"] as const) {
    describe(`${route}: no WPS wording, file or setting`, () => {
      it("returns null settings and refuses a write, not drops it", () => {
        const f = flows[route];
        expect(f.company.body).toMatchObject({ wpsRoute: route,
          wps: null });
        expect(Company.safeParse(f.company.body).success).toBe(true);
        expect(f.put.status).toBe(400);
        expect(JSON.parse(f.put.text).error.code).toBe("VALIDATION_FAILED");
      });

      it("the SIF names answer 404 with no reason", () => {
        const f = flows[route];
        expect(f.sif.status).toBe(404);
        expect(f.sif.text).not.toMatch(FORBIDDEN);
        expect(JSON.parse(f.sif.text).error.code).toBe("NOT_FOUND");
      });

      it("the neutral salary file is made, named and stated plainly",
        () => {
          const f = flows[route];
          expect(f.salary.status, JSON.stringify(f.salary.body)).toBe(201);
          const file = SalaryFile.parse(f.salary.body);
          expect(file.statement).toBe(SALARY_FILE_STATEMENT);
          expect(file.fileName).toMatch(/\.txt$/);
          expect(f.download.status).toBe(200);
          expect(f.download.disposition).toContain(".txt");
          expect(f.download.text).toContain("1500.00");
        });

      it("no response, file name or audit entry carries WPS wording",
        () => {
          const f = flows[route];
          for (const [name, text] of Object.entries({
            company: JSON.stringify(f.company.body),
            run: JSON.stringify(f.run), runs: JSON.stringify(f.runs),
            slip: JSON.stringify(f.slip),
            salaryFile: JSON.stringify(f.salary.body),
            disposition: f.download.disposition, audit: f.audit,
          })) expect(text, name).not.toMatch(FORBIDDEN);
          expect(f.audit).toContain("salary-file.generated");
          expect(f.audit).toContain("salary-file.downloaded");
          expect(f.audit).not.toContain("sif.");
          expect(f.run["reimbursementNote"]).toBeNull();
          expect(f.slip["reimbursementNote"]).toBeNull();
        });
    });
  }

  it("the same figures in all three states (the headline is untouched)",
    () => {
      const money = (f: Flow) => ({
        gross: f.slip["gross"], net: f.slip["net"],
        salaryNet: f.slip["salaryNet"], lines: f.slip["lines"],
        reimbursementTotal: f.slip["reimbursementTotal"],
        runGross: f.run["gross"],
        total: f.salary.body["total"] ??
          (JSON.parse(f.sif.text) as { total?: string }).total,
      });
      expect(money(flows.excluded)).toEqual(money(flows.required));
      expect(money(flows.unconfirmed)).toEqual(money(flows.required));
      expect(money(flows.required).gross).toBe("5500.00");
      expect(money(flows.required).net).toBe("5750.00");
    });
});

describe("a file belongs to the kind it was made for", () => {
  it("after the route changes the other kind's file answers 404",
    async () => {
      const f = flows.excluded;
      const id = f.salary.body["id"] as string;
      const V = "00000000-0000-4000-8000-0000000000d9";
      await withTenant(f.w.ctx.deps.db, { companyId: f.w.s.companyId,
        userId: null }, async (tx) => {
        await tx.query(
          `INSERT INTO tenant_config_versions (id, company_id, version,
             digest, pack, created_at)
           VALUES ($1, $2, 1, $3, '{}', $4)`,
          [V, f.w.s.companyId, `sha256-${"4".repeat(64)}`, AT]);
        await tx.query("UPDATE tenant_profile SET wps_route = 'required' " +
          "WHERE company_id = $1", [f.w.s.companyId]);
      });
      const hr = f.w.s.hr;
      const a = await as(f.w, hr, "POST", `/v1/pay-runs/${f.runId}/sif`);
      const b = await as(f.w, hr, "GET", `/v1/sif-files/${id}`);
      const c = await as(f.w, hr, "GET", `/v1/salary-files/${id}`);
      expect([a.status, b.status, c.status]).toEqual([404, 404, 404]);
      expect(a.text + b.text).not.toContain("Sample layout");
    });
});

describe("how the route is read", () => {
  const fake = (rows: unknown[]): Db => ({ query: async () => rows }) as
    unknown as Db;

  it("a company with no profile row is `required`", async () => {
    expect(await wpsRouteOf(fake([]), "c")).toBe("required");
  });

  it("each stored value is returned as it is", async () => {
    for (const r of WPS_ROUTES) {
      expect(await wpsRouteOf(fake([{ wps_route: r }]), "c")).toBe(r);
    }
  });

  it("a value it does not know is a loud error, not a fallback",
    async () => {
      await expect(wpsRouteOf(fake([{ wps_route: "exempt" }]), "c"))
        .rejects.toThrow(/unknown salary-file route/);
    });
});

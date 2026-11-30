import {
  Company,
  REIMBURSEMENT_NOTE_UNCONFIRMED,
  REIMBURSEMENT_WPS_NOTE,
  ROUTE_NOT_CONFIRMED as CONTRACT_FRAGMENT,
  SALARY_FILE_STATEMENT,
  SalaryFile,
  SIF_STATEMENT,
  SIF_STATEMENT_UNCONFIRMED,
  SifFile,
  WPS_ROUTES as CONTRACT_ROUTES,
} from "@payroll/contract";
import {
  ROUTE_NOT_CONFIRMED,
  WPS_ROUTES,
  type WpsRoute,
} from "@payroll/engine";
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
 * and the settings, never a figure. `unconfirmed` (register SP01) keeps
 * everything `required` has, with the not-confirmed fragment on every
 * string that names the route's rules; only `excluded` hides it. The
 * product states no value as lawful, so none of these tests says one is.
 */
const AT = "2026-03-01T08:00:00.000Z";
const SECTOR: Record<WpsRoute, string> = { required: "sme", excluded: "bank",
  unconfirmed: "insurer" };
const WPS = { employerId: "0000000123456", bankRoutingCode: "802420101" };

/** The wording an `excluded` tenant must never be shown. */
const FORBIDDEN = /Wage Protection|\bWPS\b|\bSIF\b|MOHRE|Resolution 340/;

/** Words that make a claim: none may appear outside the fragment. */
const CLAIM = /lawful|legal|mandatory|is required|applie/i;

/** Every string value inside a JSON text, keys and structure dropped. */
function leaves(text: string): string[] {
  const out: string[] = [];
  const walk = (v: unknown): void => {
    if (typeof v === "string") out.push(v);
    else if (Array.isArray(v)) v.forEach(walk);
    else if (v !== null && typeof v === "object") {
      Object.values(v).forEach(walk);
    }
  };
  walk(JSON.parse(text));
  return out;
}

interface Flow {
  w: World;
  runId: string;
  company: { status: number; body: Record<string, unknown> };
  run: Record<string, unknown>;
  slip: Record<string, unknown>;
  runs: unknown;
  sif: { status: number; text: string };
  /** The SIF file text, downloaded (empty when the route has none). */
  siftext: string;
  salary: { status: number; body: Record<string, unknown>; text: string };
  download: { status: number; text: string; disposition: string };
  audit: string;
  put: { status: number; text: string };
}

async function setRoute(w: World, route: WpsRoute): Promise<void> {
  await withTenant(w.ctx.deps.db, { companyId: w.s.companyId, userId: null },
    async (tx) => {
      // Signup made the profile (2018). The sector change needs a
      // version with a reviewer: the company's own owner.
      await tx.query(
        `INSERT INTO tenant_config_versions (id, company_id, version,
           digest, pack, reviewed_by, created_at)
         VALUES ($1, $2, 90, $3, '{}', $4, $5)`,
        [`00000000-0000-4000-8000-0000000000${route === "required" ? "a1"
          : route === "excluded" ? "a2" : "a3"}`, w.s.companyId,
          `sha256-${"6".repeat(64)}`, w.s.owner.userId, AT]);
      await tx.query(
        `UPDATE tenant_profile SET sector = $2, wps_route = $3
         WHERE company_id = $1`, [w.s.companyId, SECTOR[route], route]);
    });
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
  const sifId = sif.status === 201 ? (JSON.parse(sif.text) as
    { id: string }).id : "";
  const siftext = sifId === "" ? "" : (await as(w, w.s.hr, "GET",
    `/v1/sif-files/${sifId}/download`)).text;
  const id = (salary.body as { id?: string }).id ?? "";
  const dl = await as(w, w.s.hr, "GET", `/v1/salary-files/${id}/download`);
  const audit = await as(w, w.s.owner, "GET", "/v1/audit-events?limit=100");
  return { w, runId, company, run, slip, runs, put, siftext,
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

  it("the not-confirmed fragment is one text in engine and contract", () => {
    expect(CONTRACT_FRAGMENT).toBe(ROUTE_NOT_CONFIRMED);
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

  describe("unconfirmed: everything required has, framed as not confirmed",
    () => {
      it("shows the settings and takes a write, as required does", () => {
        const f = flows.unconfirmed;
        expect(f.put.status, f.put.text).toBe(200);
        expect(f.company.body).toMatchObject({ wpsRoute: "unconfirmed",
          wps: WPS });
        expect(Company.safeParse(f.company.body).success).toBe(true);
      });

      it("makes the SIF file, with the framed statement and the same text",
        () => {
          const f = flows.unconfirmed;
          expect(f.sif.status, f.sif.text).toBe(201);
          const file = SifFile.parse(JSON.parse(f.sif.text));
          expect(file.statement).toBe(SIF_STATEMENT_UNCONFIRMED);
          expect(file.statement).not.toBe(SIF_STATEMENT);
          expect(file.fileName).toMatch(/\.SIF$/);
          expect(f.run["sifFileId"]).toBe(file.id);
          expect(f.siftext).not.toBe("");
          expect(f.siftext).toBe(flows.required.siftext);
          expect(f.audit).toContain("sif.generated");
          expect(f.audit).not.toContain("salary-file");
        });

      it("has no neutral salary file: those paths answer 404", () => {
        const f = flows.unconfirmed;
        expect(f.salary.status).toBe(404);
        expect(f.download.status).toBe(404);
      });

      it("shows the reimbursement note, framed, on the run and slip", () => {
        const f = flows.unconfirmed;
        expect(f.run["reimbursementNote"])
          .toBe(REIMBURSEMENT_NOTE_UNCONFIRMED);
        expect(f.slip["reimbursementNote"])
          .toBe(REIMBURSEMENT_NOTE_UNCONFIRMED);
        expect(REIMBURSEMENT_NOTE_UNCONFIRMED)
          .not.toBe(REIMBURSEMENT_WPS_NOTE);
      });

      it("every string that names the route carries the fragment, none " +
        "claims it applies", () => {
        const f = flows.unconfirmed;
        const named = /Wage Protection|\bWPS\b|\bSIF\b|MOHRE/;
        let seen = 0;
        for (const [name, text] of Object.entries({
          company: JSON.stringify(f.company.body),
          run: JSON.stringify(f.run), runs: JSON.stringify(f.runs),
          slip: JSON.stringify(f.slip), sif: f.sif.text })) {
          for (const v of leaves(text)) {
            // The file name is an identifier, not prose.
            if (v.endsWith(".SIF") || !named.test(v)) continue;
            seen += 1;
            expect(v, `${name}: ${v}`).toContain(ROUTE_NOT_CONFIRMED);
            expect(v.replaceAll(ROUTE_NOT_CONFIRMED, ""), name)
              .not.toMatch(CLAIM);
          }
        }
        // Statement and note are on the wire for run, runs, slip and sif.
        expect(seen).toBeGreaterThanOrEqual(4);
      });
    });

  for (const route of ["excluded"] as const) {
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
           VALUES ($1, $2, 91, $3, '{}', $4)`,
          [V, f.w.s.companyId, `sha256-${"4".repeat(64)}`, AT]);
        await tx.query("UPDATE tenant_profile SET wps_route = 'required' " +
          "WHERE company_id = $1", [f.w.s.companyId]);
      });
      const hr = f.w.s.hr;
      const a = await as(f.w, hr, "POST", `/v1/pay-runs/${f.runId}/sif`);
      const b = await as(f.w, hr, "GET", `/v1/sif-files/${id}`);
      const c = await as(f.w, hr, "GET", `/v1/salary-files/${id}`);
      // The old file is never relabelled or returned as the other kind.
      expect([b.status, c.status]).toEqual([404, 404]);
      // The old file was downloaded: its maker cannot also make the one
      // that replaces it (a second person does, LEDGER 24bo).
      expect(a.body.error.code).toBe("FILE_SECOND_PERSON_REQUIRED");
      // The new route needs the employer settings an `excluded` company
      // never entered: refused, and the old file is left as it was.
      const o2 = f.w.o2;
      const none = await as(f.w, o2, "POST", `/v1/pay-runs/${f.runId}/sif`);
      expect(none.body.error.code).toBe("COMPANY_WPS_SETTINGS_MISSING");
      const wps = await as(f.w, f.w.s.owner, "PATCH", "/v1/company",
        { wps: { employerId: "0000000123456",
          bankRoutingCode: "802420101" } });
      expect(wps.status, wps.text).toBe(200);
      // Making the file for the new route now replaces it (LEDGER 24ac;
      // before, this answered 404 and the run had no file of its kind).
      const same = await as(f.w, hr, "POST", `/v1/pay-runs/${f.runId}/sif`);
      expect(same.body.error.code).toBe("FILE_SECOND_PERSON_REQUIRED");
      const made = await as(f.w, o2, "POST", `/v1/pay-runs/${f.runId}/sif`);
      expect(made.status, made.text).toBe(201);
      expect(made.body.supersedes).toBe(id);
      // The fixture downloaded the old file: the answer says so.
      expect(made.body.supersedesWasDownloaded).toBe(true);
      expect(a.text + b.text + made.text).not.toContain("Sample layout");
    });
});

describe("a file made under required, read under unconfirmed", () => {
  it("is the same file, its statement now says not confirmed",
    async () => {
      const f = flows.required;
      const id = (JSON.parse(f.sif.text) as { id: string }).id;
      const V = "00000000-0000-4000-8000-0000000000d8";
      await withTenant(f.w.ctx.deps.db, { companyId: f.w.s.companyId,
        userId: null }, async (tx) => {
        await tx.query(
          `INSERT INTO tenant_config_versions (id, company_id, version,
             digest, pack, created_at)
           VALUES ($1, $2, 92, $3, '{}', $4)`,
          [V, f.w.s.companyId, `sha256-${"5".repeat(64)}`, AT]);
        await tx.query("UPDATE tenant_profile SET wps_route = " +
          "'unconfirmed' WHERE company_id = $1", [f.w.s.companyId]);
      });
      const hr = f.w.s.hr;
      const got = await as(f.w, hr, "GET", `/v1/sif-files/${id}`);
      const again = await as(f.w, hr, "POST",
        `/v1/pay-runs/${f.runId}/sif`);
      const neutral = await as(f.w, hr, "GET", `/v1/salary-files/${id}`);
      expect([got.status, again.status, neutral.status])
        .toEqual([200, 200, 404]);
      expect(SifFile.parse(got.body).statement)
        .toBe(SIF_STATEMENT_UNCONFIRMED);
      expect(SifFile.parse(again.body).id).toBe(id);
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

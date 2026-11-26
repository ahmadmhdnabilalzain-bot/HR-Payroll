import type { App } from "../../src/http/context";
import { postRun, salaryOf, type Seeded, type SeedUser } from "./seed";
import { call, type Clock } from "./test-app";

type Ctx = { app: App; clock: Clock };

export const WPS = { employerId: "0000000123456",
  bankRoutingCode: "802420101" };

/**
 * Acknowledges every open review finding of a run's pre-pay gate with
 * the note "seed" (Plan 11 Ruling 26). Every test that approves a run
 * through the route calls it first. Returns the gate after.
 */
export async function ackAll(app: App, token: string, companyId: string,
  runId: string): Promise<any> {
  const path = `/v1/pay-runs/${runId}/gate`;
  let g = await call(app, token, companyId, "GET", path);
  if (g.status !== 200) throw new Error(`gate ${g.status} ${g.text}`);
  for (const f of g.body.findings) {
    if (f.severity !== "review" || f.acknowledged !== null) continue;
    g = await call(app, token, companyId, "POST",
      `${path}/acknowledgements`, { fingerprint: f.fingerprint,
        note: "seed" });
    if (g.status !== 200) throw new Error(`ack ${g.status} ${g.text}`);
  }
  return g.body;
}

/** ackAll, then POST approve as `approver` (the response). */
export async function ackAndApprove(app: App, approver: SeedUser,
  companyId: string, runId: string) {
  await ackAll(app, approver.token, companyId, runId);
  return call(app, approver.token, companyId, "POST",
    `/v1/pay-runs/${runId}/approve`);
}

/** The company's WPS employer settings (the gate needs them). */
export async function setWps(ctx: Ctx, s: Seeded): Promise<void> {
  const r = await call(ctx.app, s.owner.token, s.companyId, "PATCH",
    "/v1/company", { wps: WPS });
  if (r.status !== 200) throw new Error(`wps ${r.status} ${r.text}`);
}

/** Employee A's raised basic in March (B's one-off is 500.00). */
export const A_MARCH_BASIC = "2422.22";

/**
 * February 2026 approved (hr creates, owner approves); then A
 * (`report`) gets a higher salary and March 2026 is created as a draft
 * with a one-off `bonus` 500.00 for B (`report2`).
 */
export async function seedTwoMonths(ctx: Ctx, s: Seeded) {
  await setWps(ctx, s);
  const feb = await postRun(ctx, s.hr, s, "feb-2026",
    { period: { year: 2026, month: 2 }, entries: [] });
  if (feb.status !== 201) throw new Error(`feb ${feb.status} ${feb.text}`);
  const ok = await ackAndApprove(ctx.app, s.owner, s.companyId,
    feb.body.id);
  if (ok.status !== 200) throw new Error(`approve ${ok.status} ${ok.text}`);
  const put = await call(ctx.app, s.owner.token, s.companyId, "PUT",
    `/v1/employees/${s.emp.report}/salary`, salaryOf(A_MARCH_BASIC));
  if (put.status !== 200) throw new Error(`salary ${put.status}`);
  const mar = await postRun(ctx, s.hr, s, "mar-2026",
    { period: { year: 2026, month: 3 }, entries: [
      { employeeId: s.emp.report2, oneOffs: [{ code: "bonus",
        label: "Bonus", amount: "500.00",
        sifBucket: "otherAllowances" }] }] });
  if (mar.status !== 201) throw new Error(`mar ${mar.status} ${mar.text}`);
  return { febRunId: feb.body.id as string, marRunId: mar.body.id as string };
}

/** Ids the leak and conformance tests fill `{id}` with (grows). */
export interface OwnerView {
  febRunId: string;
  marRunId: string;
}

export async function seedOwnerView(ctx: Ctx, s: Seeded)
  : Promise<OwnerView> {
  return seedTwoMonths(ctx, s);
}

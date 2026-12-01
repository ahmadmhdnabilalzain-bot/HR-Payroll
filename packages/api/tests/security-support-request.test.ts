import { describe, expect, it } from "vitest";
import { routeById, type SupportScope } from "@payroll/contract";
import {
  call,
  enableMfa,
  makeApp,
  PASSWORD,
  signup,
  type Clock,
} from "./helpers/test-app";

/**
 * Support finding A: a request made under a support seat (X-Support-Seat)
 * is served only when the seat is live, holds the route's scope, is held
 * by the signed-in account, and the route is mapped. Ordinary requests
 * are unaffected.
 */

const DAY = 24 * 60 * 60 * 1000;
const START = "2026-12-03T05:00:00.000Z";
const HOLDER = "support.demo@example.com";

type App = Awaited<ReturnType<typeof makeApp>>["app"];

function req(app: App, token: string | null, company: string | null,
  id: string, params: Record<string, string> = {}, body?: unknown,
  headers: Record<string, string> = {}) {
  const def = routeById(id);
  let path = def.path;
  for (const [k, v] of Object.entries(params)) {
    path = path.replace(`{${k}}`, v);
  }
  return call(app, token, company, def.method, path, body, headers);
}

/** An owner, an HR grantor, and the named support holder (an account). */
async function company(name: string) {
  const ctx = await makeApp({ start: START });
  const owner = await signup(ctx.app, name);
  const ownerMfa = await enableMfa(ctx.app, ctx.clock, owner);
  const c = owner.companyId;
  const hrEmail = `${name}-hr@example.com`;
  const inv = await req(ctx.app, ownerMfa.token, c, "inviteUser", {},
    { email: hrEmail, role: "hr" });
  const acc = await req(ctx.app, null, null, "acceptInvite", {},
    { setupToken: inv.body.setupToken, password: PASSWORD,
      displayName: "Support HR" });
  const hr = await enableMfa(ctx.app, ctx.clock,
    { token: acc.body.token, email: hrEmail });
  const hid = await req(ctx.app, ownerMfa.token, c, "inviteUser", {},
    { email: HOLDER, role: "manager" });
  const hacc = await req(ctx.app, null, null, "acceptInvite", {},
    { setupToken: hid.body.setupToken, password: PASSWORD,
      displayName: "Demo Support" });
  const holder = await enableMfa(ctx.app, ctx.clock,
    { token: hacc.body.token, email: HOLDER });
  return { ...ctx, clock: ctx.clock as Clock, c, owner: ownerMfa.token,
    hr: hr.token, holder: holder.token };
}

type Co = Awaited<ReturnType<typeof company>>;

async function grant(w: Co, scopes: SupportScope[], fromDays = -1,
  toDays = 6) {
  const now = w.clock.now.getTime();
  return req(w.app, w.hr, w.c, "grantSupportSeat", {}, {
    scopes,
    fromIso: new Date(now + fromDays * DAY).toISOString(),
    toIso: new Date(now + toDays * DAY).toISOString(),
    reason: "Setup check", supportName: "Demo Support",
    supportEmail: HOLDER });
}

const seatHeader = (id: string) => ({ "x-support-seat": id });

describe("a request under a support seat", () => {
  it("is served to the named holder on a mapped route while live", async () => {
    const w = await company("req-ok");
    const seat = await grant(w, ["setup-read"]);
    const r = await req(w.app, w.holder, w.c, "getTenantConfig", {}, undefined,
      seatHeader(seat.body.id));
    expect(r.status).toBe(200);
  });

  it("is refused to another member of the company: NOT_HOLDER", async () => {
    const w = await company("req-other");
    const seat = await grant(w, ["setup-read"]);
    const r = await req(w.app, w.hr, w.c, "getTenantConfig", {}, undefined,
      seatHeader(seat.body.id));
    expect(r.status).toBe(403);
    expect(r.body.error.code).toBe("FORBIDDEN");
    expect(r.body.error.detail).toEqual({ reason: "NOT_HOLDER" });
  });

  it("is refused once the seat is revoked: REVOKED", async () => {
    const w = await company("req-revoked");
    const seat = await grant(w, ["setup-read"]);
    await req(w.app, w.hr, w.c, "revokeSupportSeat", { id: seat.body.id });
    const r = await req(w.app, w.holder, w.c, "getTenantConfig", {}, undefined,
      seatHeader(seat.body.id));
    expect(r.body.error.detail).toEqual({ reason: "REVOKED" });
  });

  it("is refused once the seat has expired: EXPIRED", async () => {
    const w = await company("req-expired");
    // Granted already past its end: the window is valid, the seat expired.
    const seat = await grant(w, ["setup-read"], -2, -1);
    const r = await req(w.app, w.holder, w.c, "getTenantConfig", {}, undefined,
      seatHeader(seat.body.id));
    expect(r.body.error.detail).toEqual({ reason: "EXPIRED" });
  });

  it("is refused without the route's scope: SCOPE_NOT_GRANTED", async () => {
    const w = await company("req-scope");
    const seat = await grant(w, ["reports-read"]);
    const r = await req(w.app, w.holder, w.c, "getTenantConfig", {}, undefined,
      seatHeader(seat.body.id));
    expect(r.body.error.detail).toEqual({ reason: "SCOPE_NOT_GRANTED" });
  });

  it("is refused on a route outside the map: ROUTE_NOT_OPEN", async () => {
    const w = await company("req-unmapped");
    const seat = await grant(w, ["setup-read"]);
    const r = await req(w.app, w.holder, w.c, "listEmployees", {}, undefined,
      seatHeader(seat.body.id));
    expect(r.status).toBe(403);
    expect(r.body.error.detail).toEqual({ reason: "ROUTE_NOT_OPEN" });
  });

  it("is refused on a pay route, even for the holder: PAY_NEVER", async () => {
    const w = await company("req-pay");
    const seat = await grant(w, ["setup-read"]);
    // The owner may call createPayRun; the pay refusal comes before the
    // holder check, so the owner's refusal is the pay code.
    const r = await req(w.app, w.owner, w.c, "createPayRun", {}, {},
      seatHeader(seat.body.id));
    expect(r.status).toBe(403);
    expect(r.body.error.detail).toEqual({ reason: "PAY_NEVER" });
  });

  it("is refused for an unknown seat id: NO_SEAT", async () => {
    const w = await company("req-ghost");
    await grant(w, ["setup-read"]);
    const r = await req(w.app, w.holder, w.c, "getTenantConfig", {}, undefined,
      seatHeader("ghost-seat"));
    expect(r.body.error.detail).toEqual({ reason: "NO_SEAT" });
  });

  it("logs each refused request, so the owner can read it", async () => {
    const w = await company("req-log");
    const seat = await grant(w, ["setup-read"]);
    await req(w.app, w.hr, w.c, "getTenantConfig", {}, undefined,
      seatHeader(seat.body.id));
    const log = await req(w.app, w.owner, w.c, "listSupportAccessLog");
    const last = log.body.entries.at(-1);
    expect(last).toMatchObject({ seatId: seat.body.id, outcome: "refused",
      reason: "NOT_HOLDER", route: "getTenantConfig" });
  });

  it("leaves an ordinary request with no seat header unaffected", async () => {
    const w = await company("req-ordinary");
    await grant(w, ["setup-read"]);
    const r = await req(w.app, w.hr, w.c, "getTenantConfig");
    expect(r.status).toBe(200);
  });

  it("refuses a grant that names no support holder", async () => {
    const w = await company("req-nohold");
    const now = w.clock.now.getTime();
    const r = await req(w.app, w.hr, w.c, "grantSupportSeat", {}, {
      scopes: ["setup-read"],
      fromIso: new Date(now - DAY).toISOString(),
      toIso: new Date(now + DAY).toISOString(),
      reason: "Setup check", supportName: "", supportEmail: HOLDER });
    expect(r.status).toBe(400);
  });
});

describe("pay under a support seat", () => {
  it("takes the view-pay-cost grant away from a seat request", async () => {
    const { withoutPayGrant } = await import("../src/ledger/route-access");
    const p = { companyId: "c", entityId: "e", userId: "u", mfa: true,
      grants: new Set(["view-pay-cost", "view-ledger"]) as never,
      isOwner: true, isService: false } as never;
    const out = withoutPayGrant(p);
    expect([...out.grants]).toEqual(["view-ledger"]);
  });

  it("maps neither the trial balance nor the general ledger", async () => {
    const { SUPPORT_ROUTE_MAP } =
      await import("../src/security/support-routes");
    expect(Object.keys(SUPPORT_ROUTE_MAP)).not.toContain("ledgerTrialBalance");
    expect(Object.keys(SUPPORT_ROUTE_MAP)).not.toContain("ledgerGeneralLedger");
  });
});

describe("ledger reports under reports-read", () => {
  // The ledger reports show pay-account totals. None is mapped, so a live
  // reports-read seat opens none of them (follow-up: pay-redacted view).
  const LEDGER = ["ledgerProfitAndLoss", "ledgerBalanceSheet",
    "ledgerByDimension", "ledgerTrialBalance", "ledgerGeneralLedger"];

  it.each(LEDGER)("refuses %s to a live reports-read seat", async (id) => {
    const w = await company(`ledger-${id.toLowerCase()}`);
    const now = w.clock.now.getTime();
    const seat = await req(w.app, w.hr, w.c, "grantSupportSeat", {}, {
      scopes: ["reports-read"],
      fromIso: new Date(now - DAY).toISOString(),
      toIso: new Date(now + DAY).toISOString(),
      reason: "Ledger check", supportName: "Demo Support",
      supportEmail: HOLDER });
    const r = await req(w.app, w.owner, w.c, id, {}, undefined,
      { "x-support-seat": seat.body.id });
    expect(r.body.error.detail).toEqual({ reason: "ROUTE_NOT_OPEN" });
  });
});

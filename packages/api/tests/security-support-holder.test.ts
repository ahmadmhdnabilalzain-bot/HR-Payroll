import { describe, expect, it } from "vitest";
import { routeById, type SupportScope } from "@payroll/contract";
import { withTenant } from "../src/db/tenant";
import { setHelpdeskModule } from "./helpers/helpdesk-world";
import {
  member,
  seedCompany,
  type Seeded,
  type SeedUser,
} from "./helpers/seed";
import { call, makeApp } from "./helpers/test-app";

/**
 * Support finding 1. A person who holds a support seat of a company (any
 * status: live, scheduled, expired or revoked) and is also a member of
 * that company is a holder. A holder's request is refused unless it names
 * one of the holder's own LIVE seats, and is then limited to that seat's
 * routes. An API key made by a holder is refused. Ordinary members, who
 * hold no seat, are unaffected. Each refusal leaves an audit line.
 */

const DAY = 24 * 60 * 60 * 1000;
const HOLDER = "support.holder@example.com";
const PAY = "listPayRuns";
const HELPDESK = "listHelpdeskTickets";
const SETUP = "getTenantConfig";
const KEY_ROUTE = "/v1/employees";

type World = Awaited<ReturnType<typeof world>>;

/**
 * A company with its owner (MFA), an HR seat grantor, a holder (a member
 * with role hr who is also named on a seat) and an ordinary HR member.
 */
async function world(name: string,
  opts: Parameters<typeof makeApp>[0] = {}) {
  const ctx = await makeApp(opts);
  const s: Seeded = await seedCompany(ctx, name);
  // The helpdesk module is off by default; its routes answer MODULE_OFF.
  await setHelpdeskModule(ctx, s.companyId, s.owner.userId, true);
  const holder: SeedUser = await member(ctx, s.owner, s.companyId,
    HOLDER, "hr");
  const ordinary: SeedUser = await member(ctx, s.owner, s.companyId,
    `ordinary.${name}@example.com`, "hr");
  return { ctx, s, c: s.companyId, holder, ordinary };
}

function req(w: World, id: string, token: string | null,
  params: Record<string, string> = {}, body?: unknown,
  headers: Record<string, string> = {}) {
  const def = routeById(id);
  let path = def.path;
  for (const [k, v] of Object.entries(params)) {
    path = path.replace(`{${k}}`, v);
  }
  return call(w.ctx.app, token, w.c, def.method, path, body, headers);
}

const seatHeader = (id: string) => ({ "x-support-seat": id });

/** A seat granted by HR to the holder's e-mail, from `fromDays` to `toDays`. */
async function grant(w: World, scopes: SupportScope[], fromDays = -1,
  toDays = 6): Promise<string> {
  const now = w.ctx.clock.now.getTime();
  const r = await req(w, "grantSupportSeat", w.s.hr.token, {}, {
    scopes, fromIso: new Date(now + fromDays * DAY).toISOString(),
    toIso: new Date(now + toDays * DAY).toISOString(),
    reason: "Holder check", supportName: "Demo Holder",
    supportEmail: HOLDER });
  expect(typeof r.body.id, r.text).toBe("string");
  return r.body.id as string;
}

async function refusals(w: World): Promise<string[]> {
  const r = await call(w.ctx.app, w.s.owner.token, w.c, "GET",
    "/v1/audit-events?limit=200");
  return r.body.items
    .map((e: { action: string }) => e.action)
    .filter((a: string) => a === "support.request-refused");
}

describe("a holder who names no seat (finding 1)", () => {
  it("is refused on a pay route and on a helpdesk route", async () => {
    const w = await world("holder-none");
    await grant(w, ["helpdesk-read"]);
    const pay = await req(w, PAY, w.holder.token);
    expect(pay.status).toBe(403);
    expect(pay.body.error.detail).toEqual({ reason: "NO_SEAT" });
    const help = await req(w, HELPDESK, w.holder.token);
    expect(help.status).toBe(403);
    expect(help.body.error.detail).toEqual({ reason: "NO_SEAT" });
  });

  it("leaves an audit line for each refusal", async () => {
    const w = await world("holder-audit");
    await grant(w, ["helpdesk-read"]);
    await req(w, PAY, w.holder.token);
    await req(w, HELPDESK, w.holder.token);
    expect(await refusals(w)).toHaveLength(2);
  });
});

describe("a holder who names a live seat (finding 1)", () => {
  it("is limited to that seat's routes", async () => {
    const w = await world("holder-live");
    const seat = await grant(w, ["helpdesk-read"]);
    const help = await req(w, HELPDESK, w.holder.token, {}, undefined,
      seatHeader(seat));
    expect(help.status, help.text).toBe(200);
    const pay = await req(w, PAY, w.holder.token, {}, undefined,
      seatHeader(seat));
    expect(pay.body.error.detail).toEqual({ reason: "PAY_NEVER" });
    const setup = await req(w, SETUP, w.holder.token, {}, undefined,
      seatHeader(seat));
    expect(setup.body.error.detail).toEqual({ reason: "SCOPE_NOT_GRANTED" });
  });
});

describe("a holder after the seat ends (finding 1)", () => {
  it("is refused everywhere once the seat is revoked", async () => {
    const w = await world("holder-revoked");
    const seat = await grant(w, ["helpdesk-read"]);
    await req(w, "revokeSupportSeat", w.s.hr.token, { id: seat });
    const withSeat = await req(w, HELPDESK, w.holder.token, {}, undefined,
      seatHeader(seat));
    expect(withSeat.body.error.detail).toEqual({ reason: "REVOKED" });
    const none = await req(w, HELPDESK, w.holder.token);
    expect(none.body.error.detail).toEqual({ reason: "NO_SEAT" });
    const pay = await req(w, PAY, w.holder.token);
    expect(pay.status).toBe(403);
    expect(pay.body.error.detail).toEqual({ reason: "NO_SEAT" });
  });

  it("is refused everywhere once the seat has expired", async () => {
    const w = await world("holder-expired");
    const seat = await grant(w, ["helpdesk-read"], -2, -1);
    const withSeat = await req(w, HELPDESK, w.holder.token, {}, undefined,
      seatHeader(seat));
    expect(withSeat.body.error.detail).toEqual({ reason: "EXPIRED" });
    const none = await req(w, HELPDESK, w.holder.token);
    expect(none.body.error.detail).toEqual({ reason: "NO_SEAT" });
    const pay = await req(w, PAY, w.holder.token);
    expect(pay.body.error.detail).toEqual({ reason: "NO_SEAT" });
  });
});

describe("an API key made by a holder (finding 1)", () => {
  async function keyFor(w: World, creatorId: string): Promise<string> {
    const made = await req(w, "createApiKey", w.s.owner.token, {}, {
      name: "Holder check", scopes: ["employees:read"] });
    expect(made.status, made.text).toBe(201);
    await withTenant(w.ctx.deps.db, { companyId: w.c, userId: null },
      (tx) => tx.query("UPDATE api_keys SET created_by = $2 " +
        "WHERE company_id = $1", [w.c, creatorId]));
    return made.body.secret as string;
  }

  it("is refused when the holder made the key", async () => {
    const w = await world("holder-key");
    await grant(w, ["helpdesk-read"]);
    const secret = await keyFor(w, w.holder.userId);
    const r = await call(w.ctx.app, secret, w.c, "GET", KEY_ROUTE);
    expect(r.status).toBe(403);
    expect(r.body.error.detail).toEqual({ reason: "NO_SEAT" });
  });

  it("is served when an ordinary member made the key", async () => {
    const w = await world("holder-key-ok");
    await grant(w, ["helpdesk-read"]);
    const secret = await keyFor(w, w.ordinary.userId);
    const r = await call(w.ctx.app, secret, w.c, "GET", KEY_ROUTE);
    expect(r.status, r.text).toBe(200);
  });
});

describe("an ordinary member (finding 1)", () => {
  it("is unaffected by a seat that is not theirs", async () => {
    const w = await world("ordinary");
    await grant(w, ["helpdesk-read"]);
    const help = await req(w, HELPDESK, w.ordinary.token);
    expect(help.status, help.text).toBe(200);
    const pay = await req(w, PAY, w.ordinary.token);
    expect(pay.status, pay.text).toBe(200);
  });
});

describe("seat refusals: limited and audited once (finding 2)", () => {
  const HOUR = 60 * 60 * 1000;

  it("100 refused requests in a loop leave one audit row, then 429",
    async () => {
    const w = await world("loop", { requestLimits: {
      read: { name: "req-read", perUser: 50, perCompany: 1e9 } } });
    const statuses: number[] = [];
    for (let i = 0; i < 100; i++) {
      const r = await req(w, SETUP, w.ordinary.token, {}, undefined,
        seatHeader("ghost-seat"));
      statuses.push(r.status);
    }
    expect(statuses.filter((s) => s === 403)).toHaveLength(50);
    expect(statuses.filter((s) => s === 429)).toHaveLength(50);
    expect(await refusals(w)).toHaveLength(1);
  });

  it("a new hour writes one more audit row for the same caller", async () => {
    const w = await world("loop-hour", { requestLimits: {
      read: { name: "req-read", perUser: 1000, perCompany: 1e9 } } });
    const get = () => req(w, SETUP, w.ordinary.token, {}, undefined,
      seatHeader("ghost-seat"));
    expect((await get()).status).toBe(403);
    expect((await get()).status).toBe(403);
    expect(await refusals(w)).toHaveLength(1);
    w.ctx.clock.advance(HOUR + 1_000);
    expect((await get()).status).toBe(403);
    expect(await refusals(w)).toHaveLength(2);
  });
});

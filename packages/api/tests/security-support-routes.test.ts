import { describe, expect, it } from "vitest";
import { routeById, type SupportScope } from "@payroll/contract";
import { SUPPORT_ROUTE_MAP } from "../src/security/support-routes";
import {
  call,
  enableMfa,
  makeApp,
  PASSWORD,
  signup,
  type Clock,
} from "./helpers/test-app";

const DAY = 24 * 60 * 60 * 1000;
const START = "2026-12-03T05:00:00.000Z";

type App = Awaited<ReturnType<typeof makeApp>>["app"];

/** A call by contract route id; path params are filled from `params`. */
function req(app: App, token: string | null, company: string | null,
  id: string, params: Record<string, string> = {}, body?: unknown) {
  const def = routeById(id);
  let path = def.path;
  for (const [k, v] of Object.entries(params)) {
    path = path.replace(`{${k}}`, v);
  }
  return call(app, token, company, def.method, path, body);
}

/** An owner (may read) and an HR user (may grant, revoke and attempt). */
async function company(name: string) {
  const ctx = await makeApp({ start: START });
  const owner = await signup(ctx.app, name);
  const ownerMfa = await enableMfa(ctx.app, ctx.clock, owner);
  const c = owner.companyId;
  const inv = await req(ctx.app, ownerMfa.token, c, "inviteUser", {},
    { email: `${name}-hr@example.com`, role: "hr" });
  const acc = await req(ctx.app, null, null, "acceptInvite", {},
    { setupToken: inv.body.setupToken, password: PASSWORD,
      displayName: "Support HR" });
  const hr = await enableMfa(ctx.app, ctx.clock,
    { token: acc.body.token, email: `${name}-hr@example.com` });
  const q = <T>(sql: string, args: unknown[] = []) =>
    ctx.deps.db.query<T>(sql, [c, ...args]);
  return { ...ctx, clock: ctx.clock as Clock, c, owner: ownerMfa.token,
    hr: hr.token, q };
}

type Co = Awaited<ReturnType<typeof company>>;

const window = (now: number, fromDays: number, toDays: number) => ({
  fromIso: new Date(now + fromDays * DAY).toISOString(),
  toIso: new Date(now + toDays * DAY).toISOString(),
});

async function grant(w: Co, scopes: SupportScope[], fromDays = -1,
  toDays = 6) {
  const now = w.clock.now.getTime();
  const r = await req(w.app, w.hr, w.c, "grantSupportSeat", {}, {
    scopes, ...window(now, fromDays, toDays), reason: "Export check",
    supportName: "Demo Support", supportEmail: "support.demo@example.com" });
  return r;
}

function attempt(w: Co, id: string, scope: SupportScope, routeId: string) {
  return req(w.app, w.hr, w.c, "attemptSupportOpen", { id },
    { scope, routeId });
}

describe("grant", () => {
  it("returns 201 with status scheduled before the start", async () => {
    const w = await company("grant-sched");
    const r = await grant(w, ["helpdesk-read"], 1, 8);
    expect(r.status).toBe(201);
    expect(r.body.status).toBe("scheduled");
    expect(r.body.scopes).toEqual(["helpdesk-read"]);
    expect(r.body.revokedAt).toBeNull();
  });

  it("refuses a repeated id, and the first seat is kept", async () => {
    const w = await company("grant-repeat");
    const fixed = w.deps.newId;
    w.deps.newId = () => "00000000-0000-4000-8000-00000000beef";
    try {
      const first = await grant(w, ["helpdesk-read"]);
      expect(first.status).toBe(201);
      const again = await grant(w, ["setup-read"]);
      expect(again.status).toBe(400);
      expect(again.body.error.code).toBe("VALIDATION_FAILED");
      const refused = await w.q<{ data: unknown }>(
        "SELECT data FROM audit_events WHERE company_id = $1 " +
        "AND action = 'security.support-seat-grant-refused'");
      expect(refused.map((x) => x.data)).toEqual([
        { errorCode: "VALIDATION_FAILED" }]);
      const list = await req(w.app, w.owner, w.c, "listSupportSeats");
      expect(list.body.seats).toHaveLength(1);
      expect(list.body.seats[0].scopes).toEqual(["helpdesk-read"]);
    } finally {
      w.deps.newId = fixed;
    }
  });

  it("refuses a pay scope at the schema, and stores nothing", async () => {
    const w = await company("grant-pay");
    const r = await req(w.app, w.hr, w.c, "grantSupportSeat", {}, {
      scopes: ["pay"], ...window(w.clock.now.getTime(), -1, 6),
      reason: "Pay check" });
    expect(r.status).toBe(400);
    const list = await req(w.app, w.owner, w.c, "listSupportSeats");
    expect(list.body.seats).toHaveLength(0);
  });
});

describe("attempts", () => {
  it("opens an in-scope read route while the seat is active", async () => {
    const w = await company("open-ok");
    const seat = await grant(w, ["helpdesk-read"]);
    const r = await attempt(w, seat.body.id, "helpdesk-read",
      "listHelpdeskTickets");
    expect(r.status).toBe(200);
    expect(r.body).toEqual({ allowed: true, reason: "OPENED" });
  });

  it("refuses a route outside the map with ROUTE_NOT_OPEN", async () => {
    const w = await company("open-map");
    const seat = await grant(w, ["helpdesk-read"]);
    const r = await attempt(w, seat.body.id, "helpdesk-read",
      "listEmployees");
    expect(r.body).toEqual({ allowed: false, reason: "ROUTE_NOT_OPEN" });
  });

  it("refuses a pay route with PAY_NEVER, even when mapped", async () => {
    const w = await company("open-pay");
    const seat = await grant(w, ["helpdesk-read"]);
    const map = SUPPORT_ROUTE_MAP as Record<string, SupportScope>;
    map["pay.run"] = "helpdesk-read";
    try {
      const r = await attempt(w, seat.body.id, "helpdesk-read", "pay.run");
      expect(r.body).toEqual({ allowed: false, reason: "PAY_NEVER" });
    } finally {
      delete map["pay.run"];
    }
  });

  it("refuses an unknown seat id with NO_SEAT, and logs it", async () => {
    const w = await company("open-none");
    const r = await attempt(w, "no-such-seat", "helpdesk-read",
      "listHelpdeskTickets");
    expect(r.status).toBe(200);
    expect(r.body).toEqual({ allowed: false, reason: "NO_SEAT" });
    const log = await req(w.app, w.owner, w.c, "listSupportAccessLog");
    expect(log.body.entries).toHaveLength(1);
  });

  it("refuses a route whose scope the seat lacks: SCOPE_NOT_GRANTED",
    async () => {
      const w = await company("open-scope");
      const seat = await grant(w, ["setup-read"]);
      const r = await attempt(w, seat.body.id, "helpdesk-read",
        "listHelpdeskTickets");
      expect(r.body).toEqual({ allowed: false,
        reason: "SCOPE_NOT_GRANTED" });
    });

  it("refuses an expired seat with EXPIRED", async () => {
    const w = await company("open-exp");
    const seat = await grant(w, ["helpdesk-read"], -2, -1);
    const r = await attempt(w, seat.body.id, "helpdesk-read",
      "listHelpdeskTickets");
    expect(r.body).toEqual({ allowed: false, reason: "EXPIRED" });
  });

  it("refuses a revoked seat with REVOKED, keeping the first revoke time",
    async () => {
      const w = await company("open-rev");
      const seat = await grant(w, ["helpdesk-read"]);
      const id = seat.body.id as string;
      const first = await req(w.app, w.hr, w.c, "revokeSupportSeat", { id });
      expect(first.status).toBe(200);
      const firstAt = first.body.revokedAt as number;
      w.clock.advance(60_000);
      const second = await req(w.app, w.hr, w.c, "revokeSupportSeat", { id });
      expect(second.body.revokedAt).toBe(firstAt);
      const rows = await w.q<{ revoked_at: string }>(
        "SELECT revoked_at FROM security_support_seats WHERE company_id = $1");
      expect(Number(rows[0]!.revoked_at)).toBe(firstAt);
      const r = await attempt(w, id, "helpdesk-read", "listHelpdeskTickets");
      expect(r.body).toEqual({ allowed: false, reason: "REVOKED" });
    });

  it("revoking a seat that does not exist is NOT_FOUND", async () => {
    const w = await company("rev-none");
    const r = await req(w.app, w.hr, w.c, "revokeSupportSeat",
      { id: "no-such-seat" });
    expect(r.status).toBe(404);
    expect(r.body.error.code).toBe("NOT_FOUND");
    const refused = await w.q<{ data: unknown }>(
      "SELECT data FROM audit_events WHERE company_id = $1 " +
      "AND action = 'security.support-seat-revoke-refused'");
    expect(refused.map((x) => x.data)).toEqual([
      { errorCode: "NOT_FOUND" }]);
  });
});

describe("access log and audit", () => {
  it("has one log row per attempt, opened or refused, in order",
    async () => {
      const w = await company("log-rows");
      const seat = await grant(w, ["helpdesk-read"]);
      const id = seat.body.id as string;
      await attempt(w, id, "helpdesk-read", "listHelpdeskTickets");
      await attempt(w, id, "helpdesk-read", "listEmployees");
      await attempt(w, id, "reports-read", "listHelpdeskTickets");
      const log = await req(w.app, w.owner, w.c, "listSupportAccessLog");
      expect(log.status).toBe(200);
      expect(log.body.entries.map((e: { outcome: string }) => e.outcome))
        .toEqual(["opened", "refused", "refused"]);
      expect(log.body.entries.map((e: { reason: string }) => e.reason))
        .toEqual(["OPENED", "ROUTE_NOT_OPEN", "SCOPE_NOT_GRANTED"]);
      expect(log.body.entries[0]).toEqual({ at: Number(
        w.clock.now.getTime()), seatId: id, scope: "helpdesk-read",
        route: "listHelpdeskTickets", outcome: "opened", reason: "OPENED" });
    });

  it("writes an audit row for each grant, revoke and attempt",
    async () => {
      const w = await company("audit-rows");
      const seat = await grant(w, ["helpdesk-read"]);
      const id = seat.body.id as string;
      await attempt(w, id, "helpdesk-read", "listHelpdeskTickets");
      await attempt(w, id, "helpdesk-read", "listEmployees");
      await req(w.app, w.hr, w.c, "revokeSupportSeat", { id });
      const rows = await w.q<{ action: string; entity_id: string }>(
        "SELECT action, entity_id FROM audit_events WHERE company_id = $1 " +
        "AND action LIKE 'support.%' ORDER BY seq");
      expect(rows.map((r) => r.action)).toEqual(["support.seat-granted",
        "support.access-opened", "support.access-refused",
        "support.seat-revoked"]);
      expect(rows.every((r) => r.entity_id === id)).toBe(true);
    });
});

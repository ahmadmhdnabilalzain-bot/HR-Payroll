import { routeById, type RouteDef } from "@payroll/contract";
import type { Context, Hono, MiddlewareHandler } from "hono";
import {
  authenticate,
  checkMfa,
  checkRole,
  checkSecondStep,
  resolveTenant,
  type Authed,
  type Tenant,
} from "../auth/guard";
import type { Db } from "../db/db";
import { UUID, withTenant, type TenantCtx } from "../db/tenant";
import type { AppDeps, HandlerDeps } from "../deps";
import { authenticateApiKey, type KeyAuth } from "../apikeys/auth";
import { checkSsoEnforced } from "../sso/settings";
import { contentDisposition, nameForType } from "../files/names";
import type { LetterPage } from "../pdf/renderer";
import { routeBodyLimit } from "./body-limit";
import { rateLimit } from "./rate-limit";
import { limitClassOf, requestLimitsOf } from "./request-limits";
import { clientAddressOf, clientIpOf } from "./client-ip";
import { ipRefusalFor } from "../security/ip-store";
import { keyHolderRefusal, seatIdOf, SUPPORT_SEAT_HEADER,
  supportRequestRefusal } from "../security/support-request";
import { ApiError, asError } from "./errors";
import { validate, type Validated } from "./validate";

export interface Env {
  Variables: {
    requestId: string;
    routeId: string | null;
    companyId: string | null;
    userId: string | null;
    /** The support seat this request is made under, if any. */
    supportSeatId: string | null;
    cleanups: Cleanup[];
  };
}

/** Undoes a side effect outside the database (a written blob). */
export type Cleanup = () => Promise<void>;

export type App = Hono<Env>;

export type { HandlerDeps };

/** Opens one tenant transaction (public routes only). */
export type Enter = <T>(ctx: TenantCtx, fn: (tx: Db) => Promise<T>) =>
  Promise<T>;

/**
 * Writes in a fresh transaction for the request's company and user,
 * after the request's own transaction has rolled back (see
 * ReqCtx.afterRollback).
 */
export type AfterRollback = (fn: (tx: Db) => Promise<unknown>) => void;

export interface ReqCtx<B = any, Q = any, P = any, H = any> {
  deps: HandlerDeps;
  requestId: string;
  /**
   * The caller's address (see client-ip.ts), for throttling and
   * security events. Never an identity: it can be shared or spoofed.
   */
  clientIp: string;
  /**
   * The caller's address as the sign-in network list reads it (see
   * client-ip.ts), or null when it cannot be read. A list that is on
   * refuses null.
   */
  address: string | null;
  user: Authed["user"] | null;
  session: Authed["session"] | null;
  tenant: Tenant | null;
  /**
   * The support seat this request is made under (X-Support-Seat), or
   * null. A seat request never holds the pay grant (see principalFor).
   */
  supportSeatId: string | null;
  /**
   * The request's one transaction: tenant routes run as payroll_app
   * with app.company_id = X-Company-Id and app.user_id = caller; user
   * routes with no company. Public routes have none (use `enter`).
   */
  tx: Db;
  enter: Enter;
  params: P;
  query: Q;
  body: B;
  headers: H;
  /** The request text, for `rawBody` routes (signed webhooks). */
  rawBody?: string | undefined;
  /** Any request header by lower-case name (signature, Basic auth). */
  rawHeader?: (name: string) => string | undefined;
  /**
   * Registers an undo for a side effect outside the transaction (a
   * blob written); it runs only if the request fails (rollback).
   */
  onFailure: (undo: Cleanup) => void;
  /**
   * Writes a record that a refused request must still leave, such as a
   * refusal's audit line. Registered now, it runs only if the request
   * fails, after the rollback, in its own transaction for this request's
   * company and user (the same row-level scope as the request). A
   * failure there is logged, not raised, so the refusal still answers.
   * Use it for a record of the refusal only, never for a write that a
   * success depends on, and never to reach a wider scope. Tenant routes
   * only; public and user-only routes have no company scope.
   */
  afterRollback: AfterRollback;
}

/** Overrides the route's declared success status (e.g. a 200 replay). */
export class Reply {
  constructor(readonly status: 200 | 201, readonly body: unknown) {}
}

/** A text body with its own headers (the ICS feed). */
export class TextReply {
  constructor(readonly text: string,
    readonly headers: Record<string, string>) {}
}

/** A `text/plain` attachment (the SIF download). */
export class FileReply {
  constructor(readonly text: string, readonly fileName: string) {}
}

/**
 * Raw bytes (a receipt or file download): always an attachment, never
 * sniffed by the browser, never cached, sandboxed if opened. The name
 * is only ever written through `contentDisposition`.
 */
export class BinaryReply {
  constructor(readonly bytes: Uint8Array, readonly contentType: string,
    readonly fileName: string) {}
}

/** A CSV report (csv-optional routes with `format=csv`). */
export class CsvReply {
  constructor(readonly text: string, readonly fileName: string) {}
}

/**
 * Render a letter outside the database transaction: the handler's
 * transaction commits, `deps.pdf` renders `page` with no connection
 * held, then `afterRender` runs in a second transaction (membership and role
 * checked again) with the bytes.
 */
export class RenderThen {
  constructor(readonly page: LetterPage,
    readonly afterRender: (ctx: ReqCtx, bytes: Uint8Array) =>
      Promise<unknown>) {}
}

/**
 * Commit the transaction, then answer with this error (e.g. a failed
 * password check whose failure counter must stick).
 */
export class Refuse {
  constructor(readonly error: ApiError) {}
}

export type Handler = (ctx: ReqCtx) => Promise<unknown>;

/**
 * Runs on a public `rawBody` route before the body is read: it checks
 * the caller's credential from the headers, so a stranger cannot make
 * the server buffer a large body. It throws to refuse.
 */
export type BeforeBody = (c: { deps: HandlerDeps;
  rawHeader: (name: string) => string | undefined }) => void;

const NO_TX: Db = new Proxy({} as Db, {
  get() {
    throw new Error("public routes have no transaction; use ctx.enter");
  },
});

const NO_ENTER: Enter = () => {
  throw new Error("only public routes open transactions");
};

const NO_AFTER_ROLLBACK: AfterRollback = () => {
  throw new Error("afterRollback needs a tenant route");
};

function respond(c: Context<Env>, def: RouteDef, out: unknown) {
  if (out instanceof Refuse) throw out.error;
  if (out instanceof BinaryReply) return binary(c, out);
  if (out instanceof TextReply) {
    for (const [k, v] of Object.entries(out.headers)) c.header(k, v);
    return c.body(out.text, 200);
  }
  if (out instanceof CsvReply) return csv(c, out);
  if (out instanceof FileReply) {
    downloadHeaders(c);
    c.header("Content-Disposition",
      `attachment; filename="${out.fileName}"`);
    return c.text(out.text, 200);
  }
  const status = out instanceof Reply ? out.status : def.status;
  const body = out instanceof Reply ? out.body : out;
  if (status === 204) return c.body(null, 204);
  if (def.contentType === "text/plain") return c.text(String(body), status);
  return c.json(body as object, status);
}

/** Defence in depth for every download (never rendered, never framed). */
function downloadHeaders(c: Context<Env>) {
  c.header("X-Content-Type-Options", "nosniff");
  c.header("Content-Security-Policy", "sandbox; default-src 'none'");
  c.header("Cross-Origin-Resource-Policy", "same-origin");
}

function csv(c: Context<Env>, out: CsvReply) {
  downloadHeaders(c);
  c.header("Content-Type", "text/csv; charset=utf-8");
  c.header("Content-Disposition", `attachment; filename="${out.fileName}"`);
  c.header("Cache-Control", "no-store");
  return c.body(out.text, 200);
}

function binary(c: Context<Env>, out: BinaryReply) {
  downloadHeaders(c);
  c.header("Content-Type", out.contentType);
  c.header("Content-Disposition", contentDisposition(
    nameForType(out.fileName, out.contentType)));
  c.header("Cache-Control", "no-store");
  return c.body(out.bytes as Uint8Array<ArrayBuffer>, 200);
}

function credentialFirst(def: RouteDef, deps: AppDeps,
  beforeBody: BeforeBody): MiddlewareHandler<Env> {
  const { db: _db, ...handlerDeps } = deps;
  return async (c, next) => {
    if (c.req.method === def.method) {
      c.set("routeId", def.id);
      beforeBody({ deps: handlerDeps,
        rawHeader: (name) => c.req.header(name) });
    }
    await next();
  };
}

/**
 * Registers a handler for a contract route id. Authentication, then
 * (in the request's one transaction) membership, role, MFA,
 * validation and the handler, in that order.
 */
/**
 * Runs for a tenant route after the caller's role and MFA were checked
 * and before the handler, in a short transaction of its own that
 * commits. It returns an error to answer with (the count it wrote
 * stays), or null to go on.
 */
export type Gate = (tx: Db, deps: HandlerDeps,
  who: { companyId: string; userId: string }) => Promise<ApiError | null>;

export function register(app: App, deps: AppDeps, routeId: string,
  handler: Handler, beforeBody?: BeforeBody, gate?: Gate): void {
  const def = routeById(routeId);
  const path = def.path.replace(/\{([a-zA-Z]+)\}/g, ":$1");
  // Before the body limit: that middleware reads a body that has no
  // Content-Length (up to the limit) before any handler runs.
  if (beforeBody !== undefined) app.use(path, credentialFirst(def, deps,
    beforeBody));
  if (def.bodyLimit !== undefined) app.use(path, routeBodyLimit(def));
  app.on(def.method, path, async (c) => {
    c.set("routeId", def.id);
    c.set("cleanups", []);
    try {
      return respond(c, def, await run(c, def, deps, handler, gate));
    } catch (e) {
      await runCleanups(c, deps);
      throw asError(e);
    }
  });
}

/** The request failed: undo its outside side effects, best effort. */
async function runCleanups(c: Context<Env>, deps: AppDeps) {
  for (const undo of c.get("cleanups") ?? []) {
    try {
      await undo();
    } catch {
      deps.log({ requestId: c.get("requestId"), event: "cleanup.failed" });
    }
  }
}

/**
 * The handler's context. `scope` is the tenant scope of a tenant route
 * (its company and user); public and user-only routes pass none.
 */
function base(c: Context<Env>, deps: AppDeps, v: Validated,
  scope: TenantCtx | null = null) {
  const { db, ...handlerDeps } = deps;
  const onFailure = (undo: Cleanup) => c.get("cleanups").push(undo);
  const afterRollback = scope === null ? NO_AFTER_ROLLBACK
    : rollbackWriter(db, onFailure, scope);
  return { deps: handlerDeps, requestId: c.get("requestId"), onFailure,
    afterRollback,
    clientIp: clientIpOf(c, deps.trustProxyHops ?? 0),
    address: clientAddressOf(c, deps.trustProxyHops ?? 0),
    supportSeatId: c.get("supportSeatId") ?? null,
    ...v, rawHeader: (name: string) => c.req.header(name) };
}

/**
 * The afterRollback of a tenant route: a cleanup that writes in one
 * transaction for `scope`. It rides on the cleanup list, so it runs
 * after the rollback and is skipped when the request succeeds.
 */
function rollbackWriter(db: Db, onFailure: (undo: Cleanup) => void,
  scope: TenantCtx): AfterRollback {
  return (fn) => onFailure(async () => {
    await withTenant(db, scope, fn);
  });
}

async function run(c: Context<Env>, def: RouteDef, deps: AppDeps,
  handler: Handler, gate?: Gate): Promise<unknown> {
  const authz = c.req.header("authorization") ?? "";
  if (authz.startsWith("Bearer hrk_")) {
    return runWithKey(c, def, deps, handler, authz.slice(7));
  }
  if (def.auth === "public") {
    // Read once: Hono caches it, so the JSON parse below reuses it.
    const rawBody = def.rawBody ? await c.req.text() : undefined;
    const v = await validate(c, def);
    const enter: Enter = (t, fn) => withTenant(deps.db, t, fn);
    return handler({ ...base(c, deps, v), user: null, session: null,
      tenant: null, tx: NO_TX, enter, rawBody });
  }
  const auth = await authenticate(deps, c.req.header("authorization"));
  c.set("userId", auth.user.id);
  checkSecondStep(def, auth);
  if (def.auth === "user") {
    await readBodyFirst(c, def);
    return withTenant(deps.db, { companyId: null, userId: auth.user.id },
      async (tx) => handler({ ...base(c, deps, await validate(c, def)),
        ...auth, tenant: null, tx, enter: NO_ENTER }));
  }
  return inTenant(c, def, deps, auth, handler, gate);
}

/**
 * Reads the whole body before a connection is taken: a slow or stalled
 * body must never hold a transaction open (Hono caches it for
 * validate()).
 */
async function readBodyFirst(c: Context<Env>, def: RouteDef)
  : Promise<void> {
  if (def.body !== undefined) await c.req.arrayBuffer().catch(() => null);
}

async function inTenant(c: Context<Env>, def: RouteDef, deps: AppDeps,
  auth: Authed, handler: Handler, gate?: Gate): Promise<unknown> {
  const companyId = resolveCompanyHeader(c.req.header("x-company-id"));
  await readBodyFirst(c, def);
  // The default request limit, then the route's own gate if it has
  // one. Membership and role are checked first, so a stranger's
  // company id never has a count written under it. Its own short
  // transaction commits whatever the request does next.
  const seatId = seatIdOf(c.req.header(SUPPORT_SEAT_HEADER));
  const refusal = await withTenant(deps.db, { companyId,
    userId: auth.user.id }, async (tx) => {
    const tenant = await resolveTenant(tx, auth, companyId);
    checkRole(def, tenant);
    checkMfa(def, auth, deps.now(), deps.mfaRecentMinutes);
    const { db: _db, ...handlerDeps } = deps;
    const who = { companyId, userId: auth.user.id };
    // The request limit comes first, and it counts every request: a caller
    // over it is refused here, before the seat gate or the network list
    // can write an audit or access-log row (support finding 2).
    const cls = limitClassOf(def, c.req.query("format") === "csv");
    const over = await rateLimit(tx, handlerDeps, companyId, auth.user.id,
      requestLimitsOf(handlerDeps)[cls]);
    if (over !== null) return over;
    // A request under a support seat, or made by a seat holder, is gated
    // here, before the handler. Its refusal is returned, so the refusal
    // row commits with it.
    const seatRefusal = await supportRequestRefusal(tx, handlerDeps, {
      companyId, userId: auth.user.id, email: auth.user.email,
      seatId, routeId: def.id }, deps.now());
    if (seatRefusal !== null) return seatRefusal;
    // Sign-in network list (off by default): one read, then a refusal.
    const notOnList = await ipRefusalFor(tx, handlerDeps, who,
      clientAddressOf(c, deps.trustProxyHops ?? 0));
    if (notOnList !== null) return notOnList;
    if (gate === undefined) return null;
    return gate(tx, handlerDeps, who);
  });
  if (refusal !== null) throw refusal;
  c.set("supportSeatId", seatId);
  let v: Validated | null = null;
  const step = (fn: (ctx: ReqCtx) => Promise<unknown>) =>
    withTenant(deps.db, { companyId, userId: auth.user.id }, async (tx) => {
      const tenant = await resolveTenant(tx, auth, companyId);
      c.set("companyId", tenant.companyId);
      checkRole(def, tenant);
      checkMfa(def, auth, deps.now(), deps.mfaRecentMinutes);
      await checkSsoEnforced(tx, companyId, tenant.role, auth.session);
      v ??= await validate(c, def);
      return fn({ ...base(c, deps, v, { companyId: tenant.companyId,
        userId: auth.user.id }), ...auth, tenant, tx, enter: NO_ENTER });
    });
  const out = await step(handler);
  if (!(out instanceof RenderThen)) return out;
  const bytes = await deps.pdf.render(out.page);
  return step((ctx) => out.afterRender(ctx, bytes));
}

function rateHeaders(c: Context<Env>, k: KeyAuth, now: Date): void {
  const reset = Math.max(0, Math.ceil((k.rate.resetAt.getTime() -
    now.getTime()) / 1000));
  c.header("RateLimit-Limit", String(k.rate.limit));
  c.header("RateLimit-Remaining", String(k.rate.remaining));
  c.header("RateLimit-Reset", String(reset));
  if (!k.rate.allowed) {
    c.header("Retry-After", String(reset));
    throw new ApiError("RATE_LIMITED");
  }
}

/**
 * API key callers (Task 9): default-deny route check, key, scope and
 * rate first (committed on their own), then the handler as the key's
 * service user with role hr. No SSO enforcement, never MFA.
 */
async function runWithKey(c: Context<Env>, def: RouteDef, deps: AppDeps,
  handler: Handler, bearer: string): Promise<unknown> {
  const { db: _db, ...hd } = deps;
  const k = await authenticateApiKey((t, fn) => withTenant(deps.db, t, fn),
    hd, def, bearer, c.req.header("x-company-id"));
  rateHeaders(c, k, deps.now());
  c.set("userId", k.user.id);
  c.set("companyId", k.companyId);
  await readBodyFirst(c, def);
  // The sign-in network list applies to keys too. Its own transaction
  // commits the refusal's audit row before the error is thrown.
  const notOnList = await withTenant(deps.db,
    { companyId: k.companyId, userId: k.user.id }, (tx) =>
      ipRefusalFor(tx, hd, { companyId: k.companyId, userId: k.user.id },
        clientAddressOf(c, deps.trustProxyHops ?? 0)));
  if (notOnList !== null) throw notOnList;
  // A key made by a seat holder is refused (support finding 1): its
  // service user acts with role hr, outside any seat.
  const holderRefusal = await withTenant(deps.db,
    { companyId: k.companyId, userId: k.user.id }, (tx) =>
      keyHolderRefusal(tx, hd, k.companyId, k.user.id, k.createdBy, def.id,
        deps.now()));
  if (holderRefusal !== null) throw holderRefusal;
  return withTenant(deps.db, { companyId: k.companyId, userId: k.user.id },
    async (tx) => {
      const tenant: Tenant = { companyId: k.companyId, role: "hr",
        employeeId: null, apiScopes: k.scopes };
      checkRole(def, tenant);
      const v = await validate(c, def);
      return handler({ ...base(c, deps, v, { companyId: k.companyId,
        userId: k.user.id }), user: k.user, session: k.session, tenant,
        tx, enter: NO_ENTER });
    });
}

function resolveCompanyHeader(header: string | undefined): string {
  if (header === undefined || header === "") {
    throw new ApiError("COMPANY_HEADER_REQUIRED");
  }
  if (!UUID.test(header)) {
    throw new ApiError("VALIDATION_FAILED", undefined,
      { fields: ["headers.x-company-id"] });
  }
  return header.toLowerCase();
}

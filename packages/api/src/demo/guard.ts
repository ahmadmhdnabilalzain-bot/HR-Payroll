import { ROUTES, type RouteDef } from "@payroll/contract";
import type { MiddlewareHandler } from "hono";
import { authenticate } from "../auth/guard";
import type { AppDeps } from "../deps";
import type { Env } from "../http/context";
import { ApiError } from "../http/errors";

/**
 * Routes refused for everyone in demo mode: sign-up (one demo tenant
 * only), MFA, passwords and users, keys, webhooks, SSO, channel
 * settings, and voiding a pay run. Everything else works and is put
 * back by the nightly `demo:reset`.
 */
export const DEMO_BLOCKED: readonly string[] = [
  "signup", "enrolMfa", "confirmMfa", "acceptInvite", "inviteUser",
  "changeUserRole", "linkUserEmployee",
  "createApiKey", "updateApiKey", "rotateApiKey", "revokeApiKey",
  "createWebhookEndpoint", "updateWebhookEndpoint",
  "rotateWebhookSecret", "testWebhookEndpoint", "redeliverWebhook",
  "putSsoSettings", "addSsoDomain", "verifySsoDomain", "ssoStart",
  "ssoLinkStart", "unlinkSsoIdentity",
  "putChannelSettings", "putInboundSettings", "rotateInboundAddress",
  "voidPayRun",
];

/** Read-only demo logins: every write is refused, sign in and out work. */
export const DEMO_READ_ONLY_EMAILS: readonly string[] =
  ["viewer@demo-company.test"];
const VIEWER_WRITES: readonly string[] = ["login", "logout"];

interface Matcher { def: RouteDef; re: RegExp }

const MATCHERS: Matcher[] = ROUTES.map((def) => ({ def,
  re: new RegExp("^" + def.path.replace(/\{[^}]+\}/g, "[^/]+") + "$") }));

/** The contract route for a request, or null (404 later). */
export function routeFor(method: string, path: string): RouteDef | null {
  return MATCHERS.find((m) => m.def.method === method &&
    m.re.test(path))?.def ?? null;
}

async function isReadOnly(deps: AppDeps, header: string | undefined)
  : Promise<boolean> {
  if (header === undefined) return false;
  try {
    const a = await authenticate(deps, header);
    return DEMO_READ_ONLY_EMAILS.includes(a.user.email);
  } catch {
    return false;
  }
}

/** Demo mode only: refuse the blocked routes and viewer writes (403). */
export function demoGuard(deps: AppDeps): MiddlewareHandler<Env> {
  return async (c, next) => {
    const def = routeFor(c.req.method, c.req.path);
    if (def === null) return next();
    if (DEMO_BLOCKED.includes(def.id)) {
      throw new ApiError("FORBIDDEN", "Not available in the demo");
    }
    if (def.method !== "GET" && !VIEWER_WRITES.includes(def.id) &&
      await isReadOnly(deps, c.req.header("authorization"))) {
      throw new ApiError("FORBIDDEN", "The viewer login is read-only");
    }
    return next();
  };
}

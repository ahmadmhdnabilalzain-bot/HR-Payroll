import type { InboundEmail } from "../channels/ports";
import {
  consumeRate,
  countSurvivesFailure,
  rateExceeded,
  type CountedUse,
} from "../channels/rate";
import { markSeen } from "../channels/seen";
import type { Db } from "../db/db";
import type { HandlerDeps } from "../deps";
import type { ReqCtx } from "../http/context";
import { ApiError } from "../http/errors";
import { senderAuthDecision } from "./auth-decision";
import { keepItem, rejectItem, type OnFailure } from "./items";
import { inboundBody, mailboxMatches, parseMailboxHash } from "./mailbox";
import { domainOf, matchSender } from "./sender";

/** Inbound emails per company per Dubai day (product default). */
const DAILY_LIMIT = 200;

function parseBody(ctx: ReqCtx): InboundEmail {
  let json: unknown;
  try {
    json = JSON.parse(ctx.rawBody ?? "");
  } catch {
    throw new ApiError("INBOUND_PAYLOAD_INVALID");
  }
  return ctx.deps.channels.inboundEmail.parse(json);
}

async function activeEmployees(tx: Db, companyId: string, today: string) {
  return tx.query<{ id: string; email: string | null }>(
    `SELECT id, email FROM employees WHERE company_id = $1
       AND (last_working_date IS NULL OR last_working_date >= $2)`,
    [companyId, today]);
}

/** Steps 1 to 6 of the intake, inside the company's transaction. */
async function intakeTx(tx: Db, deps: HandlerDeps, companyId: string,
  e: InboundEmail, onFailure: OnFailure,
  note: (u: CountedUse) => void): Promise<void> {
  const now = deps.now();
  const c = { tx, deps, companyId };
  // Dubai midnight: the window is shifted by +04:00.
  const day = new Date(now.getTime() + 4 * 3600_000);
  if (await rateExceeded(tx, companyId, "inbound", "all", DAILY_LIMIT,
    86400, day)) {
    // Review M6: past the limit, one RATE_LIMITED item per day shows
    // it was hit; later messages write nothing at all.
    const first = await consumeRate(tx, companyId, "inbound-over", "all",
      1, 86400, day);
    note({ scope: "inbound-over", key: "all", limit: 1, windowSec: 86400,
      at: day });
    if (first.allowed && await markSeen(tx, companyId, "email",
      e.messageId, now)) await rejectItem(c, e, "RATE_LIMITED");
    return;
  }
  if (!(await markSeen(tx, companyId, "email", e.messageId, now))) return;
  if (!(await inboundBody(tx, companyId)).body.enabled) {
    return rejectItem(c, e, "DISABLED");
  }
  await consumeRate(tx, companyId, "inbound", "all", DAILY_LIMIT, 86400,
    day);
  note({ scope: "inbound", key: "all", limit: DAILY_LIMIT,
    windowSec: 86400, at: day });
  const verdict = senderAuthDecision(e.auth, domainOf(e.from));
  if (verdict === "reject") return rejectItem(c, e, "SENDER_AUTH_FAILED");
  const settings = (await inboundBody(tx, companyId)).body;
  const who = matchSender(e.from, await activeEmployees(tx, companyId,
    now.toISOString().slice(0, 10)), settings.allowlist);
  if (!who.allowed) return rejectItem(c, e, "SENDER_NOT_ALLOWED");
  await keepItem(c, e, who.employeeId, verdict === "flag", onFailure);
}

/**
 * The provider's Basic credential, checked from the headers alone, so
 * it can run before the body (up to 36 MB) is read: 503 when not set
 * up, 401 when wrong.
 */
export function checkHookCredential(deps: HandlerDeps,
  header: (name: string) => string | undefined): void {
  const adapter = deps.channels.inboundEmail;
  if (!adapter.configured) throw new ApiError("HOOK_NOT_CONFIGURED");
  if (!adapter.authenticate(header("authorization"))) {
    throw new ApiError("HOOK_SIGNATURE_INVALID");
  }
}

/**
 * POST /v1/hooks/email/{provider}. Status codes follow the provider's
 * retry rule (non-200 is retried, 403 stops): 503 not set up, 401 bad
 * credentials, 403 bad payload or unknown mailbox (nothing stored).
 * Every path that reaches the company answers 200; no reply email is
 * ever sent.
 */
export async function intakeEmail(ctx: ReqCtx): Promise<{ ok: true }> {
  checkHookCredential(ctx.deps, (name) => ctx.rawHeader?.(name));
  const e = parseBody(ctx);
  const box = parseMailboxHash(e.mailboxHash);
  if (box === null) throw new ApiError("INBOUND_REFUSED");
  // A failure after the count (say a blob that cannot be stored) rolls
  // the transaction back; the counts are then written again on their
  // own, so failing messages still use up the day's allowance.
  await countSurvivesFailure(ctx.enter, { companyId: box.companyId,
    userId: null }, async (tx, note) => {
    if (!(await mailboxMatches(tx, box.companyId, box.secret))) {
      throw new ApiError("INBOUND_REFUSED");
    }
    await intakeTx(tx, ctx.deps, box.companyId, e, ctx.onFailure, note);
  });
  return { ok: true };
}

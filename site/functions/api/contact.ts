/**
 * Cloudflare Pages Function: POST /api/contact
 *
 * Validates the "Book a demo" form, then hands the message to the
 * contact-sender Worker through the CONTACT_SENDER service binding. The
 * receiving address lives on that Worker, never here.
 *
 * The page's script posts JSON and reads a JSON answer. With scripts off
 * the browser posts the form itself: the same checks run, and every
 * answer is a redirect to a result page in the form's language (a
 * cross-site post alone gets one plain line of text).
 */
import { normalise, validate } from "../../src/lib/contact";
import { log, requestIdOf } from "../../src/lib/log";
import { forwardToSender } from "../_shared/forward";
import { json } from "../_shared/json";
import { pageLanguage } from "../_shared/page-language";
import { isFormPost, readBody } from "../_shared/read-body";
import { fromThisSite } from "../_shared/same-site";
import type { Env } from "../_shared/types";

interface Context {
  request: Request;
  env: Env;
}

/** What happened, as a status with a JSON body and as a result page. */
interface Outcome {
  status: number;
  body: Record<string, unknown>;
  page: "sent" | "check-form" | "not-sent" | "maybe-sent";
}

const SENDER_STATUS = {
  "rate-limited": 429,
  "not-configured": 503,
  "send-failed": 502,
  "send-timeout": 504,
} as const;

const SENT: Outcome = { status: 200, body: { ok: true }, page: "sent" };
const failed = (status: number, error: string): Outcome => ({
  status,
  body: { ok: false, error },
  // A timeout is not "not sent": the mail may have gone.
  page: error === "send-timeout" ? "maybe-sent" : "not-sent",
});

export async function onRequestPost({ request, env }: Context): Promise<Response> {
  const requestId = requestIdOf(request);
  const form = isFormPost(request);
  // Another website must not be able to post in a visitor's name. This is
  // the one form-path refusal that is not a redirect: sending another
  // site's visitor to our pages would be wrong, so it gets one plain line.
  if (!fromThisSite(request, form)) {
    log("warn", "contact.cross-site", requestId);
    if (!form) return json(403, { ok: false, error: "cross-site" });
    return new Response("This form can only be sent from the MubinFlow website.\n", {
      status: 403,
      headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "no-store" },
    });
  }
  const outcome = await handle(request, env, requestId);
  if (!form) return json(outcome.status, outcome.body);
  // A form post gets a page, never raw JSON. 303: the browser follows with GET.
  const prefix = pageLanguage(request) === "ar" ? "/ar" : "";
  const to = new URL(`${prefix}/${outcome.page}/`, request.url);
  return new Response(null, { status: 303, headers: { location: to.href, "cache-control": "no-store" } });
}

async function handle(request: Request, env: Env, requestId: string): Promise<Outcome> {
  const body = await readBody(request);
  if (!body.ok) return failed(body.status, body.error);
  // Honeypot: real visitors never fill this field.
  if (isFilled(body.raw.website)) return SENT;
  const input = normalise(body.raw);
  const errors = validate(input);
  if (Object.keys(errors).length > 0) {
    return { status: 422, body: { ok: false, errors }, page: "check-form" };
  }
  if (env.CONTACT_SENDER === undefined) {
    log("error", "contact.sender-unbound", requestId);
    return failed(503, "not-configured");
  }
  const outcome = await forwardToSender(
    env.CONTACT_SENDER,
    { ...input, lang: pageLanguage(request) },
    request.headers.get("cf-connecting-ip"),
    requestId,
  );
  if (outcome.ok) return SENT;
  return failed(SENDER_STATUS[outcome.error], outcome.error);
}

/** Every method other than POST. */
export function onRequest(context: Context): Promise<Response> | Response {
  if (context.request.method === "POST") return onRequestPost(context);
  const body = { ok: false, error: "method-not-allowed" };
  return json(405, body, { allow: "POST" });
}

function isFilled(value: unknown): boolean {
  return typeof value === "string" && value !== "";
}

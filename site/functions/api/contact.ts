/**
 * Cloudflare Pages Function: POST /api/contact
 *
 * Validates the "Book a demo" form, then hands the message to the
 * contact-sender Worker through the CONTACT_SENDER service binding. The
 * receiving address lives on that Worker, never here.
 */
import { normalise, validate } from "../../src/lib/contact";
import { forwardToSender } from "../_shared/forward";
import { json } from "../_shared/json";
import { pageLanguage } from "../_shared/page-language";
import { readBody } from "../_shared/read-body";
import { fromThisSite } from "../_shared/same-site";
import type { Env } from "../_shared/types";

interface Context {
  request: Request;
  env: Env;
}

const SENDER_STATUS = {
  "rate-limited": 429,
  "not-configured": 503,
  "send-failed": 502,
} as const;

export async function onRequestPost({
  request,
  env,
}: Context): Promise<Response> {
  // Another website must not be able to post in a visitor's name.
  if (!fromThisSite(request)) return json(403, { ok: false, error: "cross-site" });
  const body = await readBody(request);
  if (!body.ok) return json(body.status, { ok: false, error: body.error });
  // Honeypot: real visitors never fill this field.
  if (isFilled(body.raw.website)) return json(200, { ok: true });
  const input = normalise(body.raw);
  const errors = validate(input);
  if (Object.keys(errors).length > 0) return json(422, { ok: false, errors });
  if (env.CONTACT_SENDER === undefined) {
    return json(503, { ok: false, error: "not-configured" });
  }
  const lang = pageLanguage(request);
  const ip = request.headers.get("cf-connecting-ip");
  const outcome = await forwardToSender(
    env.CONTACT_SENDER,
    { ...input, lang },
    ip,
  );
  if (outcome.ok) return json(200, { ok: true });
  const status = SENDER_STATUS[outcome.error];
  return json(status, { ok: false, error: outcome.error });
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

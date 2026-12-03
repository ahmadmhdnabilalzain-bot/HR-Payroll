/**
 * Cloudflare Pages Function: POST /api/contact
 *
 * Validates the contact form and hands the message to `deliver`.
 *
 * SERVER-SIDE STEP STILL TO DO (by whoever deploys):
 *   1. Choose a mail provider and write its call inside `deliver` below.
 *   2. In the Pages project settings add the environment variables
 *      CONTACT_TO (the receiving address) and the provider's secret.
 * The receiving address must never be written in this repository or in
 * any file served to browsers. Until CONTACT_TO is set this function
 * answers 503 and the page says the form is not connected.
 */
import { normalise, validate, type ContactInput } from "../../src/lib/contact";

interface Env {
  CONTACT_TO?: string;
}

interface Context {
  request: Request;
  env: Env;
}

const json = (status: number, body: Record<string, unknown>): Response =>
  new Response(JSON.stringify(body), {
    status,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "cache-control": "no-store",
    },
  });

/** TODO(deploy): send `input` to `to` through the chosen mail provider. */
async function deliver(to: string, input: ContactInput): Promise<boolean> {
  void to;
  void input;
  return Promise.resolve(false);
}

async function read(request: Request): Promise<Record<string, unknown>> {
  const type = request.headers.get("content-type") ?? "";
  if (type.includes("application/json")) {
    const body: unknown = await request.json();
    return typeof body === "object" && body !== null
      ? (body as Record<string, unknown>)
      : {};
  }
  return Object.fromEntries((await request.formData()).entries());
}

export async function onRequestPost({ request, env }: Context): Promise<Response> {
  let raw: Record<string, unknown>;
  try {
    raw = await read(request);
  } catch {
    return json(400, { ok: false, error: "bad-request" });
  }
  // Honeypot: real visitors never fill this field.
  if (typeof raw.website === "string" && raw.website !== "") {
    return json(200, { ok: true });
  }
  const input = normalise(raw);
  const errors = validate(input);
  if (Object.keys(errors).length > 0) {
    return json(422, { ok: false, errors });
  }
  const to = env.CONTACT_TO;
  if (to === undefined || to === "") {
    return json(503, { ok: false, error: "not-configured" });
  }
  const sent = await deliver(to, input);
  return sent
    ? json(200, { ok: true })
    : json(503, { ok: false, error: "not-configured" });
}

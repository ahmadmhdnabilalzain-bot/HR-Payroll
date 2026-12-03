import { validate } from "../../../src/lib/contact";
import { fail, ok } from "./result";
import type { Env, Result } from "./types";

/**
 * The receiving inbox from the CONTACT_TO secret. Missing or malformed means
 * the Worker is not configured; the value itself is never returned to callers.
 */
export function recipientFrom(env: Env): Result<string> {
  const to = env.CONTACT_TO?.trim() ?? "";
  if (to === "") return fail("not-configured");
  // Reuse the page's address rule; the other fields only satisfy the shape.
  const errors = validate({
    name: "-",
    email: to,
    message: "-",
    subject: "demo",
    consent: true,
  });
  if (errors.email !== undefined) return fail("not-configured");
  return ok(to);
}

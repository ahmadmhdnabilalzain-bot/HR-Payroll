import { normalise, validate } from "../../../src/lib/contact";
import { fail, ok } from "./result";
import type { PageLanguage, Result, SenderPayload } from "./types";

const LANGUAGES: readonly PageLanguage[] = ["en", "ar", "unknown"];

/** Checks the forwarded message again: the Function is not trusted. */
export function parsePayload(raw: unknown): Result<SenderPayload> {
  if (typeof raw !== "object" || raw === null) {
    return fail("invalid-message");
  }
  const record = raw as Record<string, unknown>;
  const input = normalise(record);
  // validate() also refuses a message without consent or with a subject
  // that is not one of the two the form offers.
  if (Object.keys(validate(input)).length > 0 || input.subject === "") {
    return fail("invalid-message");
  }
  const lang = languageOf(record.lang);
  if (lang === undefined) return fail("invalid-message");
  const { name, email, message, subject } = input;
  return ok({ name, email, message, subject, lang });
}

function languageOf(value: unknown): PageLanguage | undefined {
  if (value === undefined) return "unknown";
  return LANGUAGES.find((language) => language === value);
}

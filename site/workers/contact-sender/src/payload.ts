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
  if (Object.keys(validate(input)).length > 0) {
    return fail("invalid-message");
  }
  const lang = languageOf(record.lang);
  if (lang === undefined) return fail("invalid-message");
  return ok({ ...input, lang });
}

function languageOf(value: unknown): PageLanguage | undefined {
  if (value === undefined) return "unknown";
  return LANGUAGES.find((language) => language === value);
}

import { describe, expect, it } from "vitest";
import { parsePayload } from "../../../workers/contact-sender/src/payload";

const base = {
  name: "Sara",
  email: "sara@example.ae",
  message: "Hi",
  subject: "demo",
  consent: true,
};

describe("parsePayload", () => {
  it("accepts a valid message with each page language", () => {
    for (const lang of ["en", "ar", "unknown"]) {
      expect(parsePayload({ ...base, lang })).toMatchObject({
        ok: true,
        value: { lang },
      });
    }
  });

  it("treats a missing language as unknown", () => {
    expect(parsePayload(base)).toMatchObject({
      ok: true,
      value: { lang: "unknown" },
    });
  });

  it("rejects a language it does not know", () => {
    expect(parsePayload({ ...base, lang: "de" })).toEqual({
      ok: false,
      error: "invalid-message",
    });
  });

  it("rejects a message without consent or with an unknown subject", () => {
    expect(parsePayload({ ...base, consent: false }).ok).toBe(false);
    expect(parsePayload({ ...base, consent: undefined }).ok).toBe(false);
    expect(parsePayload({ ...base, subject: "sales" }).ok).toBe(false);
    const privacy = parsePayload({ ...base, subject: "privacy" });
    expect(privacy.ok && privacy.value.subject).toBe("privacy");
  });
  it("does not carry the consent flag or anything else into the e-mail payload", () => {
    const parsed = parsePayload({ ...base, lang: "en", extra: "x" });
    expect(parsed.ok && Object.keys(parsed.value).sort()).toEqual(
      ["email", "lang", "message", "name", "subject"],
    );
  });
  it("rejects an address with control characters or direction marks", () => {
    for (const email of ["sa\u0000ra@example.ae", "sara@exam\u202Eple.ae", "sara\u200E@example.ae", "sara@example\u009F.ae"]) {
      expect(parsePayload({ ...base, email }).ok, JSON.stringify(email)).toBe(false);
    }
    expect(parsePayload({ ...base, email: "sara.khan+demo@example.ae" }).ok).toBe(true);
  });

  it("rejects a message with missing fields", () => {
    expect(parsePayload({})).toEqual({ ok: false, error: "invalid-message" });
  });
});

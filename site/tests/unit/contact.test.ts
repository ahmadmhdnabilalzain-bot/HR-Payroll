import { describe, expect, it } from "vitest";
import { dictionaries } from "../../src/i18n";
import { LIMITS, NOTICE_DATE, normalise, validate } from "../../src/lib/contact";
import { onRequestPost } from "../../functions/api/contact";
import type { Env } from "../../functions/_shared/types";

const good = {
  name: "Sara",
  email: "sara@example.ae",
  message: "Hello",
  subject: "demo" as const,
  consent: true,
};

/** The dictionary wraps digits and Latin runs in bidi isolates; tests compare the words. */
const plain = (text: string) => text.replace(/[⁦-⁩]/g, "");

describe("contact validation", () => {
  it("accepts a complete message and trims it", () => {
    const input = normalise({ ...good, name: "  Sara " });
    expect(input.name).toBe("Sara");
    expect(validate(input)).toEqual({});
  });
  it("requires each field", () => {
    expect(validate(normalise({}))).toEqual({
      name: "required",
      email: "required",
      message: "required",
      subject: "choice",
      consent: "consent",
    });
  });
  it("needs the consent box ticked: true or a form's \"on\", nothing else", () => {
    expect(validate(normalise({ ...good })).consent).toBeUndefined();
    expect(validate(normalise({ ...good, consent: "on" })).consent).toBeUndefined();
    for (const consent of [false, undefined, "", "true", "yes", 1]) {
      expect(validate(normalise({ ...good, consent })).consent, String(consent)).toBe("consent");
    }
  });
  it("takes only the two subjects the form offers", () => {
    expect(normalise({ ...good, subject: "privacy" }).subject).toBe("privacy");
    for (const subject of ["", "sales", "Demo", undefined, 3]) {
      expect(validate(normalise({ ...good, subject })).subject, String(subject)).toBe("choice");
    }
  });
  it("the consent date in the e-mail is the privacy notice's date", () => {
    expect(dictionaries.en.privacy.updated).toBe(`Last updated ${NOTICE_DATE}`);
  });
  it("the Arabic notice carries the same date", () => {
    const [day, , year] = NOTICE_DATE.split(" ");
    expect(plain(dictionaries.ar.privacy.updated)).toBe(`آخر تحديث: ${day} ديسمبر ${year}`);
  });
  it("the Arabic notice avoids the masculine 'client' and keeps one deletion rule", () => {
    const retention = plain(JSON.stringify(dictionaries.ar.privacy.sections));
    expect(retention).not.toContain("أصبحت عميلًا");
    expect(retention).toContain("ويُحذف أي طلب يتعذّر تسليمه خلال 7 أيام");
  });
  it("rejects a malformed address and over-long text", () => {
    expect(validate({ ...good, email: "sara@" }).email).toBe("email");
    const long = "x".repeat(LIMITS.message + 1);
    expect(validate({ ...good, message: long }).message).toBe("too-long");
  });
  it("ignores non-string values", () => {
    expect(normalise({ name: 3, email: null }).name).toBe("");
  });
});

const post = (body: unknown, env: Env = {}) =>
  onRequestPost({
    request: new Request("https://mubinflow.com/api/contact", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: typeof body === "string" ? body : JSON.stringify(body),
    }),
    env,
  });

describe("POST /api/contact", () => {
  it("answers 422 with field errors for bad input", async () => {
    const res = await post({ name: "", email: "x", message: "" });
    expect(res.status).toBe(422);
  });
  it("answers 422 without consent, and for a subject it does not offer", async () => {
    const noConsent = await post({ ...good, consent: false });
    expect(noConsent.status).toBe(422);
    expect(await noConsent.json()).toEqual({ ok: false, errors: { consent: "consent" } });
    const badSubject = await post({ ...good, subject: "sales" });
    expect(badSubject.status).toBe(422);
    expect(await badSubject.json()).toEqual({ ok: false, errors: { subject: "choice" } });
  });
  it("answers 400 for a body that is not JSON", async () => {
    expect((await post("{")).status).toBe(400);
  });
  it("answers 503 until the sender binding is configured", async () => {
    expect((await post(good)).status).toBe(503);
    expect((await post(good, {})).status).toBe(503);
  });
  it("swallows honeypot submissions without sending", async () => {
    const res = await post({ ...good, website: "http://spam" });
    expect(res.status).toBe(200);
  });
});

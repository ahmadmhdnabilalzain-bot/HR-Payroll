import { describe, expect, it } from "vitest";
import { composeEmail } from "../../../workers/contact-sender/src/compose";
import type { SenderPayload } from "../../../workers/contact-sender/src/types";

const NOW = new Date("2026-12-03T10:15:00.000Z");
const TO = "inbox@example.test";
const payload: SenderPayload = {
  name: "Sara Khan",
  email: "sara@example.ae",
  message: "We run payroll for 40 staff.\nCan we talk?",
  subject: "demo",
  lang: "en",
};

describe("composeEmail", () => {
  it("sends from the website sender to the configured inbox only", () => {
    const mail = composeEmail(payload, TO, NOW);
    expect(mail.from).toEqual({
      email: "demo@mubinflow.com",
      name: "MubinFlow website",
    });
    expect(mail.to).toBe(TO);
    expect(mail.replyTo).toBe("sara@example.ae");
  });

  it("puts the visitor name in the subject", () => {
    expect(composeEmail(payload, TO, NOW).subject).toBe(
      "Demo request: Sara Khan",
    );
  });

  it("names the subject the visitor chose, in the subject line and the body", () => {
    const demo = composeEmail(payload, TO, NOW);
    expect(demo.subject).toBe("Demo request: Sara Khan");
    expect(demo.text).toContain("Subject: Book a demo");
    const privacy = composeEmail({ ...payload, subject: "privacy" }, TO, NOW);
    expect(privacy.subject).toBe("Privacy request: Sara Khan");
    expect(privacy.text).toContain("Subject: Privacy request");
    expect(privacy.html).toContain("<strong>Subject:</strong> Privacy request");
    const other = composeEmail({ ...payload, subject: "other" }, TO, NOW);
    expect(other.subject).toBe("Website message: Sara Khan");
    expect(other.text).toContain("Subject: Something else");
  });
  it("records the consent and the notice it refers to, and no IP address", () => {
    const mail = composeEmail(payload, TO, NOW);
    expect(mail.text).toContain("Consent: given, notice of 3 December 2026");
    expect(mail.html).toContain("<strong>Consent:</strong> given, notice of 3 December 2026");
    expect(`${mail.text}${mail.html}${mail.subject}`).not.toMatch(/\b\d{1,3}(\.\d{1,3}){3}\b|\bIP\b/);
  });
  it("keeps a header-injection attempt in the name on one line", () => {
    const hostile = {
      ...payload,
      name: "Sara\r\nBcc: spy@example.test\r\nContent-Type: text/evil",
    };
    const subject = composeEmail(hostile, TO, NOW).subject;
    expect(subject).not.toMatch(/[\r\n]/);
    expect(subject.startsWith("Demo request: Sara")).toBe(true);
  });

  it("caps the subject length", () => {
    const long = { ...payload, name: "N".repeat(120) };
    expect(composeEmail(long, TO, NOW).subject.length).toBeLessThanOrEqual(
      200,
    );
  });

  it("includes the language, the UTC time and the message in the text body", () => {
    const { text } = composeEmail({ ...payload, lang: "ar" }, TO, NOW);
    expect(text).toContain("Name: Sara Khan");
    expect(text).toContain("Email: sara@example.ae");
    expect(text).toContain("Page language: ar");
    expect(text).toContain("Received (UTC): 2026-12-03T10:15:00.000Z");
    expect(text).toContain("We run payroll for 40 staff.\nCan we talk?");
  });

  it("HTML-escapes every visitor value in the HTML body", () => {
    const hostile = {
      ...payload,
      name: "<img src=x onerror=alert(1)>",
      message: "<script>steal()</script> & more",
    };
    const { html } = composeEmail(hostile, TO, NOW);
    expect(html).not.toContain("<img");
    expect(html).not.toContain("<script>");
    expect(html).toContain("&lt;img src=x onerror=alert(1)&gt;");
    expect(html).toContain("&lt;script&gt;steal()&lt;/script&gt; &amp; more");
  });

  it("turns message line breaks into HTML line breaks", () => {
    const { html } = composeEmail(payload, TO, NOW);
    expect(html).toContain("We run payroll for 40 staff.<br>Can we talk?");
  });
});

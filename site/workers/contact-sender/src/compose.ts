import { LIMITS, NOTICE_DATE, type ContactSubject } from "../../../src/lib/contact";
import { MAX_SUBJECT_CHARS } from "./limits";
import { escapeHtml, multiLine, oneLine } from "./text";
import type { OutgoingEmail, SenderPayload } from "./types";

const SUBJECT_PREFIX: Record<ContactSubject, string> = {
  demo: "Demo request: ",
  privacy: "Privacy request: ",
  other: "Website message: ",
};
const SUBJECT_LABEL: Record<ContactSubject, string> = {
  demo: "Book a demo",
  privacy: "Privacy request",
  other: "Something else",
};
/** The sender only composes a message that carried consent (payload.ts). */
const CONSENT_LINE = `given, notice of ${NOTICE_DATE}`;

/** Builds the one e-mail for a request. `to` is the receiving inbox. */
export function composeEmail(
  payload: SenderPayload,
  to: string,
  now: Date,
): OutgoingEmail {
  return {
    to,
    from: { email: "demo@mubinflow.com", name: "MubinFlow website" },
    replyTo: payload.email,
    subject: subjectFor(payload),
    text: textBody(payload, now),
    html: htmlBody(payload, now),
  };
}

function subjectFor(payload: SenderPayload): string {
  const prefix = SUBJECT_PREFIX[payload.subject];
  return prefix + oneLine(payload.name, MAX_SUBJECT_CHARS - prefix.length);
}

function textBody(payload: SenderPayload, now: Date): string {
  return [
    `Name: ${oneLine(payload.name, LIMITS.name)}`,
    `Email: ${oneLine(payload.email, LIMITS.email)}`,
    `Subject: ${SUBJECT_LABEL[payload.subject]}`,
    `Page language: ${payload.lang}`,
    `Received (UTC): ${now.toISOString()}`,
    `Consent: ${CONSENT_LINE}`,
    "",
    "Message:",
    multiLine(payload.message, LIMITS.message),
    "",
  ].join("\n");
}

function htmlBody(payload: SenderPayload, now: Date): string {
  const message = escapeHtml(multiLine(payload.message, LIMITS.message));
  return [
    htmlRow("Name", oneLine(payload.name, LIMITS.name)),
    htmlRow("Email", oneLine(payload.email, LIMITS.email)),
    htmlRow("Subject", SUBJECT_LABEL[payload.subject]),
    htmlRow("Page language", payload.lang),
    htmlRow("Received (UTC)", now.toISOString()),
    htmlRow("Consent", CONSENT_LINE),
    "<p><strong>Message:</strong></p>",
    `<p>${message.replace(/\r?\n/g, "<br>")}</p>`,
  ].join("\n");
}

function htmlRow(label: string, value: string): string {
  return `<p><strong>${label}:</strong> ${escapeHtml(value)}</p>`;
}

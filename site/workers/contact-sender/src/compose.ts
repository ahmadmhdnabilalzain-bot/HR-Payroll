import { LIMITS } from "../../../src/lib/contact";
import { MAX_SUBJECT_CHARS } from "./limits";
import { escapeHtml, multiLine, oneLine } from "./text";
import type { OutgoingEmail, SenderPayload } from "./types";

const SUBJECT_PREFIX = "Demo request: ";

/** Builds the one e-mail for a demo request. `to` is the receiving inbox. */
export function composeEmail(
  payload: SenderPayload,
  to: string,
  now: Date,
): OutgoingEmail {
  return {
    to,
    from: { email: "demo@mubinflow.com", name: "MubinFlow website" },
    replyTo: payload.email,
    subject: subjectFor(payload.name),
    text: textBody(payload, now),
    html: htmlBody(payload, now),
  };
}

function subjectFor(name: string): string {
  const room = MAX_SUBJECT_CHARS - SUBJECT_PREFIX.length;
  return SUBJECT_PREFIX + oneLine(name, room);
}

function textBody(payload: SenderPayload, now: Date): string {
  return [
    `Name: ${oneLine(payload.name, LIMITS.name)}`,
    `Email: ${oneLine(payload.email, LIMITS.email)}`,
    `Page language: ${payload.lang}`,
    `Received (UTC): ${now.toISOString()}`,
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
    htmlRow("Page language", payload.lang),
    htmlRow("Received (UTC)", now.toISOString()),
    "<p><strong>Message:</strong></p>",
    `<p>${message.replace(/\r?\n/g, "<br>")}</p>`,
  ].join("\n");
}

function htmlRow(label: string, value: string): string {
  return `<p><strong>${label}:</strong> ${escapeHtml(value)}</p>`;
}

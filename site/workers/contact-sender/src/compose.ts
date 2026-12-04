import { LIMITS, NOTICE_DATE, type ContactSubject } from "../../../src/lib/contact";
import { createdAt } from "../../../src/lib/outbox";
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
const FROM = { email: "demo@mubinflow.com", name: "MubinFlow website" };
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
    from: FROM,
    replyTo: payload.email,
    subject: subjectFor(payload),
    text: textBody(payload, now),
    html: htmlBody(payload, now),
  };
}

/**
 * An alert for the inbox owner. It carries counts and times only: never a
 * name, an address or any of a visitor's words.
 */
export function composeAlert(
  kind: "undelivered" | "waiting",
  to: string,
  count: number,
  now: Date,
  oldestAgeMinutes = 0,
  deadIds: string[] = [],
): OutgoingEmail {
  const noun = count === 1 ? "message" : "messages";
  const subject =
    kind === "undelivered"
      ? "MubinFlow: contact messages could not be delivered"
      : "MubinFlow: contact messages waiting to be sent";
  const lines =
    kind === "undelivered"
      ? [
          `${count} contact ${noun} could not be delivered after repeated tries.`,
          "They stay held, and are deleted 7 days after they were written.",
          ...deadLines(deadIds),
          DASHBOARD_LINE,
        ]
      : [
          `${count} contact ${noun} held; the oldest has waited ${oldestAgeMinutes} minutes.`,
          "Tries continue with growing gaps for about two days, then the message is moved to dead: and you are told.",
        ];
  const time = `Time (UTC): ${now.toISOString()}`;
  const text = [...lines, time, ""].join("\n");
  const html = [...lines, time].map((l) => `<p>${escapeHtml(l)}</p>`).join("\n");
  return { to, from: FROM, replyTo: to, subject, text, html };
}

const MAX_LISTED_IDS = 20;
const DASHBOARD_LINE =
  "Read them in the Cloudflare dashboard: Workers & Pages, KV, the OUTBOX namespace, keys starting dead:";

/** Key ids are a time and a random id: no personal data. */
function deadLines(ids: string[]): string[] {
  const lines = ids
    .slice(0, MAX_LISTED_IDS)
    .map((id) => `${id} (written ${new Date(createdAt(id)).toISOString()})`);
  if (ids.length > MAX_LISTED_IDS) lines.push(`and ${ids.length - MAX_LISTED_IDS} more`);
  return lines;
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

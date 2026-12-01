import {
  type DeliveryEvent,
  type DeliveryResult,
  type Destination,
  type FailAt,
  type FailReason,
  type FileToDeliver,
  type InboxNote,
  type ServerListing,
} from "./model";
import { validateDestination } from "./rules";
import { bilingual, say } from "./words";

/**
 * A demo delivery. It only builds the log line and, on failure, the
 * inbox alert: no bytes move and no server is contacted. A destination
 * that fails validation is refused with an error, so an unsafe host is
 * never logged as delivered.
 *
 * Encryption: when the destination asks for it, the log line is marked
 * `encrypted`. The demo does no real encryption of its own.
 */
const REASON: Record<Exclude<FailAt, "none">, FailReason> = {
  connect: "connect-refused",
  write: "write-refused",
};

const REASON_KEY = {
  "connect-refused": "reason.connect",
  "write-refused": "reason.write",
} as const;

export function deliver(
  dest: Destination,
  file: FileToDeliver,
  clockIso: string,
  failAt: FailAt = "none",
): DeliveryResult {
  if (validateDestination(dest).length > 0) {
    throw new Error("destination-invalid");
  }
  if (!Number.isInteger(file.bytes) || file.bytes < 0) {
    throw new Error("bytes-invalid");
  }
  const reason = failAt === "none" ? null : REASON[failAt];
  const log: DeliveryEvent = {
    at: clockIso,
    destinationId: dest.id,
    fileName: file.name,
    bytes: file.bytes,
    outcome: reason === null ? "delivered" : "failed",
    reason: reason ?? "",
  };
  if (dest.encrypt) log.encrypted = true;
  if (reason === null) return { outcome: "delivered", log };
  const vars = (lang: "en" | "ar") => ({
    file: file.name,
    dest: dest.name,
    reason: say(lang, REASON_KEY[reason]),
  });
  const inboxNote: InboxNote = {
    id: `note-drop-${dest.id}-${clockIso}`,
    level: "alert",
    at: clockIso,
    destinationId: dest.id,
    title: bilingual("fail.title"),
    body: {
      en: say("en", "fail.body", vars("en")),
      ar: say("ar", "fail.body", vars("ar")),
    },
  };
  return { outcome: "failed", log, inboxNote };
}

/** The demo server's files: delivered events only, newest first. */
export function demoServerListing(
  events: readonly DeliveryEvent[],
): ServerListing[] {
  return events
    .filter((e) => e.outcome === "delivered")
    .map((e) => ({
      name: e.fileName,
      bytes: e.bytes,
      destinationId: e.destinationId,
      at: e.at,
    }))
    .sort((a, b) => (a.at < b.at ? 1 : a.at > b.at ? -1 : 0));
}

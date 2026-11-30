import { optionalInt } from "./parse";
import { formatOffset, epochToLocal } from "./time";

/** Tuning, not a rule: the longest command output kept. */
const DETAIL_KEPT = 2000;

export interface CommandResult {
  id: number;
  returnCode: number | null;
  command: string | null;
  detail: string;
}

/**
 * Reads a command-result post: lines like `ID=12&Return=0&CMD=DATA`,
 * some followed by output lines that belong to the last result.
 */
export function parseCommandResults(body: string): CommandResult[] {
  const results: CommandResult[] = [];
  for (const raw of body.split(/\r?\n/)) {
    const line = raw.trim();
    if (line === "") continue;
    if (/^ID=/i.test(line)) {
      const q = new URLSearchParams(line);
      const id = Number(q.get("ID") ?? q.get("id"));
      if (!Number.isInteger(id)) continue;
      results.push({ id, returnCode: optionalInt(q.get("Return") ?? undefined),
        command: q.get("CMD"), detail: "" });
    } else if (results.length > 0) {
      const last = results[results.length - 1]!;
      if (last.detail.length < DETAIL_KEPT) {
        last.detail = `${last.detail}${last.detail ? "\n" : ""}${line}`
          .slice(0, DETAIL_KEPT);
      }
    }
  }
  return results;
}

export interface DeviceInfo {
  firmware: string | null;
  enrolledUsers: number | null;
  ip: string | null;
}

/** The info parameter of a poll: firmware, users, ..., address. */
export function parseInfo(info: string | null): DeviceInfo | null {
  if (!info) return null;
  const [firmware, users, , , ip] = info.split(",").map((s) => s.trim());
  return { firmware: firmware || null, enrolledUsers: optionalInt(users),
    ip: ip || null };
}

/** The reply to a poll: `C:<id>:<command>` lines, last REBOOT, or OK. */
export function formatCommandQueue(
  commands: ReadonlyArray<{ number: number; command: string }>): string {
  if (commands.length === 0) return "OK";
  const ordered = [...commands].sort((a, b) =>
    Number(a.command === "REBOOT") - Number(b.command === "REBOOT"));
  return ordered.map((c) => `C:${c.number}:${c.command}`).join("\n") + "\n";
}

/** The upload acknowledgement: `OK: <count>` or plain `OK`. */
export function uploadAck(count: number, withCount = true): string {
  return withCount ? `OK: ${count}` : "OK";
}

/** The reply to a time request, in the device's own zone. */
export function timeReply(nowEpoch: number, offsetMinutes: number): string {
  return `Time=${epochToLocal(nowEpoch, offsetMinutes)}` +
    `${formatOffset(offsetMinutes)}\n`;
}

/** A request for the log between two instants, in device time. */
export function resendRequest(from: number, to: number,
  offsetMinutes: number): string {
  return `RESEND ${epochToLocal(from, offsetMinutes)}` +
    `\t${epochToLocal(to, offsetMinutes)}`;
}

/** Compares two secrets in time independent of where they differ. */
export function secretsMatch(given: string | null | undefined,
  expected: string): boolean {
  const a = new TextEncoder().encode(given ?? "");
  const b = new TextEncoder().encode(expected);
  let diff = a.length ^ b.length;
  for (let i = 0; i < b.length; i += 1) diff |= (a[i] ?? 0) ^ b[i]!;
  return diff === 0 && expected.length > 0;
}

/** The device's key from a query string: `key=` in any case. */
export function keyFromQuery(params: URLSearchParams): string | null {
  for (const name of ["key", "Key", "KEY"]) {
    const v = params.get(name);
    if (v) return v;
  }
  return null;
}

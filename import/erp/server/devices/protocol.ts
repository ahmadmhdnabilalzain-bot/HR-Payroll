/**
 * The ZKTeco "push" protocol (also called ADMS or iclock), as plain functions: reading what a
 * device sends and writing what it expects back. No database, no Next.js, so it is unit tested.
 *
 * Sources checked (see README.md in this folder): ZKTeco "PUSH SDK User Manual 3.2.0" and "PUSH SDK
 * Communication Protocol 2.0.1", the s0x90/zkteco-adms server, and field notes on firmware quirks.
 */

const MINUTE_MS = 60_000;
/** Longest PIN (device user id) accepted; ZKTeco firmware allows up to 24 characters. */
const MAX_PIN_LENGTH = 24;
/** Lines kept per batch in the list of rejected lines. */
const MAX_REJECTED_KEPT = 20;

/* ---------------------------------------------------------------- time ---------------------- */

const LOCAL_TIME = /^(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2})(?::(\d{2}))?$/;

/**
 * Converts the device's wall-clock time ("2026-11-15 07:58:12") to an instant, using the device's
 * offset from UTC in minutes (UAE: +240). Returns null for text that is not a real date and time.
 */
export function localToUtc(local: string, offsetMinutes: number): Date | null {
  const match = LOCAL_TIME.exec(local.trim());
  if (!match) return null;
  const [year, month, day, hour, minute, second] = match.slice(1).map((part) => Number(part ?? 0));
  if (month < 1 || month > 12 || day < 1 || day > 31 || hour > 23 || minute > 59 || second > 59) return null;
  const utc = Date.UTC(year, month - 1, day, hour, minute, second);
  const check = new Date(utc);
  if (check.getUTCDate() !== day || check.getUTCMonth() !== month - 1) return null; // 31 February and the like
  return new Date(utc - offsetMinutes * MINUTE_MS);
}

/** An instant as the device's wall-clock time, "2026-11-15T07:58:12" (the protocol's stamp format). */
export function utcToLocal(instant: Date, offsetMinutes: number): string {
  return new Date(instant.getTime() + offsetMinutes * MINUTE_MS).toISOString().slice(0, 19);
}

/** "+04:00", "-05:30": the offset as the manual writes it. */
export function formatOffset(offsetMinutes: number): string {
  const sign = offsetMinutes < 0 ? "-" : "+";
  const abs = Math.abs(offsetMinutes);
  return `${sign}${String(Math.floor(abs / 60)).padStart(2, "0")}:${String(abs % 60).padStart(2, "0")}`;
}

/**
 * The TimeZone option. The 3.x manual writes it as hh:mm ("-05:00"); older firmware and most
 * servers in the field send whole hours ("4"). Whole hours are sent as a number, which both read;
 * half-hour zones are sent as hh:mm.
 */
export function timeZoneOption(offsetMinutes: number): string {
  return offsetMinutes % 60 === 0 ? String(offsetMinutes / 60) : formatOffset(offsetMinutes);
}

/**
 * ZKTeco's packed time value, used by `SET OPTION DateTime=`: seconds counted in 31-day months
 * and 372-day years from 2000-01-01 (the same encoding as the device's TCP protocol).
 */
export function zkEncodeTime(local: Date): number {
  const year = local.getUTCFullYear() - 2000;
  const days = (year * 12 + local.getUTCMonth()) * 31 + (local.getUTCDate() - 1);
  return ((days * 24 + local.getUTCHours()) * 60 + local.getUTCMinutes()) * 60 + local.getUTCSeconds();
}

/* ------------------------------------------------------------- ATTLOG ---------------------- */

export type ParsedPunch = {
  pin: string;
  /** Wall-clock time as sent. */
  localTime: string;
  punchedAt: Date;
  status: number | null;
  verifyMode: number | null;
  workCode: string | null;
  rawLine: string;
};

export type RejectedLine = { line: number; text: string; reason: string };

export type AttlogBatch = {
  punches: ParsedPunch[];
  rejected: RejectedLine[];
  rejectedCount: number;
  /** Lines that repeat an earlier line of the same batch (same PIN and time). */
  repeatedInBatch: number;
};

function optionalInt(value: string | undefined): number | null {
  if (value === undefined || value.trim() === "") return null;
  const number = Number(value.trim());
  return Number.isInteger(number) ? number : null;
}

/** Splits one ATTLOG line into fields. Tabs are the standard; a few firmwares pad with spaces. */
function splitAttlogLine(line: string): string[] {
  if (line.includes("\t")) return line.split("\t").map((field) => field.trim());
  const match = /^(\S+)\s+(\d{4}-\d{2}-\d{2}\s+\d{2}:\d{2}(?::\d{2})?)\s*(.*)$/.exec(line);
  if (!match) return [line];
  return [match[1], match[2].replace(/\s+/, " "), ...match[3].split(/\s+/).filter(Boolean)];
}

type LineResult = { punch: ParsedPunch } | { reason: string };

function parseAttlogLine(line: string, offsetMinutes: number, latest: Date): LineResult {
  const [pin, time, status, verify, workCode] = splitAttlogLine(line);
  if (!pin || time === undefined) return { reason: "it needs a PIN and a time separated by a tab" };
  if (pin.length > MAX_PIN_LENGTH || !/^[A-Za-z0-9_-]+$/.test(pin))
    return { reason: "the PIN is not a device user id" };
  const punchedAt = localToUtc(time, offsetMinutes);
  if (!punchedAt) return { reason: `"${time}" is not a date and time` };
  if (punchedAt.getUTCFullYear() < 2000)
    return { reason: "the time is before 2000; the device clock is probably not set" };
  if (punchedAt > latest) return { reason: "the time is in the future; check the device clock and time zone" };
  return {
    punch: {
      pin,
      localTime: time.replace("T", " "),
      punchedAt,
      status: optionalInt(status),
      verifyMode: optionalInt(verify),
      workCode: workCode && workCode !== "0" ? workCode : null,
      rawLine: line.slice(0, 500),
    },
  };
}

/**
 * Reads the body of `POST /iclock/cdata?table=ATTLOG`: one punch per line,
 * `PIN \t yyyy-mm-dd hh:mm:ss \t status \t verify \t workcode \t reserved \t reserved`, where devices
 * send between two and sixteen columns. Punches more than `toleranceMinutes` in the future are
 * rejected (a clock set wrong). Lines that cannot be read are counted and the first few kept.
 */
export function parseAttlog(body: string, offsetMinutes: number, now: Date, toleranceMinutes = 10): AttlogBatch {
  const latest = new Date(now.getTime() + toleranceMinutes * MINUTE_MS);
  const result: AttlogBatch = { punches: [], rejected: [], rejectedCount: 0, repeatedInBatch: 0 };
  const seen = new Set<string>();
  body.split(/\r?\n/).forEach((rawLine, index) => {
    const line = rawLine.replace(/^﻿/, "").trim();
    if (!line) return;
    const parsed = parseAttlogLine(line, offsetMinutes, latest);
    if ("reason" in parsed) {
      result.rejectedCount += 1;
      if (result.rejected.length < MAX_REJECTED_KEPT)
        result.rejected.push({ line: index + 1, text: line.slice(0, 80), reason: parsed.reason });
      return;
    }
    const key = `${parsed.punch.pin}|${parsed.punch.punchedAt.getTime()}`;
    if (seen.has(key)) {
      result.repeatedInBatch += 1;
      return;
    }
    seen.add(key);
    result.punches.push(parsed.punch);
  });
  return result;
}

/* ----------------------------------------------------- OPERLOG and USERINFO ---------------------- */

export type EnrolledUser = {
  pin: string;
  name: string | null;
  card: string | null;
  privilege: string | null;
  rawLine: string;
};

export type OperlogBatch = {
  users: EnrolledUser[];
  /** Administrator operation records ("OPLOG ..."). */
  operations: number;
  /** Fingerprint, face and photo records. Counted only: biometric templates are never stored. */
  biometricRecords: number;
  other: number;
};

/** "PIN=982\tName=Richard\tCard=13375590" → { PIN: "982", Name: "Richard", ... }. */
export function parseFields(text: string): Record<string, string> {
  const fields: Record<string, string> = {};
  for (const part of text.split("\t")) {
    const at = part.indexOf("=");
    if (at <= 0) continue;
    fields[part.slice(0, at).trim()] = part.slice(at + 1).trim();
  }
  return fields;
}

/** One user line, with or without the "USER " tag. Templates and passwords are not kept. */
export function parseUserLine(line: string): EnrolledUser | null {
  const fields = parseFields(line.replace(/^USER\s+/, ""));
  const pin = fields.PIN?.trim();
  if (!pin || pin.length > MAX_PIN_LENGTH) return null;
  const card = fields.Card && fields.Card !== "0" ? fields.Card : null;
  const kept = [
    `PIN=${pin}`,
    fields.Name ? `Name=${fields.Name}` : null,
    card ? `Card=${card}` : null,
    fields.Pri ? `Pri=${fields.Pri}` : null,
  ];
  return {
    pin,
    name: fields.Name || null,
    card,
    privilege: fields.Pri ?? null,
    rawLine: kept.filter(Boolean).join("\t"),
  };
}

const BIOMETRIC_TAGS = /^(FP|FACE|BIODATA|BIOPHOTO|USERPIC|FINGERTMP|FACETMP)\b/;

/**
 * Reads `POST /iclock/cdata?table=OPERLOG` (lines tagged USER, OPLOG, FP, FACE ...) or
 * `table=USERINFO` (the answer to QUERY USERINFO: user lines, usually without the tag).
 */
export function parseOperlog(body: string): OperlogBatch {
  const batch: OperlogBatch = { users: [], operations: 0, biometricRecords: 0, other: 0 };
  for (const rawLine of body.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line) continue;
    if (line.startsWith("OPLOG")) batch.operations += 1;
    else if (BIOMETRIC_TAGS.test(line)) batch.biometricRecords += 1;
    else if (/^(USER\s+)?PIN=/.test(line)) {
      const user = parseUserLine(line);
      if (user) batch.users.push(user);
      else batch.other += 1;
    } else batch.other += 1;
  }
  return batch;
}

/* ------------------------------------------------------- command results ---------------------- */

export type CommandResult = { id: number; returnCode: number | null; command: string | null; detail: string };

/**
 * Reads `POST /iclock/devicecmd`: one or more `ID=12&Return=0&CMD=DATA` lines, some followed by
 * output lines (the INFO command returns the device's options after its result line).
 */
export function parseDeviceCmd(body: string): CommandResult[] {
  const results: CommandResult[] = [];
  for (const rawLine of body.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line) continue;
    if (/^ID=/i.test(line)) {
      const params = new URLSearchParams(line);
      const id = Number(params.get("ID") ?? params.get("id"));
      if (!Number.isInteger(id)) continue;
      results.push({
        id,
        returnCode: optionalInt(params.get("Return") ?? undefined),
        command: params.get("CMD"),
        detail: "",
      });
    } else if (results.length > 0) {
      const last = results[results.length - 1];
      if (last.detail.length < 2000) last.detail = `${last.detail}${last.detail ? "\n" : ""}${line}`.slice(0, 2000);
    }
  }
  return results;
}

/* ------------------------------------------------------------ device INFO ---------------------- */

export type DeviceInfo = { firmware: string | null; enrolledUsers: number | null; ip: string | null };

/** The INFO= parameter of a poll: firmware, users, fingerprints, records, IP, ... */
export function parseInfo(info: string | null): DeviceInfo | null {
  if (!info) return null;
  const [firmware, users, , , ip] = info.split(",").map((part) => part.trim());
  return { firmware: firmware || null, enrolledUsers: optionalInt(users), ip: ip || null };
}

/* ------------------------------------------------------------- responses ---------------------- */

export type HandshakeDevice = {
  serialNumber: string;
  timeZoneOffsetMinutes: number;
  attlogStamp: string | null;
  operlogStamp: string | null;
  /** Option lines HR set for this device; they replace the defaults of the same name. */
  overrides: Record<string, string>;
};

/**
 * The options block answering `GET /iclock/cdata?SN=...&options=all`. Both stamp spellings are sent
 * (`Stamp`/`OpStamp` from push 1.x, `ATTLOGStamp`/`OPERLOGStamp` from 2.x); each firmware reads its own.
 * TransFlag uses the named form for devices that report a push version and the bit form otherwise.
 */
export function buildOptionsBlock(device: HandshakeDevice, pushVersion: string | null): string {
  const attStamp = device.attlogStamp ?? "0";
  const opStamp = device.operlogStamp ?? "0";
  const defaults: Array<[string, string]> = [
    ["ATTLOGStamp", attStamp],
    ["OPERLOGStamp", opStamp],
    ["ATTPHOTOStamp", "0"],
    ["Stamp", attStamp],
    ["OpStamp", opStamp],
    ["PhotoStamp", "0"],
    ["ErrorDelay", "60"],
    ["Delay", "30"],
    ["TransTimes", "00:00;14:05"],
    ["TransInterval", "1"],
    ["TransFlag", pushVersion ? "TransData AttLog\tOpLog\tEnrollUser\tChgUser" : "1111000000"],
    ["TimeZone", timeZoneOption(device.timeZoneOffsetMinutes)],
    ["Realtime", "1"],
    ["Encrypt", "0"],
    ["Timeout", "60"],
    ["SyncTime", "3600"],
    ["ServerVer", "2.4.1"],
  ];
  const lines = defaults.map(([name, value]) => `${name}=${device.overrides[name] ?? value}`);
  for (const [name, value] of Object.entries(device.overrides)) {
    if (!defaults.some(([known]) => known === name) && /^[A-Za-z][A-Za-z0-9]*$/.test(name))
      lines.push(`${name}=${value}`);
  }
  return [`GET OPTION FROM: ${device.serialNumber}`, ...lines].join("\n") + "\n";
}

/** The answer to `GET /iclock/cdata?type=time`: the server time in the device's zone. */
export function timeResponse(now: Date, offsetMinutes: number): string {
  return `Time=${utcToLocal(now, offsetMinutes)}${formatOffset(offsetMinutes)}\n`;
}

/**
 * The poll answer: `C:<id>:<command>` lines, or "OK" when nothing is queued. REBOOT goes last, as
 * the manual requires (commands after it would be lost).
 */
export function formatCommands(commands: Array<{ number: number; command: string }>): string {
  if (commands.length === 0) return "OK";
  const ordered = [...commands].sort((a, b) => Number(a.command === "REBOOT") - Number(b.command === "REBOOT"));
  return ordered.map((command) => `C:${command.number}:${command.command}`).join("\n") + "\n";
}

/**
 * The upload acknowledgement. The manual shows "OK"; firmware in the field resends a batch until it
 * sees "OK: <count>", which still starts with "OK". The count form is the default.
 */
export function uploadAck(count: number, withCount = true): string {
  return withCount ? `OK: ${count}` : "OK";
}

/* -------------------------------------------------------------- commands ---------------------- */

export type CommandRequest =
  | { kind: "SYNC_TIME"; now: Date; offsetMinutes: number }
  | { kind: "REBOOT" }
  | { kind: "QUERY_USERS" }
  | { kind: "RESEND_LOGS"; from: Date; to: Date; offsetMinutes: number }
  | { kind: "CHECK" }
  | { kind: "INFO" };

/** The command text for a request, as the device executes it. */
export function commandText(request: CommandRequest): string {
  switch (request.kind) {
    case "SYNC_TIME":
      return `SET OPTION DateTime=${zkEncodeTime(new Date(request.now.getTime() + request.offsetMinutes * MINUTE_MS))}`;
    case "REBOOT":
      return "REBOOT";
    case "QUERY_USERS":
      return "QUERY USERINFO";
    case "RESEND_LOGS":
      return (
        `QUERY ATTLOG StartTime=${utcToLocal(request.from, request.offsetMinutes)}` +
        `\tEndTime=${utcToLocal(request.to, request.offsetMinutes)}`
      );
    case "CHECK":
      return "CHECK";
    case "INFO":
      return "INFO";
  }
}

/* --------------------------------------------------------------- security ---------------------- */

/** Compares two secrets in time that does not depend on where they differ. */
export function secretsMatch(given: string | null | undefined, expected: string): boolean {
  const a = new TextEncoder().encode(given ?? "");
  const b = new TextEncoder().encode(expected);
  let difference = a.length ^ b.length;
  for (let index = 0; index < b.length; index += 1) difference |= (a[index] ?? 0) ^ b[index];
  return difference === 0 && expected.length > 0;
}

/** The device's key from the query: `key=` (this system), or `ComKey=` (the firmware's own communication key). */
export function keyFromQuery(params: URLSearchParams): string | null {
  for (const name of ["key", "Key", "KEY", "ComKey", "comkey", "COMKEY"]) {
    const value = params.get(name);
    if (value) return value;
  }
  return null;
}

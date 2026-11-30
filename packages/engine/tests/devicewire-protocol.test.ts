import { describe, expect, it } from "vitest";
import {
  epochToLocal,
  formatCommandQueue,
  formatOffset,
  keyFromQuery,
  loadWireParams,
  localToEpoch,
  parseCommandResults,
  parseEnrolBatch,
  parseInfo,
  parsePunchBatch,
  resendRequest,
  secretsMatch,
  timeReply,
  uploadAck,
  wireParamsOn,
} from "../src/devicewire";
import { EN } from "../src/devicewire/messages";
import { AR } from "../src/devicewire/messages.ar";
import { DEVICEWIRE_PACKS } from "../src/rules/devicewire-pack";

const P = wireParamsOn("2026-11-15");
const OFF = 240;
const NOW = Date.UTC(2026, 10, 15, 10, 0, 0) / 1000;
const iso = (e: number | null) => new Date((e ?? 0) * 1000).toISOString();

describe("localToEpoch", () => {
  it("converts wall-clock time with the given offset", () => {
    expect(iso(localToEpoch("2026-11-15 07:58:12", OFF)))
      .toBe("2026-11-15T03:58:12.000Z");
  });
  it("handles a time just after local midnight", () => {
    expect(iso(localToEpoch("2026-11-15 01:30:00", OFF)))
      .toBe("2026-11-14T21:30:00.000Z");
  });
  it("handles half-hour and negative offsets", () => {
    expect(iso(localToEpoch("2026-11-15 07:00:00", 330)))
      .toBe("2026-11-15T01:30:00.000Z");
    expect(iso(localToEpoch("2026-11-15 07:00:00", -300)))
      .toBe("2026-11-15T12:00:00.000Z");
  });
  it("accepts a T separator and missing seconds", () => {
    expect(iso(localToEpoch("2026-11-15T07:58", OFF)))
      .toBe("2026-11-15T03:58:00.000Z");
  });
  it("rejects impossible dates and times", () => {
    expect(localToEpoch("2026-02-31 08:00:00", OFF)).toBeNull();
    expect(localToEpoch("2026-11-15 24:00:00", OFF)).toBeNull();
    expect(localToEpoch("15/11/2026 08:00", OFF)).toBeNull();
  });
  it("round-trips with epochToLocal", () => {
    const e = localToEpoch("2026-11-15 23:59:59", OFF)!;
    expect(epochToLocal(e, OFF)).toBe("2026-11-15T23:59:59");
  });
});

describe("parsePunchBatch", () => {
  const run = (body: string, off = OFF, now = NOW) =>
    parsePunchBatch(body, off, now, P);
  it("reads standard seven-column lines with tabs", () => {
    const b = run("982\t2026-11-15 07:58:12\t0\t1\t0\t0\t0\n" +
      "983\t2026-11-15 08:20:00\t1\t15\t9001\t0\t0\n");
    expect(b.rejectedCount).toBe(0);
    expect(b.punches).toHaveLength(2);
    expect(b.punches[0]).toMatchObject({ code: "982",
      localTime: "2026-11-15 07:58:12", statusCode: 0, verifyCode: 1,
      workCode: null });
    expect(iso(b.punches[0]!.at)).toBe("2026-11-15T03:58:12.000Z");
    expect(b.punches[1]!.workCode).toBe("9001");
  });
  it("reads short lines and long lines with extra columns", () => {
    const body = ["7\t2026-11-15 06:00:00",
      "8\t2026-11-15 06:01:00\t0\t1\t0\t0\t0\t0\t0\t1\t2\t3\t4\t5\t6\t1.0\t2.0",
    ].join("\r\n");
    const b = run(body);
    expect(b.punches.map((p) => p.code)).toEqual(["7", "8"]);
    expect(b.punches[0]!.statusCode).toBeNull();
    expect(b.punches[1]!.verifyCode).toBe(1);
  });
  it("reads lines padded with spaces instead of tabs", () => {
    const b = run("10024   2026-11-09 08:31:14 1   0   0   0");
    expect(b.punches[0]).toMatchObject({ code: "10024",
      localTime: "2026-11-09 08:31:14", statusCode: 1, verifyCode: 0 });
  });
  it("skips blank lines and a byte-order mark", () => {
    const b = run("﻿1\t2026-11-15 07:00:00\t0\t1\n\n\n");
    expect(b.punches).toHaveLength(1);
    expect(b.rejectedCount).toBe(0);
  });
  it("rejects malformed lines with a code and keeps the good ones", () => {
    const body = ["1\t2026-11-15 07:00:00", "garbage", "2\tyesterday",
      "3\t2026-13-01 07:00:00", "bad pin!\t2026-11-15 07:00:00",
      "4\t1999-12-31 23:00:00"].join("\n");
    const b = run(body);
    expect(b.punches).toHaveLength(1);
    expect(b.rejectedCount).toBe(5);
    expect(b.rejected[0]).toMatchObject({ line: 2,
      code: "NEEDS_CODE_AND_TIME" });
    expect(b.rejected[1]).toMatchObject({ code: "BAD_TIME",
      params: { time: "yesterday" } });
    expect(b.rejected[3]!.code).toBe("BAD_CODE");
    expect(b.rejected[4]!.code).toBe("TIME_BEFORE_MIN_YEAR");
  });
  it("rejects punches in the future beyond the tolerance", () => {
    const b = run("1\t2026-11-15 14:05:00\n2\t2026-11-15 14:30:00");
    expect(b.punches.map((p) => p.code)).toEqual(["1"]);
    expect(b.rejected[0]!.code).toBe("TIME_IN_FUTURE");
  });
  it("counts a line repeated within the same batch once", () => {
    const b = run("1\t2026-11-15 07:00:00\t0\n1\t2026-11-15 07:00:00\t0\n" +
      "1\t2026-11-15 07:00:01\t0");
    expect(b.punches).toHaveLength(2);
    expect(b.repeatedInBatch).toBe(1);
  });
  it("uses the device offset, not the server's", () => {
    const a = run("1\t2026-11-15 07:00:00").punches[0]!.at;
    const u = run("1\t2026-11-15 07:00:00", 0,
      Date.UTC(2026, 10, 16) / 1000).punches[0]!.at;
    expect(u - a).toBe(4 * 3600);
  });
  it("keeps only as many rejected lines as the pack allows", () => {
    const small = loadWireParams(DEVICEWIRE_PACKS[0]!,
      { devicewireMaxRejectedKept: 1 });
    const b = parsePunchBatch("x\ny\nz", OFF, NOW, small);
    expect(b.rejectedCount).toBe(3);
    expect(b.rejected).toHaveLength(1);
  });
});

describe("parseEnrolBatch", () => {
  it("keeps user lines, counts operations, never keeps templates", () => {
    const body = ["USER PIN=982\tName=Richard\tPasswd=9822\tCard=13375590" +
      "\tGrp=1\tTZ=", "OPLOG 4\t0\t2026-11-15 07:00:00\t0\t0\t0\t0",
      "FP PIN=982\tFID=1\tSize=680\tValid=1\tTMP=ocoRgZPRN8EwJNQxQTY",
      "FACE PIN=982\tFID=0\tSize=3052\tValid=1\tTMP=SDFGVDRgZPRVWFSG"]
      .join("\n");
    const b = parseEnrolBatch(body, P);
    expect(b.users).toEqual([{ code: "982", name: "Richard",
      card: "13375590", privilege: null,
      rawLine: "PIN=982\tName=Richard\tCard=13375590" }]);
    expect(b.operations).toBe(1);
    expect(b.biometricRecords).toBe(2);
    expect(JSON.stringify(b)).not.toContain("9822");
  });
  it("reads user lines without the USER tag", () => {
    const b = parseEnrolBatch(
      "PIN=42\tName=Ahmed Khan\tPri=0\tPasswd=\tCard=0\tGrp=1\n", P);
    expect(b.users[0]).toMatchObject({ code: "42", name: "Ahmed Khan",
      card: null, privilege: "0" });
  });
});

describe("parseCommandResults", () => {
  it("reads one or several results, with output lines", () => {
    const r = parseCommandResults("ID=12&Return=0&CMD=REBOOT\n" +
      "ID=13&Return=-1002&CMD=DATA\nID=14&Return=0&CMD=INFO\n" +
      "~DeviceName=Unit\nFWVersion=Ver 6.60\n");
    expect(r.map((x) => [x.id, x.returnCode, x.command])).toEqual([
      [12, 0, "REBOOT"], [13, -1002, "DATA"], [14, 0, "INFO"]]);
    expect(r[2]!.detail).toBe("~DeviceName=Unit\nFWVersion=Ver 6.60");
  });
  it("ignores lines without a numeric id", () => {
    expect(parseCommandResults("ID=abc&Return=0\nhello")).toEqual([]);
  });
});

describe("parseInfo", () => {
  it("reads firmware, users and address", () => {
    expect(parseInfo("Ver 6.8.0(build640),2,0,0,192.168.1.201,10,7,15,101"))
      .toEqual({ firmware: "Ver 6.8.0(build640)", enrolledUsers: 2,
        ip: "192.168.1.201" });
    expect(parseInfo(null)).toBeNull();
  });
});

describe("responses", () => {
  it("answers the time request in the device's offset", () => {
    expect(timeReply(NOW, OFF)).toBe("Time=2026-11-15T14:00:00+04:00\n");
    expect(formatOffset(-330)).toBe("-05:30");
  });
  it("formats queued commands with REBOOT last, or OK when empty", () => {
    expect(formatCommandQueue([])).toBe("OK");
    expect(formatCommandQueue([{ number: 5, command: "REBOOT" },
      { number: 6, command: "CHECK" }])).toBe("C:6:CHECK\nC:5:REBOOT\n");
  });
  it("acknowledges uploads with the count", () => {
    expect(uploadAck(3)).toBe("OK: 3");
    expect(uploadAck(3, false)).toBe("OK");
  });
  it("asks for the log between two local times", () => {
    const from = Date.UTC(2026, 10, 1) / 1000 - 4 * 3600;
    expect(resendRequest(from, NOW, OFF))
      .toBe("RESEND 2026-11-01T00:00:00\t2026-11-15T14:00:00");
  });
});

describe("security helpers", () => {
  it("matches secrets exactly", () => {
    expect(secretsMatch("abc123", "abc123")).toBe(true);
    expect(secretsMatch("abc124", "abc123")).toBe(false);
    expect(secretsMatch("abc1234", "abc123")).toBe(false);
    expect(secretsMatch(null, "abc123")).toBe(false);
    expect(secretsMatch("", "")).toBe(false);
  });
  it("reads the key from the query", () => {
    expect(keyFromQuery(new URLSearchParams("SN=1&key=s3cret")))
      .toBe("s3cret");
    expect(keyFromQuery(new URLSearchParams("SN=1"))).toBeNull();
  });
});

describe("messages", () => {
  it("English and Arabic have the same keys and placeholders", () => {
    expect(Object.keys(AR).sort()).toEqual(Object.keys(EN).sort());
    const ph = (s: string) => (s.match(/\{\w+\}/g) ?? []).sort();
    for (const k of Object.keys(EN)) expect(ph(AR[k]!)).toEqual(ph(EN[k]!));
    expect(Object.values(AR).join(" ")).not.toContain("approved");
  });
});

describe("the rule pack", () => {
  it("marks every value as an engineering convention", () => {
    for (const p of Object.values(DEVICEWIRE_PACKS[0]!.params)) {
      expect(p.status).toBe("convention");
    }
  });
  it("refuses an unsourced value without an override", () => {
    const pack = { ...DEVICEWIRE_PACKS[0]!, params: {
      ...DEVICEWIRE_PACKS[0]!.params,
      devicewireMaxShiftHours: { value: null, status: "unsourced" as const,
        source: null } } };
    expect(() => loadWireParams(pack)).toThrow(/unsourced/);
    expect(loadWireParams(pack, { devicewireMaxShiftHours: 12 })
      .maxShiftSeconds).toBe(43200);
  });
  it("refuses a value out of range", () => {
    expect(() => loadWireParams(DEVICEWIRE_PACKS[0]!,
      { devicewireWorkStartHour: 30 })).toThrow(/whole number/);
  });
});

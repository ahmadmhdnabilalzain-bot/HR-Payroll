import { describe, expect, it } from "vitest";
import {
  buildOptionsBlock,
  commandText,
  formatCommands,
  keyFromQuery,
  localToUtc,
  parseAttlog,
  parseDeviceCmd,
  parseInfo,
  parseOperlog,
  secretsMatch,
  timeResponse,
  timeZoneOption,
  uploadAck,
  utcToLocal,
  zkEncodeTime,
} from "./protocol";

const UAE = 240;
const NOW = new Date("2026-11-15T10:00:00Z"); // 14:00 in the UAE

describe("localToUtc", () => {
  it("converts UAE wall-clock time to UTC", () => {
    expect(localToUtc("2026-11-15 07:58:12", UAE)?.toISOString()).toBe("2026-11-15T03:58:12.000Z");
  });
  it("handles a time just after local midnight, which is the previous UTC day", () => {
    expect(localToUtc("2026-11-15 01:30:00", UAE)?.toISOString()).toBe("2026-11-14T21:30:00.000Z");
  });
  it("handles half-hour and negative zones", () => {
    expect(localToUtc("2026-11-15 07:00:00", 330)?.toISOString()).toBe("2026-11-15T01:30:00.000Z");
    expect(localToUtc("2026-11-15 07:00:00", -300)?.toISOString()).toBe("2026-11-15T12:00:00.000Z");
  });
  it("accepts a T separator and missing seconds", () => {
    expect(localToUtc("2026-11-15T07:58", UAE)?.toISOString()).toBe("2026-11-15T03:58:00.000Z");
  });
  it("rejects impossible dates and times", () => {
    expect(localToUtc("2026-02-31 08:00:00", UAE)).toBeNull();
    expect(localToUtc("2026-11-15 24:00:00", UAE)).toBeNull();
    expect(localToUtc("15/11/2026 08:00", UAE)).toBeNull();
  });
  it("round-trips with utcToLocal", () => {
    const instant = localToUtc("2026-11-15 23:59:59", UAE)!;
    expect(utcToLocal(instant, UAE)).toBe("2026-11-15T23:59:59");
  });
});

describe("parseAttlog", () => {
  it("reads standard seven-column lines with tabs", () => {
    const batch = parseAttlog(
      "982\t2026-11-15 07:58:12\t0\t1\t0\t0\t0\n983\t2026-11-15 08:20:00\t1\t15\t9001\t0\t0\n",
      UAE,
      NOW,
    );
    expect(batch.rejectedCount).toBe(0);
    expect(batch.punches).toHaveLength(2);
    expect(batch.punches[0]).toMatchObject({
      pin: "982",
      localTime: "2026-11-15 07:58:12",
      status: 0,
      verifyMode: 1,
      workCode: null,
    });
    expect(batch.punches[0].punchedAt.toISOString()).toBe("2026-11-15T03:58:12.000Z");
    expect(batch.punches[1].workCode).toBe("9001");
  });
  it("reads short lines (PIN and time only) and long lines with job and tip codes", () => {
    const body = [
      "7\t2026-11-15 06:00:00",
      "8\t2026-11-15 06:01:00\t0\t1\t0\t0\t0\t0\t0\t1\t2\t3\t4\t5\t6\t1.0\t2.0",
    ].join("\r\n");
    const batch = parseAttlog(body, UAE, NOW);
    expect(batch.punches.map((p) => p.pin)).toEqual(["7", "8"]);
    expect(batch.punches[0].status).toBeNull();
    expect(batch.punches[1].verifyMode).toBe(1);
  });
  it("reads lines padded with spaces instead of tabs", () => {
    const batch = parseAttlog("10024   2026-11-09 08:31:14 1   0   0   0", UAE, NOW);
    expect(batch.punches[0]).toMatchObject({
      pin: "10024",
      localTime: "2026-11-09 08:31:14",
      status: 1,
      verifyMode: 0,
    });
  });
  it("skips blank lines and a byte-order mark", () => {
    const batch = parseAttlog("﻿1\t2026-11-15 07:00:00\t0\t1\n\n\n", UAE, NOW);
    expect(batch.punches).toHaveLength(1);
    expect(batch.rejectedCount).toBe(0);
  });
  it("rejects malformed lines with a reason and keeps the good ones", () => {
    const body = [
      "1\t2026-11-15 07:00:00",
      "garbage",
      "2\tyesterday",
      "3\t2026-13-01 07:00:00",
      "bad pin!\t2026-11-15 07:00:00",
      "4\t1999-12-31 23:00:00",
    ].join("\n");
    const batch = parseAttlog(body, UAE, NOW);
    expect(batch.punches).toHaveLength(1);
    expect(batch.rejectedCount).toBe(5);
    expect(batch.rejected[0]).toMatchObject({ line: 2, reason: expect.stringContaining("PIN and a time") });
    expect(batch.rejected[4].reason).toContain("before 2000");
  });
  it("rejects punches in the future beyond the tolerance", () => {
    const batch = parseAttlog("1\t2026-11-15 14:05:00\n2\t2026-11-15 14:30:00", UAE, NOW);
    expect(batch.punches.map((p) => p.pin)).toEqual(["1"]);
    expect(batch.rejected[0].reason).toContain("future");
  });
  it("counts a line repeated within the same batch once", () => {
    const batch = parseAttlog(
      "1\t2026-11-15 07:00:00\t0\n1\t2026-11-15 07:00:00\t0\n1\t2026-11-15 07:00:01\t0",
      UAE,
      NOW,
    );
    expect(batch.punches).toHaveLength(2);
    expect(batch.repeatedInBatch).toBe(1);
  });
  it("uses the device's time zone, not the server's", () => {
    const uae = parseAttlog("1\t2026-11-15 07:00:00", UAE, NOW).punches[0].punchedAt;
    const utc = parseAttlog("1\t2026-11-15 07:00:00", 0, new Date("2026-11-16T00:00:00Z")).punches[0].punchedAt;
    expect(utc.getTime() - uae.getTime()).toBe(4 * 3_600_000);
  });
});

describe("parseOperlog", () => {
  it("keeps user lines, counts operations and never keeps templates", () => {
    const body = [
      "USER PIN=982\tName=Richard\tPasswd=9822\tCard=13375590\tGrp=1\tTZ=",
      "OPLOG 4\t0\t2026-11-15 07:00:00\t0\t0\t0\t0",
      "FP PIN=982\tFID=1\tSize=680\tValid=1\tTMP=ocoRgZPRN8EwJNQxQTY",
      "FACE PIN=982\tFID=0\tSize=3052\tValid=1\tTMP=SDFGVDRgZPRVWFSG",
    ].join("\n");
    const batch = parseOperlog(body);
    expect(batch.users).toEqual([
      {
        pin: "982",
        name: "Richard",
        card: "13375590",
        privilege: null,
        rawLine: "PIN=982\tName=Richard\tCard=13375590",
      },
    ]);
    expect(batch.operations).toBe(1);
    expect(batch.biometricRecords).toBe(2);
    expect(JSON.stringify(batch)).not.toContain("9822");
  });
  it("reads USERINFO lines without the USER tag", () => {
    const batch = parseOperlog("PIN=42\tName=Ahmed Khan\tPri=0\tPasswd=\tCard=0\tGrp=1\n");
    expect(batch.users[0]).toMatchObject({ pin: "42", name: "Ahmed Khan", card: null, privilege: "0" });
  });
});

describe("parseDeviceCmd", () => {
  it("reads one or several results, with output lines", () => {
    const results = parseDeviceCmd(
      "ID=12&Return=0&CMD=REBOOT\nID=13&Return=-1002&CMD=DATA\n" +
        "ID=14&Return=0&CMD=INFO\n~DeviceName=SpeedFace\nFWVersion=Ver 6.60\n",
    );
    expect(results.map((r) => [r.id, r.returnCode, r.command])).toEqual([
      [12, 0, "REBOOT"],
      [13, -1002, "DATA"],
      [14, 0, "INFO"],
    ]);
    expect(results[2].detail).toBe("~DeviceName=SpeedFace\nFWVersion=Ver 6.60");
  });
  it("ignores lines without a numeric id", () => {
    expect(parseDeviceCmd("ID=abc&Return=0\nhello")).toEqual([]);
  });
});

describe("parseInfo", () => {
  it("reads firmware, users and IP", () => {
    expect(parseInfo("Ver 6.8.0(build640),2,0,0,192.168.1.201,10,7,15,101")).toEqual({
      firmware: "Ver 6.8.0(build640)",
      enrolledUsers: 2,
      ip: "192.168.1.201",
    });
    expect(parseInfo(null)).toBeNull();
  });
});

describe("responses", () => {
  const device = {
    serialNumber: "CQZ7224460123",
    timeZoneOffsetMinutes: UAE,
    attlogStamp: "9999",
    operlogStamp: null,
    overrides: {},
  };
  it("builds the options block with both stamp spellings and the time zone", () => {
    const block = buildOptionsBlock(device, "2.4.1");
    const lines = block.trim().split("\n");
    expect(lines[0]).toBe("GET OPTION FROM: CQZ7224460123");
    expect(lines).toContain("ATTLOGStamp=9999");
    expect(lines).toContain("Stamp=9999");
    expect(lines).toContain("OPERLOGStamp=0");
    expect(lines).toContain("TimeZone=4");
    expect(lines).toContain("Realtime=1");
    expect(lines).toContain("TransFlag=TransData AttLog\tOpLog\tEnrollUser\tChgUser");
  });
  it("uses the bit-form TransFlag for old firmware and applies overrides", () => {
    const block = buildOptionsBlock(
      { ...device, overrides: { Delay: "10", TimeZone: "+04:00", "bad name": "x", ErrorDelay2: "5" } },
      null,
    );
    expect(block).toContain("TransFlag=1111000000\n");
    expect(block).toContain("Delay=10\n");
    expect(block).toContain("TimeZone=+04:00\n");
    expect(block).toContain("ErrorDelay2=5\n");
    expect(block).not.toContain("bad name");
  });
  it("writes the time zone as hours, or hh:mm for half-hour zones", () => {
    expect(timeZoneOption(240)).toBe("4");
    expect(timeZoneOption(330)).toBe("+05:30");
    expect(timeZoneOption(-300)).toBe("-5");
  });
  it("answers the time request in the device's zone", () => {
    expect(timeResponse(NOW, UAE)).toBe("Time=2026-11-15T14:00:00+04:00\n");
  });
  it("formats queued commands with REBOOT last, or OK when there are none", () => {
    expect(formatCommands([])).toBe("OK");
    expect(
      formatCommands([
        { number: 5, command: "REBOOT" },
        { number: 6, command: "CHECK" },
      ]),
    ).toBe("C:6:CHECK\nC:5:REBOOT\n");
  });
  it("acknowledges uploads with the count", () => {
    expect(uploadAck(3)).toBe("OK: 3");
    expect(uploadAck(3, false)).toBe("OK");
  });
});

describe("commands", () => {
  it("asks for logs between two local times", () => {
    const text = commandText({
      kind: "RESEND_LOGS",
      from: new Date("2026-11-01T00:00:00+04:00"),
      to: NOW,
      offsetMinutes: UAE,
    });
    expect(text).toBe("QUERY ATTLOG StartTime=2026-11-01T00:00:00\tEndTime=2026-11-15T14:00:00");
  });
  it("encodes the device time for SET OPTION DateTime", () => {
    // 2000-01-01 00:00:00 is zero; one day later is 86 400 seconds.
    expect(zkEncodeTime(new Date("2000-01-02T00:00:00Z"))).toBe(86_400);
    expect(commandText({ kind: "SYNC_TIME", now: new Date("2000-01-01T20:00:10Z"), offsetMinutes: UAE })).toBe(
      "SET OPTION DateTime=86410",
    );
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
  it("reads key= or the firmware's ComKey=", () => {
    expect(keyFromQuery(new URLSearchParams("SN=1&key=s3cret"))).toBe("s3cret");
    expect(keyFromQuery(new URLSearchParams("SN=1&ComKey=88888888"))).toBe("88888888");
    expect(keyFromQuery(new URLSearchParams("SN=1"))).toBeNull();
  });
});

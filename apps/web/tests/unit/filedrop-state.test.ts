import { describe, expect, it } from "vitest";
import { fileDropAudit } from "../../src/filedrop/audit";
import { demoServerListing } from "../../src/filedrop";
import {
  FILEDROP_INITIAL,
  reduceFileDrop,
  type FileDropAction,
  type FileDropSlice,
} from "../../src/filedrop/state";
import { WORDS } from "../../src/filedrop/words";
import type { DemoState } from "../../src/demo/state";

const KEY = "SECRET-KEY-VALUE-7731";
const start: FileDropSlice = FILEDROP_INITIAL;
const DEST = { name: "Demo bank drop", host: "files.demo.invalid",
  path: "/inbound/reports" };

type Role = "hr" | "gm" | "manager" | "employee" | "it";
const act = (s: FileDropSlice, a: Record<string, unknown>) =>
  reduceFileDrop(s, { type: "filedrop", ...a } as FileDropAction);

const add = (s: FileDropSlice, over: Record<string, unknown> = {}) =>
  act(s, { op: "destination", ...DEST, by: "emp-001", role: "hr",
    at: "2026-10-27", ...over });

const schedule = (s: FileDropSlice, over: Record<string, unknown> = {}) =>
  act(s, { op: "schedule", report: "bank-pay", destinationId: "fd-1",
    cadence: "monthly", day: 1, on: true, by: "emp-001", role: "hr",
    at: "2026-10-27", ...over });

const send = (s: FileDropSlice, over: Record<string, unknown> = {}) =>
  act(s, { op: "send", report: "bank-pay", failAt: "none",
    by: "emp-001", role: "hr", at: "2026-10-27", ...over });

const withDest = () => add(start);
const ready = () => schedule(withDest());

describe("Reports by SFTP: the state", () => {
  it("has every schedule off, with no destination, by default", () => {
    const f = start.filedrop;
    expect(f.destinations).toEqual([]);
    for (const s of Object.values(f.schedules)) {
      expect(s).toEqual({ destinationId: null, cadence: "monthly", day: 1,
        on: false });
    }
  });

  it("refuses an employee, a manager and IT for every action", () => {
    const roles: Role[] = ["employee", "manager", "it"];
    const dest = withDest();
    const on = ready();
    for (const role of roles) {
      expect(add(start, { role })).toBe(start);
      expect(schedule(dest, { role })).toBe(dest);
      expect(send(on, { role })).toBe(on);
    }
  });

  it("lets the General manager add a destination", () => {
    expect(add(start, { role: "gm" }).filedrop.destinations).toHaveLength(1);
  });

  it("refuses a host that is not a demo host (state unchanged)", () => {
    for (const host of ["files.example.com", "demo.invalid",
      "files.demo.invalid.com"]) {
      expect(add(start, { host })).toBe(start);
    }
  });

  it("refuses a destination with no name, or a name over 60", () => {
    expect(add(start, { name: "   " })).toBe(start);
    expect(add(start, { name: "x".repeat(61) })).toBe(start);
  });

  it("keeps only a key reference, never a key", () => {
    const s = withDest();
    const d = s.filedrop.destinations[0];
    expect(d?.keyRef).toBe("Demo key 1");
    expect(Object.keys(d ?? {})).not.toContain("key");
    expect(JSON.stringify(s)).not.toContain(KEY);
  });

  it("refuses a schedule that is on with no destination", () => {
    expect(schedule(start, { destinationId: null })).toBe(start);
  });

  it("refuses a schedule day outside 1 to 28", () => {
    const dest = withDest();
    expect(schedule(dest, { day: 29 })).toBe(dest);
    expect(schedule(dest, { day: 0 })).toBe(dest);
  });

  it("refuses Send now while the report has no destination", () => {
    expect(send(start)).toBe(start);
  });

  it("Send now writes a delivered entry and lists it on the outbox", () => {
    const s = send(ready());
    const [entry] = s.filedrop.log;
    expect(entry).toMatchObject({ outcome: "delivered", reason: "",
      report: "bank-pay", destinationId: "fd-1", by: "emp-001",
      fileName: "payroll-bank-file-2026-10-27-001.txt", bytes: 2048 });
    expect(s.filedrop.inbox).toEqual([]);
    expect(demoServerListing(s.filedrop.log)).toHaveLength(1);
  });

  it("a failed Send now writes a failed entry and an inbox note", () => {
    const s = send(ready(), { failAt: "connect" });
    expect(s.filedrop.log[0]).toMatchObject({ outcome: "failed",
      reason: "connect-refused" });
    expect(s.filedrop.inbox).toHaveLength(1);
    const [note] = s.filedrop.inbox;
    expect(note?.title.en).toBe("Delivery failed");
    expect(note?.body.en).toContain("Demo bank drop");
    expect(note?.level).toBe("alert");
    expect(demoServerListing(s.filedrop.log)).toEqual([]);
  });

  it("gives each inbox note its own id", () => {
    const s = send(send(ready(), { failAt: "write" }), { failAt: "write" });
    const ids = s.filedrop.inbox.map((n) => n.id);
    expect(new Set(ids).size).toBe(2);
  });
});

describe("Reports by SFTP: the audit lines", () => {
  const make = (action: string, area: string, subject: unknown,
    summary: string) => ({ action, area, actorId: "emp-001",
    on: "2026-10-27", subject, summary });
  const ctx = (s: FileDropSlice) => ({
    s: s as unknown as DemoState, d: null as never, make: make as never,
    who: "Sara Demo" });

  it("names the destination and host, never a key", () => {
    const line = fileDropAudit({ type: "filedrop", op: "destination",
      ...DEST, by: "emp-001", role: "hr", at: "2026-10-27" }, ctx(start));
    expect(line?.summary).toContain("Demo bank drop");
    expect(line?.summary).toContain("files.demo.invalid");
    expect(JSON.stringify(line)).not.toContain(KEY);
  });

  it("a send line says delivered or failed, and names the destination",
    () => {
      const s = ready();
      const ok = fileDropAudit({ type: "filedrop", op: "send",
        report: "bank-pay", failAt: "none", by: "emp-001", role: "hr",
        at: "2026-10-27" }, ctx(s));
      expect(ok?.summary).toContain("delivered");
      expect(ok?.summary).toContain("Demo bank drop");
      const bad = fileDropAudit({ type: "filedrop", op: "send",
        report: "bank-pay", failAt: "write", by: "emp-001", role: "hr",
        at: "2026-10-27" }, ctx(s));
      expect(bad?.summary).toContain("failed");
    });
});

describe("Reports by SFTP: the words", () => {
  it("has an Arabic half for every key, and no approval word in English",
    () => {
      for (const [key, [en, ar]] of Object.entries(WORDS)) {
        expect(ar, key).toMatch(/[؀-ۿ]/);
        expect(en, key).not.toMatch(/approv/i);
      }
    });
});

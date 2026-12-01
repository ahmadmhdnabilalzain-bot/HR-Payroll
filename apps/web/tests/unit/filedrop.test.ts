import { describe, expect, it } from "vitest";
import {
  PROBLEM_KEY,
  WORDS,
  demoServerListing,
  deliver,
  fileName,
  validateDestination,
  type Destination,
  type DeliveryEvent,
  type FileVars,
} from "../../src/filedrop";

const VARS: FileVars = {
  report: "Headcount Summary",
  date: "2026-12-01",
  seq: 7,
  ext: "csv",
};

const GOOD: Destination = {
  id: "d1",
  name: "Demo bank drop",
  host: "files.demo.invalid",
  path: "/inbound/reports",
  keyRef: "Demo key 1",
  encrypt: true,
  namePattern: "{report}-{date}-{seq}.{ext}",
};

const withDest = (over: Partial<Destination>): Destination => ({
  ...GOOD,
  ...over,
});

const codes = (d: Destination) =>
  validateDestination(d).map((p) => `${p.code}:${p.field}`);

describe("validateDestination", () => {
  it("accepts a clean demo destination", () => {
    expect(validateDestination(GOOD)).toEqual([]);
  });

  it("flags a host that is not a demo host", () => {
    expect(codes(withDest({ host: "files.example.com" })))
      .toEqual(["host-not-demo:host"]);
    expect(codes(withDest({ host: "demo.invalid" })))
      .toEqual(["host-not-demo:host"]);
    expect(codes(withDest({ host: "files.demo.invalid.com" })))
      .toEqual(["host-not-demo:host"]);
  });

  it("flags an invalid path", () => {
    expect(codes(withDest({ path: "inbound" })))
      .toEqual(["path-invalid:path"]);
    expect(codes(withDest({ path: "/a/../b" })))
      .toEqual(["path-invalid:path"]);
    expect(codes(withDest({ path: "/" + "a".repeat(120) })))
      .toEqual(["path-invalid:path"]);
  });

  it("flags a key reference that looks like a secret", () => {
    expect(codes(withDest({ keyRef: "" })))
      .toEqual(["keyref-invalid:keyRef"]);
    expect(codes(withDest({ keyRef: "x".repeat(41) })))
      .toEqual(["keyref-invalid:keyRef"]);
    expect(codes(withDest({ keyRef: "-----BEGIN KEY" })))
      .toEqual(["keyref-invalid:keyRef"]);
    expect(codes(withDest({ keyRef: "token=abc" })))
      .toEqual(["keyref-invalid:keyRef"]);
  });

  it("flags a name pattern with an unknown token", () => {
    expect(codes(withDest({ namePattern: "{report}-{owner}" })))
      .toEqual(["pattern-invalid:namePattern"]);
  });
});

describe("fileName", () => {
  it("fills the four tokens", () => {
    expect(fileName("{report}-{date}-{seq}.{ext}", VARS))
      .toEqual({ ok: true, name: "headcount-summary-2026-12-01-007.csv" });
  });

  it("zero-pads the sequence to three digits", () => {
    expect(fileName("{seq}", { ...VARS, seq: 0 }))
      .toEqual({ ok: true, name: "000" });
  });

  it("refuses an unknown token with pattern-invalid", () => {
    expect(fileName("{report}-{owner}", VARS)).toEqual({
      ok: false,
      problems: [{ code: "pattern-invalid", field: "namePattern" }],
    });
  });

  it("refuses a stray brace or an empty token", () => {
    expect(fileName("{report", VARS).ok).toBe(false);
    expect(fileName("{}", VARS).ok).toBe(false);
  });

  it("refuses a pattern that cleans to nothing", () => {
    expect(fileName("   ", VARS).ok).toBe(false);
  });

  it("keeps output to lowercase letters, digits, -, _ and dots", () => {
    const r = fileName("My Report!! (final)_{seq}.{ext}", VARS);
    expect(r).toEqual({ ok: true, name: "my-report-final-_007.csv" });
  });

  it("caps output at 80 characters", () => {
    const r = fileName("{report}".repeat(20), {
      ...VARS,
      report: "abcdefghij",
    });
    expect(r.ok).toBe(true);
    if (r.ok) expect(r.name.length).toBeLessThanOrEqual(80);
    if (r.ok) expect(r.name.length).toBe(80);
  });
});

const EVENT = {
  at: "2026-12-01T09:00",
  destinationId: "d1",
  fileName: "report.csv",
  bytes: 120,
};

describe("deliver", () => {
  const file = { name: "report.csv", bytes: 120, at: "2026-12-01T08:59" };

  it("delivers with no inbox note", () => {
    const r = deliver(GOOD, file, "2026-12-01T09:00");
    expect(r.outcome).toBe("delivered");
    expect(r.inboxNote).toBeUndefined();
    expect(r.log).toEqual({ ...EVENT, outcome: "delivered", reason: "",
      encrypted: true });
  });

  it("marks encrypted only when the destination asks", () => {
    const r = deliver(withDest({ encrypt: false }), file, "2026-12-01T09:00");
    expect("encrypted" in r.log).toBe(false);
  });

  it("fails at connect with an inbox note", () => {
    const r = deliver(GOOD, file, "2026-12-01T09:00", "connect");
    expect(r.outcome).toBe("failed");
    expect(r.log.reason).toBe("connect-refused");
    expect(r.inboxNote).toBeDefined();
    expect(r.inboxNote?.level).toBe("alert");
  });

  it("fails at write with an inbox note", () => {
    const r = deliver(GOOD, file, "2026-12-01T09:00", "write");
    expect(r.outcome).toBe("failed");
    expect(r.log.reason).toBe("write-refused");
    expect(r.inboxNote?.body.en).toContain("write was refused");
    expect(r.inboxNote?.body.ar).toContain("report.csv");
  });

  it("always returns an inbox note for a failure", () => {
    for (const failAt of ["connect", "write"] as const) {
      const r = deliver(GOOD, file, "2026-12-01T09:00", failAt);
      expect(r.inboxNote).toBeDefined();
    }
  });

  it("refuses a destination that does not validate", () => {
    expect(() => deliver(withDest({ host: "x.example.com" }), file,
      "2026-12-01T09:00")).toThrow("destination-invalid");
  });

  it("refuses a byte count that is not a whole number", () => {
    expect(() => deliver(GOOD, { ...file, bytes: 1.5 }, "2026-12-01T09:00"))
      .toThrow("bytes-invalid");
  });
});

describe("demoServerListing", () => {
  const ev = (over: Partial<DeliveryEvent>): DeliveryEvent => ({
    ...EVENT, outcome: "delivered", reason: "", ...over,
  });

  it("lists delivered files newest first and drops failed events", () => {
    const events: DeliveryEvent[] = [
      ev({ fileName: "a.csv", at: "2026-12-01T08:00" }),
      ev({ fileName: "b.csv", at: "2026-12-01T10:00", outcome: "failed",
        reason: "write-refused" }),
      ev({ fileName: "c.csv", at: "2026-12-01T09:00", bytes: 300 }),
    ];
    expect(demoServerListing(events)).toEqual([
      { name: "c.csv", bytes: 300, destinationId: "d1",
        at: "2026-12-01T09:00" },
      { name: "a.csv", bytes: 120, destinationId: "d1",
        at: "2026-12-01T08:00" },
    ]);
  });

  it("returns nothing when no delivery succeeded", () => {
    expect(demoServerListing([ev({ outcome: "failed",
      reason: "connect-refused" })])).toEqual([]);
  });
});

const PLACEHOLDER = /\{(\w+)\}/g;
const placeholders = (text: string) =>
  [...text.matchAll(PLACEHOLDER)].map((m) => m[1]).sort();

describe("words", () => {
  it("has an en and an ar half for every key, with the same placeholders",
    () => {
      for (const [key, pair] of Object.entries(WORDS)) {
        expect(pair, key).toHaveLength(2);
        const [en, ar] = pair;
        expect(en.length, `${key} en`).toBeGreaterThan(0);
        expect(ar.length, `${key} ar`).toBeGreaterThan(0);
        expect(placeholders(ar), key).toEqual(placeholders(en));
      }
    });

  it("gives every problem code a word", () => {
    for (const key of Object.values(PROBLEM_KEY)) {
      expect(WORDS).toHaveProperty([key]);
    }
  });
});

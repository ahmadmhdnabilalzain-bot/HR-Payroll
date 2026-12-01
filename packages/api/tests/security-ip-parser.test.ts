import { describe, expect, it } from "vitest";
import { ipGateDecision } from "../src/security/ip-gate";
import { validateIpSave } from "../src/security/ip-save";

/** The store path: save one entry, with the list switched off. */
function storeOk(cidr: string): boolean {
  return validateIpSave(
    { enabled: false, entries: [{ cidr, label: "t" }] }, null).ok;
}

/** The gate path: a list that admits every well-formed address. */
const ANY = {
  enabled: true,
  entries: [
    { cidr: "0.0.0.0/0", label: "v4" },
    { cidr: "::/0", label: "v6" },
  ],
};

const ADDRESS_ROWS = [
  { text: "10.20.0.7", ok: true },
  { text: "2001:db8::7", ok: true },
  { text: "::ffff:10.20.0.7", ok: true },
  { text: "010.20.0.7", ok: false },
  { text: "10.020.0.7", ok: false },
  { text: "0x0a.20.0.7", ok: false },
  { text: "10.20.0", ok: false },
  { text: "10.20.0.7.1", ok: false },
  { text: "256.20.0.7", ok: false },
  { text: " 10.20.0.7", ok: false },
  { text: "10.20.0.7 ", ok: false },
  { text: "10.20.0.7\n", ok: false },
  { text: "2001:db8::1::2", ok: false },
  { text: "2001:db8::g", ok: false },
];

const RANGE_ROWS = [
  { cidr: "10.20.0.0/24", ok: true },
  { cidr: "0.0.0.0/0", ok: true },
  { cidr: "10.20.0.0/32", ok: true },
  { cidr: "2001:db8::/32", ok: true },
  { cidr: "::ffff:10.20.0.0/120", ok: true },
  { cidr: "10.20.0.15/24", ok: false },
  { cidr: "10.20.0.0/33", ok: false },
  { cidr: "2001:db8::/129", ok: false },
  { cidr: "10.20.0.0/024", ok: false },
  { cidr: "10.20.0.0/", ok: false },
  { cidr: "10.20.0.0", ok: false },
  { cidr: "10.20.0.0/24 ", ok: false },
];

describe("address text: store and gate give the same verdict", () => {
  it.each(ADDRESS_ROWS)("$text", ({ text, ok }) => {
    // A bare host is saved as /32, or /128 when it has a colon. The
    // suffix is added to the text as given, so a stray space stays put.
    const suffix = text.includes(":") ? "/128" : "/32";
    expect(storeOk(text + suffix), "store path").toBe(ok);
    expect(ipGateDecision(ANY, text).allowed, "gate path").toBe(ok);
  });
});

describe("range text: the store path", () => {
  it.each(RANGE_ROWS)("$cidr", ({ cidr, ok }) => {
    expect(storeOk(cidr)).toBe(ok);
  });
});

describe("CIDR matching uses the network bits only", () => {
  const OFFICE = {
    enabled: true,
    entries: [{ cidr: "10.20.0.0/24", label: "office" }],
  };

  it("admits a host inside the /24, by network bits", () => {
    expect(ipGateDecision(OFFICE, "10.20.0.200").allowed).toBe(true);
  });

  it("refuses a host in the next /24", () => {
    expect(ipGateDecision(OFFICE, "10.20.1.1").allowed).toBe(false);
  });

  it("normalises an IPv4-mapped address before matching", () => {
    expect(ipGateDecision(OFFICE, "::ffff:10.20.0.9").allowed).toBe(true);
  });

  it("never matches an IPv6 address against an IPv4 range", () => {
    expect(ipGateDecision(OFFICE, "2001:db8::1").allowed).toBe(false);
  });
});

describe("an unreadable request address is refused (fail closed)", () => {
  const ALL_V4 = {
    enabled: true,
    entries: [{ cidr: "0.0.0.0/0", label: "all" }],
  };
  const OFF = { enabled: false, entries: [{ cidr: "0.0.0.0/0", label: "a" }] };

  it.each([null, "unknown", "010.20.0.7"])("refuses %s", (address) => {
    expect(ipGateDecision(ALL_V4, address)).toMatchObject({
      allowed: false,
      code: "IP_NOT_ALLOWED",
    });
  });

  it("lets a null address through when the list is disabled", () => {
    expect(ipGateDecision(OFF, null).allowed).toBe(true);
  });
});

describe("an invalid entry allows nothing", () => {
  it("refuses an address whose only entry has host bits set", () => {
    const list = {
      enabled: true,
      entries: [{ cidr: "10.20.0.15/24", label: "bad" }],
    };
    expect(ipGateDecision(list, "10.20.0.15").allowed).toBe(false);
  });
});

describe("the lock-out check on save", () => {
  const ENTRY = { cidr: "10.20.0.0/24", label: "o" };

  it("refuses a save that would block the saving admin's address", () => {
    expect(validateIpSave({ enabled: true, entries: [ENTRY] }, "10.20.1.1"))
      .toMatchObject({ ok: false, code: "IP_LOCKOUT" });
  });

  it("accepts a save that keeps the saving admin's address inside", () => {
    expect(validateIpSave({ enabled: true, entries: [ENTRY] }, "10.20.0.9"))
      .toEqual({ ok: true });
  });
});

import { describe, expect, it } from "vitest";
import {
  contains,
  isValidCidr,
  parseAddress,
  parseCidr,
} from "../src/security/cidr";
import { checkAddress, wouldLockOut } from "../src/security/ip-allowlist";

const HEAD = { cidr: "10.20.0.0/24", label: "Head office" };

describe("CIDR ranges", () => {
  it("accepts well-formed IPv4 and IPv6 ranges", () => {
    for (const text of ["0.0.0.0/0", "10.20.0.0/24", "10.20.0.1/32",
      "::/0", "::1/128", "2001:db8::/32", "::/1"]) {
      expect(isValidCidr(text), text).toBe(true);
    }
  });

  it("refuses host bits set below the prefix (no silent rewrite)", () => {
    expect(isValidCidr("10.20.0.15/24")).toBe(false);
    expect(isValidCidr("2001:db8::1/32")).toBe(false);
    expect(isValidCidr("10.0.0.1/7")).toBe(false);
  });

  it("refuses prefixes out of range, with leading zeros or missing", () => {
    expect(isValidCidr("10.20.0.0/33")).toBe(false);
    expect(isValidCidr("::/129")).toBe(false);
    expect(isValidCidr("10.0.0.0/08")).toBe(false);
    expect(isValidCidr("10.0.0.0/")).toBe(false);
    expect(isValidCidr("10.0.0.0")).toBe(false);
    expect(isValidCidr("")).toBe(false);
    expect(isValidCidr("/24")).toBe(false);
  });

  it("refuses bad IPv4 octets and short or long forms", () => {
    expect(isValidCidr("256.0.0.0/8")).toBe(false);
    expect(isValidCidr("010.0.0.0/8")).toBe(false);
    expect(isValidCidr("10.0.0/8")).toBe(false);
    expect(isValidCidr("10.0.0.0.0/8")).toBe(false);
    expect(isValidCidr(" 10.0.0.0/8")).toBe(false);
  });

  it("refuses a zone id in a range", () => {
    expect(isValidCidr("fe80::1%eth0/64")).toBe(false);
  });

  it("converts an IPv4-mapped range to IPv4", () => {
    const r = parseCidr("::ffff:10.0.0.0/104");
    expect(r?.family).toBe(4);
    expect(r?.prefix).toBe(8);
    expect(isValidCidr("::ffff:10.0.0.0/64")).toBe(false);
  });
});

describe("addresses", () => {
  it("reads IPv4", () => {
    expect(parseAddress("10.20.0.15")?.family).toBe(4);
    expect(parseAddress("256.1.1.1")).toBeNull();
    expect(parseAddress("01.2.3.4")).toBeNull();
    expect(parseAddress("1.2.3")).toBeNull();
    expect(parseAddress("  10.0.0.1")).toBeNull();
    expect(parseAddress("")).toBeNull();
  });

  it("reads the IPv6 compression edge cases", () => {
    expect(parseAddress("::")?.bytes.every((b) => b === 0)).toBe(true);
    expect(parseAddress("1::")?.family).toBe(6);
    expect(parseAddress("::1")?.bytes[15]).toBe(1);
    expect(parseAddress("1:2:3:4:5:6:7:8")?.bytes.length).toBe(16);
    expect(parseAddress("1:2:3:4:5:6:7::")?.family).toBe(6);
    expect(parseAddress("1:2:3:4:5:6:7:8::")).toBeNull();
    expect(parseAddress("1::2::3")).toBeNull();
    expect(parseAddress(":1::2")).toBeNull();
    expect(parseAddress("1:::2")).toBeNull();
    expect(parseAddress("12345::")).toBeNull();
  });

  it("strips a zone id from an address", () => {
    expect(parseAddress("fe80::1%eth0")?.family).toBe(6);
    expect(parseAddress("fe80::1%")).toBeNull();
    expect(parseAddress("10.0.0.1%eth0")).toBeNull();
  });

  it("treats an IPv4-mapped IPv6 address as IPv4", () => {
    const a = parseAddress("::ffff:10.20.0.15");
    expect(a?.family).toBe(4);
    expect(a?.bytes).toEqual([10, 20, 0, 15]);
    expect(parseAddress("::ffff:1.2.3.256")).toBeNull();
    expect(parseAddress("64:ff9b::192.0.2.33")?.family).toBe(6);
  });
});

describe("containment", () => {
  const inside = (r: string, a: string) =>
    contains(parseCidr(r)!, parseAddress(a)!);

  it("matches IPv4 inside and outside a /24", () => {
    expect(inside("10.20.0.0/24", "10.20.0.15")).toBe(true);
    expect(inside("10.20.0.0/24", "10.20.1.1")).toBe(false);
    expect(inside("10.20.0.1/32", "10.20.0.1")).toBe(true);
    expect(inside("10.20.0.1/32", "10.20.0.2")).toBe(false);
  });

  it("handles prefixes that are not a multiple of 8", () => {
    expect(inside("10.20.0.0/23", "10.20.1.200")).toBe(true);
    expect(inside("10.20.0.0/23", "10.20.2.0")).toBe(false);
  });

  it("matches /0 for every IPv4 address", () => {
    expect(inside("0.0.0.0/0", "8.8.8.8")).toBe(true);
    expect(inside("10.0.0.0/8", "10.255.255.255")).toBe(true);
    expect(inside("10.0.0.0/8", "11.0.0.0")).toBe(false);
  });

  it("matches IPv6 ranges", () => {
    expect(inside("2001:db8::/32", "2001:db8::1")).toBe(true);
    expect(inside("2001:db8::/32", "2001:db8:1::1")).toBe(true);
    expect(inside("2001:db8::/32", "2001:db9::1")).toBe(false);
    expect(inside("::1/128", "::1")).toBe(true);
    expect(inside("::/0", "::1")).toBe(true);
  });

  it("keeps IPv4 and IPv6 apart, except mapped addresses", () => {
    expect(inside("::/0", "10.0.0.1")).toBe(false);
    expect(inside("0.0.0.0/0", "2001:db8::1")).toBe(false);
    expect(inside("10.20.0.0/24", "::ffff:10.20.0.15")).toBe(true);
  });
});

describe("checking an address against the list", () => {
  const on = { enabled: true, entries: [HEAD] };

  it("lets everything through when the list is off", () => {
    expect(checkAddress({ enabled: false, entries: [] },
      "203.0.113.9")).toEqual({ allowed: true, matchedLabel: null });
  });

  it("allows an address inside a range and names the range", () => {
    expect(checkAddress(on, "10.20.0.15")).toEqual({
      allowed: true, matchedLabel: "Head office" });
    expect(checkAddress(on, "::ffff:10.20.0.15").allowed).toBe(true);
  });

  it("refuses an address outside the list", () => {
    expect(checkAddress(on, "203.0.113.9")).toEqual({
      allowed: false, matchedLabel: null });
  });

  it("refuses an address that cannot be read", () => {
    expect(checkAddress(on, "unknown").allowed).toBe(false);
    expect(checkAddress(on, "").allowed).toBe(false);
  });

  it("refuses everyone when the list is on with no entries", () => {
    expect(checkAddress({ enabled: true, entries: [] },
      "10.20.0.15").allowed).toBe(false);
  });

  it("allows nothing through an entry that is not a range", () => {
    const bad = { enabled: true, entries: [{ cidr: "10.20.0.15/24",
      label: "Typo" }] };
    expect(checkAddress(bad, "10.20.0.15").allowed).toBe(false);
  });

  it("names the first range that holds the address", () => {
    const two = { enabled: true, entries: [
      { cidr: "10.0.0.0/8", label: "Group" },
      { cidr: "10.20.0.0/24", label: "Head office" }] };
    expect(checkAddress(two, "10.20.0.15").matchedLabel).toBe("Group");
  });
});

describe("lock-out guard", () => {
  const on = { enabled: true, entries: [HEAD] };

  it("is false when the list is off", () => {
    expect(wouldLockOut({ enabled: false, entries: [HEAD] },
      "203.0.113.9")).toBe(false);
  });

  it("is false when the list is on but empty (the schema refuses it)", () => {
    expect(wouldLockOut({ enabled: true, entries: [] },
      "203.0.113.9")).toBe(false);
  });

  it("is false when the actor's address is inside", () => {
    expect(wouldLockOut(on, "10.20.0.15")).toBe(false);
  });

  it("is true when the actor's address is outside", () => {
    expect(wouldLockOut(on, "203.0.113.9")).toBe(true);
  });

  it("is true when the actor's address cannot be read", () => {
    expect(wouldLockOut(on, "unknown")).toBe(true);
  });
});

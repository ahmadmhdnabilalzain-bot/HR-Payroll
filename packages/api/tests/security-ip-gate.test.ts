import { describe, expect, it } from "vitest";
import { IP_NOT_ALLOWED_MESSAGE, IpAllowListBody } from "@payroll/contract";
import { ipGateDecision } from "../src/security/ip-gate";
import { validateIpSave } from "../src/security/ip-save";

const HEAD = { cidr: "10.20.0.0/24", label: "Head office" };
const V6 = { cidr: "2001:db8::/32", label: "Branch v6" };
const ON = { enabled: true, entries: [HEAD, V6] };
const OFF = { enabled: false, entries: [HEAD] };

function body(enabled: boolean, entries = [HEAD]) {
  return { enabled, entries };
}

describe("ipGateDecision", () => {
  it("allows any address, and null, when the list is disabled", () => {
    expect(ipGateDecision(OFF, "203.0.113.9")).toEqual({ allowed: true });
    expect(ipGateDecision(OFF, null)).toEqual({ allowed: true });
    expect(ipGateDecision(OFF, "garbage")).toEqual({ allowed: true });
    expect(ipGateDecision({ enabled: false, entries: [] }, null))
      .toEqual({ allowed: true });
  });

  it("allows an address inside an entry when enabled", () => {
    expect(ipGateDecision(ON, "10.20.0.77")).toEqual({ allowed: true });
    expect(ipGateDecision(ON, "2001:db8:1::5")).toEqual({ allowed: true });
  });

  it("refuses an outside address with the exact message", () => {
    const d = ipGateDecision(ON, "203.0.113.9");
    expect(d.allowed).toBe(false);
    if (d.allowed) throw new Error("expected refusal");
    expect(d.code).toBe("IP_NOT_ALLOWED");
    expect(d.message).toBe(IP_NOT_ALLOWED_MESSAGE);
    expect(d.message).toBe(
      "Sign-in is only allowed from the company's networks. This " +
        "address is not on the list IT has set.",
    );
  });

  it("refuses null and garbage addresses when enabled", () => {
    for (const address of [null, "", "unknown", "10.20.0", "10.20.0.300",
      "not-an-ip", "10.20.0.1/24"]) {
      const d = ipGateDecision(ON, address);
      expect(d.allowed, String(address)).toBe(false);
    }
    expect(ipGateDecision(ON, null).allowed).toBe(false);
  });

  it("allows an IPv4-mapped IPv6 address inside an IPv4 range", () => {
    expect(ipGateDecision(ON, "::ffff:10.20.0.5"))
      .toEqual({ allowed: true });
    expect(ipGateDecision(ON, "::ffff:192.0.2.1").allowed).toBe(false);
  });

  it("does not expose the entries in a refusal", () => {
    const d = ipGateDecision(ON, "203.0.113.9");
    const text = JSON.stringify(d);
    expect(text).not.toContain(HEAD.cidr);
    expect(text).not.toContain(V6.cidr);
    expect(text).not.toContain("10.20.0.0");
    expect(text).not.toContain("2001:db8");
    expect(text).not.toContain("/");
    expect(text).not.toContain(HEAD.label);
  });
});

describe("validateIpSave", () => {
  it("refuses a lock-out when the admin is outside the list", () => {
    const r = validateIpSave(body(true), "203.0.113.9");
    expect(r.ok).toBe(false);
    if (r.ok) throw new Error("expected refusal");
    expect(r.code).toBe("IP_LOCKOUT");
  });

  it("allows the save when the admin is inside the list", () => {
    expect(validateIpSave(body(true), "10.20.0.9")).toEqual({ ok: true });
  });

  it("refuses a lock-out when the admin address is unknown", () => {
    const r = validateIpSave(body(true), null);
    expect(r.ok).toBe(false);
    if (r.ok) throw new Error("expected refusal");
    expect(r.code).toBe("IP_LOCKOUT");
  });

  it("allows a disabled list whatever the admin address", () => {
    expect(validateIpSave(body(false), "203.0.113.9")).toEqual({ ok: true });
    expect(validateIpSave(body(false), null)).toEqual({ ok: true });
  });

  it("refuses a bad CIDR on save with IP_BAD_CIDR", () => {
    for (const cidr of ["10.20.0.15/24", "10.20.0.0/33", "10.20.0.0",
      "2001:db8::/129"]) {
      const r = validateIpSave(body(false, [{ cidr, label: "x" }]),
        "10.20.0.9");
      expect(r.ok, cidr).toBe(false);
      if (r.ok) throw new Error("expected refusal");
      expect(r.code, cidr).toBe("IP_BAD_CIDR");
    }
  });

  it("checks CIDR before lock-out", () => {
    const r = validateIpSave(body(true, [{ cidr: "10.20.0.1/24",
      label: "x" }]), "10.20.0.9");
    expect(r.ok).toBe(false);
    if (r.ok) throw new Error("expected refusal");
    expect(r.code).toBe("IP_BAD_CIDR");
  });

  it("accepts a valid body the schema also accepts", () => {
    const parsed = IpAllowListBody.parse(body(true, [HEAD, V6]));
    expect(validateIpSave(parsed, "2001:db8::9")).toEqual({ ok: true });
  });
});

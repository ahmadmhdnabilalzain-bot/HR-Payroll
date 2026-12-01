import { describe, expect, it } from "vitest";
import {
  ESIGN_DEMO_DESCRIPTION,
  DEMO_FINGERPRINT,
  certificateFor,
  demoProvider,
  routeFor,
  statusAt,
  type SendRequest,
  type SignerLine,
} from "../src/esign-provider";

const signers: SignerLine[] = [
  { order: 1, name: "Layla Haddad", role: "HR manager" },
  { order: 2, name: "Omar Al Mansouri", role: "General manager" },
];

const req = (over: Partial<SendRequest> = {}): SendRequest => ({
  documentId: "doc-001", title: "Warning letter", text: "Line one.",
  signers, seq: 1, ...over,
});

const p = demoProvider();

describe("Demo signature provider: send", () => {
  it("sends and makes a fictional envelope id from the seq", () => {
    const r = p.send(req({ seq: 7 }));
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.envelope.envelopeId).toBe("DEMO-ENV-0007");
    expect(r.envelope.provider).toBe("demo-signature");
    expect(r.envelope.fingerprint).toBe(DEMO_FINGERPRINT);
  });

  it("is pure: the same request gives the same envelope", () => {
    expect(p.send(req())).toEqual(p.send(req()));
  });

  it("refuses an empty signer list, a blank name and a bad order", () => {
    expect(p.send(req({ signers: [] }))).toEqual({ ok: false,
      code: "NO_SIGNERS" });
    expect(p.send(req({ signers: [{ order: 1, name: " ", role: "x" }] })))
      .toEqual({ ok: false, code: "SIGNER_NAME_MISSING" });
    expect(p.send(req({ signers: [signers[1]!, signers[0]!] })))
      .toEqual({ ok: false, code: "SIGNER_ORDER_INVALID" });
  });

  it("refuses empty text and a bad seq", () => {
    expect(p.send(req({ text: "  " }))).toEqual({ ok: false,
      code: "TEXT_EMPTY" });
    expect(p.send(req({ seq: 0 }))).toEqual({ ok: false,
      code: "SEQ_INVALID" });
  });

  it("copies the signers so the caller's list is never shared", () => {
    const list = [...signers];
    const r = p.send(req({ signers: list }));
    expect(r.ok && r.envelope.signers).not.toBe(list);
  });
});

describe("Demo signature provider: status", () => {
  it("moves sent, viewed, signed and then stays signed", () => {
    expect([0, 1, 2, 3].map(statusAt)).toEqual(["sent", "viewed",
      "signed", "signed"]);
    const r = p.send(req());
    if (!r.ok) throw new Error("send failed");
    expect(p.status(r.envelope, 1).state).toBe("viewed");
    expect(p.status(r.envelope, 2)).toEqual({
      envelopeId: r.envelope.envelopeId, state: "signed", reads: 2,
    });
  });
});

describe("Demo signature provider: signed file and certificate", () => {
  it("lists each signer and the envelope in the signed file", () => {
    const r = p.send(req());
    if (!r.ok) throw new Error("send failed");
    const f = p.fetchSigned(r.envelope, { on: "2026-12-01", time: "10:04" });
    expect(f.fileName).toBe("demo-env-0001-signed.txt");
    expect(f.text).toContain("Line one.");
    expect(f.text).toContain("1. Layla Haddad, HR manager");
    expect(f.text).toContain("2. Omar Al Mansouri, General manager");
    expect(f.text).toContain("DEMO-ENV-0001");
  });

  it("builds a record that says it is a record, with each signer", () => {
    const r = p.send(req());
    if (!r.ok) throw new Error("send failed");
    const c = certificateFor(r.envelope, ESIGN_DEMO_DESCRIPTION,
      { on: "2026-12-01", time: "10:04" });
    expect(c.kind).toBe("record");
    expect(c.providerLabel).toBe("Demo signature provider");
    expect(c.connector).toBe("Demo connector");
    expect(c.outcome).toBe("signed");
    expect(c.signers).toHaveLength(2);
    expect(c.signers[0]).toEqual({ order: 1, name: "Layla Haddad",
      role: "HR manager", signedOn: "2026-12-01", signedTime: "10:04" });
  });

  it("uses a 64 hex digit fingerprint with no crypto call", () => {
    expect(DEMO_FINGERPRINT).toMatch(/^[0-9a-f]{64}$/);
  });
});

describe("routeFor: the fallback rule", () => {
  const base = { choice: "provider" as const, enabled: true,
    reachable: true, send: "not-tried" as const };
  it("uses the provider only when every check passes", () => {
    expect(routeFor(base, "demo-signature")).toEqual({ route: "provider",
      provider: "demo-signature" });
  });
  it("keeps built-in signing when the person chose it", () => {
    expect(routeFor({ ...base, choice: "built-in", enabled: false },
      "demo-signature")).toEqual({ route: "built-in", reason: "chosen" });
  });
  it("falls back when the switch is off", () => {
    expect(routeFor({ ...base, enabled: false }, "demo-signature"))
      .toEqual({ route: "built-in", reason: "switched-off" });
  });
  it("falls back when the connector is unavailable", () => {
    expect(routeFor({ ...base, reachable: false }, "demo-signature"))
      .toEqual({ route: "built-in", reason: "unavailable" });
  });
  it("falls back when the send failed", () => {
    expect(routeFor({ ...base, send: "failed" }, "demo-signature"))
      .toEqual({ route: "built-in", reason: "send-failed" });
  });
  it("checks the switch before the connector and the send", () => {
    expect(routeFor({ ...base, enabled: false, reachable: false,
      send: "failed" }, "demo-signature")).toEqual({ route: "built-in",
      reason: "switched-off" });
  });
});

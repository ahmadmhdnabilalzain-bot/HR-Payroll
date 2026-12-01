import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  UaePassLinkRequest,
  UaePassSettings,
  UAEPASS_ERROR_CODES,
} from "@payroll/contract";
import {
  DemoIdentityProvider,
  findPersonByEmiratesId,
  hashEmiratesId,
  linkByEmiratesId,
  maskEmiratesId,
  type LinkOptions,
  type PersonLink,
} from "../src/security/uaepass-demo";

const SALT = "test-salt";
const ON: LinkOptions = { salt: SALT, settings: { enabled: true },
  now: new Date("2026-12-01T09:00:00.000Z") };
const OFF: LinkOptions = { ...ON, settings: { enabled: false } };
const ALI_ID = "784-1990-1234567-1";
const BOB_ID = "784-1985-7654321-8";
const PEOPLE: PersonLink[] = [
  { personId: "p-ali", emiratesIdHash: null },
  { personId: "p-bob", emiratesIdHash: null },
];

describe("maskEmiratesId", () => {
  it("masks a dashed ID down to its last digit", () => {
    expect(maskEmiratesId(ALI_ID)).toBe("784-****-*******-1");
  });

  it("masks plain 15-digit input the same way", () => {
    expect(maskEmiratesId("784199012345671")).toBe("784-****-*******-1");
  });

  it("accepts surrounding spaces", () => {
    expect(maskEmiratesId(`  ${BOB_ID}  `)).toBe("784-****-*******-8");
  });

  it("shows the last digit of a different ID", () => {
    expect(maskEmiratesId(BOB_ID)).toBe("784-****-*******-8");
  });

  it("refuses 14 digits", () => {
    expect(maskEmiratesId("78419901234567")).toBeNull();
  });

  it("refuses 16 digits", () => {
    expect(maskEmiratesId("7841990123456712")).toBeNull();
  });

  it("refuses a prefix other than 784", () => {
    expect(maskEmiratesId("785-1990-1234567-1")).toBeNull();
  });

  it("refuses letters", () => {
    expect(maskEmiratesId("784-19AB-1234567-1")).toBeNull();
  });

  it("refuses empty input", () => {
    expect(maskEmiratesId("")).toBeNull();
  });

  it("refuses dashes in the wrong places", () => {
    expect(maskEmiratesId("7841-990-1234567-1")).toBeNull();
  });
});

describe("hashEmiratesId", () => {
  it("never equals the plaintext digits", () => {
    const hash = hashEmiratesId("784199012345671", SALT);
    expect(hash).not.toBe("784199012345671");
    expect(hash).not.toContain("784199012345671");
    expect(hash).toMatch(/^[0-9a-f]{64}$/);
  });

  it("depends on the salt", () => {
    expect(hashEmiratesId("784199012345671", "a"))
      .not.toBe(hashEmiratesId("784199012345671", "b"));
  });
});

describe("linking and lookup", () => {
  it("links a person and records an audit entry", () => {
    const r = linkByEmiratesId(PEOPLE, ALI_ID, "p-ali", ON);
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.masked).toBe("784-****-*******-1");
    expect(r.audit).toEqual({ action: "uaepass.linked", personId: "p-ali",
      at: "2026-12-01T09:00:00.000Z" });
    const stored = r.people.find((p) => p.personId === "p-ali");
    expect(stored?.emiratesIdHash).toBe(hashEmiratesId("784199012345671",
      SALT));
  });

  it("stores no plaintext anywhere in the people list", () => {
    const r = linkByEmiratesId(PEOPLE, ALI_ID, "p-ali", ON);
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(JSON.stringify(r.people)).not.toContain("784199012345671");
    expect(JSON.stringify(r.people)).not.toContain("1990");
  });

  it("looks a person up by Emirates ID", () => {
    const r = linkByEmiratesId(PEOPLE, ALI_ID, "p-ali", ON);
    if (!r.ok) throw new Error("link failed");
    expect(findPersonByEmiratesId(r.people, ALI_ID, SALT)).toBe("p-ali");
    expect(findPersonByEmiratesId(r.people, "784-1990-1234567-1", SALT))
      .toBe("p-ali");
  });

  it("returns null for an unknown ID", () => {
    expect(findPersonByEmiratesId(PEOPLE, BOB_ID, SALT)).toBeNull();
  });

  it("returns null for a malformed ID", () => {
    expect(findPersonByEmiratesId(PEOPLE, "not-an-id", SALT)).toBeNull();
  });

  it("returns null when the salt differs", () => {
    const r = linkByEmiratesId(PEOPLE, ALI_ID, "p-ali", ON);
    if (!r.ok) throw new Error("link failed");
    expect(findPersonByEmiratesId(r.people, ALI_ID, "other")).toBeNull();
  });

  it("accepts the same ID again for the same person", () => {
    const first = linkByEmiratesId(PEOPLE, ALI_ID, "p-ali", ON);
    if (!first.ok) throw new Error("link failed");
    const again = linkByEmiratesId(first.people, ALI_ID, "p-ali", ON);
    expect(again.ok).toBe(true);
  });

  it("refuses to relink a person to a different identity", () => {
    const first = linkByEmiratesId(PEOPLE, ALI_ID, "p-ali", ON);
    if (!first.ok) throw new Error("link failed");
    const r = linkByEmiratesId(first.people, BOB_ID, "p-ali", ON);
    expect(r).toEqual({ ok: false, code: "UAEPASS_ALREADY_LINKED" });
  });

  it("keeps the original link after a refused relink", () => {
    const first = linkByEmiratesId(PEOPLE, ALI_ID, "p-ali", ON);
    if (!first.ok) throw new Error("link failed");
    linkByEmiratesId(first.people, BOB_ID, "p-ali", ON);
    expect(findPersonByEmiratesId(first.people, ALI_ID, SALT))
      .toBe("p-ali");
    expect(findPersonByEmiratesId(first.people, BOB_ID, SALT)).toBeNull();
  });

  it("refuses an ID already held by another person", () => {
    const first = linkByEmiratesId(PEOPLE, ALI_ID, "p-ali", ON);
    if (!first.ok) throw new Error("link failed");
    const r = linkByEmiratesId(first.people, ALI_ID, "p-bob", ON);
    expect(r).toEqual({ ok: false, code: "UAEPASS_ID_IN_USE" });
  });

  it("refuses a malformed ID with UAEPASS_ID_INVALID", () => {
    const r = linkByEmiratesId(PEOPLE, "784-19", "p-ali", ON);
    expect(r).toEqual({ ok: false, code: "UAEPASS_ID_INVALID" });
  });

  it("refuses everything while the switch is off", () => {
    const r = linkByEmiratesId(PEOPLE, ALI_ID, "p-ali", OFF);
    expect(r).toEqual({ ok: false, code: "UAEPASS_DISABLED" });
  });

  it("leaves the people list unchanged when refused", () => {
    const before = JSON.stringify(PEOPLE);
    linkByEmiratesId(PEOPLE, ALI_ID, "p-ali", OFF);
    expect(JSON.stringify(PEOPLE)).toBe(before);
  });

  it("defaults the switch to off in the contract", () => {
    expect(UaePassSettings.parse({})).toEqual({ enabled: false });
  });

  it("validates a link request body", () => {
    expect(UaePassLinkRequest.safeParse({ emiratesId: ALI_ID }).success)
      .toBe(true);
    expect(UaePassLinkRequest.safeParse({ emiratesId: "12" }).success)
      .toBe(false);
  });

  it("names the demo error codes", () => {
    expect(UAEPASS_ERROR_CODES).toContain("UAEPASS_DISABLED");
    expect(UAEPASS_ERROR_CODES).toContain("UAEPASS_NOT_LINKED");
  });
});

describe("DemoIdentityProvider", () => {
  it("issues a fictional subject per code, stable across calls", () => {
    const p = new DemoIdentityProvider();
    const a = p.complete("code-a");
    const b = p.complete("code-b");
    expect(a.subject).toBe("demo-subject-1");
    expect(b.subject).toBe("demo-subject-2");
    expect(p.complete("code-a")).toEqual(a);
    expect(a.email.endsWith("@example.test")).toBe(true);
  });

  it("records every call it receives", () => {
    const p = new DemoIdentityProvider();
    p.authorize("st-1");
    p.complete("code-a");
    expect(p.calls).toEqual([{ op: "authorize", arg: "st-1" },
      { op: "complete", arg: "code-a" }]);
  });

  it("builds a local authorise path, never an absolute URL", () => {
    const url = new DemoIdentityProvider().authorize("st 1");
    expect(url.startsWith("/demo/uae-pass/authorize?state=")).toBe(true);
    expect(url).not.toMatch(/^https?:/);
  });
});

describe("network-free demo module", () => {
  const src = readFileSync(new URL(
    "../src/security/uaepass-demo.ts", import.meta.url), "utf8");

  it("does not import node:http or node:https", () => {
    expect(src).not.toContain("node:http");
    expect(src).not.toContain("node:https");
  });

  it("does not call fetch", () => {
    expect(src).not.toMatch(/\bfetch\s*\(/);
  });

  it("does not reach the OIDC HTTP client", () => {
    expect(src).not.toContain("oidc-http");
    expect(src).not.toContain("channels/ports");
  });
});

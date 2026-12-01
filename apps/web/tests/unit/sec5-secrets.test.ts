import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { beforeEach, describe, expect, it } from "vitest";
import { openCandLink } from "../../src/candidateportal/access";
import {
  CAND_INITIAL,
  type CandLink,
  type CandSlice,
} from "../../src/candidateportal/state";
import type { CandidateRecord } from "../../src/candidateportal/model";
import { FEATURE_OFF, type FeatureOnSlice }
  from "../../src/feature-switch/mirror";
import { digestOf, randomHex } from "../../src/lib/secrets";
import { newCandToken } from "../../src/candidateportal/token";
import { newToken } from "../../src/preboarding/token";
import { newWebhookSecret, maskSecret }
  from "../../src/setup/access/hookSign";
import { ACCESS_INITIAL, reduceAccess } from "../../src/setup/access/state";
import { urlProblem } from "../../src/setup/access/hookUrl";
import { newFeedSecret } from "../../src/reports/builder/feed-preview";
import { linkOf } from "../../src/notify/email/channel";
import { gapAudit } from "../../src/demo/audit-gaps";
import { concernDoc } from "../../src/intel/people/docs";
import {
  caseForKey,
  DEMO_KEYS,
  DemoWhistlePort,
  initialWhistle,
  whistleStore,
} from "../../src/intel/people/whistle";

/*
 * Guessable secrets and tokens, and unsafe links. Each block names the
 * finding it closes (sec-5 review, items A to E).
 */

const TODAY = "2026-12-01";

/** FNV-1a 32-bit: the unkeyed hash the old link check used. */
function fnv1a(text: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i += 1) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h;
}

describe("A: webhook signing secrets are random and never kept", () => {
  it("two endpoints get different secrets of 32 random bytes", () => {
    const a = newWebhookSecret();
    const b = newWebhookSecret();
    expect(a).not.toBe(b);
    expect(a).toMatch(/^whsec_demo_[0-9a-f]{64}$/);
    expect(b).toMatch(/^whsec_demo_[0-9a-f]{64}$/);
  });

  it("after creation the state holds the digest and the hint, not the secret",
    () => {
      const secret = newWebhookSecret();
      const stamp = { by: "emp-001", role: "IT", on: "2026-12-01" };
      const s = reduceAccess(ACCESS_INITIAL, { type: "hook-add", hook: {
        id: "hook-n3", name: "Demo", url: "https://h.example.com/x",
        events: ["employee.created"], secretMasked: maskSecret(secret),
        secretDigest: digestOf(secret), byId: "emp-001", stamp } });
      const text = JSON.stringify(s);
      expect(text).not.toContain(secret);
      expect(text).toContain(digestOf(secret));
      expect(text).toContain(secret.slice(-4));
    });

  it("the audit lines for creating and showing the secret carry no secret",
    () => {
      const secret = newWebhookSecret();
      const stamp = { by: "emp-001", role: "IT", on: "2026-12-01" };
      const c = { who: "emp-001", make: (action: string, area: string,
        subject: unknown, summary: string) => ({ action, area, subject,
        summary }) };
      const lines = [
        gapAudit({ type: "hook-secret-shown", id: "hook-n3", stamp }, c as
          never),
        gapAudit({ type: "hook-add", hook: { id: "hook-n3", name: "x",
          url: "https://a.example/x", events: [], secretMasked:
          maskSecret(secret), secretDigest: digestOf(secret), byId: "emp-001",
          stamp } }, c as never),
      ];
      expect(JSON.stringify(lines)).not.toContain(secret);
    });
});

describe("B: feed secrets are random and only a digest is kept", () => {
  it("each feed token gets a fresh 32-byte secret", () => {
    const a = newFeedSecret();
    const b = newFeedSecret();
    expect(a).not.toBe(b);
    expect(a).toMatch(/^hrk_demo_[0-9a-f]{64}$/);
  });

  it("the digest is SHA-256 in full (64 hex digits)", () => {
    expect(digestOf("abc")).toBe(
      "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad");
  });
});

describe("C: link tokens are checked on a full SHA-256 digest", () => {
  it("stores a 64-digit SHA-256 digest, never the 32-bit hash", () => {
    const t = newCandToken();
    expect(t).toMatch(/^cand_[0-9a-f]{32}$/);
    expect(digestOf(t)).toMatch(/^[0-9a-f]{64}$/);
    expect(newToken()).toMatch(/^pre_[0-9a-f]{32}$/);
  });

  it("refuses a different token that has the same FNV-1a value", () => {
    // Birthday search for two tokens with one FNV-1a value. About 2^16
    // tries are enough; the search is deterministic.
    const seen = new Map<number, string>();
    let x = "";
    let y = "";
    for (let i = 0; y === ""; i += 1) {
      const t = `cand_${i.toString(16).padStart(32, "0")}`;
      const h = fnv1a(t);
      const prior = seen.get(h);
      if (prior !== undefined) { x = prior; y = t; } else seen.set(h, t);
    }
    expect(x).not.toBe(y);
    expect(fnv1a(x)).toBe(fnv1a(y));
    const record: CandidateRecord = { id: "cl-1", status: "interviewing",
      interviews: [], messages: [], requests: [], audit: [] };
    const link: CandLink = { id: "cl-1", candId: "cand-1",
      name: "Test Candidate", tokenHash: digestOf(x), expiresOn: "2026-12-20",
      stopped: false, record };
    const s: CandSlice & FeatureOnSlice = { ...CAND_INITIAL,
      featureOn: { ...FEATURE_OFF, candidate: true }, candLinks: [link] };
    expect(openCandLink(s, x, TODAY)?.id).toBe("cl-1");
    expect(openCandLink(s, y, TODAY)).toBeNull();
  });
});

describe("D: webhook addresses refuse private and disguised hosts", () => {
  const refused: [string, string][] = [
    ["https://[::ffff:127.0.0.1]/x", "private"],
    ["https://[::ffff:10.0.0.1]/x", "private"],
    ["https://[::ffff:192.168.1.1]/x", "private"],
    ["https://[::ffff:169.254.10.10]/x", "private"],
    ["https://[::ffff:172.16.0.1]/x", "private"],
    ["https://[::ffff:100.64.0.1]/x", "private"],
    ["https://[::ffff:0:0]/x", "private"],
    ["https://[::]/x", "private"],
    ["https://[fe80::1]/x", "private"],
    ["https://[febf::1]/x", "private"],
    ["https://[fd12:3456::1]/x", "private"],
    ["https://[::127.0.0.1]/x", "private"],
    ["https://[64:ff9b::7f00:1]/x", "private"],
    ["https://2130706433/x", "private"],
    ["https://0x7f000001/x", "private"],
    ["https://0177.0.0.1/x", "private"],
    ["https://127.1/x", "private"],
    ["https://localhost./x", "local"],
  ];
  it.each(refused)("refuses %s", (url, want) => {
    expect(urlProblem(url)).toBe(want);
  });

  it.each([
    ["https://[::ffff:8.8.8.8]/x"],
    ["https://[2001:4860:4860::8888]/x"],
    ["https://8.8.4.4/x"],
  ])("allows %s", (url) => {
    expect(urlProblem(url)).toBeNull();
  });
});

describe("E: a mail link must be an in-app link", () => {
  it("keeps an in-app link and falls back for anything else", () => {
    const kind = "payslip-ready";
    const def = linkOf(kind, {});
    expect(def.startsWith("#/")).toBe(true);
    expect(linkOf(kind, { link: "#/time-off" })).toBe("#/time-off");
    expect(linkOf(kind, { link: "javascript:alert(1)" })).toBe(def);
    expect(linkOf(kind, { link: "https://evil.example/x" })).toBe(def);
    expect(linkOf(kind, { link: "//evil.example/x" })).toBe(def);
    expect(linkOf(kind, { link: "#/x\njavascript:alert(1)" })).toBe(def);
  });
});

describe("the random helper is the only source", () => {
  it("returns hex of the requested length from the CSPRNG", () => {
    expect(randomHex(16)).toMatch(/^[0-9a-f]{32}$/);
    expect(randomHex(32)).toMatch(/^[0-9a-f]{64}$/);
  });
});

describe("F: whistleblower case keys are random and never kept", () => {
  beforeEach(() => whistleStore.reset());

  it("two reports get different 128-bit keys, even with the same text",
    async () => {
      const port = new DemoWhistlePort();
      const a = await port.open("fraud", "Same text.", TODAY);
      const b = await port.open("fraud", "Same text.", TODAY);
      expect(a.key).not.toBe(b.key);
      expect(a.key).toMatch(/^WB-([0-9A-F]{4}-){7}[0-9A-F]{4}$/);
      expect(b.key).toMatch(/^WB-([0-9A-F]{4}-){7}[0-9A-F]{4}$/);
    });

  it("stores the SHA-256 digest of the key, never the key", async () => {
    const port = new DemoWhistlePort();
    const { key, caseId } = await port.open("fraud", "Duplicate.", TODAY);
    const c = whistleStore.get().cases.find((x) => x.id === caseId);
    expect(c?.keyDigest).toBe(digestOf(key));
    expect(c?.keyDigest).toMatch(/^[0-9a-f]{64}$/);
    expect(JSON.stringify(whistleStore.get())).not.toContain(key);
    const seeded = initialWhistle().cases;
    expect(seeded[0]?.keyDigest).toBe(digestOf(DEMO_KEYS[0]));
    expect(seeded[1]?.keyDigest).toBe(digestOf(DEMO_KEYS[1]));
    expect((await port.read(DEMO_KEYS[0]))?.id).toBe("CS-0001");
    expect((await port.read(key.toLowerCase()))?.id).toBe(caseId);
  });

  it("a different key with the same 32-bit FNV value does not open a case",
    () => {
      // Birthday search for two keys with one 32-bit FNV-1a value. About
      // 2^16 tries are enough; the search is deterministic.
      const seen = new Map<number, string>();
      let x = "";
      let y = "";
      for (let i = 0; y === ""; i += 1) {
        const k = `WB-${i.toString(16).padStart(32, "0").toUpperCase()}`;
        const h = fnv1a(k);
        const prior = seen.get(h);
        if (prior !== undefined) { x = prior; y = k; } else seen.set(h, k);
      }
      expect(x).not.toBe(y);
      expect(fnv1a(x)).toBe(fnv1a(y));
      const base = initialWhistle().cases[0]!;
      const cases = [{ ...base, keyDigest: digestOf(x) }];
      expect(caseForKey(cases, x)).toBe(cases[0]);
      expect(caseForKey(cases, y)).toBeUndefined();
    });

  it("the key is in no state copy, responder view or export", async () => {
    const port = new DemoWhistlePort();
    const { key, caseId } = await port.open("fraud", "Duplicate.", TODAY);
    await port.reply(key, "More detail.", TODAY);
    const c = whistleStore.get().cases.find((x) => x.id === caseId)!;
    const digest = digestOf(key);
    // The live store holds the digest, never the key.
    expect(JSON.stringify(whistleStore.get())).not.toContain(key);
    expect(JSON.stringify(whistleStore.get())).toContain(digest);
    // Responders' list and the concern summary hold neither.
    for (const text of [JSON.stringify(await port.list()),
      JSON.stringify(concernDoc(c))]) {
      expect(text).not.toContain(key);
      expect(text).not.toContain(digest);
    }
    // The demo's kept copy is built from the demo state; the case store is
    // not part of it, and the responder screen never names the digest.
    const src = (f: string): string => readFileSync(resolve(process.cwd(),
      "src", f), "utf8");
    expect(src("demo/persist.ts")).not.toMatch(/whistle/);
    expect(src("demo/state.tsx")).not.toMatch(/whistle/);
    expect(src("intel/people/Concerns.tsx")).not.toMatch(/keyDigest/);
  });
});

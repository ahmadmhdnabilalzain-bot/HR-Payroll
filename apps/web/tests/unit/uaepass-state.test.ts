import { FEATURE_OFF } from "../../src/feature-switch/mirror";
import { describe, expect, it } from "vitest";
import {
  DEMO_UAEPASS_HASH, DEMO_UAEPASS_ID, UAEPASS_INITIAL, emiratesIdHash,
  linkPerson, normaliseEmiratesId, personForIdentity, reduceUaePass,
  reduceUaePassSlice, seedUaePass, uaePassAudit, type UaePassState,
} from "../../src/shell/uaepass-state";
import { en } from "../../src/i18n/en";
import { ar } from "../../src/i18n/ar";
import { readWeb } from "../helpers/files";

const DAY = "2026-12-01";
/** SHA-256 of the whole ID 784199012345671 (the demo identity). */
const H1 = DEMO_UAEPASS_HASH;
/** SHA-256 of 784199012345672: the same last-but-one digits, one differs. */
const H2 = "b0f2d92e929a9be093babaafe4f23b3f8444f198c6466883b8f21b8a4ada6be5";
const LINK = { type: "uaepass-link" as const, personId: "p-ali", idHash: H1 };
const ON = true;
const OFF = false;

describe("UAE Pass: the Feature switches setting is the only switch", () => {
  it("has no on/off flag of its own: state holds the links only", () => {
    expect(UAEPASS_INITIAL).toEqual({ links: [] });
  });

  it("refuses a link through the slice while the feature is off", () => {
    const s = { uaePass: UAEPASS_INITIAL,
      featureOn: { ...FEATURE_OFF, "uae-pass": false } };
    expect(reduceUaePassSlice(s, LINK)).toBe(s);
    // With no feature slice at all, the switch is off too.
    const bare = { uaePass: UAEPASS_INITIAL };
    expect(reduceUaePassSlice(bare, LINK)).toBe(bare);
  });

  it("links through the slice once the feature is on", () => {
    const s = reduceUaePassSlice({ uaePass: UAEPASS_INITIAL,
      featureOn: { ...FEATURE_OFF, "uae-pass": true } }, LINK);
    expect(s.uaePass.links).toEqual([{ personId: "p-ali", idHash: H1 }]);
  });

  it("writes an audit line for a link, naming no ID and no hash", () => {
    const line = uaePassAudit(LINK, fakeCtx("Lina"));
    expect(line?.action).toBe("auth.uaepass-linked");
    expect(line?.summary).toBe("Lina linked a demo person to an Emirates " +
      "ID (hashed).");
    expect(line?.summary).not.toContain(H1);
  });
});

/** An audit context that keeps what the page would write. */
function fakeCtx(who: string) {
  return { s: {} as never, d: {} as never, who,
    make: (action: string, area: string, subject: object, summary: string) =>
      ({ action, area, subject, summary, actorId: "x", on: DAY }) as never };
}

describe("linking a demo person by the hash of the whole ID", () => {
  it("refuses every link while the feature is off", () => {
    expect(linkPerson(UAEPASS_INITIAL, "p-ali", H1, OFF))
      .toEqual({ ok: false, code: "UAEPASS_DISABLED" });
  });

  it("links a person by the hash only, never the digits", () => {
    const r = linkPerson(UAEPASS_INITIAL, "p-ali", H1, ON);
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.state.links).toEqual([{ personId: "p-ali", idHash: H1 }]);
    expect(JSON.stringify(r.state)).not.toMatch(/\d{15}/);
  });

  it("accepts the same ID again for the same person", () => {
    const first = linkPerson(UAEPASS_INITIAL, "p-ali", H1, ON);
    if (!first.ok) throw new Error("link failed");
    const again = linkPerson(first.state, "p-ali", H1, ON);
    expect(again.ok).toBe(true);
    if (again.ok) expect(again.state.links).toHaveLength(1);
  });

  it("refuses to relink a person to a different identity", () => {
    const first = linkPerson(UAEPASS_INITIAL, "p-ali", H1, ON);
    if (!first.ok) throw new Error("link failed");
    expect(linkPerson(first.state, "p-ali", H2, ON))
      .toEqual({ ok: false, code: "UAEPASS_ALREADY_LINKED" });
  });

  it("refuses an ID already held by another person", () => {
    const first = linkPerson(UAEPASS_INITIAL, "p-ali", H1, ON);
    if (!first.ok) throw new Error("link failed");
    expect(linkPerson(first.state, "p-bob", H1, ON))
      .toEqual({ ok: false, code: "UAEPASS_ID_IN_USE" });
  });

  it("leaves state unchanged on refusal through the reducer", () => {
    const first = linkPerson(UAEPASS_INITIAL, "p-ali", H1, ON);
    if (!first.ok) throw new Error("link failed");
    const before: UaePassState = first.state;
    expect(reduceUaePass(before,
      { type: "uaepass-link", personId: "p-ali", idHash: H2 }, ON))
      .toBe(before);
  });

  it("a refused link returns the same slice, so no audit line follows", () => {
    // The store writes an audit line only when the reducer returns a new
    // object (demo/state.tsx dispatch: `next === s ? null`).
    const s = { uaePass: UAEPASS_INITIAL,
      featureOn: { ...FEATURE_OFF, "uae-pass": true } };
    const linked = reduceUaePassSlice(s, LINK);
    expect(reduceUaePassSlice(linked, { ...LINK, idHash: H2 }))
      .toBe(linked);
    expect(reduceUaePassSlice(linked, { ...LINK, personId: "p-bob" }))
      .toBe(linked);
  });
});

describe("the identity the provider returns decides the person", () => {
  const linked = seedUaePass({ uaePass: UAEPASS_INITIAL }, "p-ali").uaePass;

  it("the demo link is seeded to the given person, by the hash", () => {
    expect(linked.links).toEqual([{ personId: "p-ali", idHash: H1 }]);
  });

  it("the precomputed demo hash is the SHA-256 of the demo ID", async () => {
    expect(await emiratesIdHash(DEMO_UAEPASS_ID)).toBe(H1);
  });

  it("the same ID written dashed hashes to the same value", async () => {
    expect(await emiratesIdHash("784-1990-1234567-1")).toBe(H1);
  });

  it("an ID that shares the last digit is not a match", () => {
    // 784199012345681 ends in 1, as the demo ID does. The old masked check
    // (784-****-*******-1) called them alike; the full hash does not.
    const sameLastDigit =
      "1915140aba208981ffdbf106e6a4d5d1d06beef360335b23b2fc800654e275c8";
    expect(personForIdentity(linked, sameLastDigit, [])).toBeNull();
    expect(personForIdentity(linked, H2, [])).toBeNull();
  });

  it("the full-ID match names the linked person", () => {
    expect(personForIdentity(linked, H1, [])).toBe("p-ali");
  });

  it("a linked person who is leaving cannot sign in this way", () => {
    expect(personForIdentity(linked, H1, ["p-ali"])).toBeNull();
  });

  it("an unlinked identity is refused", () => {
    expect(personForIdentity(UAEPASS_INITIAL, H1, [])).toBeNull();
  });

  it("no hash is made for input that is not an ID", async () => {
    expect(await emiratesIdHash("not an id")).toBeNull();
  });
});

describe("Emirates ID input", () => {
  it("reads the dashed form to 15 digits", () => {
    expect(normaliseEmiratesId("784-1990-1234567-1"))
      .toBe("784199012345671");
  });

  it("reads plain 15 digits", () => {
    expect(normaliseEmiratesId("784199012345671"))
      .toBe("784199012345671");
  });

  it("refuses 14 digits, letters, a wrong prefix and empty input", () => {
    expect(normaliseEmiratesId("78419901234567")).toBeNull();
    expect(normaliseEmiratesId("784-19AB-1234567-1")).toBeNull();
    expect(normaliseEmiratesId("785199012345671")).toBeNull();
    expect(normaliseEmiratesId("")).toBeNull();
  });
});

describe("UAE Pass words", () => {
  const words = en.secUaePass;
  const arWords = ar.secUaePass;

  it("has identical keys in English and Arabic", () => {
    expect(Object.keys(arWords).sort()).toEqual(Object.keys(words).sort());
  });

  it("has no empty words", () => {
    for (const key of Object.keys(words) as (keyof typeof words)[]) {
      expect(words[key].trim()).not.toBe("");
      expect(arWords[key].trim()).not.toBe("");
    }
  });

  it("names the button exactly, with Demo connector", () => {
    expect(words.buttonLabel)
      .toBe("Sign in with UAE Pass (Demo connector)");
    expect(words.demoNote).toContain("Demo connector");
  });

  it("refuses with one plain message, naming no part that failed", () => {
    expect(words.errNoMatch).not.toMatch(/ID|link|leav|match|linked/i);
  });

  it("points the status view at Feature switches", () => {
    expect(words.featureHelp).toContain("Setup > Feature switches");
    expect(words.featureLink).toBe("Open Feature switches");
  });

  it("uses none of the banned words", () => {
    const all = [...Object.values(words), ...Object.values(arWords)]
      .join(" ");
    expect(all.toLowerCase()).not.toContain("approved");
  });

  it("keeps the UAE Pass file free of contact with the real service", () => {
    const src = readWeb("src/shell/uaepass-state.ts");
    expect(src).not.toMatch(/\bfetch\s*\(/);
    expect(src).not.toContain("uaepass.ae");
  });
});

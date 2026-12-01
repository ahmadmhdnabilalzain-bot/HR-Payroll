import { describe, expect, it } from "vitest";
import {
  UAEPASS_INITIAL, linkPerson, maskedEmiratesId, normaliseEmiratesId,
  reduceUaePass, uaePassAudit, type UaePassState,
} from "../../src/shell/uaepass-state";
import { en } from "../../src/i18n/en";
import { ar } from "../../src/i18n/ar";
import { readWeb } from "../helpers/files";

const ON: UaePassState = { ...UAEPASS_INITIAL, enabled: true };
const DAY = "2026-12-01";
const H1 = "784-****-*******-1";
const H2 = "784-****-*******-2";

describe("UAE Pass switch", () => {
  it("is off by default", () => {
    expect(UAEPASS_INITIAL.enabled).toBe(false);
    expect(UAEPASS_INITIAL.links).toEqual([]);
  });

  it("turns on", () => {
    const s = reduceUaePass(UAEPASS_INITIAL,
      { type: "uaepass-switch", enabled: true });
    expect(s.enabled).toBe(true);
  });

  it("does not change when set to its current value", () => {
    const s = reduceUaePass(UAEPASS_INITIAL,
      { type: "uaepass-switch", enabled: false });
    expect(s).toBe(UAEPASS_INITIAL);
  });

  it("does not mutate the state it was given", () => {
    const before = JSON.stringify(UAEPASS_INITIAL);
    reduceUaePass(UAEPASS_INITIAL,
      { type: "uaepass-switch", enabled: true });
    expect(JSON.stringify(UAEPASS_INITIAL)).toBe(before);
  });

  it("writes an audit line for the switch, naming no ID", () => {
    const line = uaePassAudit({ type: "uaepass-switch", enabled: true },
      fakeCtx("Lina"));
    expect(line?.action).toBe("auth.uaepass-switch");
    expect(line?.summary).toBe("Lina switched on UAE Pass sign-in (demo " +
      "connector).");
  });
});

/** An audit context that keeps what the page would write. */
function fakeCtx(who: string) {
  return { s: {} as never, d: {} as never, who,
    make: (action: string, area: string, subject: object, summary: string) =>
      ({ action, area, subject, summary, actorId: "x", on: DAY }) as never };
}

describe("linking a demo person", () => {
  it("refuses every link while the switch is off", () => {
    expect(linkPerson(UAEPASS_INITIAL, "p-ali", H1))
      .toEqual({ ok: false, code: "UAEPASS_DISABLED" });
  });

  it("links a person by the masked ID only", () => {
    const r = linkPerson(ON, "p-ali", H1);
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.state.links).toEqual([{ personId: "p-ali", maskedId: H1 }]);
    expect(JSON.stringify(r.state)).not.toMatch(/\d{15}/);
  });

  it("writes an audit line for the link, naming no ID", () => {
    const line = uaePassAudit({ type: "uaepass-link", personId: "p-ali",
      maskedId: H1 }, fakeCtx("Lina"));
    expect(line?.action).toBe("auth.uaepass-linked");
    expect(line?.summary).not.toContain("784");
  });

  it("accepts the same ID again for the same person", () => {
    const first = linkPerson(ON, "p-ali", H1);
    if (!first.ok) throw new Error("link failed");
    const again = linkPerson(first.state, "p-ali", H1);
    expect(again.ok).toBe(true);
    if (again.ok) expect(again.state.links).toHaveLength(1);
  });

  it("refuses to relink a person to a different identity", () => {
    const first = linkPerson(ON, "p-ali", H1);
    if (!first.ok) throw new Error("link failed");
    expect(linkPerson(first.state, "p-ali", H2))
      .toEqual({ ok: false, code: "UAEPASS_ALREADY_LINKED" });
  });

  it("refuses an ID already held by another person", () => {
    const first = linkPerson(ON, "p-ali", H1);
    if (!first.ok) throw new Error("link failed");
    expect(linkPerson(first.state, "p-bob", H1))
      .toEqual({ ok: false, code: "UAEPASS_ID_IN_USE" });
  });

  it("leaves state unchanged on refusal through the reducer", () => {
    const first = linkPerson(ON, "p-ali", H1);
    if (!first.ok) throw new Error("link failed");
    expect(reduceUaePass(first.state,
      { type: "uaepass-link", personId: "p-ali", maskedId: H2 }))
      .toBe(first.state);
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

  it("masks to the last digit only", () => {
    expect(maskedEmiratesId("784199012345671"))
      .toBe("784-****-*******-1");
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

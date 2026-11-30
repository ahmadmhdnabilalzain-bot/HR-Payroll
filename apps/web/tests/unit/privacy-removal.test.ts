import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { anonymisePerson } from "@payroll/engine";
import { buildPrivacySource } from "../../src/setup/privacy/source";
import {
  REMOVAL_INITIAL,
  chainState,
  policyOn,
  pseudonyms,
  reduceRemoval,
  waitingAsk,
  whyNot,
  type RemovalDraft,
  type RemovalSlice,
} from "../../src/setup/privacy/removal";
import { removalAudit } from "../../src/setup/privacy/removal-audit";
import {
  CATEGORY_HANDLING,
  handlingOf,
  retentionOf,
} from "../../src/setup/privacy/removal-data";
import {
  WORDS,
  say,
  type WordKey,
} from "../../src/setup/privacy/removal-words";
import { amountsHidden } from "../../src/ui/mask";

const HR = { by: "emp-hr", role: "hr" as const, on: "2026-10-27" };
const GM = { by: "emp-gm", role: "gm" as const, on: "2026-10-27" };
const IT = { by: "emp-it", role: "it" as const, on: "2026-10-27" };

const run = (events: RemovalDraft[], base = false): RemovalSlice =>
  events.reduce<RemovalSlice>((s, e) => reduceRemoval(s,
    { type: "removal", event: e }, base), REMOVAL_INITIAL);

const turnOn: RemovalDraft[] = [
  { ...HR, kind: "policy-ask", to: true, reason: "Client policy" },
  { ...GM, kind: "policy-decide", of: 1, verdict: "sign", note: "" },
];

describe("removal on request: the policy", () => {
  it("is off by default and the client's default is respected", () => {
    expect(policyOn([], false)).toBe(false);
    expect(policyOn([], true)).toBe(true);
  });

  it("HR asks with a reason, the General manager signs it off", () => {
    let s = run([turnOn[0]!]);
    expect(waitingAsk(s.removalLog)?.to).toBe(true);
    expect(policyOn(s.removalLog, false)).toBe(false);
    s = run(turnOn);
    expect(policyOn(s.removalLog, false)).toBe(true);
    expect(waitingAsk(s.removalLog)).toBeUndefined();
  });

  it("refuses the wrong role, no reason, same value, same person", () => {
    const s = REMOVAL_INITIAL;
    expect(whyNot(s, false, { ...GM, kind: "policy-ask", to: true,
      reason: "x" })).toBe("role");
    expect(whyNot(s, false, { ...IT, kind: "policy-ask", to: true,
      reason: "x" })).toBe("role");
    expect(whyNot(s, false, { ...HR, kind: "policy-ask", to: true,
      reason: " " })).toBe("reason");
    expect(whyNot(s, false, { ...HR, kind: "policy-ask", to: false,
      reason: "x" })).toBe("same");
    const asked = run([turnOn[0]!]);
    expect(whyNot(asked, false, { ...HR, kind: "policy-ask", to: true,
      reason: "x" })).toBe("waiting");
    expect(whyNot(asked, false, { ...GM, by: HR.by,
      kind: "policy-decide", of: 1, verdict: "sign", note: "" }))
      .toBe("same-person");
    expect(whyNot(asked, false, { ...GM, kind: "policy-decide", of: 1,
      verdict: "decline", note: "" })).toBe("note");
    expect(whyNot(asked, false, { ...HR, kind: "policy-decide", of: 1,
      verdict: "sign", note: "" })).toBe("role");
  });

  it("a declined ask leaves the setting as it was", () => {
    const s = run([turnOn[0]!, { ...GM, kind: "policy-decide", of: 1,
      verdict: "decline", note: "Not now" }]);
    expect(policyOn(s.removalLog, false)).toBe(false);
  });

  it("a refused event changes nothing", () => {
    const s = run([{ ...IT, kind: "policy-ask", to: true, reason: "x" }]);
    expect(s).toBe(REMOVAL_INITIAL);
  });
});

describe("removal on request: a person's chain", () => {
  const sign = (who: typeof HR | typeof GM): RemovalDraft => ({ ...who,
    kind: "step", request: "dsr-003", verdict: "sign", note: "" });
  const anon: RemovalDraft = { ...GM, kind: "anonymise",
    request: "dsr-003", employeeId: "emp-014",
    pseudonym: "Former employee 0014" };

  it("is refused while the policy is off", () => {
    expect(whyNot(REMOVAL_INITIAL, false, sign(HR))).toBe("off");
    expect(whyNot(REMOVAL_INITIAL, false, anon)).toBe("off");
  });

  it("goes HR, then the General manager, then anonymises", () => {
    let s = run(turnOn);
    expect(chainState(s.removalLog, "dsr-003")).toBe("hr");
    expect(whyNot(s, false, sign(GM))).toBe("role");
    expect(whyNot(s, false, anon)).toBe("not-signed");
    s = run([...turnOn, sign(HR)]);
    expect(chainState(s.removalLog, "dsr-003")).toBe("gm");
    expect(whyNot(s, false, sign(HR))).toBe("role");
    s = run([...turnOn, sign(HR), sign(GM)]);
    expect(chainState(s.removalLog, "dsr-003")).toBe("signed");
    s = run([...turnOn, sign(HR), sign(GM), anon]);
    expect(chainState(s.removalLog, "dsr-003")).toBe("anonymised");
    expect(pseudonyms(s.removalLog).get("emp-014"))
      .toBe("Former employee 0014");
    expect(whyNot(s, false, anon)).toBe("anonymised");
    expect(whyNot(s, false, sign(HR))).toBe("done");
  });

  it("the same person cannot sign both steps", () => {
    const s = run([...turnOn, sign(HR)]);
    expect(whyNot(s, false, { ...sign(GM), by: HR.by })).toBe("same-person");
  });

  it("a decline needs a note and ends the chain", () => {
    const decline: RemovalDraft = { ...HR, kind: "step",
      request: "dsr-003", verdict: "decline", note: "" };
    expect(whyNot(run(turnOn), false, decline)).toBe("note");
    const s = run([...turnOn, { ...decline, note: "Legal hold" }]);
    expect(chainState(s.removalLog, "dsr-003")).toBe("declined");
    expect(whyNot(s, false, sign(GM))).toBe("done");
  });
});

describe("removal on request: audit lines", () => {
  const make = (action: string, area: string, subject: object,
    summary: string) => ({ action, area, subject, summary });
  const ctx = { make, who: "Rana Haddad", s: {}, d: {} } as never;

  it("writes one line per step, with no name and no amount", () => {
    const events: RemovalDraft[] = [...turnOn,
      { ...HR, kind: "step", request: "dsr-003", verdict: "sign",
        note: "" },
      { ...GM, kind: "anonymise", request: "dsr-003",
        employeeId: "emp-014", pseudonym: "Former employee 0014" }];
    const lines = events.map((e) => removalAudit({ type: "removal",
      event: e }, ctx) as unknown as { action: string; summary: string });
    expect(lines.map((x) => x.action)).toEqual([
      "setup.removal-policy-asked", "setup.removal-policy-signed",
      "setup.removal-signed", "setup.person-anonymised"]);
    for (const l of lines) {
      expect(l.summary).not.toMatch(/AED|\d+\.\d\d|Whitfield/);
      expect(l.summary).not.toMatch(/\bapprov/i);
    }
  });
});

describe("removal on request: the demo person", () => {
  const src = buildPrivacySource();

  it("anonymises the leaver and keeps his pay figures", () => {
    const p = src.person("emp-014", [])!;
    expect(p.personal.name).toBe("James Whitfield");
    const months = Object.fromEntries(src.categories.map((c) =>
      [c.id, c.sampleMonths]));
    const out = anonymisePerson(p, retentionOf(months), "2026-10-27");
    const text = JSON.stringify(out.record);
    expect(text).not.toMatch(/James|Whitfield|784198200000140/i);
    expect(out.record.anonymisedAs).toBe("Former employee 0014");
    expect(out.report.keptNetFils).toBe(p.pay.reduce((a, x) =>
      a + BigInt(x.netFils), 0n).toString());
    expect(out.record.audit.length).toBe(p.audit.length);
  });

  it("names a handling for every kind in the register", () => {
    for (const c of src.categories) {
      expect([c.id, c.id in CATEGORY_HANDLING]).toEqual([c.id, true]);
    }
    expect(handlingOf("identity")).toBe("anonymise");
    expect(handlingOf("health")).toBe("remove");
    expect(handlingOf("unknown")).toBe("keep");
  });
});

describe("removal on request: who sees what", () => {
  it("IT sees no pay, whatever Hide amounts says", () => {
    expect(amountsHidden({ hideAmounts: false, role: "it" })).toBe(true);
    expect(amountsHidden({ hideAmounts: false, role: "hr" })).toBe(false);
  });
});

const OWN = join(__dirname, "..", "..", "src", "setup", "privacy");
const holes = (t: string): string[] => [...t.matchAll(/\{(\w+)\}/g)]
  .map((m) => m[1] ?? "").sort();
const pairs = Object.entries(WORDS) as [WordKey, readonly [string,
  string]][];

describe("removal on request: words", () => {
  it("has English and Arabic for every key, with the same holes", () => {
    for (const [key, [en, ar]] of pairs) {
      expect([key, en.trim() === "", ar.trim() === ""])
        .toEqual([key, false, false]);
      expect([key, holes(ar)]).toEqual([key, holes(en)]);
      expect([key, /[؀-ۿ]/.test(ar)]).toEqual([key, true]);
    }
  });

  it("says sign off or decline, never approved, and makes no claim", () => {
    const all = pairs.map(([, [en]]) => en).join("\n");
    expect(all).not.toMatch(/\bapprov/i);
    expect(all).not.toMatch(/compliant|certified|lawful|meets the law|GDPR/i);
    expect(all).not.toMatch(/keka/i);
  });

  it("marks the Arabic for review and reads no clock", () => {
    const file = (n: string) => readFileSync(join(OWN, n), "utf8");
    expect(file("removal-words.ts")).toMatch(/NEEDS NATIVE REVIEW/);
    for (const f of readdirSync(OWN).filter((x) => /\.tsx?$/.test(x))) {
      expect([f, /Date\.now\(|new Date\(/.test(file(f))])
        .toEqual([f, false]);
    }
  });

  it("fills its holes in both languages", () => {
    expect(say("ar", "p.name", { n: "0014" })).toBe("موظف سابق 0014");
    expect(say("en", "q.status", { pseudonym: "Former employee 0014" }))
      .toBe("Removed: Former employee 0014");
  });
});

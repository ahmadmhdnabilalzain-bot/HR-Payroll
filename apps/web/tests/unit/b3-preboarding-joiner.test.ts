import { describe, expect, it } from "vitest";
import { openJoinerPack, standardTemplate } from "../../src/preboarding/joiner";
import {
  checkPersonal,
  createDayOne,
  dayOneRecord,
  ibanLast4,
  joinerView,
  newPack,
  requiredKinds,
  savePersonal,
  signDoc,
  uploadDoc,
  verifyDoc,
  type PersonalDetails,
  type PrePack,
} from "../../src/preboarding/model";
import { demoHash } from "../../src/preboarding/token";
import { PRE_INITIAL, reducePre } from "../../src/preboarding/state";
import { FEATURE_OFF, type FeatureOn }
  from "../../src/feature-switch/mirror";

const TODAY = "2026-12-01";
const START = "2026-12-15";
const TOKEN = "pre_0123456789abcdef0123456789abcdef";
const FULL_IBAN = "AE07 0331 2345 6789 0123 456";
const tpl = standardTemplate();

const PERSONAL: PersonalDetails = {
  legalName: "Test Joiner",
  preferredName: "Test",
  dateOfBirth: "1990-01-01",
  mobile: "+971500000000",
  personalEmail: "joiner@example.test",
  homeAddress: "Demo address",
  emergencyContactName: "Demo contact",
  emergencyContactPhone: "+971500000001",
  bankName: "Demo Bank",
  accountHolderName: "Test Joiner",
  ibanLast4: ibanLast4(FULL_IBAN),
};

const ON: FeatureOn = { ...FEATURE_OFF, preboarding: true };

function packFor(token: string, over: Partial<PrePack> = {}): PrePack {
  return { ...newPack({ id: "pp-1", joinerId: "join-001", startDate: START,
    expiresOn: START, tokenHash: demoHash(token), template: tpl }), ...over };
}

function complete(): PrePack {
  let p = packFor(TOKEN);
  for (const k of requiredKinds(tpl)) {
    p = verifyDoc(uploadDoc(p, k, `${k}.pdf`, TODAY), k, "hr-1", TODAY);
  }
  p = savePersonal(p, PERSONAL);
  for (const d of tpl.signDocIds) p = signDoc(p, d);
  return p;
}

const CTX = { joinerName: "Test Joiner",
  contact: { name: "Demo HR", role: "HR manager" } };

describe("joiner link: the token check", () => {
  it("the valid token opens the pack", () => {
    const pack = openJoinerPack({ featureOn: ON, prePacks: [packFor(TOKEN)] },
      TOKEN, TODAY);
    expect(pack?.id).toBe("pp-1");
  });

  it("a wrong token refuses", () => {
    expect(openJoinerPack({ featureOn: ON, prePacks: [packFor(TOKEN)] },
      "pre_wrong", TODAY)).toBeNull();
  });

  it("an empty token refuses", () => {
    expect(openJoinerPack({ featureOn: ON, prePacks: [packFor(TOKEN)] },
      "  ", TODAY)).toBeNull();
  });

  it("a stopped (revoked) link refuses", () => {
    const packs = [packFor(TOKEN, { revoked: true })];
    const s = { featureOn: ON, prePacks: packs };
    expect(openJoinerPack(s, TOKEN, TODAY)).toBeNull();
  });

  it("an expired link refuses after the expiry date", () => {
    const s = { featureOn: ON, prePacks: [packFor(TOKEN)] };
    expect(openJoinerPack(s, TOKEN, START)).not.toBeNull();
    expect(openJoinerPack(s, TOKEN, "2026-12-16")).toBeNull();
  });

  it("the link refuses while the pre-boarding switch is off", () => {
    expect(openJoinerPack({ featureOn: { ...ON, preboarding: false },
      prePacks: [packFor(TOKEN)] },
      TOKEN, TODAY)).toBeNull();
    expect(openJoinerPack({ featureOn: FEATURE_OFF,
      prePacks: [packFor(TOKEN)] }, TOKEN, TODAY)).toBeNull();
  });

  it("every refusal gives the same result, so no detail leaks", () => {
    const cases = [
      openJoinerPack({ featureOn: ON, prePacks: [packFor(TOKEN)] },
        "pre_wrong", TODAY),
      openJoinerPack({ featureOn: ON, prePacks: [packFor(TOKEN,
        { revoked: true })] }, TOKEN, TODAY),
      openJoinerPack({ featureOn: ON, prePacks: [packFor(TOKEN)] },
        TOKEN, "2026-12-16"),
      openJoinerPack({ featureOn: FEATURE_OFF, prePacks: [packFor(TOKEN)] },
        TOKEN, TODAY),
    ];
    expect(cases.every((c) => c === null)).toBe(true);
  });
});

describe("joiner view: allow-list only", () => {
  it("has no pay field, no token hash and no other joiner's id", () => {
    const v = joinerView(complete(), tpl, CTX);
    const text = JSON.stringify(v).toLowerCase();
    expect(text).not.toContain("salary");
    expect(text).not.toContain("gross");
    expect(text).not.toContain("basic");
    expect(text).not.toContain("pay");
    expect(text).not.toContain("tokenhash");
    expect(text).not.toContain(demoHash(TOKEN));
    expect(text).not.toContain("join-001");
    expect(text).not.toContain("join-002");
  });

  it("the contact and the joiner's name come from the context", () => {
    const v = joinerView(complete(), tpl, CTX);
    expect(v.joinerName).toBe("Test Joiner");
    expect(v.contact).toEqual({ name: "Demo HR", role: "HR manager" });
  });
});

describe("day one: the record", () => {
  it("is refused while the pack is open, in the model and the reducer", () => {
    const open = packFor(TOKEN);
    expect(() => createDayOne(open, tpl, "hr-1", TODAY))
      .toThrow("pre-boarding not complete");
    const s = { ...PRE_INITIAL, prePacks: [open], preNext: 2 };
    const after = reducePre(s, { type: "pre-dayone", id: "pp-1", by: "hr-1",
      on: TODAY, template: tpl });
    expect(after).toBe(s);
  });

  it("is created once for a complete pack, and a second try is refused", () => {
    const s = { ...PRE_INITIAL, prePacks: [complete()], preNext: 2 };
    const once = reducePre(s, { type: "pre-dayone", id: "pp-1", by: "hr-1",
      on: TODAY, template: tpl });
    expect(once.prePacks[0]?.dayOne?.by).toBe("hr-1");
    const twice = reducePre(once, { type: "pre-dayone", id: "pp-1",
      by: "hr-2", on: TODAY, template: tpl });
    expect(twice).toBe(once);
  });

  it("is refused for a stopped link", () => {
    const stopped = { ...complete(), revoked: true };
    expect(() => createDayOne(stopped, tpl, "hr-1", TODAY))
      .toThrow("link stopped");
  });

  it("leaves the bank details out of the record", () => {
    const text = JSON.stringify(dayOneRecord(complete(), tpl));
    expect(text).not.toContain("Demo Bank");
    expect(text).not.toContain("ibanLast4");
  });
});

describe("bank details", () => {
  it("keeps only the last four digits of the IBAN", () => {
    expect(ibanLast4(FULL_IBAN)).toBe("3456");
    expect(ibanLast4("ae070331234567890123456")).toBe("3456");
  });

  it("refuses an IBAN whose last four characters are not digits", () => {
    expect(() => ibanLast4("AE07 0331 2345 6789 0123 ABCD"))
      .toThrow("iban invalid");
    expect(() => ibanLast4("AE07")).toThrow("iban invalid");
  });

  it("the saved pack never carries the full IBAN", () => {
    const text = JSON.stringify(complete());
    expect(text).not.toContain("0331234567890123456");
    expect(text).not.toContain("AE07");
    expect(complete().personal?.ibanLast4).toBe("3456");
  });

  it("bank name and account holder are required", () => {
    expect(() => checkPersonal({ ...PERSONAL, bankName: " " }))
      .toThrow("bankName required");
    expect(() => savePersonal(packFor(TOKEN), { ...PERSONAL,
      accountHolderName: "" })).toThrow("accountHolderName required");
  });
});

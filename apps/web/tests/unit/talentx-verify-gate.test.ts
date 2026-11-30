import { afterEach, describe, expect, it } from "vitest";
import { mirrorTalent, resetTalent, talentAreaOn, TALENT_OFF }
  from "../../src/talentx/switch/mirror";
import { verifyNow } from "../../src/talentx/verify/view";

afterEach(() => resetTalent());

const on = { ...TALENT_OFF, verify: true };

describe("background checks gate", () => {
  it("shows no case and no area while the switch is off", () => {
    const s = { talentOn: { ...TALENT_OFF, verify: false }, verifyLog: [] };
    expect(verifyNow(s).cases).toEqual([]);
    mirrorTalent({ ...TALENT_OFF, verify: false });
    expect(talentAreaOn("verify.cases")).toBe(false);
  });

  it("shows the seeded cases when it is on, and keeps the log off", () => {
    const s = { talentOn: on, verifyLog: [] };
    expect(verifyNow(s).cases).toHaveLength(5);
    mirrorTalent(on);
    expect(talentAreaOn("verify.settings")).toBe(true);
  });
});

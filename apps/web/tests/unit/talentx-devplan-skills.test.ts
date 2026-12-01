import { SKILLS } from "@payroll/demo-data/wpd-talent";
import { describe, expect, it } from "vitest";
import { PLAN_SKILL_IDS } from "../../src/talentx/devplan/skills";

describe("development plan skill ids", () => {
  it("are exactly the demo's skill list", () => {
    expect([...PLAN_SKILL_IDS].sort())
      .toEqual(SKILLS.map((s) => s.id).sort());
  });
});

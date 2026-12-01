import { beforeEach, describe, expect, it } from "vitest";
import { ALL_AREAS } from "../../src/nav/areas";
import { GROUPS } from "../../src/nav/groups";
import { panelOf } from "../../src/nav/registry";
import { HIREPLUS_IDS, HIREPLUS_OFF, mirrorHireplus, resetHireplus,
  type HirePlusId } from "../../src/hireplus/mirror";

/** The hiring extras' areas that sit in the People section. */
const extras = ALL_AREAS.filter((a) => {
  const [head, feature] = a.id.split(".");
  return head === "hireplus" &&
    HIREPLUS_IDS.includes(feature as HirePlusId) && a.section === "people";
});

const featureOf = (id: string): HirePlusId =>
  id.split(".")[1] as HirePlusId;

/** The ids of every People-panel area HR sees, under any group. */
const peopleIds = (): string[] => panelOf("hr", "people")
  .flatMap((p) => p.areas.map((a) => a.id));

describe("hiring extras in the People panel", () => {
  beforeEach(() => resetHireplus());

  it("there are such areas to check", () => {
    expect(extras.length).toBeGreaterThan(0);
  });

  for (const area of extras) {
    it(`${area.id} has a group the People section defines`, () => {
      const known = GROUPS.some((g) => g.section === "people" &&
        g.id === area.group);
      expect(known).toBe(true);
    });

    it(`${area.id} is listed when its switch is on, not when off`, () => {
      const feature = featureOf(area.id);
      mirrorHireplus({ ...HIREPLUS_OFF, [feature]: true });
      expect(peopleIds()).toContain(area.id);
      const shown = panelOf("hr", "people").find((p) =>
        p.areas.some((a) => a.id === area.id));
      expect(shown?.group.id).toBe(area.group);
      mirrorHireplus({ ...HIREPLUS_OFF });
      expect(peopleIds()).not.toContain(area.id);
    });
  }
});

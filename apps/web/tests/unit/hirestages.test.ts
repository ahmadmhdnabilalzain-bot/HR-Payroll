import { describe, expect, it } from "vitest";
import type { Role } from "../../src/demo/state";
import { mirrorHireplus } from "../../src/hireplus/mirror";
import { HIREPLUS_INITIAL, reduceHirePlus }
  from "../../src/hireplus/state";
import { mayShowColumns, stageSeat } from "../../src/hirestages/access";
import {
  MAX_STAGES,
  applyOp,
  canUndo,
  nameWhy,
  placesOf,
  setsOf,
  stageOf,
  type Pair,
  type Stage,
  type StageOp,
} from "../../src/hirestages/model";
import {
  STAGES_INITIAL,
  reduceStages,
  type StagesSlice,
} from "../../src/hirestages/state";

const KEY = "hr-officer";
const DEFAULTS = ["applied", "screening", "interview", "offer", "hired"];
const seed: Stage[] = [
  { en: "Applied", ar: "متقدّم" }, { en: "Screening", ar: "فرز" },
  { en: "Interview", ar: "مقابلة" }, { en: "Offer", ar: "عرض" },
  { en: "Hired", ar: "تعيين" },
].map((label, i) => ({ id: DEFAULTS[i]!, label, owner: "Recruiter (HR)",
  decider: "hr", scorecard: [] }));

const edit = (s: StagesSlice, op: StageOp, role: Role = "hr",
  key: string = KEY): StagesSlice => reduceStages(s, { type:
  "stages-edit", key, op, by: "P-1", role, on: "2026-12-01" });

const started = (): StagesSlice => edit(STAGES_INITIAL,
  { k: "start", seed });
const names = (s: StagesSlice): string[] =>
  (setsOf(s.stageLog)[KEY] ?? []).map((x) => x.label.en);
const pair = (en: string, ar: string): Pair => ({ en, ar });

// The stages switch is off by default. HR turns it on for these tests.
mirrorHireplus(reduceHirePlus(HIREPLUS_INITIAL, { type: "hireplus-switch",
  feature: "stages", on: true, by: "emp-001", role: "hr", at: "2026-12-01" })
  .hireOn);

describe("custom hiring stages: the set", () => {
  it("starts from the five defaults, once", () => {
    const s = started();
    expect(names(s)).toEqual(["Applied", "Screening", "Interview",
      "Offer", "Hired"]);
    expect(edit(s, { k: "start", seed })).toBe(s);
  });

  it("adds at the end, with an id from its log number", () => {
    const s = edit(started(), { k: "add", label: pair("Reference check",
      "فحص المراجع"), owner: "Recruiter (HR)", decider: "hr" });
    const last = (setsOf(s.stageLog)[KEY] ?? []).at(-1);
    expect(last?.label.en).toBe("Reference check");
    expect(last?.id).toBe(`custom-${s.nextStage - 1}`);
  });

  it("refuses a duplicate name in either language, and a blank", () => {
    const s = started();
    const dupEn = edit(s, { k: "add", label: pair("interview", "جديد"),
      owner: "", decider: "hr" });
    const dupAr = edit(s, { k: "add", label: pair("New", "فرز"),
      owner: "", decider: "hr" });
    const blank = edit(s, { k: "add", label: pair(" ", "ب"), owner: "",
      decider: "hr" });
    expect(dupEn).toBe(s);
    expect(dupAr).toBe(s);
    expect(blank).toBe(s);
    expect(nameWhy(seed, pair("Hired", "x"), null)).toBe("dup");
  });

  it("refuses a stage past the twelfth", () => {
    let s = started();
    for (let i = seed.length; i < MAX_STAGES; i++) {
      s = edit(s, { k: "add", label: pair(`Extra ${i}`, `إضافي ${i}`),
        owner: "", decider: "hr" });
    }
    expect((setsOf(s.stageLog)[KEY] ?? []).length).toBe(MAX_STAGES);
    const full = edit(s, { k: "add", label: pair("Over", "زائد"),
      owner: "", decider: "hr" });
    expect(full).toBe(s);
  });

  it("renames, and refuses a rename into another stage's name", () => {
    const s = started();
    const ok = edit(s, { k: "rename", id: "offer", label: pair("Offer " +
      "letter", "خطاب العرض") });
    expect(names(ok)).toContain("Offer letter");
    expect(edit(s, { k: "rename", id: "offer", label: pair("Hired",
      "عرض") })).toBe(s);
  });

  it("moves a stage up and down, and refuses to move past the ends", () => {
    const s = started();
    const up = edit(s, { k: "move", id: "interview", name: "Interview",
      dir: -1 });
    expect(names(up)).toEqual(["Applied", "Interview", "Screening",
      "Offer", "Hired"]);
    expect(edit(s, { k: "move", id: "applied", name: "Applied", dir: -1 }))
      .toBe(s);
    expect(edit(s, { k: "move", id: "hired", name: "Hired", dir: 1 }))
      .toBe(s);
  });

  it("refuses a remove while a candidate sits in the stage", () => {
    const s = started();
    const busy = edit(s, { k: "remove", id: "screening", name: "Screening",
      inUse: 2 });
    expect(busy).toBe(s);
    const free = edit(s, { k: "remove", id: "screening", name: "Screening",
      inUse: 0 });
    expect(names(free)).not.toContain("Screening");
  });

  it("refuses to remove the last stage", () => {
    const only = edit(STAGES_INITIAL, { k: "start", seed: [seed[0]!] });
    expect(edit(only, { k: "remove", id: "applied", name: "Applied",
      inUse: 0 })).toBe(only);
    expect(applyOp(setsOf(only.stageLog)[KEY], { k: "remove", id: "applied",
      name: "Applied", inUse: 0 }, 9)).toBeNull();
  });

  it("sets a stage's scorecard to the ids it is given", () => {
    const s = edit(started(), { k: "scorecard", id: "interview",
      scorecard: ["duty-1", "duty-1", "duty-2"] });
    const card = (setsOf(s.stageLog)[KEY] ?? [])[2]?.scorecard;
    expect(card).toEqual(["duty-1", "duty-2"]);
  });
});

describe("custom hiring stages: undo and placements", () => {
  it("takes back only the latest change of the set", () => {
    const s = edit(started(), { k: "add", label: pair("Reference check",
      "فحص"), owner: "", decider: "hr" });
    const addId = s.stageLog.at(-1)!.id;
    const later = edit(s, { k: "rename", id: "offer", label: pair("Offer+",
      "عرض+") });
    expect(canUndo(later.stageLog.find((x) => x.id === addId)!,
      later.stageLog)).toBe(false);
    const back = reduceStages(s, { type: "stages-undo", id: addId, by: "P-1",
      role: "hr", on: "2026-12-01" });
    expect(names(back)).not.toContain("Reference check");
    expect(reduceStages(later, { type: "stages-undo", id: addId, by: "P-1",
      role: "hr", on: "2026-12-01" })).toBe(later);
  });

  it("undoes the start of a set back to the default pipeline", () => {
    const s = started();
    const id = s.stageLog[0]!.id;
    const back = reduceStages(s, { type: "stages-undo", id, by: "P-1",
      role: "hr", on: "2026-12-01" });
    expect(setsOf(back.stageLog)[KEY]).toBeUndefined();
  });

  it("places a candidate on a stage, and an undo puts the old one back",
    () => {
      const s = started();
      const to = edit(s, { k: "place", candId: "c-1", to: "offer" });
      expect(placesOf(to.stageLog).get("c-1")).toBe("offer");
      expect(edit(s, { k: "place", candId: "c-1", to: "nowhere" })).toBe(s);
      const id = to.stageLog.at(-1)!.id;
      const back = reduceStages(to, { type: "stages-undo", id, by: "P-1",
        role: "hr", on: "2026-12-01" });
      expect(placesOf(back.stageLog).has("c-1")).toBe(false);
    });

  it("reads a closed candidate as in no custom stage", () => {
    const places = new Map([["c-2", "interview"]]);
    expect(stageOf({ id: "c-2", stageNow: "rejected" }, places, seed))
      .toBeNull();
    expect(stageOf({ id: "c-2", stageNow: "applied" }, places, seed))
      .toBe("interview");
    expect(stageOf({ id: "c-3", stageNow: "offer" }, places, seed))
      .toBe("offer");
  });
});

describe("custom hiring stages: who may do what", () => {
  it("lets only HR change the set; a refused role gets the same state",
    () => {
      for (const role of ["gm", "manager", "employee", "it"] as Role[]) {
        expect(edit(STAGES_INITIAL, { k: "start", seed }, role))
          .toBe(STAGES_INITIAL);
      }
    });

  it("lets HR edit, the General manager read, and the rest not open it",
    () => {
      expect(stageSeat("hr", false)).toBe("edit");
      expect(stageSeat("hr", true)).toBe("read");
      expect(stageSeat("gm", false)).toBe("read");
      for (const role of ["manager", "employee", "it"] as Role[]) {
        expect(stageSeat(role, false)).toBeNull();
      }
    });

  it("shows a hiring manager the columns of their own requisitions only",
    () => {
      expect(mayShowColumns("hr", false)).toBe(true);
      expect(mayShowColumns("gm", false)).toBe(true);
      expect(mayShowColumns("manager", true)).toBe(true);
      expect(mayShowColumns("manager", false)).toBe(false);
      expect(mayShowColumns("employee", true)).toBe(false);
      expect(mayShowColumns("it", true)).toBe(false);
    });
});

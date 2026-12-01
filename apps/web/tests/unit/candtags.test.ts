import { beforeEach, afterEach, describe, expect, it } from "vitest";
import { auditFor } from "../../src/demo/audit-actions";
import { buildDemoData } from "../../src/demo/data/adapter";
import { INITIAL, reduce, type DemoState, type Role }
  from "../../src/demo/state";
import { personFor } from "../../src/demo/time-off";
import { tagRights, tagsOn, mayOpenTags } from "../../src/candtags/access";
import { savedFor, tagsOf, type TagEntry } from "../../src/candtags/entries";
import { tagProblem, cleanTag, SEARCHES_PER_VIEWER } from
  "../../src/candtags/rules";
import { tagCounts, filterCands, seenCandidates } from
  "../../src/candtags/view";
import { hireplusAreaOn, HIREPLUS_OFF, mirrorHireplus, resetHireplus }
  from "../../src/hireplus/mirror";
import { ALL_AREAS } from "../../src/nav/areas";
import { candViews } from "../../src/recruiting/log";
import { rightsFor } from "../../src/recruiting/access";

const d = buildDemoData();
const on = d.hiring.asOf;
const stamp = (role: Role) => ({ by: personFor(d, role), role, at: on });
const HR = stamp("hr");
const GM = stamp("gm");
const MGR = stamp("manager");
const CAND = "cand-001";

/** The store with the switch on (both the store and the mirror). */
const live = (): DemoState => ({ ...INITIAL,
  hireOn: { ...INITIAL.hireOn, tags: true } });
const add = (s: DemoState, tag: string, st = HR, candId = CAND) =>
  reduce(s, { type: "candtag-add", candId, tag, st });
const remove = (s: DemoState, tag: string, st = HR, candId = CAND) =>
  reduce(s, { type: "candtag-remove", candId, tag, st });
const undo = (s: DemoState, id: number, st = HR) =>
  reduce(s, { type: "candtag-undo", id, st });
const save = (s: DemoState, name: string, query: string, tags: string[],
  stage: string, st = HR) => reduce(s, { type: "candtag-search-save",
  name, query, tags, stage, st });

beforeEach(() => mirrorHireplus({ ...HIREPLUS_OFF, tags: true }));
afterEach(() => resetHireplus());

describe("tag text", () => {
  it("is trimmed, inner spaces made one, 2 to 24 characters", () => {
    expect(cleanTag("  Fast   track ")).toBe("Fast track");
    expect(tagProblem("  Ab  ", [])).toBeNull();
    expect(tagProblem("a", [])).toBe("length");
    expect(tagProblem(" ", [])).toBe("length");
    expect(tagProblem("x".repeat(24), [])).toBeNull();
    expect(tagProblem("x".repeat(25), [])).toBe("length");
  });

  it("counts characters, so an Arabic tag of four letters is fine", () => {
    expect(tagProblem("مرشح", [])).toBeNull();
    expect(tagProblem("ا", [])).toBe("length");
  });

  it("a duplicate is refused, whatever the case", () => {
    const s1 = add(live(), "Referred");
    const s2 = add(s1, "referred");
    expect(s2).toBe(s1);
    expect(tagsOf(s1.candTagLog, CAND)).toEqual(["Referred"]);
    expect(tagProblem("REFERRED", ["Referred"])).toBe("duplicate");
  });

  it("a candidate holds at most 10 tags", () => {
    let s = live();
    for (let i = 0; i < 10; i += 1) s = add(s, `Tag number ${i}`);
    expect(tagsOf(s.candTagLog, CAND)).toHaveLength(10);
    expect(add(s, "Eleventh tag")).toBe(s);
    expect(tagProblem("Eleventh tag", tagsOf(s.candTagLog, CAND)))
      .toBe("max");
  });

  it("removing a tag ignores case, and the tag keeps its first text", () => {
    const s = remove(add(live(), "Fast track"), "FAST TRACK");
    expect(tagsOf(s.candTagLog, CAND)).toEqual([]);
  });
});

describe("add, remove and undo", () => {
  it("add then undo leaves no tag; the entry stays, marked", () => {
    const s1 = add(live(), "Fast track");
    const id = s1.nextCandTag - 1;
    const s2 = undo(s1, id);
    expect(tagsOf(s2.candTagLog, CAND)).toEqual([]);
    expect(s2.candTagLog).toHaveLength(1);
    expect(s2.candTagLog[0]!.undone).toBe(true);
  });

  it("remove then undo puts the tag back", () => {
    const s1 = add(live(), "Fast track");
    const s2 = remove(s1, "fast track");
    expect(tagsOf(s2.candTagLog, CAND)).toEqual([]);
    const s3 = undo(s2, s2.nextCandTag - 1);
    expect(tagsOf(s3.candTagLog, CAND)).toEqual(["Fast track"]);
  });

  it("an undo of an older step is refused while a later one stands", () => {
    const s1 = add(live(), "Fast track");
    const addId = s1.nextCandTag - 1;
    const s2 = remove(s1, "Fast track");
    expect(undo(s2, addId)).toBe(s2);
  });

  it("only the person who made a step may take it back", () => {
    const s1 = add(live(), "Fast track");
    expect(undo(s1, s1.nextCandTag - 1, GM)).toBe(s1);
  });
});

describe("only HR edits tags", () => {
  it("the General manager and a manager cannot add or remove", () => {
    const s1 = add(live(), "Fast track");
    expect(add(s1, "Other tag", GM)).toBe(s1);
    expect(add(s1, "Other tag", MGR)).toBe(s1);
    expect(remove(s1, "Fast track", GM)).toBe(s1);
    expect(remove(s1, "Fast track", MGR)).toBe(s1);
  });

  it("nothing changes while the switch is off", () => {
    resetHireplus();
    const s = INITIAL;
    expect(add(s, "Fast track")).toBe(s);
    expect(tagsOn(s)).toBe(false);
  });
});

describe("saved searches", () => {
  it("a viewer keeps at most 20; another viewer's list is their own", () => {
    let s = live();
    for (let i = 0; i < SEARCHES_PER_VIEWER; i += 1) {
      s = save(s, `Search ${i}`, "Aisha", [], "");
    }
    expect(savedFor(s.candTagLog, HR)).toHaveLength(20);
    expect(save(s, "Search 21", "Aisha", [], "")).toBe(s);
    const g = save(s, "For GM", "Aisha", [], "", GM);
    expect(savedFor(g.candTagLog, GM)).toHaveLength(1);
    expect(savedFor(g.candTagLog, HR)).toHaveLength(20);
  });

  it("needs a name and at least one condition, within limits", () => {
    const s = live();
    expect(save(s, "A", "Aisha", [], "")).toBe(s);
    expect(save(s, "Team", "", [], "")).toBe(s);
    expect(save(s, "Team", "x".repeat(61), [], "")).toBe(s);
    expect(save(s, "Team", "", [], "lost")).toBe(s);
    expect(save(s, "Team", "", [], "")).toBe(s);
    expect(savedFor(save(s, "Team", "", [], "interview").candTagLog, HR))
      .toHaveLength(1);
  });

  it("a delete is undone by its own undo, and only by the owner", () => {
    const s1 = save(live(), "Hot list", "Aisha", ["Referred"], "");
    const saveId = s1.nextCandTag - 1;
    const s2 = reduce(s1, { type: "candtag-search-delete", saveId,
      st: GM });
    expect(s2).toBe(s1);
    const s3 = reduce(s1, { type: "candtag-search-delete", saveId,
      st: HR });
    expect(savedFor(s3.candTagLog, HR)).toHaveLength(0);
    const s4 = undo(s3, s3.nextCandTag - 1);
    expect(savedFor(s4.candTagLog, HR).map((x) => x.name))
      .toEqual(["Hot list"]);
  });
});

describe("filters and counts", () => {
  it("a name or a tag matches; every picked tag must be on", () => {
    let s = live();
    const all = candViews(d, s);
    const [c0, c1] = [all[0]!, all[1]!];
    s = add(s, "Referred", HR, c0.id);
    s = add(s, "Referred", HR, c1.id);
    s = add(s, "Fast track", HR, c1.id);
    const cands = seenCandidates(d, s);
    const ids = (f: Parameters<typeof filterCands>[2]) =>
      filterCands(cands, s.candTagLog, f).map((c) => c.id);
    expect(ids({ text: "", tagKeys: ["referred"], stage: "" }))
      .toEqual(expect.arrayContaining([c0.id, c1.id]));
    expect(ids({ text: "", tagKeys: ["referred", "fast track"],
      stage: "" })).toEqual([c1.id]);
    expect(ids({ text: "FAST", tagKeys: [], stage: "" }))
      .toContain(c1.id);
    expect(ids({ text: c0.name, tagKeys: [], stage: "" }))
      .toContain(c0.id);
    expect(ids({ text: "", tagKeys: [], stage: c0.stageNow }))
      .toContain(c0.id);
    expect(tagCounts(s.candTagLog, cands).slice(0, 2)
      .map((x) => [x.tag, x.n])).toEqual([["Referred", 2],
      ["Fast track", 1]]);
  });

  it("saved searches reach back with their tags", () => {
    const s = save(add(live(), "Referred"), "Refs", "", ["Referred"], "");
    const [saved] = savedFor(s.candTagLog, HR);
    expect(saved!.tags).toEqual(["Referred"]);
  });
});

describe("who sees what", () => {
  it("HR sees and edits every candidate it may open", () => {
    const s = live();
    for (const c of candViews(d, s)) {
      expect(tagRights(d, s, c)).toEqual({ see: true, edit: true });
    }
  });

  it("the General manager sees and reads, never edits", () => {
    const s = { ...live(), role: "gm" as const };
    for (const c of candViews(d, s)) {
      expect(tagRights(d, s, c)).toEqual({ see: true, edit: false });
    }
  });

  it("a manager sees only the candidates they may open, read only", () => {
    const s = { ...live(), role: "manager" as const };
    const all = candViews(d, s);
    let seen = 0;
    for (const c of all) {
      const r = tagRights(d, s, c);
      expect(r.see).toBe(rightsFor(d, s, c).open);
      expect(r.edit).toBe(false);
      if (r.see) seen += 1;
    }
    expect(seen).toBeLessThan(all.length);
  });

  it("an employee and IT see no candidate and no tags", () => {
    for (const role of ["employee", "it"] as const) {
      const s = { ...live(), role };
      expect(candViews(d, s).filter((c) => tagRights(d, s, c).see))
        .toEqual([]);
      expect(mayOpenTags(role)).toBe(false);
    }
  });

  it("the screen opens for HR, the General manager and a manager", () => {
    for (const role of ["hr", "gm", "manager"] as const) {
      expect(mayOpenTags(role)).toBe(true);
    }
  });

  it("the screen's area is hidden while the switch is off", () => {
    const area = ALL_AREAS.find((a) => a.id === "hireplus.tags.list");
    expect(area).toBeDefined();
    expect(area!.roles).toEqual(["hr", "gm", "manager"]);
    expect(hireplusAreaOn("hireplus.tags.list")).toBe(true);
    resetHireplus();
    expect(hireplusAreaOn("hireplus.tags.list")).toBe(false);
    expect(tagsOn(live())).toBe(false);
  });
});

describe("audit lines", () => {
  it("each step names its code, never the tag's text", () => {
    const s = add(live(), "Fast track");
    const a = auditFor({ type: "candtag-add", candId: CAND,
      tag: "Fast track", st: HR }, s, d);
    expect(a?.action).toBe("people.candtag-added");
    expect(a?.summary).not.toContain("Fast track");
    const u = auditFor({ type: "candtag-undo", id: s.nextCandTag - 1,
      st: HR }, undo(s, s.nextCandTag - 1), d);
    expect(u?.action).toBe("people.candtag-undone");
  });
});

describe("the log", () => {
  it("is append-only: entries keep their order and ids", () => {
    const s = remove(add(live(), "Fast track"), "Fast track");
    const log: TagEntry[] = s.candTagLog;
    expect(log.map((e) => e.id)).toEqual([1, 2]);
    expect(log.map((e) => e.kind)).toEqual(["tag-add", "tag-remove"]);
    expect(cleanTag(log[0]!.kind === "tag-add" ? log[0]!.tag : "")).toBe(
      "Fast track");
  });
});

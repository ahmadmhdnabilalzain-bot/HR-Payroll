import { addDays } from "@payroll/engine";
import { describe, expect, it } from "vitest";
import { mirrorHireplus } from "../../src/hireplus/mirror";
import { HIREPLUS_INITIAL, reduceHirePlus }
  from "../../src/hireplus/state";
import {
  isCurrent,
  maySee,
  mayApply,
  mayCount,
  mayEditSettings,
  mayNoticeRows,
  mayReadSettings,
} from "../../src/internaljobs/access";
import { applyRequest } from "../../src/internaljobs/model";
import {
  interestsOf,
  settingNow,
  settingRows,
} from "../../src/internaljobs/log";
import {
  INTERNAL_INITIAL,
  reduceInternal,
  type InternalAction,
  type InternalRequest,
} from "../../src/internaljobs/state";
import {
  closesOn,
  internalFirst,
  isWholeDays,
} from "../../src/internaljobs/window";
import type { Person } from "../../src/demo/data/people-types";
import type { DemoState, Role } from "../../src/demo/state";

/** A store with only the fields these steps read (the recruiting
 * pipeline's own log and counter included). */
const base = (): DemoState => ({ ...INTERNAL_INITIAL, recLog: [],
  nextRec: 1, moveSteps: {}, readOnly: false } as unknown as DemoState);

const step = (s: DemoState, request: InternalRequest, role: Role,
  by = "E-100"): DemoState => {
  const a: InternalAction = { type: "internaljobs", request, by, role,
    on: "2026-12-01" };
  return reduceInternal(s, a);
};

const interest = (reqKey: string, employeeId = "E-100",
  note = "Keen to move"): InternalRequest => ({ kind: "interest", reqKey,
  employeeId, name: "Layla Haddad", email: "layla@zarqan.example", note });

const person = (over: Partial<Person> = {}): Person => ({
  id: "E-100", name: { en: "Layla Haddad", ar: "ليلى حداد" },
  email: "layla@zarqan.example", status: "active", nationality: "AE",
  ...over,
} as unknown as Person);

// The internal board's switch is off by default. HR turns it on here.
mirrorHireplus(reduceHirePlus(HIREPLUS_INITIAL, { type: "hireplus-switch",
  feature: "internal", on: true, by: "emp-001", role: "hr", at: "2026-12-01" })
  .hireOn);

describe("the internal window", () => {
  it("closes on the sign-off date plus the days", () => {
    expect(closesOn("2026-12-01", 7, addDays)).toBe("2026-12-08");
    expect(closesOn(null, 7, addDays)).toBeNull();
  });

  it("is internal up to the day before the close, not on it", () => {
    const closes = closesOn("2026-12-01", 7, addDays);
    expect(internalFirst("2026-12-01", closes)).toBe(true);
    expect(internalFirst("2026-12-07", closes)).toBe(true);
    expect(internalFirst("2026-12-08", closes)).toBe(false);
    expect(internalFirst("2026-12-09", closes)).toBe(false);
  });

  it("a zero-day window is never internal", () => {
    const closes = closesOn("2026-12-01", 0, addDays);
    expect(internalFirst("2026-12-01", closes)).toBe(false);
  });

  it("has no internal phase without a sign-off date", () => {
    expect(internalFirst("2026-12-01", closesOn(null, 7, addDays)))
      .toBe(false);
  });

  it("takes whole days from 0 to 60 only", () => {
    for (const n of [0, 7, 60]) expect(isWholeDays(n)).toBe(true);
    for (const n of [-1, 61, 1.5, Number.NaN]) {
      expect(isWholeDays(n)).toBe(false);
    }
  });
});

describe("I am interested", () => {
  it("creates one candidate on the pipeline, source Internal", () => {
    const s = step(base(), interest("REQ-1"), "employee");
    const row = interestsOf(s);
    expect(row).toHaveLength(1);
    expect(row[0]!.candId).toBe("rcand-1");
    const add = s.recLog.at(-1)!.op;
    expect(add.kind).toBe("cand-add");
    if (add.kind !== "cand-add") return;
    expect(add.source).toBe("Internal");
    expect(add.reqKey).toBe("REQ-1");
    expect(add.name).toBe("Layla Haddad");
    expect(add.email).toBe("layla@zarqan.example");
    expect(add.phone).toBe("");
    expect(add.cvFile).toBe("");
  });

  it("copies no nationality and no pay onto the candidate", () => {
    const s = step(base(), interest("REQ-1"), "employee");
    const add = s.recLog.at(-1)!.op;
    if (add.kind !== "cand-add") throw new Error("not a candidate");
    expect(add.nationality).toBe("OT");
    expect(add.expectation).toBe(0n);
    expect(add.referrerId).toBeNull();
  });

  it("is once per position: a second press changes nothing", () => {
    const once = step(base(), interest("REQ-1"), "employee");
    expect(step(once, interest("REQ-1"), "employee")).toBe(once);
    const other = step(once, interest("REQ-2"), "employee");
    expect(interestsOf(other)).toHaveLength(2);
  });

  it("is refused for a note longer than 300 characters", () => {
    const s = base();
    expect(step(s, interest("REQ-1", "E-100", "x".repeat(301)), "employee"))
      .toBe(s);
  });

  it("is refused for every role but the employee", () => {
    const s = base();
    for (const role of ["hr", "gm", "manager", "it"] as const) {
      expect(step(s, interest("REQ-1"), role)).toBe(s);
    }
  });

  it("is refused while the page is read only", () => {
    const s = { ...base(), readOnly: true } as DemoState;
    expect(step(s, interest("REQ-1"), "employee")).toBe(s);
  });

  it("notes the hiring manager when the setting is on (the default)", () => {
    const s = step(base(), interest("REQ-1"), "employee");
    expect(interestsOf(s)[0]!.notice).toBe(true);
  });

  it("does not notify the manager once the setting is off", () => {
    let s = step(base(), { kind: "setting", key: "tellManager", value: 0 },
      "hr", "P-1");
    s = step(s, interest("REQ-1"), "employee");
    expect(interestsOf(s)[0]!.notice).toBe(false);
  });
});

describe("the request copies only what it needs", () => {
  it("a current employee gives name, email and the note only", () => {
    const req = applyRequest(person(), "REQ-1", "hello");
    expect(req).not.toBeNull();
    expect(Object.keys(req!).sort()).toEqual(["email", "employeeId",
      "kind", "name", "note", "reqKey"]);
    expect(JSON.stringify(req)).not.toContain("AE");
  });

  it("probation counts as current; a leaver or a joiner does not", () => {
    expect(applyRequest(person({ status: "probation" } as never), "R", ""))
      .not.toBeNull();
    expect(applyRequest(person({ status: "left" } as never), "R", ""))
      .toBeNull();
    expect(applyRequest(person({ status: "joining" } as never), "R", ""))
      .toBeNull();
    expect(applyRequest(null, "R", "")).toBeNull();
    expect(isCurrent(person({ status: "left" } as never))).toBe(false);
  });
});

describe("who may see and do what", () => {
  it("IT sees nothing of the board", () => {
    expect(maySee("it")).toBe(false);
    for (const r of ["hr", "gm", "manager", "employee"] as const) {
      expect(maySee(r)).toBe(true);
    }
  });

  it("only the employee may apply, and not while read only", () => {
    expect(mayApply("employee", false)).toBe(true);
    expect(mayApply("employee", true)).toBe(false);
    expect(mayApply("manager", false)).toBe(false);
    expect(mayApply("hr", false)).toBe(false);
  });

  it("the hiring manager sees notices for their own position only", () => {
    expect(mayNoticeRows("manager", "M-1", "M-1")).toBe(true);
    expect(mayNoticeRows("manager", "M-2", "M-1")).toBe(false);
    expect(mayNoticeRows("hr", "H-1", "M-1")).toBe(false);
    expect(mayNoticeRows("gm", "G-1", "M-1")).toBe(false);
    expect(mayNoticeRows("employee", "E-1", "E-1")).toBe(false);
  });

  it("HR and the General manager count interests; no one else does", () => {
    expect(mayCount("hr")).toBe(true);
    expect(mayCount("gm")).toBe(true);
    expect(mayCount("manager")).toBe(false);
    expect(mayCount("employee")).toBe(false);
  });

  it("HR edits the settings; the General manager reads them only", () => {
    expect(mayReadSettings("gm")).toBe(true);
    expect(mayEditSettings("gm", false)).toBe(false);
    expect(mayEditSettings("hr", false)).toBe(true);
    expect(mayEditSettings("hr", true)).toBe(false);
    expect(mayReadSettings("manager")).toBe(false);
    expect(mayReadSettings("employee")).toBe(false);
  });

  it("a settings change by any role but HR changes nothing", () => {
    const s = base();
    for (const role of ["gm", "manager", "employee", "it"] as const) {
      expect(step(s, { kind: "setting", key: "windowDays", value: 14 },
        role)).toBe(s);
    }
  });
});

describe("settings and their undo", () => {
  it("default to a 7 day window and the manager notice on", () => {
    const s = base();
    expect(settingNow(s, "windowDays")).toBe(7);
    expect(settingNow(s, "tellManager")).toBe(1);
  });

  it("HR changes the window; an undo puts the value back", () => {
    const s1 = step(base(), { kind: "setting", key: "windowDays", value: 14 },
      "hr", "P-1");
    expect(settingNow(s1, "windowDays")).toBe(14);
    expect(settingRows(s1)[0]!.latest).toBe(true);
    const s2 = step(s1, { kind: "undo", of: s1.internalLog[0]!.seq }, "hr",
      "P-1");
    expect(settingNow(s2, "windowDays")).toBe(7);
    expect(step(s2, { kind: "undo", of: s1.internalLog[0]!.seq }, "hr"))
      .toBe(s2);
    expect(settingRows(s2)[0]!.live).toBe(false);
  });

  it("refuses a value out of range and a value already set", () => {
    const s = base();
    expect(step(s, { kind: "setting", key: "windowDays", value: 61 }, "hr"))
      .toBe(s);
    expect(step(s, { kind: "setting", key: "windowDays", value: 7 }, "hr"))
      .toBe(s);
  });

  it("takes back only the latest change of a setting", () => {
    let s = step(base(), { kind: "setting", key: "windowDays", value: 14 },
      "hr");
    const first = s.internalLog[0]!.seq;
    s = step(s, { kind: "setting", key: "windowDays", value: 21 }, "hr");
    expect(step(s, { kind: "undo", of: first }, "hr")).toBe(s);
    const back = step(s, { kind: "undo", of: s.internalLog[1]!.seq }, "hr");
    expect(settingNow(back, "windowDays")).toBe(14);
  });

  it("HR's read-only session changes no setting", () => {
    const s = { ...base(), readOnly: true } as DemoState;
    expect(step(s, { kind: "setting", key: "tellManager", value: 0 }, "hr"))
      .toBe(s);
  });
});

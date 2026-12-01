import { cleanup, render, waitFor } from "@testing-library/react";
import {
  createElement as h,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { afterEach, describe, expect, it } from "vitest";
import { contractProblems } from "../../src/components/explain";
import { auditFor } from "../../src/demo/audit-actions";
import { buildDemoSource } from "../../src/demo/data/adapter";
import {
  DemoProvider,
  INITIAL,
  reduce,
  useDemo,
  type Action,
  type DemoState,
  type Role,
} from "../../src/demo/state";
import { LocaleProvider } from "../../src/i18n/LocaleProvider";
import { createT } from "../../src/i18n/t";
import { b6AreaOn, resetB6 } from "../../src/b6/gate";
import { AREAS } from "../../src/locationtrail/areas";
import {
  agreedExplain,
  pointsExplain,
  purgeExplain,
  storedExplain,
} from "../../src/locationtrail/explain";
import {
  consentCounts,
  mayChangeSetup,
  mayOpenPage,
  trackingOn,
  trailOf,
  type TrailPage,
} from "../../src/locationtrail/model";
import {
  LT_INITIAL,
  purgePreview,
  SHIFT_CAP,
  type LtAction,
} from "../../src/locationtrail/state";
import { TrailView } from "../../src/locationtrail/TrailView";
import { ToastProvider } from "../../src/ui/Toast";
import { useFreshStory } from "../helpers/story";

const d = buildDemoSource().at({});
const ON = d.payCalendar().asOf;
const ME = "emp-020";
const OTHER = "emp-017";
const send = (s: DemoState, ...as: LtAction[]): DemoState =>
  as.reduce((x, a) => reduce(x, a as unknown as Action), s);
const company = (on: boolean): LtAction =>
  ({ type: "lt-company", on, date: ON });
const consent = (decision: "agree" | "withdraw", employeeId = ME,
  date = ON): LtAction =>
  ({ type: "lt-consent", employeeId, decision, date });
const sample = (employeeId = ME, date = ON): LtAction =>
  ({ type: "lt-sample", employeeId, date });

describe("off by default: the untouched story", () => {
  it("company switch off, nobody agreed, no point", () => {
    expect(INITIAL.locTrail).toEqual(LT_INITIAL.locTrail);
    expect(INITIAL.locTrail.companyOn).toBe(false);
    expect(INITIAL.locTrail.consents).toEqual({});
    expect(INITIAL.locTrail.samples).toEqual([]);
    expect(INITIAL.locTrail.retentionDays).toBe(30);
    expect(trackingOn(INITIAL.locTrail, ME)).toBe(false);
  });
  it("no area is listed in a panel of the default story", () => {
    // The areas are live, but the B6 gate hides them while the switch is
    // off (nav/registry.ts isReachable), so the default story lists none.
    resetB6();
    for (const a of AREAS) expect(b6AreaOn(a.id), a.id).toBe(false);
  });
});

describe("consent gating: never a point without both switches", () => {
  it("company off: agreeing alone samples nothing", () => {
    const s = send(INITIAL, consent("agree"), sample());
    expect(s.locTrail.samples).toEqual([]);
    expect(trackingOn(s.locTrail, ME)).toBe(false);
  });
  it("company on, no agreement: nothing", () => {
    const s = send(INITIAL, company(true), sample());
    expect(s.locTrail.samples).toEqual([]);
  });
  it("company on and agreed: one batch of the demo day", () => {
    const s = send(INITIAL, company(true), consent("agree"), sample());
    expect(trackingOn(s.locTrail, ME)).toBe(true);
    expect(s.locTrail.samples.map((p) => p.at.slice(11))).toEqual(
      ["08:00", "09:00", "10:00"]);
    expect(s.locTrail.samples.every((p) => p.employeeId === ME)).toBe(true);
    // Only the person who agreed is sampled.
    expect(send(s, sample(OTHER)).locTrail).toBe(s.locTrail);
  });
  it("stops at the shift's cap, inside 08:00 to 17:00", () => {
    let s = send(INITIAL, company(true), consent("agree"));
    for (let i = 0; i < 6; i++) s = send(s, sample());
    expect(s.locTrail.samples).toHaveLength(SHIFT_CAP);
    for (const p of s.locTrail.samples) {
      const hh = Number(p.at.slice(11, 13));
      expect(hh >= 8 && hh <= 17).toBe(true);
    }
  });
  it("records each decision with its time, append-only", () => {
    const s = send(INITIAL, consent("agree"), consent("agree"),
      consent("withdraw"), consent("agree"));
    const ev = s.locTrail.consents[ME]!;
    expect(ev.map((e) => e.decision)).toEqual(["agree", "withdraw",
      "agree"]);
    for (const e of ev) expect(e.at).toMatch(/^\d{4}-\d{2}-\d{2}T\d\d:\d\d$/);
    expect(ev[0]!.at < ev[1]!.at && ev[1]!.at < ev[2]!.at).toBe(true);
  });
  it("withdrawal stops sampling and archives the points", () => {
    const on = send(INITIAL, company(true), consent("agree"), sample());
    const off = send(on, consent("withdraw"));
    expect(trackingOn(off.locTrail, ME)).toBe(false);
    expect(trailOf(off.locTrail, ME, ON)).toEqual([]);
    expect(off.locTrail.archived).toHaveLength(3);
    expect(send(off, sample()).locTrail).toBe(off.locTrail);
  });
  it("switching the company off stops sampling for everyone", () => {
    const on = send(INITIAL, company(true), consent("agree"));
    const off = send(on, company(false));
    expect(trackingOn(off.locTrail, ME)).toBe(false);
    expect(send(off, sample()).locTrail).toBe(off.locTrail);
  });
  it("the people figure: decided less withdrawn", () => {
    const s = send(INITIAL, consent("agree"), consent("agree", OTHER),
      consent("withdraw", OTHER));
    expect(consentCounts(s.locTrail)).toEqual({ decided: 2, withdrawn: 1,
      agreed: 1 });
  });
});

describe("retention: limit and delete samples older than", () => {
  const old = "2026-01-05";
  const base = send(INITIAL, company(true), consent("agree", ME, old),
    sample(ME, old), sample());
  it("a point before the agreement's time is never kept", () => {
    const late = send(INITIAL, company(true), consent("agree"),
      sample(ME, old));
    expect(late.locTrail.samples).toEqual([]);
    expect(auditFor(sample(ME, old) as unknown as Action,
      send(INITIAL, company(true), consent("agree")), d)).toBeNull();
  });
  it("keeps 1 to 90 days only", () => {
    const r = (days: number) => send(base, { type: "lt-retention", days,
      date: ON }).locTrail.retentionDays;
    expect(r(0)).toBe(30);
    expect(r(91)).toBe(30);
    expect(r(2.5)).toBe(30);
    expect(r(1)).toBe(1);
    expect(r(90)).toBe(90);
  });
  it("previews, deletes, and the counts add up", () => {
    expect(purgePreview(base.locTrail, ON).removed).toBe(3);
    const s = send(base, { type: "lt-purge", date: ON });
    expect(s.locTrail.samples.every((p) => p.at.slice(0, 10) === ON))
      .toBe(true);
    expect(s.locTrail.deleted).toBe(3);
    expect(s.locTrail.sampled - s.locTrail.deleted)
      .toBe(s.locTrail.samples.length + s.locTrail.archived.length);
    expect(send(s, { type: "lt-purge", date: ON }).locTrail)
      .toBe(s.locTrail);
  });
  it("archived points are deleted by the limit too", () => {
    const s = send(base, consent("withdraw"), { type: "lt-purge",
      date: ON });
    expect(s.locTrail.archived.map((p) => p.at.slice(0, 10)))
      .toEqual([ON, ON, ON]);
  });
});

describe("audit: every change writes a line, no tracking data", () => {
  it("a line per change, none for a no-op", () => {
    const acts: LtAction[] = [company(true), consent("agree"), sample(),
      { type: "lt-retention", days: 7, date: ON },
      consent("withdraw"), { type: "lt-purge", date: ON }];
    let s = send(INITIAL, sample(ME, "2026-01-05"));
    expect(auditFor(sample() as unknown as Action, s, d)).toBeNull();
    s = send(s, company(true), consent("agree", ME, "2026-01-05"),
      sample(ME, "2026-01-05"), consent("withdraw"), company(false));
    for (const a of acts) {
      const line = auditFor(a as unknown as Action, s, d);
      expect(line, a.type).not.toBeNull();
      expect(line!.summary).not.toMatch(/approved|\d+\.\d{3}|Yard|Park/i);
      s = send(s, a);
    }
    expect(auditFor(consent("withdraw") as unknown as Action, s, d))
      .toBeNull();
  });
});

describe("why this figure: every working adds up", () => {
  it("passes the explain contract", () => {
    const t = createT("en");
    const s = send(INITIAL, company(true), consent("agree"), sample(),
      sample());
    const rows = trailOf(s.locTrail, ME, ON);
    const inside = rows.filter((r) => r.inside).length;
    const list = [
      pointsExplain(t, "Test", ON, { inside, outside: rows.length - inside,
        total: rows.length }),
      storedExplain(t, s.locTrail),
      purgeExplain(t, { stored: 6, removed: 2, cutoff: ON }),
      agreedExplain(t, consentCounts(s.locTrail)),
    ];
    for (const x of list) expect(contractProblems(x), x.id).toEqual([]);
  });
});

describe("security: seats that cannot open a page", () => {
  const ROLES: readonly Role[] = ["hr", "gm", "manager", "employee", "it"];
  const PAGES: readonly TrailPage[] = ["setup", "consent", "me", "people",
    "person"];
  const OPEN: Record<TrailPage, readonly Role[]> = {
    setup: ["hr", "gm"], people: ["hr", "gm"], person: ["hr", "gm"],
    consent: ["hr", "gm", "manager", "employee"],
    me: ["hr", "gm", "manager", "employee"],
  };
  for (const page of PAGES) {
    for (const role of ROLES) {
      const yes = OPEN[page].includes(role);
      it(`${role} ${yes ? "may" : "may not"} open ${page}`, () => {
        expect(mayOpenPage(role, page)).toBe(yes);
      });
    }
    it(`a read-only seat may not open ${page}`, () => {
      expect(mayOpenPage("hr", page, true)).toBe(false);
    });
  }
  it("only HR changes the switch and the retention limit", () => {
    expect(ROLES.filter((r) => mayChangeSetup(r))).toEqual(["hr"]);
    expect(mayChangeSetup("hr", true)).toBe(false);
  });
});

useFreshStory();
afterEach(cleanup);

function As(p: { role: Role; children?: ReactNode }) {
  const { dispatch } = useDemo();
  const [ready, setReady] = useState(false);
  const once = useRef(false);
  useEffect(() => {
    if (once.current) return;
    once.current = true;
    dispatch({ type: "sign-in", role: "hr", meId: null });
    dispatch({ type: "role", role: p.role });
    setReady(true);
  }, [dispatch, p.role]);
  return ready ? h("div", null, p.children) : null;
}

const source = buildDemoSource();
const show = (role: Role, rest: string[]) => render(
  h(LocaleProvider, { children: h(DemoProvider, { source,
    children: h(ToastProvider, { children: h(As, { role,
      children: h(TrailView, { rest }) }) }) }) }));
const text = () => document.body.textContent ?? "";

describe("security: the screens refuse the seats", () => {
  it("IT sees no people list and no setup", async () => {
    show("it", ["people"]);
    await waitFor(() => expect(text().length).toBeGreaterThan(0));
    expect(text()).not.toContain("Location trails");
    cleanup();
    show("it", ["setup"]);
    await waitFor(() => expect(text().length).toBeGreaterThan(0));
    expect(text()).not.toContain("Company switch");
  }, 30000);
  it("the employee sees no people list or another's trail", async () => {
    show("employee", ["people"]);
    await waitFor(() => expect(text().length).toBeGreaterThan(0));
    expect(text()).not.toContain("Everyone on file");
    cleanup();
    show("employee", ["person", ME]);
    await waitFor(() => expect(text().length).toBeGreaterThan(0));
    expect(text()).not.toContain("Location trail:");
  }, 30000);
  it("HR sees the list; the employee sees the off indicator", async () => {
    show("hr", ["people"]);
    await waitFor(() => expect(text()).toContain("Everyone on file"));
    cleanup();
    show("employee", ["consent"]);
    await waitFor(() => expect(text()).toContain("Location punching off"));
    expect(text()).toContain("Privacy note");
  }, 30000);
});

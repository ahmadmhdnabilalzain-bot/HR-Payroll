import { beforeAll, describe, expect, it } from "vitest";
import { buildDemoData } from "../../src/demo/data/adapter";
import { INITIAL, reduce, type Action, type DemoState, type Role }
  from "../../src/demo/state";
import { CORE_ACTIONS } from "../../src/shell/actions/core";
import { allowedIds, nearest, offersFor, registerAction,
  registeredActions, unregisterAction } from "../../src/shell/actions/registry";
import { bestFit, distance, findNamed, parse, words }
  from "../../src/shell/actions/text";
import type { ActionCtx } from "../../src/shell/actions/types";
import type { HostRequest } from "../../src/shell/actions/host";
import { expiryFeed } from "../../src/people/expiry/model";

const data = buildDemoData();

function ctxFor(role: Role, over: Partial<DemoState> = {}) {
  const box = { state: { ...INITIAL, role, signedIn: true, ...over } as
    DemoState, hosted: [] as HostRequest[], went: [] as string[] };
  const ctx: ActionCtx = {
    data, get state() { return box.state; }, lang: "en",
    dispatch: (a: Action) => { box.state = reduce(box.state, a); },
    go: (...p: string[]) => { box.went.push(p.join("/")); },
    host: (r) => { box.hosted.push(r); },
  };
  return { ctx, box };
}

beforeAll(() => CORE_ACTIONS.forEach(registerAction));

describe("words and fuzzy fit", () => {
  it("reads possessives and punctuation", () => {
    expect(words("Renew Ahmad's visa!")).toEqual(["renew", "ahmad", "visa"]);
    expect(words("share’s the-thing")).toEqual(["share", "the",
      "thing"]);
  });
  it("counts edits, a swap as one", () => {
    expect(distance("renew", "renwe")).toBe(1);
    expect(distance("kitten", "sitting")).toBe(3);
  });
  it("ranks same, start, slip, none", () => {
    expect(bestFit("visa", ["visa"])).toBe(3);
    expect(bestFit("pass", ["passport"])).toBe(2);
    expect(bestFit("pasport", ["passport"])).toBe(1);
    expect(bestFit("abc", ["passport"])).toBe(0);
    expect(bestFit("ab", ["abc"])).toBe(0);
  });
  it("has and rest split the words an action claims", () => {
    const q = parse("renew ahmad visa");
    expect(q.has("renew")).toBe(true);
    expect(q.has("share")).toBe(false);
    expect(q.rest("renew", "visa")).toEqual(["ahmad"]);
  });
  it("lists every top tie of a name and never guesses", () => {
    const people = [{ id: "a", names: ["Ahmed Khan"] },
      { id: "b", names: ["Ahmed Noor"] }, { id: "c", names: ["Sara"] }];
    expect(findNamed(["ahmed"], people).map((x) => x.item.id))
      .toEqual(["a", "b"]);
    expect(findNamed(["ahmed", "noor"], people).map((x) => x.item.id))
      .toEqual(["b"]);
    expect(findNamed(["ahmd"], people).length).toBe(2);
    expect(findNamed([], people)).toEqual([]);
  });
});

describe("the registry", () => {
  it("registers by id and replaces on the same id", () => {
    const n = registeredActions().length;
    registerAction({ id: "t", examples: [], can: () => true,
      offers: () => [] });
    registerAction({ id: "t", examples: ["x"], can: () => true,
      offers: () => [] });
    expect(registeredActions().length).toBe(n + 1);
    unregisterAction("t");
    expect(registeredActions().length).toBe(n);
  });

  it("offers nothing for a one-word query", () => {
    expect(offersFor(ctxFor("hr").ctx, "renew")).toEqual([]);
    expect(offersFor(ctxFor("hr").ctx, "")).toEqual([]);
  });

  it("gates by role: who is offered which action", () => {
    const ids = (r: Role) => allowedIds(ctxFor(r).ctx).sort();
    expect(ids("hr")).toEqual(expect.arrayContaining(["renew-paper",
      "share-pro", "explain-net", "run-pay"]));
    expect(ids("gm")).toContain("explain-net");
    expect(ids("gm")).not.toContain("renew-paper");
    expect(ids("gm")).not.toContain("share-pro");
    expect(ids("it")).not.toContain("explain-net");
    expect(ids("it")).not.toContain("renew-paper");
    expect(ids("employee")).not.toContain("explain-net");
    expect(ids("employee")).not.toContain("run-pay");
    expect(ids("employee")).not.toContain("renew-paper");
  });
});

describe("the core actions", () => {
  const rows = expiryFeed(data, INITIAL).filter((r) =>
    r.employeeId !== null && r.kind === "residence-visa" &&
    r.renewalCase === null);
  const row = rows[0]!;
  const first = row.holderName.split(" ")[0]!;

  it("renew <person>'s visa: a state change with a preview, and undo", () => {
    const { ctx, box } = ctxFor("hr");
    const offers = offersFor(ctx, `renew ${first}'s visa`)
      .filter((o) => o.key === `renew:${row.id}`);
    expect(offers.length).toBe(1);
    const o = offers[0]!;
    expect(o.changesState).toBe(true);
    expect(o.preview).toMatch(/Starts a renewal task/);
    const out = o.run();
    expect(box.state.renewals[row.id]).toBeDefined();
    out?.undo?.();
    expect(box.state.renewals[row.id]).toBeUndefined();
  });

  it("a slip in the name or the verb still finds it", () => {
    const { ctx } = ctxFor("hr");
    const typo = first.slice(0, -1) + first.slice(-1);
    expect(offersFor(ctx, `renw ${typo} visa`).some((o) =>
      o.key === `renew:${row.id}`)).toBe(true);
  });

  it("is not offered to the GM, and never in the read-only board", () => {
    expect(offersFor(ctxFor("gm").ctx, `renew ${first} visa`)).toEqual([]);
    const ro = ctxFor("hr", { readOnly: true }).ctx;
    expect(offersFor(ro, `renew ${first} visa`).filter((o) =>
      o.changesState)).toEqual([]);
  });

  it("an already started renewal opens it instead of starting twice", () => {
    const { ctx } = ctxFor("hr");
    offersFor(ctx, `renew ${first} visa`).find((o) =>
      o.key === `renew:${row.id}`)!.run();
    const again = offersFor(ctx, `renew ${first} visa`).find((o) =>
      o.key === `renew:${row.id}`)!;
    expect(again.changesState).toBe(false);
  });

  it("share with PRO opens the sheet and sends nothing", () => {
    const { ctx, box } = ctxFor("hr");
    const o = offersFor(ctx, `share ${first}'s visa with PRO`).find((x) =>
      x.key === `pro:${row.id}`)!;
    expect(o).toBeDefined();
    expect(o.preview).toMatch(/Nothing is sent/);
    o.run();
    expect(box.hosted).toEqual([{ kind: "share-pro", rowId: row.id }]);
    expect(box.state.proCases ?? []).toEqual(INITIAL.proCases ?? []);
  });

  it("run October pay opens the pay run at the right step", () => {
    const { ctx, box } = ctxFor("hr");
    const o = offersFor(ctx, "run October pay")[0]!;
    expect(o.title).toBe("Run October pay");
    expect(o.changesState).toBe(false);
    o.run();
    expect(box.went[0]).toMatch(/^pay-run\/(fix|approve|pay|review)$/);
    expect(offersFor(ctx, "run March pay")).toEqual([]);
  });

  it("explain net pay opens the working, for HR and the GM only", () => {
    const person = data.people.people().find((p) =>
      data.people.payslip(p.id) !== null)!;
    const name = person.name.en.split(" ")[0]!;
    const hr = ctxFor("hr");
    const o = offersFor(hr.ctx, `explain ${name}'s net pay`)
      .find((x) => x.key === `explain:${person.id}`)!;
    expect(o).toBeDefined();
    o.run();
    expect(hr.box.hosted[0]).toEqual({ kind: "explain-net",
      personId: person.id });
    expect(offersFor(ctxFor("it").ctx, `explain ${name} net pay`))
      .toEqual([]);
    expect(offersFor(ctxFor("manager").ctx, `explain ${name} net pay`)
      .filter((x) => x.key === `explain:${person.id}`)).toEqual([]);
  });

  it("open <document> of <person> goes to the viewer", () => {
    const { ctx } = ctxFor("hr");
    const o = offersFor(ctx, `open ${first}'s visa`).find((x) =>
      x.key === `doc:${row.id}`)!;
    expect(o).toBeDefined();
    expect(o.changesState).toBe(false);
  });

  it("request a salary certificate goes to its form", () => {
    const { ctx, box } = ctxFor("employee");
    const o = offersFor(ctx, "request salary certificate")[0]!;
    expect(o.title).toMatch(/Salary certificate/i);
    o.run();
    expect(box.went[0]).toMatch(/^me\/ask\/new\//);
  });

  it("check in is a state change that hands over to the clock flow", () => {
    const { ctx, box } = ctxFor("employee");
    const o = offersFor(ctx, "check in")[0]!;
    expect(o.changesState).toBe(true);
    o.run();
    expect(box.hosted).toEqual([{ kind: "clock-in" }]);
  });
});

describe("when nothing fits", () => {
  it("suggests the nearest example phrases for the viewer", () => {
    const hr = nearest(ctxFor("hr").ctx, "renwe visaa");
    expect(hr[0]).toMatch(/Renew/);
    const it = nearest(ctxFor("it").ctx, "explain pay");
    expect(it.some((x) => /Explain/.test(x))).toBe(false);
  });
  it("falls back to the first examples when nothing is close", () => {
    expect(nearest(ctxFor("hr").ctx, "zzzz qqqq").length).toBeGreaterThan(0);
  });
});

import { describe, expect, it } from "vitest";
import { auditFor } from "../../src/demo/audit-actions";
import { buildDemoSource } from "../../src/demo/data/adapter";
import { INITIAL, reduce, type Action, type DemoState }
  from "../../src/demo/state";
import { registry } from "../../src/kernel/registry";
import { enabled } from "../../src/tenant/modules";
import { EVERYONE, matches, viewerOf, type Audience }
  from "../../src/intranet/audience";
import {
  directoryRows, manageNews, menus, myNews, newsFor, newsState, pageFor,
  readers, receiptOf, seesCount, today, workPhoneOf,
} from "../../src/intranet/model";
import { currentOf, INTRANET_INITIAL, newsProblem, type IntranetAction,
  type NewsDraft } from "../../src/intranet/state";
import { parseBody, safeHref } from "../../src/intranet/text";
import { WORDS } from "../../src/intranet/words";

const d = buildDemoSource().at({});
const DAY = today(d);
const P = d.people.personas();
const HR = P.hrId;
const send = (s: DemoState, a: IntranetAction): DemoState =>
  reduce(s, a as unknown as Action);
const as = (s: DemoState, role: DemoState["role"]): DemoState =>
  ({ ...s, role });

const draft = (o: Partial<NewsDraft> = {}): NewsDraft => ({
  title: "Office hours", body: "Open at eight.", audience: EVERYONE,
  publishOn: DAY, expireOn: null, pinned: false, ...o });
const save = (s: DemoState, o: Partial<NewsDraft> = {}): DemoState =>
  send(s, { type: "net-news-save", id: null, draft: draft(o), on: DAY,
    by: HR });
const pub = (s: DemoState, id: string): DemoState =>
  send(s, { type: "net-news-publish", id, on: DAY, by: HR });
const addDay = (iso: string, n: number): string =>
  new Date(Date.parse(`${iso}T00:00:00Z`) + n * 86400000).toISOString()
    .slice(0, 10);

const everyone = d.people.people().filter((p) => p.status !== "left");
const person = everyone[0]!;

describe("the module is registered and starts empty", () => {
  it("is in the real registry with its section and areas", () => {
    expect(registry().modules.some((m) => m.id === "intranet")).toBe(true);
    expect(registry().ownerOf("section", "intranet")).toBe("intranet");
    expect(registry().areas().filter((a) => a.id.includes("net-"))
      .length).toBe(4);
  });
  it("is on for the sample company; the slice is empty", () => {
    expect(enabled("intranet")).toBe(true);
    expect(INITIAL.netNews).toEqual([]);
    expect(INITIAL.netPages).toEqual([]);
    expect(INITIAL.netHidePhone).toEqual([]);
  });
  it("adds no notes or tasks of its own", () => {
    const own = registry().modules.find((m) => m.id === "intranet")!;
    expect(own.notes).toBeUndefined();
    expect(own.tasks).toBeUndefined();
  });
});

describe("audience matching", () => {
  const v = viewerOf(person);
  it("everyone matches anyone, even no person", () => {
    expect(matches(EVERYONE, v)).toBe(true);
    expect(matches(EVERYONE, null)).toBe(true);
  });
  it("a department, a location and a role match the file exactly", () => {
    expect(matches({ kind: "department", value: person.departmentId }, v))
      .toBe(true);
    expect(matches({ kind: "department", value: "nope" }, v)).toBe(false);
    expect(matches({ kind: "location", value: person.branch.en }, v))
      .toBe(true);
    expect(matches({ kind: "location", value: "Mars" }, v)).toBe(false);
    expect(matches({ kind: "role", value: person.role.en }, v)).toBe(true);
    expect(matches({ kind: "role", value: "Astronaut" }, v)).toBe(false);
    expect(matches({ kind: "role", value: person.role.en }, null))
      .toBe(false);
  });
  it("a news item reaches its audience's seat only", () => {
    const emp = d.people.person(P.employeeId)!;
    const mine: Audience = { kind: "department", value: emp.departmentId };
    const other = everyone.find((p) => p.departmentId !==
      emp.departmentId)!;
    let s = save(INITIAL, { audience: mine });
    s = pub(s, "news-1");
    expect(myNews(d, as(s, "employee")).map((n) => n.id))
      .toEqual(["news-1"]);
    expect(newsFor(d, s, other.id)).toEqual([]);
  });
});

describe("news: drafts, publish, expiry on the demo clock", () => {
  it("a draft reaches nobody until published; unpublish takes it down",
    () => {
      let s = save(INITIAL);
      expect(newsFor(d, s, P.employeeId)).toEqual([]);
      s = pub(s, "news-1");
      expect(newsFor(d, s, P.employeeId)).toHaveLength(1);
      s = send(s, { type: "net-news-unpublish", id: "news-1", on: DAY,
        by: HR });
      expect(newsFor(d, s, P.employeeId)).toEqual([]);
      expect(manageNews(s)).toHaveLength(1);
      s = pub(s, "news-1");
      expect(newsFor(d, s, P.employeeId)).toHaveLength(1);
    });
  it("shows from the publish day and through the last day", () => {
    let s = save(INITIAL, { publishOn: addDay(DAY, 1) });
    s = pub(s, "news-1");
    expect(newsState(s.netNews[0]!, DAY)).toBe("scheduled");
    expect(newsFor(d, s, P.employeeId)).toEqual([]);
    let t = save(INITIAL, { expireOn: DAY });
    t = pub(t, "news-1");
    expect(newsState(t.netNews[0]!, DAY)).toBe("live");
    expect(newsState(t.netNews[0]!, addDay(DAY, 1))).toBe("expired");
    let u = save(INITIAL, { publishOn: addDay(DAY, -5),
      expireOn: addDay(DAY, -1) });
    u = pub(u, "news-1");
    expect(newsState(u.netNews[0]!, DAY)).toBe("expired");
    expect(newsFor(d, u, P.employeeId)).toEqual([]);
  });
  it("pinned items come first", () => {
    let s = save(INITIAL, { title: "Plain" });
    s = save(s, { title: "Pinned", pinned: true });
    s = save(s, { title: "Later", publishOn: DAY });
    for (const id of ["news-1", "news-2", "news-3"]) s = pub(s, id);
    expect(newsFor(d, s, P.employeeId)[0]!.title).toBe("Pinned");
  });
  it("refuses a bad draft and repeats safely", () => {
    expect(newsProblem(draft({ title: " " }))).toBe("title");
    expect(newsProblem(draft({ body: "" }))).toBe("body");
    expect(newsProblem(draft({ audience: { kind: "role", value: "" } })))
      .toBe("audience");
    expect(newsProblem(draft({ expireOn: addDay(DAY, -1) })))
      .toBe("expiry");
    expect(save(INITIAL, { title: "" })).toBe(INITIAL);
    const s = pub(save(INITIAL), "news-1");
    expect(pub(s, "news-1")).toBe(s);
    expect(pub(INITIAL, "news-9")).toBe(INITIAL);
  });
});

describe("read receipts", () => {
  const read = (s: DemoState, id: string): DemoState => send(s,
    { type: "net-news-read", id: "news-1", personId: id, on: DAY });
  it("counts each audience member once; outsiders and drafts not", () => {
    const emp = d.people.person(P.employeeId)!;
    let s = save(INITIAL, { audience: { kind: "department",
      value: emp.departmentId } });
    s = read(s, emp.id);
    expect(s.netNews[0]!.reads).toEqual([]);
    s = pub(s, "news-1");
    s = read(read(s, emp.id), emp.id);
    const outsider = everyone.find((p) => p.departmentId !==
      emp.departmentId)!;
    s = read(s, outsider.id);
    const r = receiptOf(d, s.netNews[0]!);
    expect(r.read).toBe(1);
    expect(r.of).toBeGreaterThan(0);
    expect(s.netNews[0]!.reads).toHaveLength(2);
  });
  it("who read is for HR and the GM; the IT manager sees nothing", () => {
    let s = pub(save(INITIAL), "news-1");
    s = read(s, P.employeeId);
    const n = s.netNews[0]!;
    expect(readers(d, as(s, "hr"), n)).toHaveLength(1);
    expect(readers(d, as(s, "gm"), n)).toHaveLength(1);
    for (const r of ["it", "employee", "manager"] as const) {
      expect(readers(d, as(s, r), n)).toEqual([]);
    }
    expect(seesCount("it")).toBe(false);
    expect(seesCount("employee")).toBe(true);
  });
});

describe("pages: versions and restore", () => {
  const page = (s: DemoState, id: string | null, title: string,
    body = "Hello", menu = "Handbook", audience: Audience = EVERYONE)
    : DemoState => send(s, { type: "net-page-save", id,
    draft: { title, body, menu, audience }, on: DAY, by: HR });
  it("every edit is a new version with who and when", () => {
    let s = page(INITIAL, null, "Dress code");
    s = page(s, "page-1", "Dress code", "Smart casual");
    const p = s.netPages[0]!;
    expect(p.versions.map((v) => v.n)).toEqual([1, 2]);
    expect(p.versions.map((v) => v.kind)).toEqual(["created", "edited"]);
    expect(p.versions[1]).toMatchObject({ by: HR, on: DAY });
    expect(page(s, "page-1", "Dress code", "Smart casual")).toBe(s);
  });
  it("a restore adds a version and never overwrites", () => {
    let s = page(INITIAL, null, "Dress code", "One");
    s = page(s, "page-1", "Dress code", "Two");
    const before = JSON.stringify(s.netPages[0]!.versions);
    s = send(s, { type: "net-page-restore", id: "page-1", n: 1, on: DAY,
      by: HR });
    const p = s.netPages[0]!;
    expect(p.versions).toHaveLength(3);
    expect(JSON.stringify(p.versions.slice(0, 2))).toBe(before);
    expect(currentOf(p)).toMatchObject({ n: 3, body: "One",
      kind: "restored", from: 1 });
    const again = send(s, { type: "net-page-restore", id: "page-1", n: 1,
      on: DAY, by: HR });
    expect(again).toBe(s);
    expect(send(s, { type: "net-page-restore", id: "page-1", n: 9,
      on: DAY, by: HR })).toBe(s);
  });
  it("is grouped by menu and filtered by audience", () => {
    const emp = d.people.person(P.employeeId)!;
    const off: Audience = { kind: "role", value: "Astronaut" };
    let s = page(INITIAL, null, "B page", "x", "Policies");
    s = page(s, null, "A page", "x", "Handbook");
    s = page(s, null, "Secret", "x", "Handbook", off);
    expect(menus(d, as(s, "employee")).map((m) => m.name))
      .toEqual(["Handbook", "Policies"]);
    expect(menus(d, as(s, "employee"))[0]!.pages).toHaveLength(1);
    expect(menus(d, as(s, "hr"))[0]!.pages).toHaveLength(2);
    expect(pageFor(d, as(s, "employee"), "page-3")).toBeNull();
    expect(emp.id).toBe(P.employeeId);
  });
});

describe("plain text is safe", () => {
  it("shows markup as text, never as elements", () => {
    const hostile = "<script>alert(1)</script><img src=x onerror=a()>";
    const out = parseBody(hostile);
    expect(out).toEqual([[{ kind: "text", text: hostile }]]);
  });
  it("makes links of safe addresses only", () => {
    expect(safeHref("https://example.org/a")).toBe(true);
    expect(safeHref("mailto:hr@example.org")).toBe(true);
    expect(safeHref("#/intranet/pages")).toBe(true);
    expect(safeHref("javascript:alert(1)")).toBe(false);
    expect(safeHref("data:text/html,<b>")).toBe(false);
    const p = parseBody("See [policy](https://example.org/p) and " +
      "[bad](javascript:alert(1)).")[0]!;
    expect(p.filter((x) => x.kind === "link")).toEqual([{ kind: "link",
      text: "policy", href: "https://example.org/p" }]);
    expect(p.map((x) => x.text).join("")).toContain(
      "[bad](javascript:alert(1))");
  });
  it("splits paragraphs on blank lines", () => {
    expect(parseBody("a\n\n\nb\r\n\r\nc")).toHaveLength(3);
    expect(parseBody("  \n\n ")).toEqual([]);
  });
});

describe("the directory", () => {
  const FIELDS = ["department", "email", "id", "jobTitle", "location",
    "name", "phone"];
  it("holds only work fields: no pay, ID, birth date or personal phone",
    () => {
      const rows = directoryRows(d, INITIAL, "");
      expect(rows.length).toBe(everyone.length);
      for (const r of rows) {
        expect(Object.keys(r).sort()).toEqual(FIELDS);
        expect(JSON.stringify(r)).not.toMatch(/iban|emirates|salary|birth/i);
      }
      expect(rows[0]!.phone).toBe(workPhoneOf(everyone.find((p) =>
        p.id === rows[0]!.id)!));
    });
  it("is the same for the IT manager, who sees no pay anywhere", () => {
    expect(directoryRows(d, as(INITIAL, "it"), "")).toEqual(
      directoryRows(d, INITIAL, ""));
  });
  it("searches names in both languages, titles and places", () => {
    const p = everyone[0]!;
    expect(directoryRows(d, INITIAL, p.name.en.toLowerCase())
      .some((r) => r.id === p.id)).toBe(true);
    expect(directoryRows(d, INITIAL, p.name.ar).some((r) =>
      r.id === p.id)).toBe(true);
    expect(directoryRows(d, INITIAL, p.role.en).some((r) =>
      r.id === p.id)).toBe(true);
    expect(directoryRows(d, INITIAL, "zzzz-nobody")).toEqual([]);
  });
  it("hides a phone only for the person who chose, undoable", () => {
    const id = P.employeeId;
    let s = send(INITIAL, { type: "net-phone", personId: id, hide: true,
      on: DAY, by: id });
    expect(directoryRows(d, s, "").find((r) => r.id === id)!.phone)
      .toBeNull();
    expect(directoryRows(d, s, "").filter((r) => r.phone === null))
      .toHaveLength(1);
    expect(send(s, { type: "net-phone", personId: id, hide: true,
      on: DAY, by: id })).toBe(s);
    // Nobody sets another person's choice.
    expect(send(INITIAL, { type: "net-phone", personId: id, hide: true,
      on: DAY, by: HR })).toBe(INITIAL);
    s = send(s, { type: "net-phone", personId: id, hide: false, on: DAY,
      by: id });
    expect(s.netHidePhone).toEqual([]);
  });
});

describe("audit lines", () => {
  const SECRET = "SECRET-BODY-TEXT";
  const line = (s: DemoState, a: IntranetAction) =>
    auditFor(a as unknown as Action, s, d);
  it("writes a line for every action, ids only", () => {
    const s0 = INITIAL;
    const save1: IntranetAction = { type: "net-news-save", id: null,
      draft: draft({ title: SECRET, body: SECRET }), on: DAY, by: HR };
    const s1 = send(s0, save1);
    const acts: [DemoState, IntranetAction][] = [
      [s0, save1],
      [s1, { type: "net-news-publish", id: "news-1", on: DAY, by: HR }],
      [s1, { type: "net-news-unpublish", id: "news-1", on: DAY, by: HR }],
      [s0, { type: "net-page-save", id: null, draft: { title: SECRET,
        body: SECRET, menu: SECRET, audience: EVERYONE }, on: DAY,
      by: HR }],
      [send(s0, { type: "net-page-save", id: null, draft: { title: "T",
        body: "B", menu: "M", audience: EVERYONE }, on: DAY, by: HR }),
      { type: "net-page-restore", id: "page-1", n: 1, on: DAY, by: HR }],
      [s0, { type: "net-phone", personId: HR, hide: true, on: DAY,
        by: HR }]];
    for (const [s, a] of acts) {
      const e = line(s, a);
      expect(e, a.type).not.toBeNull();
      expect(JSON.stringify(e)).not.toContain(SECRET);
    }
    expect(line(s0, save1)!.summary).toContain("news-1");
  });
  it("writes none for a read, so the trail never names a reader", () => {
    const s = pub(save(INITIAL), "news-1");
    expect(line(s, { type: "net-news-read", id: "news-1",
      personId: P.employeeId, on: DAY })).toBeNull();
  });
  it("no action changes the slice type list unseen", () => {
    expect(registry().audit().has("net-news-read")).toBe(true);
    expect(Object.keys(INTRANET_INITIAL).sort()).toEqual(["netHidePhone",
      "netNews", "netPages", "netSeq"]);
  });
});

describe("Arabic parity", () => {
  const holders = (t: string): string[] =>
    (t.match(/\{\w+\}/g) ?? []).sort();
  it("has every key in both languages with the same placeholders", () => {
    expect(Object.keys(WORDS.ar).sort()).toEqual(Object.keys(WORDS.en)
      .sort());
    for (const k of Object.keys(WORDS.en) as (keyof typeof WORDS.en)[]) {
      expect(holders(WORDS.ar[k]), k).toEqual(holders(WORDS.en[k]));
      expect(WORDS.ar[k].trim(), k).not.toBe("");
    }
  });
  it("never says approved", () => {
    expect(Object.values(WORDS.en).join(" ")).not.toMatch(/approv/i);
  });
});

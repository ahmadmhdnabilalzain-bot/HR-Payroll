import { describe, expect, it } from "vitest";
import { auditFor } from "../../src/demo/audit-actions";
import { buildDemoSource } from "../../src/demo/data/adapter";
import { INITIAL, reduce, type Action, type DemoState }
  from "../../src/demo/state";
import { addWorked, clockText, dayNo, dayOf, isoOfDay, minuteAt,
  workedBetween } from "../../src/helpdesk/clock";
import { DESK_SETTINGS } from "../../src/helpdesk/model";
import { loadOf, pickAssignee, raise, readMail, routePriority,
  routeQueue, suggestArticles, words } from "../../src/helpdesk/rules";
import { SEED_ARTICLES, SEED_CANNED, SEED_MESSAGES, SEED_POLICIES,
  SEED_QUEUES, SEED_TICKETS, SEED_VISITS } from "../../src/helpdesk/seed";
import { clockOf, clocksOf, levelOf } from "../../src/helpdesk/sla";
import { DESK_TYPES } from "../../src/helpdesk/state";
import { threadOf, world } from "../../src/helpdesk/world";

const source = buildDemoSource();
const base = source.at({});
const AS_OF = base.payCalendar().asOf;
const hr: DemoState = { ...INITIAL, role: "hr" };
const run = (s: DemoState, ...a: unknown[]): DemoState =>
  a.reduce<DemoState>((x, y) => reduce(x, y as Action), s);
const NOW = minuteAt(AS_OF);
const CAL = DESK_SETTINGS;
const std = SEED_POLICIES[0]!;

describe("the demo clock", () => {
  it("round-trips days without a Date object", () => {
    for (const d of ["2026-10-27", "2024-02-29", "2027-01-01",
      "2026-12-31"]) expect(isoOfDay(dayNo(d))).toBe(d);
    expect(dayOf(minuteAt("2026-10-27", 13, 5))).toBe("2026-10-27");
    expect(clockText(minuteAt("2026-10-27", 9, 5))).toBe("09:05");
  });
  it("counts working minutes over a weekend", () => {
    // Friday 2026-10-30 16:00 to Monday 2026-11-02 09:00: 60 + 60.
    const a = minuteAt("2026-10-30", 16);
    const b = minuteAt("2026-11-02", 9);
    expect(workedBetween(a, b, CAL)).toBe(120);
    expect(workedBetween(a, b, null)).toBe(b - a);
    expect(workedBetween(b, a, CAL)).toBe(0);
  });
  it("adds working minutes across a weekend and is the inverse", () => {
    const a = minuteAt("2026-10-30", 16);
    const due = addWorked(a, 120, CAL);
    expect(due).toBe(minuteAt("2026-11-02", 9));
    expect(workedBetween(a, due, CAL)).toBe(120);
    expect(addWorked(a, 90, null)).toBe(a + 90);
  });
  it("starts counting at opening time when made out of hours", () => {
    const sat = minuteAt("2026-10-31", 10);
    expect(addWorked(sat, 60, CAL)).toBe(minuteAt("2026-11-02", 9));
  });
});

const t0 = SEED_TICKETS.find((t) => t.id === "tk-s1")!;
describe("service clocks", () => {
  it("run, warn, breach in working time", () => {
    const t = { ...t0, createdAt: NOW, status: "open" as const,
      priority: "normal" as const };
    const at = (m: number) => clockOf(t, "first", std, CAL, NOW + m);
    expect(at(30).state).toBe("ok");
    expect(at(200).state).toBe("warning");
    expect(at(241).state).toBe("breached");
    expect(at(0).dueAt).toBe(NOW + 240);
  });
  it("stop while waiting for the customer", () => {
    const t = { ...t0, createdAt: NOW, firstResponseAt: NOW + 10,
      pauses: [{ from: NOW + 60, to: null }] };
    const c = clockOf(t, "resolve", std, CAL, NOW + 600);
    expect(c.state).toBe("paused");
    expect(c.dueAt).toBeNull();
    expect(c.used).toBe(60);
    const back = { ...t, pauses: [{ from: NOW + 60, to: NOW + 360 }] };
    const d = clockOf(back, "resolve", std, CAL, NOW + 600);
    expect(d.used).toBe(180);
    expect(d.dueAt).toBe(addWorked(NOW, 960 + 300, CAL));
  });
  it("an ended clock is met, or met late, never mistaken", () => {
    const ok = { ...t0, createdAt: NOW, firstResponseAt: NOW + 100 };
    const late = { ...t0, createdAt: NOW, firstResponseAt: NOW + 300 };
    expect(clockOf(ok, "first", std, CAL, NOW + 900).state).toBe("met");
    expect(clockOf(late, "first", std, CAL, NOW + 900).state)
      .toBe("late");
  });
  it("levels: warning 1, breach 2, long breach 3, none when solved", () => {
    const t = { ...t0, createdAt: NOW, firstResponseAt: NOW,
      priority: "urgent" as const, status: "open" as const };
    // urgent resolution target 240; warn at 75 percent = 180.
    expect(levelOf(t, std, CAL, NOW + 100)).toBe(0);
    expect(levelOf(t, std, CAL, NOW + 190)).toBe(1);
    expect(levelOf(t, std, CAL, NOW + 260)).toBe(2);
    const always = SEED_POLICIES[1]!;
    expect(levelOf(t, always, CAL, NOW + 240 + 1441)).toBe(3);
    expect(levelOf(t, always, CAL, NOW + 240 + 600)).toBe(2);
    expect(levelOf({ ...t, status: "resolved", resolvedAt: NOW + 10 },
      std, CAL, NOW + 900)).toBe(0);
  });
  it("a closed ticket's badge is its resolution clock", () => {
    const c = clocksOf(SEED_TICKETS.find((t) => t.id === "tk-s6")!, std,
      CAL, NOW);
    expect(["met", "late"]).toContain(c.badge);
  });
});

describe("rules", () => {
  const w = world(INITIAL.helpdesk);
  it("routes by keyword, else the first queue of the kind", () => {
    expect(routeQueue("My card was declined", "customer", w.queues)!
      .queueId).toBe("q-s1");
    expect(routeQueue("cannot login to the app", "customer", w.queues)!
      .queueId).toBe("q-s2");
    expect(routeQueue("nothing special", "customer", w.queues)!)
      .toEqual({ queueId: "q-s1", why: "default" });
    expect(routeQueue("VPN is slow", "staff", w.queues)!.queueId)
      .toBe("q-s3");
    expect(routeQueue("anything", "staff", [])).toBeNull();
  });
  it("picks a priority from the words", () => {
    expect(routePriority("Urgent outage").priority).toBe("urgent");
    expect(routePriority("It failed again").priority).toBe("high");
    expect(routePriority("A question").priority).toBe("normal");
    expect(raise("low")).toBe("normal");
    expect(raise("urgent")).toBe("urgent");
  });
  it("assigns round robin and least loaded", () => {
    const q = SEED_QUEUES[0]!;
    expect(pickAssignee(q, [])).toBe("emp-011");
    expect(pickAssignee({ ...q, last: "emp-011" }, [])).toBe("emp-012");
    expect(pickAssignee({ ...q, last: "emp-013" }, [])).toBe("emp-011");
    expect(pickAssignee({ ...q, auto: "manual" }, [])).toBeNull();
    const least = SEED_QUEUES[1]!;
    const busy = SEED_TICKETS.filter((t) => t.assignee === "emp-014");
    expect(loadOf(SEED_TICKETS, "emp-014")).toBeGreaterThan(0);
    expect(pickAssignee(least, busy)).toBe("emp-015");
  });
  it("suggests the statement article for the statement ticket", () => {
    const r = suggestArticles(t0.subject, t0.body, SEED_ARTICLES,
      "customer");
    expect(r[0]!.article.id).toBe("art-s3");
    expect(r[0]!.matched).toContain("statement");
    expect(suggestArticles(t0.subject, t0.body, SEED_ARTICLES, "staff"))
      .toEqual([]);
    expect(suggestArticles("vpn home", "cannot connect", SEED_ARTICLES,
      "staff")[0]!.article.id).toBe("art-s4");
    expect(suggestArticles("", "", SEED_ARTICLES, "customer")).toEqual([]);
  });
  it("reads a pasted e-mail", () => {
    const m = { from: "a@b.example", fromName: "A", subject: "Hello",
      body: "x" };
    expect(readMail(m)).toEqual({ kind: "new" });
    expect(readMail({ ...m, subject: "Re: [HD-0003] card" }))
      .toEqual({ kind: "reply", ref: "HD-0003" });
    expect(readMail({ ...m, subject: "Automatic reply: away" }))
      .toEqual({ kind: "ignored", why: "auto-reply" });
    expect(readMail({ ...m, from: "nobody" })).toEqual({ kind: "ignored",
      why: "no-address" });
    expect(readMail({ ...m, subject: " ", body: "" })).toEqual({
      kind: "ignored", why: "empty" });
    expect(words("Café, ١٢٣ cards!")).toContain("cards");
  });
});

describe("the seed", () => {
  it("has unique ids and valid references", () => {
    for (const list of [SEED_TICKETS, SEED_MESSAGES, SEED_QUEUES,
      SEED_POLICIES, SEED_CANNED, SEED_ARTICLES, SEED_VISITS]) {
      expect(new Set(list.map((x) => x.id)).size).toBe(list.length);
    }
    const q = new Set(SEED_QUEUES.map((x) => x.id));
    const pol = new Set(SEED_POLICIES.map((x) => x.id));
    const tk = new Set(SEED_TICKETS.map((x) => x.id));
    for (const x of SEED_QUEUES) {
      expect(pol.has(x.policyId)).toBe(true);
      expect(x.members).toContain(x.lead);
    }
    for (const x of SEED_TICKETS) {
      expect(q.has(x.queueId)).toBe(true);
      expect(SEED_QUEUES.find((y) => y.id === x.queueId)!.kind)
        .toBe(x.kind);
      if (x.visitId !== null) {
        expect(SEED_VISITS.some((v) => v.id === x.visitId)).toBe(true);
      }
    }
    for (const m of SEED_MESSAGES) expect(tk.has(m.ticketId)).toBe(true);
    expect(SEED_TICKETS.map((x) => x.ref)).toEqual(SEED_TICKETS.map(
      (_x, i) => `HD-${String(i + 1).padStart(4, "0")}`));
    expect(INITIAL.helpdesk.next.ticket).toBeGreaterThan(
      SEED_TICKETS.length);
  });
  it("names only people of the demo roster", () => {
    const people = new Set(base.people.people().map((p) => p.id));
    const ids = [...SEED_QUEUES.flatMap((x) => x.members),
      ...SEED_TICKETS.flatMap((x) => [x.assignee, x.employeeId]),
      ...SEED_MESSAGES.map((m) => m.by)].filter((x): x is string =>
      x !== null && x !== "");
    expect(ids.filter((x) => !people.has(x))).toEqual([]);
  });
  it("has tickets in every state and every clock state is reachable", () => {
    const sts = new Set(SEED_TICKETS.map((t) => t.status));
    for (const s of ["new", "open", "pending", "resolved", "closed"]) {
      expect(sts.has(s as never)).toBe(true);
    }
    const w = world(INITIAL.helpdesk);
    const badges = new Set(w.tickets.map((t) => clocksOf(t,
      w.policies.find((p) => p.id === w.queues.find((q) =>
        q.id === t.queueId)!.policyId)!, CAL, NOW).badge));
    expect(badges.has("breached")).toBe(true);
    expect(badges.has("warning") || badges.has("ok")).toBe(true);
    expect(SEED_MESSAGES.filter((m) => m.ticketId === "tk-s2")).toHaveLength(3);
    expect(threadOf(w, "tk-s2")[0]!.kind).toBe("customer");
  });
  it("leaves the headline figures and Home counts alone", () => {
    const h = base.headline();
    expect(h.netTotalFils).toBe(93373094n);
    expect(h.grossTotalFils).toBe(93868094n);
    expect(h.sifTotalFils).toBe(90843094n);
    expect(h.heldNetFils).toBe(2530000n);
  });
});

const draft = (o: Record<string, unknown> = {}) => ({
  subject: "Card declined abroad again", body: "Please help, urgent.",
  channel: "manual", kind: "customer", queueId: null, priority: null,
  requesterName: "Test Customer", requesterEmail: "t@x.example",
  customerRef: "", employeeId: null, category: "", ...o });
const create = (s: DemoState, o: Record<string, unknown> = {}) =>
  run(s, { type: "hd-ticket-create", draft: draft(o), by: "emp-012",
    at: NOW });
const last = (s: DemoState) => s.helpdesk.tickets.at(-1)!;

describe("the reducer", () => {
  it("makes a ticket: rules choose queue, priority and owner", () => {
    const s = create(hr);
    const t = last(s);
    expect(t.ref).toBe("HD-0021");
    expect(t.queueId).toBe("q-s1");
    expect(t.priority).toBe("urgent");
    expect(t.assignee).toBe("emp-011");
    expect(t.status).toBe("open");
    expect(s.helpdesk.queues.find((q) => q.id === "q-s1")!.last)
      .toBe("emp-011");
    expect(s.helpdesk.messages[0]!.kind).toBe("customer");
    const again = last(create(s));
    expect(again.assignee).toBe("emp-012");
    expect(again.ref).toBe("HD-0022");
  });
  it("refuses bad input, wrong kind and the wrong seat", () => {
    expect(create(hr, { subject: " " })).toBe(hr);
    expect(create(hr, { requesterEmail: "nope" })).toBe(hr);
    expect(create(hr, { queueId: "q-s3" })).toBe(hr);
    const emp: DemoState = { ...INITIAL, role: "employee" };
    expect(create(emp)).toBe(emp);
    expect(create(emp, { kind: "staff", employeeId: "emp-013",
      channel: "staff", requesterEmail: "" }).helpdesk.tickets)
      .toHaveLength(1);
    const it: DemoState = { ...INITIAL, role: "it" };
    expect(create(it)).toBe(it);
  });
  it("a reply is the first response; a note is not", () => {
    const s = create(hr, { queueId: "q-s1", priority: "normal" });
    const id = last(s).id;
    const n = run(s, { type: "hd-ticket-note", id, text: "internal",
      by: "emp-011", at: NOW + 5 });
    expect(last(n).firstResponseAt).toBeNull();
    const r = run(n, { type: "hd-ticket-reply", id, text: "Hello",
      cannedId: null, then: "pending", by: "emp-011", at: NOW + 20 });
    expect(last(r).firstResponseAt).toBe(NOW + 20);
    expect(last(r).status).toBe("pending");
    expect(last(r).pauses).toEqual([{ from: NOW + 20, to: null }]);
    const c = run(r, { type: "hd-customer-message", id, text: "Thanks",
      by: "", at: NOW + 90 });
    expect(last(c).status).toBe("open");
    expect(last(c).pauses).toEqual([{ from: NOW + 20, to: NOW + 90 }]);
  });
  it("walks resolve, reopen by reply, close and survey", () => {
    let s = create(hr, { queueId: "q-s1", priority: "normal" });
    const id = last(s).id;
    const step = (a: Record<string, unknown>) => {
      s = run(s, { id, by: "emp-011", at: NOW + 30, ...a });
    };
    step({ type: "hd-ticket-status", status: "closed" });
    expect(last(s).status).toBe("open");
    step({ type: "hd-ticket-status", status: "resolved" });
    expect(last(s).resolvedAt).toBe(NOW + 30);
    expect(last(s).firstResponseAt).toBe(NOW + 30);
    step({ type: "hd-customer-message", text: "Still broken", by: "" });
    expect(last(s).status).toBe("open");
    expect(last(s).resolvedAt).toBeNull();
    step({ type: "hd-ticket-status", status: "resolved" });
    step({ type: "hd-ticket-status", status: "closed" });
    expect(last(s).survey).toMatchObject({ score: null, askedAt: NOW + 30 });
    step({ type: "hd-survey-answer", score: 9, comment: "", by: "emp-011" });
    expect(last(s).survey!.score).toBeNull();
    step({ type: "hd-survey-answer", score: 4, comment: "Fine",
      by: "emp-011" });
    expect(last(s).survey).toMatchObject({ score: 4, comment: "Fine" });
    step({ type: "hd-survey-answer", score: 1, comment: "", by: "x" });
    expect(last(s).survey!.score).toBe(4);
    const closed = s;
    step({ type: "hd-ticket-reply", text: "late", cannedId: null,
      then: "open" });
    expect(s).toBe(closed);
  });
  it("e-mail in: new ticket, reply joins, follow-up of a closed one", () => {
    const mail = { type: "hd-email-in", from: "a@b.example",
      fromName: "Ann", subject: "Statement missing", body: "Where?",
      by: "emp-011", at: NOW };
    const s = run(hr, mail);
    const t = last(s);
    expect(t.channel).toBe("email");
    expect(t.queueId).toBe("q-s1");
    const j = run(s, { ...mail, subject: `Re: [${t.ref}] hello`,
      body: "More", at: NOW + 5 });
    expect(j.helpdesk.tickets).toHaveLength(1);
    expect(j.helpdesk.messages.filter((m) => m.ticketId === t.id))
      .toHaveLength(3);
    expect(run(s, { ...mail, subject: "Automatic reply: away" })).toBe(s);
    const closed = run(s, { type: "hd-ticket-status", id: t.id,
      status: "resolved", by: "emp-011", at: NOW + 6 },
    { type: "hd-ticket-status", id: t.id, status: "closed",
      by: "emp-011", at: NOW + 7 });
    const f = run(closed, { ...mail, subject: `Re: ${t.ref} again`,
      at: NOW + 8 });
    expect(f.helpdesk.tickets).toHaveLength(2);
    expect(last(f).relatedTo).toBe(t.id);
  });
  it("sweeps: warning, breach raises priority once, queue move keeps owner",
    () => {
      let s = create(hr, { queueId: "q-s1", priority: "high" });
      const id = last(s).id;
      s = run(s, { type: "hd-ticket-reply", id, text: "On it",
        cannedId: null, then: "open", by: "emp-011", at: NOW + 10 });
      const adv = (m: number) => run(s, { type: "hd-clock-advance",
        minutes: m, by: "emp-011", at: NOW + m });
      s = adv(400);
      expect(last(s).autoLevel).toBe(1);
      expect(last(s).priority).toBe("high");
      s = adv(1440 + 120);
      expect(last(s).autoLevel).toBe(2);
      expect(last(s).priority).toBe("urgent");
      expect(s.helpdesk.messages.filter((m) => m.key === "auto2"))
        .toHaveLength(1);
      s = adv(1440 + 125);
      expect(s.helpdesk.messages.filter((m) => m.key === "auto2"))
        .toHaveLength(1);
      s = run(s, { type: "hd-ticket-queue", id, queueId: "q-s2",
        by: "emp-011", at: NOW + 2000 });
      expect(last(s).assignee).toBeNull();
      expect(last(s).status).toBe("new");
      expect(run(s, { type: "hd-ticket-queue", id, queueId: "q-s3",
        by: "emp-011", at: NOW + 2001 })).toBe(s);
    });
  it("leaves the seeded tickets alone until someone acts on them", () => {
    const s = run(hr, { type: "hd-clock-advance", minutes: 60,
      by: "emp-011", at: NOW + 60 });
    expect(s.helpdesk.tickets).toEqual([]);
    expect(s.helpdesk.clockOffset).toBe(60);
  });
  it("hand-off to a task is made once, through the task list", () => {
    const s = create(hr, { queueId: "q-s1" });
    const id = last(s).id;
    const a = { type: "hd-handoff-task", id, title: "Call the customer",
      assignee: "emp-013", due: "2026-10-30", by: "emp-011", at: NOW + 1 };
    const t = run(s, a);
    expect(last(t).taskId).toBe("task-new-1");
    expect(t.tasksMade).toHaveLength(1);
    expect(t.tasksMade[0]).toMatchObject({ assigneeId: "emp-013",
      dueDate: "2026-10-30" });
    expect(t.tasksMade[0]!.title).toContain(last(s).ref);
    expect(run(t, a)).toBe(t);
    expect(run(s, { ...a, due: "soon" })).toBe(s);
  });
  it("a site visit is asked for once and then set", () => {
    const s = create(hr, { queueId: "q-s1" });
    const id = last(s).id;
    const v = run(s, { type: "hd-visit-request", id, site: "Al Ain branch",
      from: "2026-10-28", to: "2026-10-29", note: "", by: "emp-011",
      at: NOW });
    const vid = last(v).visitId!;
    expect(v.helpdesk.visits[0]).toMatchObject({ state: "requested" });
    expect(run(v, { type: "hd-visit-request", id, site: "x", from: "a",
      to: "a", note: "", by: "emp-011", at: NOW })).toBe(v);
    const b = run(v, { type: "hd-visit-set", id: vid, state: "booked",
      assignee: "emp-014", by: "emp-011", at: NOW + 1 });
    expect(b.helpdesk.visits[0]!.state).toBe("booked");
    const staff = create(hr, { kind: "staff", queueId: "q-s3",
      employeeId: "emp-013", channel: "staff" });
    expect(run(staff, { type: "hd-visit-request", id: last(staff).id,
      site: "x", from: "2026-10-28", to: "2026-10-28", note: "",
      by: "emp-011", at: NOW })).toBe(staff);
  });
  it("a declined site visit needs its reason, kept on the visit", () => {
    const s = create(hr, { queueId: "q-s1" });
    const id = last(s).id;
    const v = run(s, { type: "hd-visit-request", id, site: "Al Ain branch",
      from: "2026-10-28", to: "2026-10-29", note: "", by: "emp-011",
      at: NOW });
    const vid = last(v).visitId!;
    const set = (reason: string, state: "declined" | "requested") =>
      ({ type: "hd-visit-set", id: vid, state, assignee: null,
        by: "emp-011", at: NOW + 1, reason });
    expect(run(v, set("", "declined"))).toBe(v);
    expect(run(v, set("ab", "declined"))).toBe(v);
    const d = run(v, set("  Customer cancelled the visit.  ", "declined"));
    expect(d.helpdesk.visits[0]).toMatchObject({ state: "declined",
      declineReason: "Customer cancelled the visit." });
    const back = run(d, { type: "hd-visit-set", id: vid, state: "requested",
      assignee: null, by: "emp-011", at: NOW + 2 });
    expect(back.helpdesk.visits[0]!.declineReason).toBeUndefined();
  });
  it("only a manager changes setup; checks hold", () => {
    const q = { ...SEED_QUEUES[0]!, name: { en: "Care", ar: "عناية" } };
    const m = run(hr, { type: "hd-queue-save", queue: q, by: "x", at: NOW });
    expect(world(m.helpdesk).queues[0]!.name.en).toBe("Care");
    const emp: DemoState = { ...INITIAL, role: "employee" };
    expect(run(emp, { type: "hd-queue-save", queue: q, by: "x",
      at: NOW })).toBe(emp);
    expect(run(hr, { type: "hd-queue-save", queue: { ...q, lead: "zz" },
      by: "x", at: NOW })).toBe(hr);
    const p = { ...SEED_POLICIES[0]!, targets: { ...SEED_POLICIES[0]!
      .targets, low: { firstMin: 100, resolveMin: 50 } } };
    expect(run(hr, { type: "hd-policy-save", policy: p, by: "x",
      at: NOW })).toBe(hr);
    expect(run(hr, { type: "hd-settings-set", settings: { ...DESK_SETTINGS,
      warnPct: 5 }, by: "x", at: NOW })).toBe(hr);
    const art = { ...SEED_ARTICLES[0]!, id: "" };
    const a = run(hr, { type: "hd-article-save", article: art, by: "x",
      at: NOW });
    expect(a.helpdesk.articles[0]!.id).toBe("art-0001");
    const gone = run(hr, { type: "hd-canned-remove", id: "can-s1",
      by: "x", at: NOW });
    expect(world(gone.helpdesk).canned.some((c) => c.id === "can-s1"))
      .toBe(false);
  });
  it("every action type has an audit line that never holds the text", () => {
    const d = base;
    const s = create(hr, { queueId: "q-s1" });
    const id = last(s).id;
    const sample: Record<string, unknown>[] = [
      { type: "hd-ticket-create", draft: draft(), by: "emp-011", at: NOW },
      { type: "hd-ticket-assign", id, to: "emp-012", by: "emp-011",
        at: NOW },
      { type: "hd-ticket-reply", id, text: "SECRET-WORDS", cannedId: null,
        then: "open", by: "emp-011", at: NOW },
      { type: "hd-ticket-note", id, text: "SECRET-WORDS", by: "emp-011",
        at: NOW },
      { type: "hd-clock-advance", minutes: 5, by: "emp-011", at: NOW },
    ];
    for (const a of sample) {
      const line = auditFor(a as unknown as Action, s, d);
      expect(line, a.type as string).not.toBeNull();
      expect(JSON.stringify(line)).not.toContain("SECRET-WORDS");
      expect(line!.summary).not.toMatch(/@/);
    }
    expect(DESK_TYPES).toHaveLength(24);
    for (const t of DESK_TYPES) {
      const a = { type: t, id, by: "emp-011", at: NOW, minutes: 1,
        to: null, queueId: "q-s1", priority: "low", text: "x",
        cannedId: null, then: "open", status: "open", reason: "r",
        score: 3, comment: "", title: "t", assignee: "emp-011",
        due: "2026-10-30", site: "s", from: "2026-10-28", to2: "",
        note: "", state: "done", canned: SEED_CANNED[0], article:
        SEED_ARTICLES[0], published: true, helpful: true,
        queue: SEED_QUEUES[0], policy: SEED_POLICIES[0],
        settings: DESK_SETTINGS, draft: draft(), subject: "s", body: "b",
        fromName: "n" };
      expect(auditFor(a as unknown as Action, s, d), t).not.toBeNull();
    }
  });
  it("review fixes: survey seat, reply table, e-mail on staff, enums", () => {
    const it: DemoState = { ...INITIAL, role: "it", helpdesk:
      { ...hr.helpdesk, tickets: [] } };
    const closed = SEED_TICKETS.find((t) => t.id === "tk-s6")!;
    const blank = run(it, { type: "hd-survey-answer", id: closed.id,
      score: 4, comment: "", by: "emp-016", at: NOW });
    expect(blank).toBe(it);
    const s = create(hr, { queueId: "q-s1", priority: "normal" });
    const id = last(s).id;
    const res = run(s, { type: "hd-ticket-status", id, status: "resolved",
      by: "emp-011", at: NOW + 10 });
    const again = run(res, { type: "hd-ticket-reply", id, text: "ok",
      cannedId: null, then: "resolved", by: "emp-011", at: NOW + 99 });
    expect(last(again).resolvedAt).toBe(NOW + 10);
    expect(run(res, { type: "hd-ticket-reply", id, text: "ok",
      cannedId: null, then: "pending", by: "emp-011", at: NOW + 99 }))
      .toBe(res);
    expect(run(s, { type: "hd-ticket-priority", id, priority: "x",
      by: "emp-011", at: NOW })).toBe(s);
    expect(create(hr, { priority: "x" })).toBe(hr);
    const staff = create(hr, { kind: "staff", queueId: "q-s3",
      employeeId: "emp-013", channel: "staff" });
    const sref = last(staff).ref;
    const mail = run(staff, { type: "hd-email-in", from: "a@b.example",
      fromName: "A", subject: `Re: ${sref}`, body: "hi", by: "emp-011",
      at: NOW + 5 });
    expect(last(staff).id).toBe(staff.helpdesk.tickets.at(-1)!.id);
    expect(mail.helpdesk.messages.filter((m) => m.ticketId ===
      last(staff).id && m.kind === "customer")).toHaveLength(1);
    const adv = run(s, { type: "hd-clock-advance", minutes: 3000,
      by: "emp-011", at: NOW + 3000 });
    expect(last(adv).autoLevel).toBeGreaterThan(0);
    expect(run(adv, { type: "hd-clock-reset", by: "emp-011",
      at: NOW })).toBe(adv);
  });
  it("closing a resolved ticket keeps its resolved time", () => {
    const s = create(hr, { queueId: "q-s1", priority: "normal" });
    const id = last(s).id;
    const r = run(s, { type: "hd-ticket-status", id, status: "resolved",
      by: "emp-011", at: NOW + 10 }, { type: "hd-ticket-status", id,
      status: "closed", by: "emp-011", at: NOW + 9000 });
    expect(last(r).status).toBe("closed");
    expect(last(r).resolvedAt).toBe(NOW + 10);
  });
});

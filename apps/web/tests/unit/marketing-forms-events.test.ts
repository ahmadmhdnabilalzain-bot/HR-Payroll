import { afterEach, describe, expect, it } from "vitest";
import { setCrmPort } from "../../src/marketing/ports";
import { consentOf } from "../../src/marketing/calc";
import { world } from "../../src/marketing/world";
import {
  BOSS, EXEC, MGR, OWNER, TODAY, as, base, go, host,
} from "./marketing-helpers";

afterEach(() => setCrmPort(null));
const sub = (o: Record<string, unknown> = {}) => ({ formId: "form-s1",
  name: "Dana Test", email: "dana@t.example", phone: "050 111 2222",
  company: "Dana Co", message: "Hi", consent: true, utmSource: "",
  utmMedium: "", utmCampaign: "", ...o });
const submit = (s: ReturnType<typeof host>, o = {}) => go(s,
  { type: "mkt-form-submit", ...base, submission: sub(o) });

describe("form submit", () => {
  it("only live forms; needs a name and an e-mail or phone", () => {
    const s = host(EXEC);
    expect(submit(s, { formId: "nope" })).toBe(s);
    expect(submit(s, { name: " " })).toBe(s);
    expect(submit(s, { email: "", phone: "" })).toBe(s);
    expect(submit(s, { email: "bad" })).toBe(s);
    const paused = go(as(MGR, s), { type: "mkt-form-state",
      id: "form-s1", state: "paused", by: BOSS, on: TODAY });
    expect(submit(paused)).toBe(paused);
  });

  it("form state change is for managers", () => {
    const s = host(EXEC);
    expect(go(s, { type: "mkt-form-state", id: "form-s1",
      state: "paused", by: BOSS, on: TODAY })).toBe(s);
  });

  it("consent adds a person and consent lines; none adds none", () => {
    const w = world(submit(host(EXEC)).marketing);
    expect(w.people.some((p) => p.email === "dana@t.example")).toBe(true);
    expect(consentOf(w.consents, "dana@t.example", "email"))
      .toBe("recorded");
    expect(consentOf(w.consents, "0501112222", "message")).toBe("recorded");
    const n = submit(host(EXEC), { consent: false });
    expect(n.marketing.submissions).toHaveLength(1);
    expect(n.marketing.people).toHaveLength(0);
    expect(n.marketing.consents).toHaveLength(0);
  });

  it("a UTM campaign beats the form's campaign", () => {
    const m = (s: ReturnType<typeof host>) => s.marketing.submissions[0]!;
    expect(m(submit(host(EXEC), { formId: "form-s2" })).campaignId)
      .toBe("camp-s4");
    expect(m(submit(host(EXEC), { formId: "form-s2",
      utmCampaign: "Business Welcome" })).campaignId).toBe("camp-s1");
  });

  it("crm is own with the port off, pending with it on", () => {
    expect(submit(host(EXEC)).marketing.submissions[0]!.crm).toBe("own");
    setCrmPort({ available: () => true, people: () => [],
      leads: () => ({}) });
    expect(submit(host(EXEC)).marketing.submissions[0]!.crm)
      .toBe("pending");
  });
});

const evIn = (o = {}) => ({ id: "", title: "Cards talk", titleAr: "",
  kind: "event" as const, date: "2026-11-12", time: "10:00", minutes: 60,
  place: "Hall", capacity: 2, campaignId: "", note: "", ...o });
const reg = (email: string, o = {}) => ({ type: "mkt-register" as const,
  ...base, registration: { eventId: "evt-0001", name: "N " + email, email,
    phone: "", company: "", consent: true, utmCampaign: "", ...o } });
const stateOf = (s: ReturnType<typeof host>, id: string) =>
  s.marketing.registrations.find((r) => r.id === id)!.state;

function openEvent() {
  const s = go(host(EXEC), { type: "mkt-event-save", ...base,
    event: evIn() });
  return go(s, { type: "mkt-event-state", id: "evt-0001", state: "open",
    ...base });
}

describe("events", () => {
  it("moves follow EVENT_MOVES; held only on or after its day", () => {
    const d = go(host(EXEC), { type: "mkt-event-save", ...base,
      event: evIn() });
    const mv = (s: typeof d, state: never, on = TODAY) => go(s,
      { type: "mkt-event-state", id: "evt-0001", state, by: OWNER, on });
    expect(mv(d, "held" as never)).toBe(d);
    const o = mv(d, "open" as never);
    expect(mv(o, "held" as never)).toBe(o);
    expect(mv(o, "held" as never, "2026-11-12").marketing.events[0]!.state)
      .toBe("held");
    const c = mv(o, "cancelled" as never);
    expect(mv(c, "open" as never)).toBe(c);
  });

  it("capacity makes a waitlist; duplicate e-mail refused", () => {
    let s = openEvent();
    s = go(s, reg("a@t.example"));
    s = go(s, reg("b@t.example"));
    s = go(s, reg("c@t.example"));
    expect(s.marketing.registrations.map((r) => r.state))
      .toEqual(["registered", "registered", "waitlist"]);
    expect(go(s, reg("A@T.example"))).toBe(s);
  });

  it("cancelling a seat promotes the first waiting person", () => {
    let s = openEvent();
    for (const e of ["a", "b", "c", "d"]) s = go(s, reg(`${e}@t.example`));
    s = go(s, { type: "mkt-register-state", id: "reg-0001",
      state: "cancelled", ...base });
    expect(["reg-0001", "reg-0002", "reg-0003", "reg-0004"]
      .map((i) => stateOf(s, i)))
      .toEqual(["cancelled", "registered", "registered", "waitlist"]);
  });

  it("attended and no-show only once the event is held", () => {
    let s = openEvent();
    s = go(s, reg("a@t.example"));
    const at = { type: "mkt-register-state" as const, id: "reg-0001",
      state: "attended" as const, ...base };
    expect(go(s, at)).toBe(s);
    s = go(s, { type: "mkt-event-state", id: "evt-0001", state: "held",
      by: BOSS, on: "2026-11-12" });
    expect(stateOf(go(s, at), "reg-0001")).toBe("attended");
    expect(go(s, { ...at, state: "cancelled" })).toBe(s);
  });
});

describe("content and connections", () => {
  it("content lines are written, and changed by their owner or a manager", () => {
    let s = go(host(EXEC), { type: "mkt-content-save", ...base,
      content: { id: "", title: "Post", titleAr: "", channel: "social",
        platform: "x", date: "2026-11-01", campaignId: "", note: "" } });
    expect(s.marketing.content[0]).toMatchObject({ state: "idea" });
    const st = { type: "mkt-content-state" as const, id: "cnt-0001",
      state: "ready" as const };
    expect(go(s, { ...st, by: BOSS, on: TODAY })).toBe(s);
    s = go(s, { ...st, ...base });
    expect(s.marketing.content[0]!.state).toBe("ready");
  });

  it("connect and disconnect: managers only, the row is kept", () => {
    const s = host(EXEC);
    const c = (id: string) => ({ type: "mkt-connect" as const,
      adapterId: id, by: BOSS, on: TODAY });
    expect(go(s, c("demo-x"))).toBe(s);
    const m = as(MGR, s);
    expect(go(m, c("demo-nowhere"))).toBe(m);
    const on = go(m, c("demo-x"));
    expect(on.marketing.connections[0]).toMatchObject({ active: true });
    const off = go(on, { type: "mkt-disconnect", adapterId: "demo-x",
      by: BOSS, on: TODAY });
    expect(world(off.marketing).connections.find((x) =>
      x.adapterId === "demo-x")).toMatchObject({ active: false });
    expect(go(off, { type: "mkt-disconnect", adapterId: "demo-x",
      by: BOSS, on: TODAY })).toBe(off);
  });
});

import { describe, expect, it } from "vitest";
import {
  addressOk, attribute, audienceOf, buildUtm, calendarEntries,
  consentOf, costPerLead, eventCounts, fillTemplate, funnelOf, monthGrid,
  planSend, regStateFor, statsOf,
} from "../../src/marketing/calc";
import { MKT_INITIAL, type MktConsent, type MktSegment }
  from "../../src/marketing/model";
import type { AudiencePerson } from "../../src/marketing/ports";
import { SEED_EVENTS, SEED_REGISTRATIONS } from "../../src/marketing/seed";
import { addDays, dayNumber, fromDayNumber, isDay, weekday }
  from "../../src/marketing/util";
import { world } from "../../src/marketing/world";

const W = world(MKT_INITIAL);
const line = (id: string, key: string, status: MktConsent["status"],
  channel: MktConsent["channel"] = "email"): MktConsent => ({ id, key,
  channel, status, via: "manual", ref: "", by: "x", on: "2026-01-01" });
const P = (name: string, email: string, o: Partial<AudiencePerson> = {}):
  AudiencePerson => ({ key: email, name, email, phone: "", company: "",
  origin: "own", ref: name, leadState: "", source: "", ...o });

describe("templates and consent", () => {
  it("fills first name and company, leaves unknown", () => {
    expect(fillTemplate("Hi {first_name} of {company} {x}",
      { name: "Sara Khan", company: "Acme" })).toBe("Hi Sara of Acme {x}");
  });
  it("the latest consent line wins", () => {
    const l = [line("1", "a@x", "recorded"), line("2", "a@x", "opted-out"),
      line("3", "a@x", "recorded", "message")];
    expect(consentOf(l, "a@x", "email")).toBe("opted-out");
    expect(consentOf([...l, line("4", "a@x", "recorded")], "a@x", "email"))
      .toBe("recorded");
    expect(consentOf(l, "b@x", "email")).toBe("none");
    expect(consentOf(l, "", "email")).toBe("none");
  });
  it("planSend skips with the right reason", () => {
    const l = [line("1", "ok@x", "recorded"), line("2", "out@x", "recorded"),
      line("3", "out@x", "opted-out")];
    const r = planSend([P("Ok", "ok@x"), P("Out", "out@x"),
      P("None", "none@x"), P("No", "")], "email", l);
    expect(r.map((x) => x.reason)).toEqual(["", "opted-out", "no-consent",
      "no-address"]);
    expect(r[0]!.status).toBe("delivered");
  });
});

describe("audiences", () => {
  const seg = (o: Partial<MktSegment>): MktSegment => ({ id: "s", name: "s",
    nameAr: "", base: "crm-leads", leadState: "", source: "",
    needEmail: false, needPhone: false, owner: "", on: "", ...o });
  const crm = [P("L1", "l1@x", { origin: "crm-lead", leadState: "new",
    source: "website" }), P("L2", "", { origin: "crm-lead",
    leadState: "qualified", phone: "1" }), P("C", "c@x",
    { origin: "crm-contact" })];
  const own = [P("O", "o@x")];
  it("filters by base, state, source and needs", () => {
    const names = (s: MktSegment) => audienceOf(s, crm, own)
      .map((p) => p.name);
    expect(names(seg({}))).toEqual(["L1", "L2"]);
    expect(names(seg({ leadState: "qualified" }))).toEqual(["L2"]);
    expect(names(seg({ source: "website" }))).toEqual(["L1"]);
    expect(names(seg({ needEmail: true }))).toEqual(["L1"]);
    expect(names(seg({ needPhone: true }))).toEqual(["L2"]);
    expect(names(seg({ base: "crm-contacts" }))).toEqual(["C"]);
    expect(names(seg({ base: "own" }))).toEqual(["O"]);
  });
});

describe("links, attribution, cost per lead", () => {
  const u = { base: "https://a.example/p", source: "News Letter",
    medium: "Email", campaign: "Big Sale", term: "", content: "" };
  it("builds a slugged https link or null", () => {
    expect(buildUtm(u)).toBe("https://a.example/p?utm_source=news-letter" +
      "&utm_medium=email&utm_campaign=big-sale");
    expect(buildUtm({ ...u, term: "T 1", content: "c" })).toContain(
      "&utm_term=t-1&utm_content=c");
    expect(buildUtm({ ...u, base: "http://a.example" })).toBeNull();
    expect(buildUtm({ ...u, source: "" })).toBeNull();
    expect(buildUtm({ ...u, medium: "!!" })).toBeNull();
    expect(buildUtm({ ...u, campaign: " " })).toBeNull();
  });
  it("addressOk wants https, a dotted host, no spaces", () => {
    expect(addressOk("https://x.example/a")).toBe(true);
    for (const b of ["http://x.example", "https://x", "https://x .example",
      "x.example", "https://x.example/a?b=1"]) {
      expect(addressOk(b), b).toBe(false);
    }
  });
  it("attributes by UTM campaign, else the form, else none", () => {
    expect(attribute(W, "business-welcome", "form-s2")).toBe("camp-s1");
    expect(attribute(W, "", "form-s2")).toBe("camp-s4");
    expect(attribute(W, "unknown", "form-s2")).toBe("camp-s4");
    expect(attribute(W, "", "nope")).toBe("");
  });
  it("costPerLead rounds to the fil; null without lead or spend", () => {
    expect(costPerLead(1000, 3)).toBe(333);
    expect(costPerLead(1001, 2)).toBe(501);
    expect(costPerLead(1000, 0)).toBeNull();
    expect(costPerLead(0, 4)).toBeNull();
  });
});

describe("stats and funnel on the seed", () => {
  const leads = { "lead-s07": { state: "converted", source: "campaign" },
    "lead-s06": { state: "qualified", source: "campaign" },
    "lead-s08": { state: "new", source: "campaign" } };
  it("statsOf counts deliveries, captures and cost per lead", () => {
    const s = statsOf(W, "camp-s1", leads);
    expect(s).toMatchObject({ delivered: 7, skipped: 1, opened: 6,
      clicked: 3, captured: 3, qualified: 2, converted: 1,
      spend: 120_000, cpl: 40_000 });
    expect(statsOf(W, "camp-s4", leads)).toMatchObject({ reach: 5400,
      captured: 2, cpl: 120_000 });
  });
  it("funnelOf sums every campaign", () => {
    const f = funnelOf(W, leads);
    expect(f.captured).toBe(10); // 5 forms + 5 registrations
    expect(f.inCrm).toBe(3);
    expect(f.spend).toBe(530_000);
    expect(f.cpl).toBe(53_000);
    expect(funnelOf(W, {}).inCrm).toBe(0);
  });
});

describe("events and calendar", () => {
  it("eventCounts and regStateFor", () => {
    const e = { ...SEED_EVENTS[0]!, capacity: 2 };
    const c = eventCounts(e, SEED_REGISTRATIONS);
    expect(c).toMatchObject({ registered: 5, seatsLeft: 0 });
    expect(regStateFor(e, SEED_REGISTRATIONS)).toBe("waitlist");
    expect(regStateFor({ ...e, capacity: 6 }, SEED_REGISTRATIONS))
      .toBe("registered");
    expect(eventCounts(SEED_EVENTS[1]!, SEED_REGISTRATIONS))
      .toMatchObject({ attended: 3, noShow: 1, seatsLeft: 26 });
  });
  it("calendar entries are in date order, cancelled left out", () => {
    const es = calendarEntries(W);
    const dates = es.map((x) => x.date);
    expect(dates).toEqual([...dates].sort());
    expect(es.some((x) => x.id === "camp-s3")).toBe(false);
    expect(es.map((x) => x.kind)).toEqual(expect.arrayContaining(
      ["campaign", "event", "content"]));
  });
  it("monthGrid starts on Monday for 28/29/30/31-day months", () => {
    const days = (ym: string) => monthGrid(ym).flat()
      .filter((d) => d !== null).length;
    expect([days("2027-02"), days("2028-02"), days("2026-11"),
      days("2026-10"), days("1900-02")]).toEqual([28, 29, 30, 31, 28]);
    const g = monthGrid("2026-11");
    expect(g[0]!.indexOf("2026-11-01")).toBe(6);
    expect(g.every((r) => r.length === 7)).toBe(true);
    expect(monthGrid("2026-06")[0]![0]).toBe("2026-06-01");
  });
});

describe("util day maths", () => {
  it("round-trips over several years", () => {
    for (let n = dayNumber("1999-12-25"); n < dayNumber("2101-01-05");
      n += 37) expect(dayNumber(fromDayNumber(n))).toBe(n);
    expect(dayNumber("1970-01-01")).toBe(0);
    expect(addDays("2028-02-28", 2)).toBe("2028-03-01");
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
  });
  it("weekdays of known dates (0 = Monday)", () => {
    expect(weekday("2026-10-26")).toBe(0);
    expect(weekday("2026-11-01")).toBe(6);
    expect(weekday("2000-01-01")).toBe(5);
  });
  it("isDay rejects what is not a day", () => {
    expect(isDay("2026-02-30")).toBe(false);
    expect(isDay("2028-02-29")).toBe(true);
    expect(isDay("2027-02-29")).toBe(false);
    expect([isDay("2026-13-01"), isDay("26-1-1"), isDay(5)])
      .toEqual([false, false, false]);
  });
});

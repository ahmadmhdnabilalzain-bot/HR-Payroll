import { describe, expect, it } from "vitest";
import { mktAccess } from "../../src/marketing/access";
import { campaignProblems } from "../../src/marketing/state";
import { world } from "../../src/marketing/world";
import {
  BOSS, EXEC, FIN, HR, IT, MGR, NONE, TODAY, as, base, campIn, go, host,
  personIn, signedOff, waiting,
} from "./marketing-helpers";

const camp = (s: ReturnType<typeof host>) =>
  world(s.marketing).campaigns.find((c) => c.id === "camp-0001")!;

describe("marketing access", () => {
  it("maps seats to access", () => {
    const a = (x: Parameters<typeof host>[0]) => mktAccess({ role: x.role,
      grants: x.seatGrants, readOnly: x.readOnly });
    expect([a(HR), a(MGR), a(EXEC), a(FIN), a(NONE), a(IT)])
      .toEqual(["manager", "manager", "exec", "read", "none", "none"]);
    expect(a({ ...HR, readOnly: true })).toBe("none");
  });

  it("read and none seats are refused, same object back", () => {
    for (const b of [FIN, NONE, IT]) {
      const s = host(b);
      const r = go(s, { type: "mkt-campaign-save", ...base,
        campaign: campIn() });
      expect(r).toBe(s);
    }
  });

  it("empty by or a bad day is refused", () => {
    const s = host(EXEC);
    const c = campIn();
    expect(go(s, { type: "mkt-campaign-save", by: "", on: TODAY,
      campaign: c })).toBe(s);
    expect(go(s, { type: "mkt-campaign-save", by: "x", on: "2026-02-30",
      campaign: c })).toBe(s);
  });
});

describe("campaign life", () => {
  it("submit is blocked until nothing is missing", () => {
    const s = go(host(EXEC), { type: "mkt-campaign-save", ...base,
      campaign: campIn({ subject: "", utmCampaign: "" }) });
    expect(campaignProblems(camp(s), world(s.marketing)))
      .toEqual(["subject", "utm"]);
    const r = go(s, { type: "mkt-campaign-submit", id: "camp-0001", ...base });
    expect(r).toBe(s);
    expect(camp(waiting()).state).toBe("waiting");
  });

  it("owner and exec cannot sign off; a manager can", () => {
    const w = waiting(MGR);
    const own = go(w, { type: "mkt-campaign-signoff", id: "camp-0001",
      ...base });
    expect(own).toBe(w);
    const ex = as(EXEC, waiting());
    const x = go(ex, { type: "mkt-campaign-signoff",
      id: "camp-0001", by: BOSS, on: TODAY });
    expect(x).toBe(ex);
    const ok = signedOff();
    expect(camp(ok)).toMatchObject({ state: "signed-off",
      decidedBy: BOSS, decidedOn: TODAY });
  });

  it("decline needs a note and returns to draft", () => {
    const w = as(MGR, waiting());
    const bare = { type: "mkt-campaign-decline" as const,
      id: "camp-0001", by: BOSS, on: TODAY };
    expect(go(w, { ...bare, note: "  " })).toBe(w);
    const d = go(w, { ...bare, note: "Fix the subject" });
    expect(camp(d)).toMatchObject({ state: "draft",
      declineNote: "Fix the subject" });
  });

  it("takeback returns a waiting campaign to draft", () => {
    const t = go(waiting(), { type: "mkt-campaign-takeback",
      id: "camp-0001", ...base });
    expect(camp(t).state).toBe("draft");
  });

  it("schedule needs a real day not before today", () => {
    const s = signedOff();
    const sc = (d: string) => go(s, { type: "mkt-campaign-schedule",
      id: "camp-0001", scheduledOn: d, by: BOSS, on: TODAY });
    expect(sc("2026-10-26")).toBe(s);
    expect(sc("2026-11-31")).toBe(s);
    expect(camp(sc("2026-10-27"))).toMatchObject({ state: "scheduled",
      scheduledOn: "2026-10-27" });
  });

  it("send only from signed-off or scheduled; cancel", () => {
    const w = waiting();
    const send = { type: "mkt-campaign-send" as const, id: "camp-0001",
      by: BOSS, on: TODAY };
    expect(go(w, send)).toBe(w);
    expect(camp(go(signedOff(), send)).state).toBe("sent");
    const c = go(signedOff(), { type: "mkt-campaign-cancel",
      id: "camp-0001", ...base });
    expect(camp(c).state).toBe("cancelled");
    expect(go(c, send)).toBe(c);
  });

  it("a sent campaign cannot be edited", () => {
    const s = go(signedOff(), { type: "mkt-campaign-send",
      id: "camp-0001", by: BOSS, on: TODAY });
    expect(go(s, { type: "mkt-campaign-save", ...base,
      campaign: campIn({ id: "camp-0001", name: "Other" }) })).toBe(s);
  });
});

describe("send simulation respects consent", () => {
  it("skips by reason; delivers to consent only", () => {
    let s = as(MGR, host(MGR));
    s = go(s, { type: "mkt-segment-save", ...base, segment: { id: "",
      name: "Everyone", nameAr: "", base: "own", leadState: "",
      source: "", needEmail: false, needPhone: false } });
    s = go(s, { type: "mkt-person-add", ...base,
      person: personIn("Phone Only", "", "0501234567", false, true) });
    s = go(s, { type: "mkt-person-add", ...base,
      person: personIn("No Consent", "nc@x.example", "", false) });
    s = go(s, { type: "mkt-person-add", ...base,
      person: personIn("Yes", "yes@x.example") });
    s = go(s, { type: "mkt-campaign-save", ...base,
      campaign: campIn({ segmentId: "seg-0001" }) });
    s = go(s, { type: "mkt-campaign-submit", id: "camp-0001", ...base });
    s = go(s, { type: "mkt-campaign-signoff", id: "camp-0001", by: BOSS,
      on: TODAY });
    s = go(s, { type: "mkt-campaign-send", id: "camp-0001", by: BOSS,
      on: TODAY });
    const ds = world(s.marketing).deliveries
      .filter((d) => d.campaignId === "camp-0001");
    const by = (n: string) => ds.find((d) => d.name === n)!;
    expect(by("Phone Only")).toMatchObject({ status: "skipped",
      reason: "no-address" });
    expect(by("No Consent")).toMatchObject({ reason: "no-consent" });
    expect(by("Hind Al Ketbi")).toMatchObject({ reason: "opted-out" });
    expect(by("Yes")).toMatchObject({ status: "delivered", reason: "" });
    expect(by("Layla Haddad").status).toBe("delivered");
  });

  it("a social campaign makes a post, not deliveries", () => {
    let s = go(host(EXEC), { type: "mkt-campaign-save", ...base,
      campaign: campIn({ channel: "social", platform: "x",
        segmentId: "" }) });
    s = go(s, { type: "mkt-campaign-submit", id: "camp-0001", ...base });
    s = go(as(MGR, s), { type: "mkt-campaign-signoff", id: "camp-0001",
      by: BOSS, on: TODAY });
    s = go(s, { type: "mkt-campaign-send", id: "camp-0001", by: BOSS,
      on: TODAY });
    const w = world(s.marketing);
    expect(w.posts.filter((p) => p.campaignId === "camp-0001"))
      .toHaveLength(1);
    expect(w.deliveries.filter((d) => d.campaignId === "camp-0001"))
      .toHaveLength(0);
  });

  it("run-due sends only due scheduled campaigns, managers only", () => {
    const sch = (d: string) => go(signedOff(), { type:
      "mkt-campaign-schedule", id: "camp-0001", scheduledOn: d, by: BOSS,
    on: TODAY });
    const run = (on: string) => ({ type: "mkt-run-due" as const,
      by: BOSS, on });
    const w = (s: ReturnType<typeof host>) => world(s.marketing).campaigns;
    const notDue = sch("2026-11-05");
    expect(go(notDue, run("2026-10-31"))).toBe(notDue);
    const due = sch("2026-10-30");
    expect(go(as(EXEC, due), run("2026-10-31"))).toEqual(as(EXEC, due));
    const r = go(due, run("2026-10-31"));
    expect(camp(r)).toMatchObject({ state: "sent", sentOn: "2026-10-31" });
    expect(w(r).find((c) => c.id === "camp-s2")!.state).toBe("scheduled");
  });
});

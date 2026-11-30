import { describe, expect, it } from "vitest";
import { MKT_INITIAL } from "../../src/marketing/model";
import { world } from "../../src/marketing/world";
import { as, base, BOSS, campIn, EXEC, go, host, MGR, personIn, TODAY,
  waiting } from "./marketing-helpers";

/** Rules added after the independent reviews. */
describe("review fixes", () => {
  it("a manager who edited and submitted cannot sign off", () => {
    let s = go(as(MGR, host(EXEC)), { type: "mkt-campaign-save", ...base,
      campaign: campIn() });
    s = go(s, { type: "mkt-campaign-submit", id: "camp-0001", ...base });
    const signed = go(s, { type: "mkt-campaign-signoff",
      id: "camp-0001", ...base, by: base.by });
    expect(signed).toBe(s);
    expect(go(s, { type: "mkt-campaign-signoff", id: "camp-0001",
      by: BOSS, on: TODAY }).marketing.campaigns[0]!.state)
      .toBe("signed-off");
  });

  it("a duplicate campaign tag is refused", () => {
    const s = waiting();
    const again = go(s, { type: "mkt-campaign-save", ...base,
      campaign: campIn({ name: "Other" }) });
    expect(again).toBe(s);
  });

  it("a form cannot undo an opt-out, and an exec cannot either", () => {
    let s = go(as(MGR, host(EXEC)), { type: "mkt-person-add", ...base,
      person: personIn("Sara", "sara@x.example") });
    s = go(s, { type: "mkt-consent-set", key: "sara@x.example",
      channel: "email", status: "opted-out", ...base });
    const execTry = go(as(EXEC, s), { type: "mkt-consent-set",
      key: "SARA@x.example", channel: "email", status: "recorded",
      ...base });
    expect(world(execTry.marketing).consents.at(-1)!.status)
      .toBe("opted-out");
    const back = go(s, { type: "mkt-consent-set", key: "sara@x.example",
      channel: "email", status: "recorded", ...base });
    expect(world(back.marketing).consents.at(-1)!.status)
      .toBe("recorded");
  });

  it("a phone opt-out is keyed by digits", () => {
    const s = go(as(MGR, host(EXEC)), { type: "mkt-consent-set",
      key: "+971 50 123 4567", channel: "message", status: "opted-out",
      ...base });
    expect(s.marketing.consents.at(-1)!.key).toBe("971501234567");
  });

  it("history text carries no names or addresses", () => {
    const s = go(as(MGR, host(EXEC)), { type: "mkt-person-add", ...base,
      person: personIn("Sara Q", "sara@x.example") });
    expect(JSON.stringify(s.marketing.history)).not.toMatch(/Sara|@/);
    expect(MKT_INITIAL.history).toHaveLength(0);
  });
});

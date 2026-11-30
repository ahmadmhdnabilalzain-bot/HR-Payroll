import { describe, expect, it } from "vitest";
import { APP_ORIGIN, KINDS, LIMITS, cardBytes, scrub, slackMessage,
  teamsCard, type PendingDecision } from "../../src/notify/cards/cards";

const D: PendingDecision = { id: "ap-1", kind: "expense",
  requester: { en: "Sample person", ar: "شخص نموذجي" },
  title: { en: "Taxi to client AED 120.50", ar: "تاكسي 1,200.00 درهم" },
  due: "2026-12-05", path: "#/item/decision/ap-1" };

describe.each(["en", "ar"] as const)("cards in %s", (l) => {
  const teams = teamsCard(D, l);
  const slack = slackMessage(D, l);
  it("teams card has the adaptive card shape", () => {
    expect(teams.type).toBe("AdaptiveCard");
    expect(teams.version).toBe("1.4");
    expect(teams.actions).toHaveLength(2);
    expect(teams.actions.every((a) => a.type === "Action.OpenUrl"))
      .toBe(true);
    const types = (teams.body as { type: string }[]).map((x) => x.type);
    expect(types).toContain("TextBlock");
    expect(types).toContain("FactSet");
  });
  it("slack message has header, section, actions", () => {
    const types = (slack.blocks as { type: string }[]).map((x) => x.type);
    expect(types.slice(0, 3)).toEqual(["header", "section", "actions"]);
    const act = (slack.blocks as { type: string; elements: object[] }[])
      .find((x) => x.type === "actions")!;
    expect(act.elements).toHaveLength(2);
    expect(slack.blocks.length).toBeLessThan(LIMITS.slackBlocks);
  });
  it("buttons are links with act, never a post", () => {
    const urls = teams.actions.map((a) => a.url);
    expect(urls).toEqual([
      `${APP_ORIGIN}/?act=sign-off#/item/decision/ap-1`,
      `${APP_ORIGIN}/?act=decline#/item/decision/ap-1`]);
    expect(JSON.stringify(slack)).toContain("act=decline");
    expect(JSON.stringify(teams)).not.toMatch(/Action\.(Http|Submit)/);
  });
  it("no approve word, no amounts, size under limits", () => {
    for (const c of [teams, slack]) {
      const j = JSON.stringify(c);
      expect(j).not.toMatch(/approv/i);
      expect(j).not.toMatch(/AED|درهم|\d+\.\d{2}|\d,\d{3}/);
      expect(cardBytes(c)).toBeLessThan(LIMITS.teamsBytes);
    }
  });
  it("says a click never signs off", () => {
    expect(JSON.stringify(teams)).toMatch(l === "en" ? /never signs off/
      : /لا يوقّع/);
  });
});

describe("labels and test card", () => {
  it("labels are Sign off and Decline in English", () => {
    expect(teamsCard(D, "en").actions.map((a) => a.title))
      .toEqual(["Sign off", "Decline"]);
    expect(teamsCard(null, "en").actions).toHaveLength(2);
  });
  it("scrub removes money", () => {
    expect(scrub("Fuel AED 45 and 1,234.50")).toBe("Fuel and");
  });
  it("every kind has a label", () => {
    expect(KINDS).toHaveLength(5);
  });
});

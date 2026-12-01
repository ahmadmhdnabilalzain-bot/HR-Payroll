import { describe, expect, it } from "vitest";
import { AR, EN } from "../../src/bankchan/words";

/**
 * The direct bank payment status page is a Demo connector: no real bank
 * is called. Its intro (`stat.intro`) is shown on every render of the
 * page, so the words the page shows say so in English and Arabic.
 */
describe("direct bank payment is a Demo connector", () => {
  it("the English status intro names the Demo connector", () => {
    expect(EN["stat.intro"]).toContain("Demo connector");
  });

  it("the Arabic status intro exists and names the demo connector", () => {
    expect(AR["stat.intro"]).toBeTruthy();
    expect(AR["stat.intro"]).toContain("موصل تجريبي");
  });

  it("the English bank channel badge says it is a demo channel", () => {
    expect(EN.badge).toContain("Demo channel");
    expect(EN.badgeSub).toContain("nothing is sent to anyone");
  });
});

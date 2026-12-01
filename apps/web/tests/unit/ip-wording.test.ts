import { describe, expect, it } from "vitest";
import { en } from "../../src/i18n/en";
import { ar } from "../../src/i18n/ar";

/**
 * The sign-in network list is enforced by the server. The browser demo
 * edits and shows it; nothing on the page may say the browser enforces it.
 */
describe("sign-in networks: the page says the server enforces the list", () => {
  const words = en.secIp;

  it("the lede and the switch note say the server enforces the list", () => {
    expect(words.lede).toContain("server");
    expect(words.switchNote).toContain("enforced by the server");
    expect(words.switchNote).toContain("This page only edits the list.");
  });

  it("every check on the page is labelled as the server's decision", () => {
    for (const key of ["testIn", "testOut", "testOff", "allowedNow",
      "refused", "demoNote"] as const) {
      expect(words[key].toLowerCase()).toMatch(/server|demo check|demo/);
    }
    expect(words.testIn).toContain("live decision");
    expect(words.testOut).toContain("live decision");
  });

  it("no word on the page claims the browser enforces the list", () => {
    const all = Object.values(words).join(" ").toLowerCase();
    expect(all).not.toMatch(/so you can sign in|you cannot sign in from here/);
    expect(all).not.toMatch(/browser (enforces|checks|blocks)/);
    expect(all).not.toContain("approved");
  });

  it("Arabic says the same: the server enforces it, this page edits it", () => {
    expect(ar.secIp.switchNote).toContain("يفرض الخادم القائمة");
    expect(ar.secIp.switchNote).toContain("تعدّل القائمة فقط");
  });
});

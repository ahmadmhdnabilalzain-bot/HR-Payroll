import { describe, expect, it } from "vitest";
import {
  buildDemoCompany,
  DEFAULT_PRO_ID,
  deadlineAsked,
  expiryFeed,
  isHighQuote,
  issueDateOf,
  PRO_DIRECTORY,
  proToken,
  requiredDocuments,
  suggestPro,
  urgencyOf,
} from "../src/index";

const c = buildDemoCompany();
const feed = expiryFeed(c);

describe("the PRO desk data", () => {
  it("has fictional firms on a reserved domain", () => {
    expect(PRO_DIRECTORY.length).toBeGreaterThanOrEqual(3);
    for (const p of PRO_DIRECTORY) expect(p.email).toMatch(/\.example$/);
    expect(PRO_DIRECTORY.some((p) => p.id === DEFAULT_PRO_ID)).toBe(true);
  });

  it("suggests the assigned firm when it takes the paper", () => {
    expect(suggestPro("residence-visa", DEFAULT_PRO_ID).id)
      .toBe(DEFAULT_PRO_ID);
    expect(suggestPro("trade-licence", DEFAULT_PRO_ID).id)
      .toBe("pro-al-noor");
  });

  it("builds a checklist for every row of the feed", () => {
    for (const r of feed) {
      const docs = requiredDocuments(c, r);
      expect(docs.length, r.id).toBeGreaterThan(0);
      for (const d of docs) expect(d.onFile).toBe(d.file !== null);
    }
  });

  it("lists what is on file and what is missing for a visa", () => {
    const r = feed.find((x) => x.kind === "residence-visa")!;
    const docs = requiredDocuments(c, r);
    expect(docs.find((d) => d.id === "passport-copy")!.onFile).toBe(true);
    expect(docs.find((d) => d.id === "medical-fitness")!.onFile)
      .toBe(false);
    expect(requiredDocuments(c, r)).toEqual(docs);
  });

  it("works urgency, deadline and issue date", () => {
    expect(urgencyOf(-1)).toBe("urgent");
    expect(urgencyOf(30)).toBe("high");
    expect(urgencyOf(61)).toBe("planned");
    expect(deadlineAsked(-9, "2026-10-18")).toBe("2026-11-03");
    expect(deadlineAsked(12, "2026-11-08")).toBe("2026-11-01");
    expect(deadlineAsked(5, "2026-11-01")).toBe("2026-10-30");
    expect(issueDateOf({ kind: "passport", expiresOn: "2027-03-01" }))
      .toBe("2017-03-01");
  });

  it("flags a quotation a quarter above the range", () => {
    expect(isHighQuote("emirates-id", 150000n)).toBe(false);
    expect(isHighQuote("emirates-id", 150001n)).toBe(true);
  });

  it("makes stable tokens", () => {
    expect(proToken("exp-1", 1)).toBe(proToken("exp-1", 1));
    expect(proToken("exp-1", 1)).not.toBe(proToken("exp-1", 2));
  });
});

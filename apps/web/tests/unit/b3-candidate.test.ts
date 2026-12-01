import { describe, expect, it } from "vitest";
import { openCandLink } from "../../src/candidateportal/access";
import { demoConnector } from "../../src/candidateportal/connector";
import {
  askForPaper,
  candidateView,
  decideOffer,
  type CandidateRecord,
  uploadRequested,
  withdraw,
} from "../../src/candidateportal/model";
import { newCandToken } from "../../src/candidateportal/token";
import type { CandLink, CandSlice } from "../../src/candidateportal/state";
import { FEATURE_OFF, type FeatureOnSlice }
  from "../../src/feature-switch/mirror";
import { reduceCand, CAND_INITIAL } from "../../src/candidateportal/state";
import { CAND_WORDS, candText } from "../../src/candidateportal/words";
import { demoHash } from "../../src/preboarding/token";
import { LINK_TOKEN } from "../../src/b3/links";

const TODAY = "2026-12-01";
const TOKEN = "cand_0123456789abcdef0123456789abcdef";

function record(over: Partial<CandidateRecord> = {}): CandidateRecord {
  return {
    id: "cl-1",
    status: "interviewing",
    interviews: [{ id: "i-1", date: "2026-12-10", time: "10:00",
      joinLink: "https://demo.invalid/join/i-1", status: "booked" },
    { id: "i-2", date: "2026-11-01", time: "09:00", joinLink: null,
      status: "booked" }],
    messages: [{ id: "m-1", on: TODAY, from: "Demo recruiter",
      text: "Hello" }],
    requests: [],
    audit: [],
    ...over,
  };
}

function link(over: Partial<CandLink> = {}): CandLink {
  return { id: "cl-1", candId: "cand-1", name: "Test Candidate",
    tokenHash: demoHash(TOKEN), expiresOn: "2026-12-20", stopped: false,
    record: record(), ...over };
}

function slice(over: Partial<CandSlice & FeatureOnSlice> = {})
  : CandSlice & FeatureOnSlice {
  return { ...CAND_INITIAL, featureOn: { ...FEATURE_OFF, candidate: true },
    candLinks: [link()], ...over };
}

describe("candidate portal: the token check", () => {
  it("opens the link when every check passes", () => {
    expect(openCandLink(slice(), TOKEN, TODAY)?.id).toBe("cl-1");
  });

  it("refuses a wrong token, a stopped or expired link, a switch off", () => {
    const refused = [
      openCandLink(slice(), "cand_" + "f".repeat(32), TODAY),
      openCandLink(slice({ candLinks: [link({ stopped: true })] }), TOKEN,
        TODAY),
      openCandLink(slice({ candLinks: [link({ expiresOn: "2026-11-30" })] }),
        TOKEN, TODAY),
      openCandLink(slice({ featureOn: FEATURE_OFF }), TOKEN, TODAY),
      openCandLink(slice({ featureOn: { ...FEATURE_OFF, benefits: true } }),
        TOKEN, TODAY),
    ];
    for (const r of refused) expect(r).toBe(null);
  });

  it("a link still works on its expiry day", () => {
    const s = slice({ candLinks: [link({ expiresOn: TODAY })] });
    expect(openCandLink(s, TOKEN, TODAY)).not.toBe(null);
  });

  it("an empty token is refused", () => {
    expect(openCandLink(slice(), "  ", TODAY)).toBe(null);
  });

  it("a signed-in HR user without the link gets no candidate page", () => {
    const hrOnly = slice({ candLinks: [] });
    expect(openCandLink(hrOnly, TOKEN, TODAY)).toBe(null);
    expect(LINK_TOKEN.test(newCandToken())).toBe(true);
  });

  it("new tokens have the cand_ prefix and the shared shape", () => {
    const t = newCandToken();
    expect(t.startsWith("cand_")).toBe(true);
    expect(LINK_TOKEN.test(t)).toBe(true);
  });

  it("creating a second live link for one candidate is refused", () => {
    const start = slice({ candLinks: [] });
    const make = { type: "cand-link" as const, candId: "cand-1",
      name: "Test Candidate", by: "HR", on: TODAY, expiresOn: "2026-12-20",
      tokenHash: "h", status: "applied" as const, interviews: [],
      messages: [] };
    const once = reduceCand(start, make);
    expect(once.candLinks).toHaveLength(1);
    expect(reduceCand(once, make)).toBe(once);
  });
});

describe("candidate portal: what the candidate sees", () => {
  it("shows only the allow-listed fields", () => {
    const v = candidateView(record(), TODAY);
    expect(Object.keys(v).sort()).toEqual(["canWithdraw", "messages",
      "openRequests", "status", "upcoming"]);
  });

  it("shows upcoming booked interviews only", () => {
    const v = candidateView(record(), TODAY);
    expect(v.upcoming.map((i) => i.id)).toEqual(["i-1"]);
  });

  it("has no pay, no internal notes and no other candidate", () => {
    const text = JSON.stringify(candidateView(record({
      audit: [{ on: TODAY, by: "HR", action: "pay band 9" }] }), TODAY));
    expect(text).not.toMatch(/expectation|salary|fils|score|note/i);
    expect(text).not.toContain("pay band");
    expect(text).not.toContain("cand-2");
  });

  it("an uploaded paper leaves the open list, file name only", () => {
    const asked = askForPaper(record(), { id: "r1", label: "Passport" },
      "HR", TODAY);
    expect(candidateView(asked, TODAY).openRequests).toHaveLength(1);
    const up = uploadRequested(asked, "r1", "passport.pdf", TODAY);
    expect(candidateView(up, TODAY).openRequests).toHaveLength(0);
    expect(up.requests[0]?.fileName).toBe("passport.pdf");
  });

  it("withdraw is refused once the application is settled", () => {
    expect(() => withdraw(record({ status: "hired" }), TODAY, ""))
      .toThrow("application cannot be withdrawn");
  });
});

describe("candidate portal: offer decisions", () => {
  const offered = record({ status: "offer-made" });

  it("accept hires and decline declines, and nothing else", () => {
    expect(decideOffer(offered, "accept", TODAY, "Test Name").status)
      .toBe("hired");
    expect(decideOffer(offered, "decline", TODAY).status).toBe("declined");
    expect(() => decideOffer(offered, "approve" as never, TODAY))
      .toThrow("only accept or decline");
  });

  it("an offer can only be answered while one is made", () => {
    expect(() => decideOffer(record(), "accept", TODAY))
      .toThrow("no offer to answer");
  });

  it("the word approved appears in no candidate string", () => {
    const strings = [
      ...Object.values(CAND_WORDS).flatMap((p) => [p.en, p.ar]),
      ...demoConnector.seedMessages(TODAY, "en").map((m) => m.text),
      ...demoConnector.seedMessages(TODAY, "ar").map((m) => m.text),
      demoConnector.joinLink("i-1"),
    ];
    for (const x of strings) expect(x).not.toMatch(/approv/i);
  });
});

describe("candidate portal: words and demo connector", () => {
  it("every placeholder in English is also in Arabic", () => {
    const names = (x: string) => [...x.matchAll(/\{(\w+)\}/g)]
      .map((m) => m[1]).sort().join(",");
    for (const [key, pair] of Object.entries(CAND_WORDS)) {
      expect(names(pair.ar), key).toBe(names(pair.en));
    }
  });

  it("the demo connector labels its traffic and sends nothing", () => {
    expect(candText("connector", "en")).toBe("Demo connector");
    const seeded = demoConnector.seedMessages(TODAY, "en");
    expect(seeded.length).toBeGreaterThan(0);
    expect(demoConnector.joinLink("i-1")).toMatch(/\.invalid\//);
  });
});

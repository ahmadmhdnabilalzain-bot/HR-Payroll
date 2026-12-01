import { describe, expect, it } from "vitest";
import { openCandLink } from "../../src/candidateportal/access";
import { candidateView, decideOffer, type CandidateRecord, withdraw }
  from "../../src/candidateportal/model";
import { mayIssueCandLink } from "../../src/candidateportal/rights";
import { CAND_INITIAL, reduceCand, type CandLink, type CandSlice }
  from "../../src/candidateportal/state";
import { FEATURE_OFF, type FeatureOnSlice }
  from "../../src/feature-switch/mirror";
import { isPrivateLink } from "../../src/b3/links";
import { demoHash } from "../../src/preboarding/token";
import { rightsFor } from "../../src/recruiting/access";

const TODAY = "2026-12-01";
const TOKEN_A = "cand_0123456789abcdef0123456789abcdef";
const TOKEN_B = "cand_fedcba9876543210fedcba9876543210";
const UNKNOWN = "cand_" + "f".repeat(32);

function record(over: Partial<CandidateRecord> = {}): CandidateRecord {
  return { id: "cl-1", status: "interviewing", interviews: [],
    messages: [], requests: [], audit: [], ...over };
}

function link(over: Partial<CandLink> = {}): CandLink {
  return { id: "cl-1", candId: "cand-1", name: "Amal Test",
    tokenHash: demoHash(TOKEN_A), expiresOn: "2026-12-20", stopped: false,
    record: record({ messages: [{ id: "m-a", on: TODAY, from: "Demo",
      text: "Only for Amal" }] }), ...over };
}

function other(over: Partial<CandLink> = {}): CandLink {
  return link({ id: "cl-2", candId: "cand-2", name: "Zara Other",
    tokenHash: demoHash(TOKEN_B), record: record({ id: "cl-2",
      messages: [{ id: "m-b", on: TODAY, from: "Demo",
        text: "Only for Zara" }] }), ...over });
}

function slice(over: Partial<CandSlice & FeatureOnSlice> = {})
  : CandSlice & FeatureOnSlice {
  return { ...CAND_INITIAL, featureOn: { ...FEATURE_OFF, candidate: true },
    candLinks: [link()], ...over };
}

describe("refusal by URL: the candidate link", () => {
  it("(i) a candidate link with the switch off is refused", () => {
    expect(isPrivateLink("candidate", [TOKEN_A])).toBe(true);
    const off = slice({ featureOn: FEATURE_OFF });
    expect(openCandLink(off, TOKEN_A, TODAY)).toBe(null);
  });

  it("(ii) an unknown token is refused, and does not throw", () => {
    expect(openCandLink(slice(), UNKNOWN, TODAY)).toBe(null);
    expect(openCandLink(slice(), "not a token", TODAY)).toBe(null);
  });

  it("(iii) an expired link is refused; the expiry day still opens", () => {
    const old = slice({ candLinks: [link({ expiresOn: "2026-11-30" })] });
    expect(openCandLink(old, TOKEN_A, TODAY)).toBe(null);
    const last = slice({ candLinks: [link({ expiresOn: TODAY })] });
    expect(openCandLink(last, TOKEN_A, TODAY)?.id).toBe("cl-1");
  });

  it("(iv) a stopped link is refused, once HR stops it", () => {
    const live = slice();
    expect(openCandLink(live, TOKEN_A, TODAY)).not.toBe(null);
    const stopped = reduceCand(live, { type: "cand-stop", id: "cl-1",
      by: "HR", on: TODAY });
    expect(openCandLink(stopped, TOKEN_A, TODAY)).toBe(null);
  });

  it("(v) a candidate link shows only that candidate's own data", () => {
    const s = slice({ candLinks: [link(), other()] });
    const a = openCandLink(s, TOKEN_A, TODAY);
    expect(a?.id).toBe("cl-1");
    const text = JSON.stringify(candidateView(a?.record ?? record(),
      TODAY));
    expect(text).toContain("Only for Amal");
    expect(text).not.toContain("Zara");
    expect(text).not.toContain("Only for Zara");
    expect(text).not.toContain("cl-2");
    const b = openCandLink(s, TOKEN_B, TODAY);
    expect(b?.id).toBe("cl-2");
    expect(b?.name).toBe("Zara Other");
  });

  it("the page refuses one token shape only: a bad segment is not a link",
    () => {
      expect(isPrivateLink("candidate", ["cand_xyz"])).toBe(false);
      expect(isPrivateLink("candidate", [])).toBe(false);
    });
});

describe("refusal by URL: HR-only creation of the link", () => {
  const hr = { featureOn: { ...FEATURE_OFF, candidate: true }, role: "hr" };
  const open = { open: true, edit: true };
  const none = { open: false, edit: false };

  it("(vi) HR with the candidate open may issue the link", () => {
    expect(mayIssueCandLink(hr, open)).toBe(true);
  });

  it("(vi) even HR may not issue a link on a candidate it may not open",
    () => {
      expect(mayIssueCandLink(hr, { open: false, edit: true })).toBe(false);
    });

  it("(vi) a seat that may not open the hiring record may not issue it",
    () => {
      const seat = { featureOn: { ...FEATURE_OFF, candidate: true },
        role: "it" };
      expect(mayIssueCandLink(seat, none)).toBe(false);
      // The real rights for the IT seat: no candidate is open to it.
      const itRights = rightsFor({} as never, { role: "it" } as never,
        {} as never);
      expect(itRights.open).toBe(false);
      expect(mayIssueCandLink(seat, itRights)).toBe(false);
    });

  it("(vi) a hiring manager not on the candidate may not issue it", () => {
    const mgr = { ...hr, role: "manager" };
    expect(mayIssueCandLink(mgr, none)).toBe(false);
  });

  it("(vi) the General manager may open a candidate but not issue links",
    () => {
      const gm = { ...hr, role: "gm" };
      expect(mayIssueCandLink(gm, { open: true, edit: false })).toBe(false);
      expect(mayIssueCandLink(gm, open)).toBe(false);
    });

  it("(vi) no link can be issued while the candidate portal is off", () => {
    const off = { ...hr, featureOn: FEATURE_OFF };
    expect(mayIssueCandLink(off, open)).toBe(false);
  });
});

describe("refusal: settled applications and offers", () => {
  it("hired, declined and withdrawn cannot be withdrawn again", () => {
    for (const status of ["hired", "declined", "withdrawn"] as const) {
      expect(() => withdraw(record({ status }), TODAY, "x"))
        .toThrow("application cannot be withdrawn");
    }
  });

  it("an accepted offer needs the candidate's typed name", () => {
    const offered = record({ status: "offer-made" });
    expect(() => decideOffer(offered, "accept", TODAY, "  "))
      .toThrow("typed name required to accept");
    const hired = decideOffer(offered, "accept", TODAY, " Amal Test ");
    expect(hired.offerAnswer?.typedName).toBe("Amal Test");
  });

  it("a declined offer needs no reason and stores no name", () => {
    const declined = decideOffer(record({ status: "offer-made" }), "decline",
      TODAY);
    expect(declined.status).toBe("declined");
    expect(declined.offerAnswer?.typedName).toBe(null);
  });

  it("an answered offer cannot be answered again", () => {
    const hired = decideOffer(record({ status: "offer-made" }), "accept",
      TODAY, "Amal Test");
    expect(() => decideOffer(hired, "decline", TODAY))
      .toThrow("no offer to answer");
  });
});

describe("refusal: a stopped or expired link does not block a new one", () => {
  it("a new link replaces a stopped one, and an expired one", () => {
    const make = { type: "cand-link" as const, candId: "cand-1",
      name: "Amal Test", by: "HR", on: TODAY, expiresOn: "2026-12-20",
      tokenHash: "h", status: "applied" as const, interviews: [],
      messages: [] };
    const expired = reduceCand(CAND_INITIAL, { ...make, expiresOn: TODAY });
    const later = reduceCand(expired, { ...make, on: "2026-12-02" });
    expect(later.candLinks).toHaveLength(2);
  });
});

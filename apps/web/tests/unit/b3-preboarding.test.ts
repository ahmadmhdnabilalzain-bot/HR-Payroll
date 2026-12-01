import { describe, expect, it } from "vitest";
import {
  askForPaper,
  candidateView,
  uploadRequested,
  withdraw,
  type CandidateRecord,
} from "../../src/candidateportal/model";
import {
  dayOneRecord,
  joinerView,
  linkLive,
  newPack,
  progressOf,
  rejectDoc,
  requiredKinds,
  remind,
  savePersonal,
  signDoc,
  templateFor,
  uploadDoc,
  verifyDoc,
  type PersonalDetails,
} from "../../src/preboarding/model";

const TODAY = "2026-12-01";
const START = "2026-12-15";
const tpl = templateFor({ jobFamily: "finance", nationality: "IN" });
const clinicalTpl = templateFor({ jobFamily: "clinical", nationality: "EG" });

const PERSONAL: PersonalDetails = {
  legalName: "Test Joiner",
  preferredName: "Test",
  dateOfBirth: "1990-01-01",
  mobile: "+971500000000",
  personalEmail: "joiner@example.test",
  homeAddress: "Demo address",
  emergencyContactName: "Demo contact",
  emergencyContactPhone: "+971500000001",
  bankName: "Demo Bank",
  accountHolderName: "Test Joiner",
  ibanLast4: "3456",
};

const CTX = {
  joinerName: "Test Joiner",
  contact: { name: "Demo HR", role: "HR manager" },
};

function fresh() {
  return newPack({
    id: "pp-1",
    joinerId: "emp-x",
    startDate: START,
    expiresOn: "2026-12-20",
    tokenHash: "h",
    template: tpl,
  });
}

function complete() {
  let p = fresh();
  for (const k of requiredKinds(tpl)) {
    p = uploadDoc(p, k, `${k}.pdf`, TODAY);
    p = verifyDoc(p, k, "hr-1", TODAY);
  }
  p = savePersonal(p, PERSONAL);
  for (const d of tpl.signDocIds) p = signDoc(p, d);
  return p;
}

describe("pre-boarding: documents and progress", () => {
  it("starts with every required paper missing", () => {
    const pr = progressOf(fresh(), tpl);
    expect(pr.done).toBe(0);
    expect(pr.open.every((o) => o.why === "missing")).toBe(true);
    expect(pr.complete).toBe(false);
  });

  it("adds certificate for clinical roles only", () => {
    expect(requiredKinds(tpl)).not.toContain("certificate");
    expect(requiredKinds(clinicalTpl)).toContain("certificate");
  });

  it("only uploaded papers can be verified", () => {
    expect(() => verifyDoc(fresh(), "passport", "hr", TODAY))
      .toThrow("nothing to verify");
  });

  it("a rejection needs a reason and shows as open", () => {
    const up = uploadDoc(fresh(), "passport", "p.pdf", TODAY);
    expect(() => rejectDoc(up, "passport", "hr", TODAY, " "))
      .toThrow("reason required");
    const rej = rejectDoc(up, "passport", "hr", TODAY, "Blurred scan");
    const pr = progressOf(rej, tpl);
    expect(pr.open).toContainEqual({ kind: "passport", why: "rejected" });
    const docs = joinerView(rej, tpl, CTX).docs;
    const shown = docs.find((d) => d.kind === "passport");
    expect(shown?.reason).toBe("Blurred scan");
  });

  it("an uploaded but unverified paper counts as to-verify", () => {
    const up = uploadDoc(fresh(), "photo", "photo.jpg", TODAY);
    expect(progressOf(up, tpl).open)
      .toContainEqual({ kind: "photo", why: "to-verify" });
  });
});

describe("pre-boarding: completion and day one", () => {
  it("is complete only when papers, details and signatures are done", () => {
    let p = fresh();
    for (const k of requiredKinds(tpl)) {
      p = verifyDoc(uploadDoc(p, k, "f.pdf", TODAY), k, "hr", TODAY);
    }
    expect(progressOf(p, tpl).complete).toBe(false);
    p = savePersonal(p, PERSONAL);
    expect(progressOf(p, tpl).complete).toBe(false);
    for (const d of tpl.signDocIds) p = signDoc(p, d);
    expect(progressOf(p, tpl).complete).toBe(true);
  });

  it("day one record is refused while anything is open", () => {
    expect(() => dayOneRecord(fresh(), tpl))
      .toThrow("pre-boarding not complete");
  });

  it("day one record carries the typed details once, unchanged", () => {
    const rec = dayOneRecord(complete(), tpl);
    expect(rec.legalName).toBe(PERSONAL.legalName);
    expect(rec.emergencyContact.phone).toBe(PERSONAL.emergencyContactPhone);
    expect(rec.employeeFrom).toBe(START);
    expect(rec.signedDocIds.sort()).toEqual([...tpl.signDocIds].sort());
  });

  it("signing an unknown document is refused", () => {
    expect(() => signDoc(fresh(), "not-a-doc")).toThrow("not a sign document");
  });

  it("personal details need the required fields", () => {
    expect(() => savePersonal(fresh(), { ...PERSONAL, mobile: "" }))
      .toThrow("mobile required");
  });
});

describe("pre-boarding: joiner link", () => {
  it("expires after the expiry date and when revoked", () => {
    const p = fresh();
    expect(linkLive(p, "2026-12-20")).toBe(true);
    expect(linkLive(p, "2026-12-21")).toBe(false);
    expect(linkLive({ ...p, revoked: true }, TODAY)).toBe(false);
  });

  it("the joiner view never carries pay or other people's data", () => {
    const v = joinerView(complete(), tpl, CTX);
    const text = JSON.stringify(v).toLowerCase();
    expect(text).not.toContain("salary");
    expect(text).not.toContain("pay");
    expect(text).not.toContain("tokenhash");
    expect(text).not.toContain("emp-");
    expect(Object.keys(v).sort()).toEqual([
      "contact", "docs", "expiresOn", "joinerName", "personal", "plan",
      "progress", "signDocIds", "signedDocIds", "startDate",
    ]);
  });

  it("reminders are recorded with who sent them", () => {
    const p = remind(fresh(), "hr-1", TODAY, "Passport please");
    expect(p.reminders).toEqual([
      { on: TODAY, by: "hr-1", note: "Passport please" },
    ]);
  });
});

const CAND: CandidateRecord = {
  id: "cand-1",
  status: "interviewing",
  interviews: [
    { id: "i1", date: "2026-12-05", time: "10:00", joinLink: "demo://a",
      status: "booked" },
    { id: "i2", date: "2026-11-20", time: "10:00", joinLink: null,
      status: "done" },
  ],
  messages: [{ id: "m1", on: "2026-11-30", from: "recruiter",
    text: "Thanks for coming in" }],
  requests: [{ id: "r1", label: "Degree certificate", on: "2026-11-30",
    fileName: null }],
  audit: [],
};

describe("candidate portal", () => {
  it("shows only upcoming booked interviews and open requests", () => {
    const v = candidateView(CAND, TODAY);
    expect(v.upcoming.map((i) => i.id)).toEqual(["i1"]);
    expect(v.openRequests.map((r) => r.id)).toEqual(["r1"]);
    expect(v.canWithdraw).toBe(true);
  });

  it("uploading a requested paper records it on the candidate", () => {
    const c = uploadRequested(CAND, "r1", "degree.pdf", TODAY);
    expect(candidateView(c, TODAY).openRequests).toEqual([]);
    expect(c.audit.at(-1)?.action)
      .toBe("paper uploaded: Degree certificate");
  });

  it("withdraw records the reason and closes the application", () => {
    const c = withdraw(CAND, TODAY, "Accepted elsewhere");
    expect(c.status).toBe("withdrawn");
    expect(c.audit.at(-1)?.action)
      .toBe("withdrawn: Accepted elsewhere");
    expect(candidateView(c, TODAY).canWithdraw).toBe(false);
    expect(() => withdraw(c, TODAY, "again")).toThrow();
  });

  it("a hired candidate cannot withdraw", () => {
    expect(() => withdraw({ ...CAND, status: "hired" }, TODAY, ""))
      .toThrow("cannot be withdrawn");
  });

  it("HR can ask for a paper", () => {
    const c = askForPaper(CAND, { id: "r2", label: "Passport" }, "hr", TODAY);
    expect(c.requests.map((r) => r.id)).toEqual(["r1", "r2"]);
  });
});

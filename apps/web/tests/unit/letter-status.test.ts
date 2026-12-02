import { describe, expect, it } from "vitest";
import {
  askById,
  askNotes,
  chainFor,
  stepsFor,
  templatesOf,
} from "../../src/asks/model";
import { auditFor } from "../../src/demo/audit-actions";
import type { AskDraft } from "../../src/demo/asks-state";
import { buildDemoData } from "../../src/demo/data/adapter";
import { INITIAL, reduce, type Action, type DemoState, type Role }
  from "../../src/demo/state";
import { personFor } from "../../src/demo/time-off";
import { resolveDoc } from "../../src/docs/catalogue";
import { myRequestItems } from "../../src/me/requests-model";
import {
  letterIsOpen,
  letterRows,
} from "../../src/people/papers/model";
import {
  actionsFor,
  askLetterState,
  LETTER_STATES,
  LETTER_WORD,
  needsSignatory,
  paperLetterState,
  type LetterState,
} from "../../src/people/papers/letter-status";
import { LETTER_STATUS } from "../../src/people/papers/words";

const d = buildDemoData();
const as = (s: DemoState, role: Role): DemoState => ({ ...s, role });
const id = (role: Role): string => personFor(d, role);
const nameOf = (x: string): string => d.people.person(x)?.name.en ?? x;
const HR = d.people.personas().hrId;
const GM = d.people.personas().gmId;

/** Every status a seeded letter can show, as one list. */
const statusOf = (s: DemoState) => letterRows(d, s).map((l) => ({
  id: l.id, kind: l.kind, employeeId: l.employeeId, status: l.status,
  issuedOn: l.issuedOn, needsSignatory: l.needsSignatory,
  signerId: l.signerId,
}));

describe("one status per letter: the derivation", () => {
  it("papers: the store word, else the seed base, maps to one state",
    () => {
      expect(paperLetterState("draft")).toBe("draft");
      expect(paperLetterState("pending")).toBe("for-signature");
      expect(paperLetterState("signed")).toBe("signed");
      expect(paperLetterState("issued")).toBe("issued");
      expect(paperLetterState("withdrawn")).toBe("withdrawn");
    });

  it("catalogue: a ready chain is signed until HR issues it", () => {
    expect(askLetterState({ state: "waiting", issuedOn: null }))
      .toBe("for-signature");
    expect(askLetterState({ state: "ready", issuedOn: null }))
      .toBe("signed");
    expect(askLetterState({ state: "ready", issuedOn: "2026-10-27" }))
      .toBe("issued");
    expect(askLetterState({ state: "declined", issuedOn: null }))
      .toBe("withdrawn");
    expect(askLetterState({ state: "withdrawn", issuedOn: null }))
      .toBe("withdrawn");
    expect(askLetterState({ state: "returned", issuedOn: null }))
      .toBe("draft");
  });

  it("the five words are the only words, the same on every screen",
    () => {
      expect(LETTER_STATES).toEqual(["draft", "for-signature", "signed",
        "issued", "withdrawn"]);
      for (const st of LETTER_STATES) {
        expect(LETTER_STATUS[st][0]).toBe(LETTER_WORD[st]);
      }
      expect(LETTER_WORD).toEqual({ draft: "Draft",
        "for-signature": "For signature", signed: "Signed",
        issued: "Issued", withdrawn: "Withdrawn" });
    });

  it("every seeded letter has exactly one status and no contradiction",
    () => {
      const rows = statusOf(INITIAL);
      expect(rows.length).toBeGreaterThan(0);
      for (const r of rows) {
        expect(LETTER_STATES).toContain(r.status);
        // A date labelled issued exists only when the letter is issued.
        expect(r.issuedOn === null).toBe(r.status !== "issued");
      }
    });

  it("every seeded letter's document page agrees with its list row",
    () => {
      const c = { d, s: INITIAL };
      for (const r of letterRows(d, INITIAL)) {
        const doc = resolveDoc(c, "letter", r.id)!;
        expect(doc).not.toBeNull();
        expect(doc.status).toBe(LETTER_WORD[r.status]);
        expect(doc.draft).toBe(r.status !== "issued");
        expect(doc.issuedOn === null).toBe(r.status !== "issued");
        if (r.status !== "issued") {
          expect(doc.source).not.toMatch(/^Issued/);
        }
      }
    });
});

describe("the seeded letter for Hessa Al Mheiri (finding A)", () => {
  const hessa = () => letterRows(d, INITIAL).find((l) =>
    l.employeeId === "emp-024" && l.kind === "salary-certificate")!;

  it("is for signature, waiting for the General manager", () => {
    const l = hessa();
    expect(l.status).toBe("for-signature");
    expect(l.signerId).toBe(GM);
    expect(nameOf(l.signerId)).toBe("Khalid Al Nuaimi");
  });

  it("its document page says one thing: waiting, no issue date", () => {
    const doc = resolveDoc({ d, s: INITIAL }, "letter", hessa().id)!;
    expect(doc.status).toBe("For signature");
    expect(doc.issuedOn).toBeNull();
    expect(doc.draft).toBe(true);
    expect(doc.source).toBe("Waiting for Khalid Al Nuaimi");
    expect(doc.linked.map((x) => x.label)).toContain("Letter record");
  });
});

describe("actions by status and seat", () => {
  const f = (state: LetterState, role: Role, needs = true, mine = false) =>
    actionsFor({ state, role, needsSignatory: needs, myTurn: mine });

  it("HR sends a draft for signature when a signatory is needed", () => {
    expect(f("draft", "hr", true)).toEqual(["send"]);
  });

  it("HR issues a draft directly when only HR signs it", () => {
    expect(f("draft", "hr", false)).toEqual(["issue"]);
  });

  it("HR issues a signed letter", () => {
    expect(f("signed", "hr")).toEqual(["issue"]);
  });

  it("HR cannot issue a letter waiting for signature; HR may remind or"
    + " withdraw it", () => {
    const hrActs = f("for-signature", "hr");
    expect(hrActs).not.toContain("issue");
    expect(hrActs).toEqual(["remind", "withdraw"]);
  });

  it("the signatory signs a letter waiting for them, and nobody else",
    () => {
      expect(f("for-signature", "gm", true, true)).toEqual(["sign"]);
      expect(f("for-signature", "gm", true, false)).toEqual([]);
    });

  it("an issued letter has no further action", () => {
    expect(f("issued", "hr")).toEqual([]);
    expect(f("issued", "gm", true, true)).toEqual([]);
  });

  it("an employee never sends, signs, issues or reminds", () => {
    for (const st of LETTER_STATES) {
      expect(f(st, "employee", true, true)).toEqual([]);
    }
  });

  it("the IT seat never issues", () => {
    for (const st of LETTER_STATES) {
      expect(f(st, "it", true, true)).not.toContain("issue");
    }
  });

  it("needsSignatory: any step other than HR's", () => {
    expect(needsSignatory([{ role: "hr" }, { role: "gm" }])).toBe(true);
    expect(needsSignatory([{ role: "hr" }])).toBe(false);
  });
});

describe("paper letters: the store flow", () => {
  /** The first draft letter in the seed (an HR-only experience letter). */
  const draftId = letterRows(d, INITIAL).find((l) => l.status === "draft")!
    .id;
  const gmSignedId = letterRows(d, INITIAL).find((l) =>
    l.status === "for-signature")!.id;
  const step = (id: string, status: string, role: Role) => ({
    type: "paper-step" as const, id, step: { status, by: personFor(d, role),
      role, on: d.signing.asOf } });

  it("a waiting letter is signed by the General manager, then issued by"
    + " HR", () => {
    let s = reduce(as(INITIAL, "gm"), step(gmSignedId, "signed", "gm"));
    expect(letterRows(d, s).find((l) => l.id === gmSignedId)!.status)
      .toBe("signed");
    s = reduce(as(s, "hr"), step(gmSignedId, "issued", "hr"));
    const l = letterRows(d, s).find((x) => x.id === gmSignedId)!;
    expect(l.status).toBe("issued");
    expect(l.issuedOn).toBe(d.signing.asOf);
  });

  it("an issue cannot be done twice: the second is ignored", () => {
    const once = reduce(as(INITIAL, "hr"), step(draftId, "issued", "hr"));
    const twice = reduce(as(once, "hr"), step(draftId, "issued", "hr"));
    expect(twice.steps).toBe(once.steps);
  });

  it("a reminder is kept, one line each, and changes no status", () => {
    const s = reduce(as(INITIAL, "hr"), { type: "paper-remind",
      id: gmSignedId, by: HR, role: "hr", on: d.signing.asOf });
    expect(s.letterReminders).toHaveLength(1);
    expect(letterRows(d, s).find((l) => l.id === gmSignedId)!.status)
      .toBe("for-signature");
  });

  it("a letter that is not issued is open; an issued one is not", () => {
    const rows = letterRows(d, INITIAL);
    for (const l of rows) {
      expect(letterIsOpen(l)).toBe(l.status !== "issued" &&
        l.status !== "withdrawn");
    }
  });

  it("audit: an issue reads as an issue; a reminder as a reminder", () => {
    const issue = auditFor(step(draftId, "issued", "hr") as Action,
      as(INITIAL, "hr"), d)!;
    expect(issue.action).toBe("people.letter-issued");
    expect(issue.summary).toMatch(/issued a letter to the employee/);
    expect(issue.summary).not.toMatch(/\bstep to\b/);
    const rem = auditFor({ type: "paper-remind", id: gmSignedId, by: HR,
      role: "hr", on: d.signing.asOf } as Action, as(INITIAL, "hr"), d)!;
    expect(rem.action).toBe("people.letter-reminded");
    expect(rem.summary).toMatch(/reminder/);
  });
});

describe("catalogue letters: sent, signed, issued, and what the employee"
  + " sees", () => {
  function sent(): DemoState {
    const s0 = as(INITIAL, "employee");
    const me = id("employee");
    const t = templatesOf(d, s0).find((x) => x.id ===
      "tpl-salary-certificate")!;
    const ch = chainFor(d, s0, t.signing, me);
    const draft: AskDraft = { templateId: t.id, name: t.name, body: t.body,
      letterhead: t.letterhead, showsPay: t.showsPay, type: t.signing,
      employeeId: me, choices: { purpose: "Tenancy contract",
        addressee: "To whom it may concern" },
      addressee: "To whom it may concern", chain: ch.steps,
      workingDays: ch.workingDays, sentOn: d.signing.asOf, by: me,
      role: "employee" };
    return reduce(s0, { type: "ask-new", draft });
  }
  const signAs = (s: DemoState, role: Role): DemoState => {
    const a = s.catAsks[0]!;
    const cur = askById(s, a.id)!.progress.current!;
    return reduce(as(s, role), { type: "ask-mark", mark: { askId: a.id,
      order: cur.order, verdict: "signed", by: id(role),
      name: nameOf(id(role)), title: "", role, on: d.signing.asOf,
      comment: null } });
  };
  const issueAs = (s: DemoState): DemoState => reduce(as(s, "hr"),
    { type: "ask-mark", mark: { askId: s.catAsks[0]!.id, order: 0,
      verdict: "issued", by: HR, name: nameOf(HR), title: "", role: "hr",
      on: d.signing.asOf, comment: null } });
  const mine = (s: DemoState) => myRequestItems(d, s, id("employee"))
    .find((x) => x.id === s.catAsks[0]!.id)!;

  it("signed by HR and the General manager is signed, not issued", () => {
    const s = signAs(signAs(sent(), "hr"), "gm");
    const l = letterRows(d, s).find((x) => x.id === s.catAsks[0]!.id)!;
    expect(l.status).toBe("signed");
    expect(l.issuedOn).toBeNull();
    expect(mine(s).word).toBe("Signed");
    expect(mine(s).open).toBe(true);
  });

  it("the employee sees the same word, and no issue date until issued",
    () => {
      const s = signAs(signAs(sent(), "hr"), "gm");
      expect(mine(s).word).toBe(LETTER_WORD.signed);
      expect(askById(s, s.catAsks[0]!.id)!.progress.issuedOn).toBeNull();
      expect(mine(issueAs(s)).word).toBe(LETTER_WORD.issued);
    });

  it("HR issues a signed letter once; the employee then sees Issued",
    () => {
      const signed = signAs(signAs(sent(), "hr"), "gm");
      const issued = issueAs(signed);
      expect(askById(issued, issued.catAsks[0]!.id)!.progress.issuedOn)
        .toBe(d.signing.asOf);
      expect(mine(issued).word).toBe("Issued");
      expect(mine(issued).open).toBe(false);
      // A second issue changes nothing.
      expect(issueAs(issued).askMarks).toBe(issued.askMarks);
    });

  it("an issue cannot be made before every signature", () => {
    const hrSigned = signAs(sent(), "hr");
    const s = issueAs(hrSigned);
    expect(askById(s, s.catAsks[0]!.id)!.progress.issuedOn).toBeNull();
  });

  it("the requester is told when a letter is issued", () => {
    const s = issueAs(signAs(signAs(sent(), "hr"), "gm"));
    const notes = askNotes(d, as(s, "employee")).map((n) => n.title);
    expect(notes).toContain("Your salary certificate has been issued");
    const audit = auditFor({ type: "ask-mark", mark: { askId:
      s.catAsks[0]!.id, order: 0, verdict: "issued", by: HR, name: "",
      title: "", role: "hr", on: d.signing.asOf, comment: null } } as
      Action, as(s, "hr"), d)!;
    expect(audit.action).toBe("people.letter-issued");
    expect(audit.summary).toMatch(/issued a letter to the employee/);
    expect(audit.summary).not.toMatch(/AED|\d{1,3},\d{3}/);
  });

  it("the template's signing step list is the who-signs table's", () => {
    const s = sent();
    expect(stepsFor(d, s, "salary-certificate").map((x) => x.role))
      .toEqual(["hr", "gm"]);
    expect(needsSignatory(s.catAsks[0]!.chain)).toBe(true);
  });
});

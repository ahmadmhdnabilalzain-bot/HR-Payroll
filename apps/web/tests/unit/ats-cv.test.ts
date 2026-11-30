import { describe, expect, it } from "vitest";
import {
  REQ_SKILLS,
  SAMPLE_CVS,
  SEEDED_CVS,
  skillsFor,
} from "../../src/demo/data/recruiting-cv";
import {
  normalise,
  readCv,
  readEducation,
  readEmail,
  readName,
  readPhone,
  readSkills,
  readYears,
} from "../../src/recruiting/cv/read";
import { saveOps, saveProblem, type SaveForm }
  from "../../src/recruiting/ats/save";

/**
 * The rule-based CV reader: each rule on its own, then whole sample
 * CVs (one with an Arabic name, Arabic digits and the Arabic word for
 * years), then the save steps. Fixed rules: the same text always gives
 * the same fields.
 */
const CREDIT = REQ_SKILLS["credit-analyst"]!;
const sample = (id: string): string =>
  SAMPLE_CVS.find((x) => x.id === id)!.text;

describe("each rule", () => {
  it("reads the name from a 'Name:' line first", () => {
    expect(readName("Summary\nName: Karim Nassar\nAbu Dhabi").value)
      .toBe("Karim Nassar");
  });

  it("else the first letters-only line of two to five words", () => {
    expect(readName("CV 2026\nmail@x.example\nHana Mustafa\nBanking")
      .value).toBe("Hana Mustafa");
    expect(readName("one\n12 Main Street").value).toBe("");
  });

  it("reads an email and a phone of 9 to 15 digits", () => {
    expect(readEmail("write to a.b@mail.example today").value)
      .toBe("a.b@mail.example");
    expect(readPhone("IFRS 9, since 2015\n+971 50 555 0101").value)
      .toBe("+971 50 555 0101");
    expect(readPhone("call 050-555-0303").value).toBe("050-555-0303");
    expect(readPhone("ext 1234").evidence).toBeNull();
  });

  it("takes the largest number followed by years or yrs", () => {
    expect(readYears("7 years in banking, 3 yrs as lead").value).toBe(7);
    expect(readYears("2 years retail; 11 years corporate").value).toBe(11);
    expect(readYears("since 2015, 90 years old firm").value).toBe(0);
    expect(readYears("no experience stated").evidence).toBeNull();
  });

  it("reads Arabic digits and the Arabic words for years", () => {
    expect(normalise("٧ سنوات")).toBe("7 سنوات");
    expect(readYears("خبرة ١٢ سنة").value).toBe(12);
  });

  it("matches skills as whole words against the list, in its order", () => {
    const got = readSkills("excel, RISK and ratio analysis; riskless",
      CREDIT);
    expect(got.value).toEqual(["ratio analysis", "Excel", "risk"]);
    expect(readSkills("Excellent", ["Excel"]).value).toEqual([]);
  });

  it("names the highest education level", () => {
    expect(readEducation("Diploma 2010; MBA 2015").value).toBe("master");
    expect(readEducation("PhD in Economics").value).toBe("doctorate");
    expect(readEducation("BSc Accounting").value).toBe("bachelor");
    expect(readEducation("بكالوريوس محاسبة").value).toBe("bachelor");
    expect(readEducation("self-taught").value).toBe("none");
  });
});

describe("sample CVs", () => {
  it("reads the relationship manager sample", () => {
    const r = readCv(sample("sample-rm"), skillsFor("relationship-manager"));
    expect(r.name.value).toBe("Karim Nassar");
    expect(r.email.value).toBe("karim.nassar@mail.example");
    expect(r.phone.value).toBe("+971 50 555 0101");
    expect(r.years.value).toBe(11);
    expect(r.skills.value).toEqual(["corporate banking",
      "cash management", "trade finance", "negotiation", "CRM"]);
    expect(r.education.value).toBe("master");
  });

  it("reads the Arabic-name sample", () => {
    const r = readCv(sample("sample-arabic"), CREDIT);
    expect(r.name.value).toBe("خالد المنصوري");
    expect(r.email.value).toBe("khaled.almansouri@mail.example");
    expect(r.phone.value).toBe("+971 55 555 0202");
    expect(r.years.value).toBe(7);
    expect(r.skills.value).toEqual(["credit", "ratio analysis", "Excel",
      "IFRS 9", "Arabic"]);
    expect(r.education.value).toBe("bachelor");
  });

  it("reads the systems engineer sample", () => {
    const r = readCv(sample("sample-it"), skillsFor("systems-engineer"));
    expect(r.name.value).toBe("Grace Mbeki");
    expect(r.phone.value).toBe("050-555-0303");
    expect(r.years.value).toBe(4);
    expect(r.skills.value).toEqual(["Linux", "networking", "security",
      "cloud"]);
    expect(r.education.value).toBe("diploma");
  });

  it("finds a name and some years in every seeded CV", () => {
    for (const [id, text] of Object.entries(SEEDED_CVS)) {
      const r = readCv(text, CREDIT);
      expect([id, r.name.value.length > 3]).toEqual([id, true]);
      expect([id, r.years.value > 0]).toEqual([id, true]);
    }
  });

  it("gives the same fields every time", () => {
    const t = sample("sample-arabic");
    expect(readCv(t, CREDIT)).toEqual(readCv(t, CREDIT));
  });
});

describe("saving as a candidate", () => {
  const f: SaveForm = { name: " Karim Nassar ", email: "k@mail.example",
    phone: "", years: "11", skills: ["CRM"], education: "master",
    ask: "30000", source: "Job portal", nationality: "OT" };

  it("needs a name, years from 0 to 50 and an asked basic", () => {
    expect(saveProblem(f)).toBe(false);
    expect(saveProblem({ ...f, name: "K" })).toBe(true);
    expect(saveProblem({ ...f, years: "51" })).toBe(true);
    expect(saveProblem({ ...f, years: "" })).toBe(true);
    expect(saveProblem({ ...f, ask: "0" })).toBe(true);
  });

  it("makes the candidate, then the CV fields naming its id", () => {
    const ops = saveOps(f, "req-002", 7, 3000000n as never);
    expect(ops.map((x) => x.op.kind)).toEqual(["cand-add", "cv-fields"]);
    expect(ops[1]!.op).toEqual({ kind: "cv-fields", candId: "rcand-7",
      years: 11, skills: ["CRM"], education: "master" });
    expect(ops[0]!.op.kind === "cand-add" && ops[0]!.op.name)
      .toBe("Karim Nassar");
  });
});

import { describe, expect, it } from "vitest";
import {
  classifyResignation,
  normalise,
  statedLastDay,
} from "../src/inbound/resignation-classifier";

type Row = [string, string, string, boolean, string | null];

const ROWS: Row[] = [
  ["english subject", "Resignation", "Please see below.", true, null],
  ["notice of resignation", "Notice of resignation - Sara", "Hello",
    true, null],
  ["english body, iso date", "Hello", "I resign from my post. My last " +
    "working day will be 2027-01-31.", true, "2027-01-31"],
  ["dd Month yyyy", "Notice", "I am resigning. Last working day: 31 " +
    "January 2027", true, "2027-01-31"],
  ["ordinal and abbreviation", "Hi", "I hereby resign. My last day is " +
    "5th Feb 2027.", true, "2027-02-05"],
  ["tender my resignation", "Letter", "I tender my resignation today.",
    true, null],
  ["arabic subject", "استقالة", "مع التحية", true, null],
  ["arabic first person", "طلب", "أقدم استقالتي من العمل. آخر يوم " +
    "عمل ٣١ يناير ٢٠٢٧", true, "2027-01-31"],
  ["arabic استقالتي", "إلى الموارد البشرية", "هذه استقالتي", true, null],
  ["no date given", "Resignation letter", "I resign.", true, null],
  ["impossible date", "Resignation", "I resign. Last working day 31 " +
    "February 2027", true, null],
  ["date not after an anchor", "Resignation", "I resign. Sent 2027-01-01",
    true, null],
  ["last working day alone", "Handover", "My last working day was " +
    "yesterday, thanks.", false, null],
  ["a question about a policy", "Resignation policy?", "How long is the " +
    "notice period?", false, null],
  ["someone else", "Update", "John's resignation was accepted.", false,
    null],
  ["forwarded subject", "Fwd: Resignation", "I resign", false, null],
  ["forwarded body", "Resignation", "see below\n---------- Forwarded " +
    "message ---------\nI resign", false, null],
  ["quoted only", "Re: lunch", "> I resign\nsee you", false, null],
  ["an invoice", "Taxi receipt", "See attached.", false, null],
];

describe("resignation classifier", () => {
  it.each(ROWS)("%s", (_n, subject, text, yes, day) => {
    const r = classifyResignation({ subject, text });
    expect(r.isResignation).toBe(yes);
    expect(r.lastWorkingDay).toBe(yes ? day : null);
    expect(r.matchedPhrases.length > 0).toBe(yes);
  });

  it("is deterministic and normalises Arabic digits and letters", () => {
    const m = { subject: "x", text: "I resign. Last day ١٥ مارس ٢٠٢٧" };
    expect(classifyResignation(m)).toEqual(classifyResignation(m));
    expect(classifyResignation(m).lastWorkingDay).toBe("2027-03-15");
    expect(normalise("أإآ ى ٠١٢")).toBe("ااا ي 012");
  });

  it("reads a leap day only in a leap year", () => {
    expect(statedLastDay("last working day 29 february 2028"))
      .toBe("2028-02-29");
    expect(statedLastDay("last working day 29 february 2027")).toBeNull();
  });
});

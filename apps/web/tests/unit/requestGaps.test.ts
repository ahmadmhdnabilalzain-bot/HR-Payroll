import { describe, expect, it } from "vitest";
import {
  gradeSpan,
  keptGrade,
  missingFields,
  NOT_GRADE,
} from "../../src/people/hiring/requestGaps";

describe("request form: the required choices", () => {
  it("nothing chosen: role, grade and reason are all missing, in order",
    () => {
      expect(missingFields({ jobKey: "", grade: NOT_GRADE, reason: "" }))
        .toEqual(["role", "grade", "reason"]);
    });

  it("only the chosen fields are not missing", () => {
    expect(missingFields({ jobKey: "teller", grade: 1, reason: "" }))
      .toEqual(["reason"]);
    expect(missingFields({ jobKey: "teller", grade: 1, reason: "new" }))
      .toEqual([]);
    expect(missingFields({ jobKey: "", grade: 2, reason: "replacement" }))
      .toEqual(["role"]);
  });

  it("a grade the role allows stays chosen; another role's is cleared",
    () => {
      const role = { gradeMin: 1, gradeMax: 3 };
      expect(keptGrade(role, 2)).toBe(2);
      expect(keptGrade(role, 4)).toBe(NOT_GRADE);
      expect(keptGrade(role, NOT_GRADE)).toBe(NOT_GRADE);
    });

  it("with no role chosen, a grade stays as it is", () => {
    expect(keptGrade(null, 4)).toBe(4);
    expect(keptGrade(null, NOT_GRADE)).toBe(NOT_GRADE);
  });

  it("with no role, the grades are every grade any role allows", () => {
    const roles = [{ gradeMin: 2, gradeMax: 4 }, { gradeMin: 1,
      gradeMax: 3 }];
    expect(gradeSpan(roles, null)).toEqual({ lo: 1, hi: 4 });
    expect(gradeSpan(roles, roles[0]!)).toEqual({ lo: 2, hi: 4 });
  });
});

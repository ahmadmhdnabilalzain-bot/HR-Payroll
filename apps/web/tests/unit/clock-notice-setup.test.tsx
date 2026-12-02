import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import {
  AttendanceNoticeWording,
  mayReadNoticeWording,
} from "../../src/clock/AttendanceNotice";
import { createT } from "../../src/i18n/t";
import { buildDemoData } from "../../src/demo/data/adapter";
import type { Role } from "../../src/demo/state";

/**
 * The counsel note now lives on the Setup page for attendance, for HR and
 * IT only. The stub replaces the two providers; the words are the real
 * English catalogue.
 */
const fake = vi.hoisted(() => ({ role: "hr" as string,
  data: null as unknown }));
vi.mock("../../src/demo/state", async (orig) => ({
  ...(await orig<typeof import("../../src/demo/state")>()),
  useDemo: () => ({ data: fake.data, state: { role: fake.role },
    dispatch: () => {} }),
}));
vi.mock("../../src/i18n/LocaleProvider", () => ({
  useLocale: () => ({ lang: "en", dir: "ltr", t: createT("en"),
    setLang: () => {} }),
}));

const en = createT("en");
const data = buildDemoData();
const ROLES: Role[] = ["hr", "it", "gm", "manager", "employee"];

function setupBlock(role: Role): string {
  fake.role = role;
  fake.data = data;
  return renderToStaticMarkup(<AttendanceNoticeWording />);
}

describe("who reads the drafting note", () => {
  it("is HR and IT only", () => {
    expect(ROLES.filter(mayReadNoticeWording)).toEqual(["hr", "it"]);
  });
});

describe("Setup page for attendance: the drafting note", () => {
  it("shows HR and IT the note, with the same wording as before", () => {
    const want = `${data.clock.noticeReview} Questions for counsel: ` +
      data.clock.questions.join(" ");
    for (const role of ["hr", "it"] as const) {
      const html = setupBlock(role);
      expect(html).toContain(en("swMisc.clockSetupNoticeTitle"));
      expect(html).toContain(want.replace(/'/g, "&#x27;"));
    }
  });

  it("is absent for the General manager, managers and employees", () => {
    for (const role of ["gm", "manager", "employee"] as const) {
      expect(setupBlock(role)).toBe("");
    }
  });

  it("keeps the note's three counsel questions verbatim", () => {
    expect(data.clock.questions).toEqual([
      "Is an attendance photo biometric or sensitive personal data?",
      "Does consent hold when the employer requires the photo?",
      "Which retention period fits the purpose?",
    ]);
    expect(data.clock.noticeReview).toBe(
      "Provisional wording. Not reviewed by counsel.");
  });

  it("makes no claim that the wording is reviewed, compliant or final",
    () => {
      const html = setupBlock("hr");
      expect(html).not.toMatch(/compliant|complian|certif|final|approved/i);
    });
});

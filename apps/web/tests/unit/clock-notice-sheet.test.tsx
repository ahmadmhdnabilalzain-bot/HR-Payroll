import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { createT } from "../../src/i18n/t";
import { NoticeSheet } from "../../src/clock/Sheets";
import { buildDemoData } from "../../src/demo/data/adapter";
import type { DemoState } from "../../src/demo/state";

/**
 * The employee's first-use notice, rendered as the page renders it. The
 * stub stands in for the two providers only; the words are the real ones.
 */
const fake = vi.hoisted(() => ({ state: {} as Partial<DemoState>,
  data: null as unknown }));
vi.mock("../../src/demo/state", async (orig) => ({
  ...(await orig<typeof import("../../src/demo/state")>()),
  useDemo: () => ({ data: fake.data, state: fake.state, dispatch: () => {} }),
}));
vi.mock("../../src/i18n/LocaleProvider", () => ({
  useLocale: () => ({ lang: "en", dir: "ltr", t: createT("en"),
    setLang: () => {} }),
}));

const en = createT("en");
const data = buildDemoData();
const days = data.clock.defaultRetentionDays;
const COUNSEL = [data.clock.noticeReview, ...data.clock.questions];

/** The markup with React's own escaping, so text matches what shows. */
const esc = (x: string): string => x.replace(/&/g, "&amp;")
  .replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;")
  .replace(/'/g, "&#x27;");

function sheet(mode: "off" | "photo" | "photo+location"): string {
  fake.state = { role: "employee", clockSetting: { mode, retentionDays: days,
    access: "hr" } } as Partial<DemoState>;
  fake.data = data;
  return renderToStaticMarkup(<NoticeSheet open employeeId="emp-1"
    onDone={() => {}} onClose={() => {}} />);
}

describe("employee notice sheet: no drafting note", () => {
  it("never shows the counsel note, in any capture mode", () => {
    for (const mode of ["off", "photo", "photo+location"] as const) {
      const html = sheet(mode);
      for (const piece of COUNSEL) expect(html).not.toContain(esc(piece));
      expect(html).not.toMatch(/Provisional|counsel|Not reviewed/i);
    }
  });
});

describe("employee notice sheet: short and plain", () => {
  it("leads with one sentence on what logging records", () => {
    const html = sheet("photo");
    expect(html).toContain(esc(en("swMisc.clockNoticeTitle")));
    expect(html).toContain(esc(en("swMisc.clockNoticeTime")));
    expect(html).not.toContain(esc(en("swMisc.clockNoticeTimePlace")));
  });

  it("says location is read once only when that setting is on", () => {
    expect(sheet("photo+location")).toContain(
      esc(en("swMisc.clockNoticeTimePlace")));
    expect(sheet("photo+location")).toContain(
      esc(en("swMisc.clockWithPhotoPlaceLine")));
    expect(sheet("photo+location")).toContain(
      esc(en("swMisc.clockWithoutPhotoPlaceLine")));
  });

  it("offers the photo as a choice, each with one line on what happens",
    () => {
      const html = sheet("photo");
      expect(html).toContain(esc(en("swMisc.clockWithPhoto")));
      expect(html).toContain(esc(en("swMisc.clockWithPhotoLine")));
      expect(html).toContain(esc(en("swMisc.clockWithoutPhoto")));
      expect(html).toContain(esc(en("swMisc.clockWithoutPhotoLine")));
      expect(html).toContain('aria-describedby="clk-yes"');
      expect(html).toContain('aria-describedby="clk-no"');
    });

  it("with the photo off, offers no photo choice, only agree", () => {
    const html = sheet("off");
    expect(html).toContain(esc(en("swMisc.clockAgree")));
    expect(html).not.toContain(esc(en("swMisc.clockWithPhoto")));
    expect(html).not.toContain(esc(en("swMisc.clockWithoutPhoto")));
  });
});

describe("employee notice sheet: the full text behind the disclosure", () => {
  it("is a real button, closed, controlling the text region", () => {
    const html = sheet("photo+location");
    expect(html).toContain(`aria-expanded="false"`);
    expect(html).toContain(`aria-controls="clk-how"`);
    expect(html).toContain(esc(en("swMisc.clockHowUsed")));
    expect(html).toMatch(/<button[^>]*aria-controls="clk-how"/);
    expect(html).toMatch(/<div id="clk-how"[^>]* hidden=""/);
  });

  it("holds every line of the existing text, unchanged", () => {
    const html = sheet("photo+location");
    for (const line of data.clock.notice(days, "photo+location")) {
      expect(html).toContain(esc(line));
    }
    expect(html).toContain(`Photos are deleted after ${days} days.`);
    expect(html).toContain("Your manager sees whether you are in");
  });

  it("uses the photo-off text when the photo is off", () => {
    const html = sheet("off");
    for (const line of data.clock.notice(days, "off")) {
      expect(html).toContain(esc(line));
    }
    expect(html).not.toContain("front camera takes");
  });
});

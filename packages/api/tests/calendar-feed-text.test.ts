import { describe, expect, it } from "vitest";
import { ROUTE_NOT_CONFIRMED } from "@payroll/engine";
import { feedEvents, toIcsFeed, type FeedInput } from "../src/calendar/feed";

const ME = "00000000-0000-4000-8000-0000000000e1";
const REPORT = "00000000-0000-4000-8000-0000000000e2";
const L = (id: string, employeeId: string, typeName: string,
  status: "approved" | "pending", start = "2026-03-02",
  end = "2026-03-04") => ({ id, employeeId, employeeName: "Rami K",
  typeName, start, end, status });

const input = (over: Partial<FeedInput>): FeedInput => ({ scope: "my",
  viewerEmployeeId: ME, leave: [], holidays: [], deadlines: [],
  wpsRoute: "required", ...over });
const ics = (i: FeedInput) => toIcsFeed("Payroll calendar", feedEvents(i),
  new Date("2026-03-01T08:00:00Z"));

describe("calendar feed text", () => {
  it("feed_my_scope", () => {
    const text = ics(input({ leave: [L("l1", ME, "Annual", "approved"),
      L("l2", ME, "Annual", "pending", "2026-04-01", "2026-04-01")],
    holidays: [{ id: "h1", date: "2026-03-30", name: "Eid", kind:
      "public" }] }));
    expect(text).toContain("DTSTART;VALUE=DATE:20260302");
    expect(text).toContain("DTEND;VALUE=DATE:20260305");
    expect(text).toContain("SUMMARY:Leave: Annual");
    expect(text).toContain("SUMMARY:Leave (pending): Annual");
    expect(text).toContain("SUMMARY:Public holiday: Eid");
  });
  it("feed_team_hides_type", () => {
    const text = ics(input({ scope: "team", leave: [
      L("l3", REPORT, "Sick", "approved"),
      L("l4", REPORT, "Sick", "pending", "2026-05-01", "2026-05-01")] }));
    expect(text).toContain("SUMMARY:Away: Rami K");
    expect(text).not.toContain("Sick");
    expect(text.match(/BEGIN:VEVENT/g)?.length).toBe(1);
  });
  it("feed_deadlines", () => {
    const text = ics(input({ scope: "company-deadlines", deadlines: [{
      id: "d1", kind: "wps-salary", dueDate: "2026-07-01",
      period: { year: 2026, month: 6 }, rule: { status: "verified" } }] }));
    expect(text).toContain("SUMMARY:WPS salary payment due (2026-06)");
    expect(text).toContain("DESCRIPTION:Rule status: verified. See the " +
      "app for the source.");
  });
  describe("feed_wps_by_route: the three states", () => {
    const deadlines: FeedInput["deadlines"] = [
      { id: "d1", kind: "wps-salary", dueDate: "2026-07-01",
        period: { year: 2026, month: 6 }, rule: { status: "verified" } },
      { id: "d2", kind: "gpssa-contribution", dueDate: "2026-07-15",
        period: { year: 2026, month: 6 }, rule: { status: "official" } },
      { id: "d3", kind: "emiratisation-checkpoint", dueDate: "2026-06-30",
        period: null, rule: { status: "official" } }];
    // Unfolded: a long line is folded at 75 octets (RFC 5545).
    const text = (wpsRoute: FeedInput["wpsRoute"]) => ics(input({
      scope: "company-deadlines", deadlines, wpsRoute }))
      .replace(/\r\n /g, "");
    const count = (t: string) => t.match(/BEGIN:VEVENT/g)?.length;

    it("required: all three, as before, with no framing", () => {
      const t = text("required");
      expect(count(t)).toBe(3);
      expect(t).toContain("SUMMARY:WPS salary payment due (2026-06)\r\n");
      expect(t).toContain("DESCRIPTION:Rule status: verified. See the " +
        "app for the source.");
      expect(t).not.toMatch(/not confirmed/);
    });

    it("unconfirmed: all three, the date entry framed", () => {
      const t = text("unconfirmed");
      // Over-hiding guard: nothing is lost against `required`.
      expect(count(t)).toBe(3);
      expect(t).toContain("DTSTART;VALUE=DATE:20260701");
      expect(t).toContain("UID:deadline-d1@payroll");
      expect(t).toContain("SUMMARY:WPS salary payment due (2026-06) - " +
        "not confirmed\r\n");
      const desc = t.split("\r\n").find((l) =>
        l.startsWith("DESCRIPTION:Rule status: verified"))!;
      expect(desc.replace(/\\([;,])/g, "$1")).toBe(
        `DESCRIPTION:Rule status: verified. ${ROUTE_NOT_CONFIRMED} ` +
        "See the app for the source.");
      // The other two entries are the ones `required` makes.
      for (const needle of ["SUMMARY:GPSSA contribution due (2026-06)\r\n",
        "SUMMARY:Emiratisation checkpoint\r\n"]) {
        expect(t).toContain(needle);
      }
      // Outside the fragment it never says the route applies or is lawful.
      const rest = t.replace(/\\([;,\\])/g, "$1")
        .replaceAll(ROUTE_NOT_CONFIRMED, "");
      expect(rest).not.toMatch(/lawful|is required|must |mandatory|applie/i);
    });

    it("excluded: the other two only, and no WPS word", () => {
      const t = text("excluded");
      expect(count(t)).toBe(2);
      expect(t).toContain("SUMMARY:GPSSA contribution due (2026-06)");
      expect(t).toContain("SUMMARY:Emiratisation checkpoint");
      expect(t).not.toMatch(/WPS|wps-salary|Wage Protection|MOHRE/);
      expect(t).not.toMatch(/not confirmed/);
      expect(t).not.toContain("d1@payroll");
    });
  });
  it("feed_format", () => {
    const text = ics(input({ leave: [L("l5", ME,
      `Long, odd; name ${"x".repeat(120)}`, "approved")] }));
    expect(text.startsWith("BEGIN:VCALENDAR\r\n")).toBe(true);
    expect(text.endsWith("END:VCALENDAR\r\n")).toBe(true);
    const lines = text.split("\r\n");
    expect(lines.at(-1)).toBe("");
    for (const l of lines) {
      expect(Buffer.byteLength(l)).toBeLessThanOrEqual(75);
      expect(l.includes("\n")).toBe(false);
    }
    expect(text).toContain("Long\\, odd\\; name");
  });
});

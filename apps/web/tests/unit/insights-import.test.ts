import { describe, expect, it } from "vitest";
import { PERSON_COLUMNS, LAYOUTS, MAX_CHARS, SAMPLE, parseSocial,
  parseWebsite, rejectionCsv } from "../../src/insights/csv";
import { parseCsv } from "../../src/lib/csv";

const WH = "date,source,page,visits,unique_visitors";
const web = (...lines: string[]): string =>
  [WH, ...lines].join("\r\n") + "\r\n";
const codes = (r: { problems: { code: string }[] }): string[] =>
  r.problems.map((p) => p.code);

describe("the new optional columns", () => {
  it("reads campaign and conversions for the website", () => {
    const t = `${WH},campaign,conversions\r\n` +
      "2026-11-02,search,/careers,10,8,spring,3\r\n";
    const r = parseWebsite(t);
    expect(r.problems).toEqual([]);
    expect(r.rows[0]).toMatchObject({ campaign: "spring", conversions: 3 });
    expect(LAYOUTS.website.optional).toContain("conversions");
    expect(LAYOUTS.social.optional).toContain("campaign");
  });

  it("refuses a bad conversions and an unsafe or long campaign", () => {
    const h = `${WH},campaign,conversions\r\n`;
    expect(codes(parseWebsite(h + "2026-11-02,search,/,10,8,x,1.5\r\n")))
      .toEqual(["INS_BAD_NUMBER"]);
    expect(codes(parseWebsite(h + "2026-11-02,search,/,10,8,=cmd,1\r\n")))
      .toEqual(["INS_UNSAFE_TEXT"]);
    expect(codes(parseWebsite(h + `2026-11-02,search,/,10,8,${"a"
      .repeat(61)},1\r\n`))).toEqual(["INS_TEXT_TOO_LONG"]);
    const s = "date,platform,posts,reach,engagements,campaign\r\n";
    expect(codes(parseSocial(s + "2026-11-02,x,1,10,2,@who\r\n")))
      .toEqual(["INS_UNSAFE_TEXT"]);
    expect(parseSocial(s + "2026-11-02,x,1,10,2,spring\r\n").rows[0]
      ?.campaign).toBe("spring");
  });

  it("keeps the samples valid with the new columns", () => {
    expect(parseWebsite(SAMPLE.website).problems).toEqual([]);
    expect(parseSocial(SAMPLE.social).problems).toEqual([]);
    expect(SAMPLE.website).toContain("campaign,conversions");
  });
});

describe("duplicates and size", () => {
  it("flags a repeated website line and a repeated social line", () => {
    const line = "2026-11-02,search,/careers,10,8";
    const r = parseWebsite(web(line, line));
    expect(r.problems).toEqual([{ row: 3, code: "INS_DUPLICATE_ROW" }]);
    const sl = "2026-11-02,x,1,10,2";
    const s = parseSocial("date,platform,posts,reach,engagements\r\n" +
      `${sl}\r\n${sl}\r\n`);
    expect(codes(s)).toEqual(["INS_DUPLICATE_ROW"]);
  });

  it("does not call a different device a duplicate", () => {
    const r = parseWebsite(`${WH},device\r\n` +
      "2026-11-02,search,/,10,8,mobile\r\n" +
      "2026-11-02,search,/,10,8,desktop\r\n");
    expect(r.problems).toEqual([]);
  });

  it("refuses a file over 1,000,000 characters before parsing", () => {
    const r = parseWebsite("x".repeat(MAX_CHARS + 1));
    expect(r.problems).toEqual([{ row: 1, code: "INS_FILE_TOO_BIG" }]);
    expect(r.refusedFile).toBe(true);
  });
});

describe("strict and skip modes", () => {
  const mixed = web("2026-11-02,search,/a,10,8",
    "2026-11-03,nowhere,/b,10,8", "2026-11-04,direct,/c,10,8",
    "2026-11-04,direct,/c,10,8");
  it("strict is the default: problems listed, counts given", () => {
    const r = parseWebsite(mixed);
    expect(codes(r)).toEqual(["INS_BAD_SOURCE", "INS_DUPLICATE_ROW"]);
    expect([r.accepted, r.rejected, r.total]).toEqual([2, 2, 4]);
  });
  it("skip keeps the good rows and lists the rejected as problems", () => {
    const r = parseWebsite(mixed, { skipRejected: true });
    expect(r.rows.map((x) => x.page)).toEqual(["/a", "/c"]);
    expect([r.accepted, r.rejected]).toEqual([2, 2]);
    expect(r.problems.map((p) => p.row)).toEqual([3, 5]);
    expect(r.refusedFile).toBe(false);
  });
  it("a person column refuses the whole file, also when skipping", () => {
    const t = "date,source,page,visits,unique_visitors,email\r\n" +
      "2026-11-02,search,/a,10,8,a@b.c\r\n";
    const r = parseWebsite(t, { skipRejected: true });
    expect(r.rows).toEqual([]);
    expect(codes(r)).toEqual(["INS_PERSON_COLUMN"]);
    expect(PERSON_COLUMNS).toContain("email");
  });
  it("a personal account line refuses the whole file, also when " +
    "skipping", () => {
    const t = `${WH},account_type\r\n` +
      "2026-11-02,search,/a,10,8,company\r\n" +
      "2026-11-03,search,/a,10,8,personal profile\r\n";
    const r = parseWebsite(t, { skipRejected: true });
    expect(r.rows).toEqual([]);
    expect(r.accountType).toBe("personal");
    expect(r.refusedFile).toBe(true);
    expect(codes(r)).toContain("INS_PERSONAL_ACCOUNT");
  });
  it("a missing column and no data lines refuse the file", () => {
    expect(parseWebsite("date,source\r\n", { skipRejected: true }).rows)
      .toEqual([]);
    const e = parseWebsite(`${WH}\r\n`, { skipRejected: true });
    expect(e.refusedFile).toBe(true);
  });
});

describe("the rejection report", () => {
  const src = web("2026-11-02,search,=HYPERLINK(1),10,8",
    "2026-11-03,nowhere,/b,10,8");
  const r = parseWebsite(src);
  const rows = parseCsv(rejectionCsv(r.problems, src));
  it("has the columns row, column, code, reason, line with CRLF", () => {
    const text = rejectionCsv(r.problems, src);
    expect(text.charCodeAt(0)).toBe(0xfeff);
    expect(text).toContain("\r\n");
    expect(text.replace(/\r\n/g, "")).not.toMatch(/[\r\n]/);
    expect(rows[0]).toEqual(["row", "column", "code", "reason", "line"]);
    expect(rows.length).toBe(1 + r.problems.length);
    const bad = rows.find((x) => x[2] === "INS_BAD_SOURCE")!;
    expect(bad[0]).toBe("3");
    expect(bad[1]).toBe("source");
    expect(bad[3]).toBe("The source is not one we know");
  });
  it("cuts the line to 120 characters", () => {
    const long = web(`2026-11-02,search,/${"a".repeat(300)},10,8`);
    const p = parseWebsite(long).problems;
    const out = parseCsv(rejectionCsv(p, long));
    expect(out[1]![4]!.length).toBe(120);
  });
  it("prefixes cells that a spreadsheet could run", () => {
    const line = rows.find((x) => x[2] === "INS_UNSAFE_TEXT")!;
    expect(line[4]!.startsWith("2026")).toBe(true);
    const t = `${WH}\r\n=2+2,search,/a,10,8\r\n`;
    const out = parseCsv(rejectionCsv(parseWebsite(t).problems, t));
    expect(out[1]![4]!.startsWith("'=")).toBe(true);
    const tab = rejectionCsv([{ row: 2, code: "INS_BAD_DATE",
      column: "\t=x" }], t);
    expect(parseCsv(tab)[1]![1]!.startsWith("'")).toBe(true);
    for (const row of out.slice(1)) {
      for (const cell of row) expect(cell).not.toMatch(/^[=+\-@\t]/);
    }
  });
  it("writes no line text for a file that was too big", () => {
    const big = "x".repeat(MAX_CHARS + 1);
    const out = parseCsv(rejectionCsv(parseWebsite(big).problems, big));
    expect(out[1]).toEqual(["1", "", "INS_FILE_TOO_BIG",
      "The file is over 1,000,000 characters", ""]);
  });
});

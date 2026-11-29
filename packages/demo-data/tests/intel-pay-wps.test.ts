import { ibanChecksumOk, validateSif, defaultLayout } from "@payroll/wps";
import { describe, expect, it } from "vitest";
import {
  applyFix,
  applyProposal,
  bankProfiles,
  buildDemoCompany,
  checkFile,
  noteFindings,
  proposalsFor,
  sampleFaultyFile,
  SIF_CREATED,
} from "../src/index";

const c = buildDemoCompany();
const profiles = bankProfiles();
const faulty = sampleFaultyFile(c);

describe("file check before the bank", () => {
  it("the real file's findings are the validator's, once each", () => {
    const r = checkFile(c.sif.text, profiles);
    expect(r.findings).toEqual(validateSif(c.sif.text, defaultLayout,
      SIF_CREATED.date));
  });

  it("the faulty sample has an iban, a routing and an amount proposal",
    () => {
      const r = checkFile(faulty, profiles);
      const kinds = new Set(r.proposals.map((p) => p.kind));
      expect(kinds.has("iban")).toBe(true);
      expect(kinds.has("routing")).toBe(true);
      expect(kinds.has("amount")).toBe(true);
    });

  it("every proposal passes the validator once applied", () => {
    let text = faulty;
    const r = checkFile(faulty, profiles);
    for (const p of r.proposals.filter((x) => x.kind !== "none")) {
      const v = p.choices[0]!.value;
      if (p.kind === "iban") expect(ibanChecksumOk(v)).toBe(true);
      text = applyProposal(text, p, v);
    }
    const after = checkFile(text, profiles);
    const codes = after.findings.map((f) => f.code);
    expect(codes).not.toContain("AMOUNT_FORMAT");
    expect(codes).not.toContain("IBAN_CHECKSUM");
    expect(codes).not.toContain("ROUTING_IBAN_BANK_MISMATCH");
    // The table is partial, so the demo's own code stays unknown.
    expect(codes).toEqual(["ROUTING_UNKNOWN"]);
  });

  it("applying a fix edits a copy, never the pay run", () => {
    const before = c.sif.text;
    applyFix(before, 2, 8, "1");
    expect(c.sif.text).toBe(before);
    expect(c.payRun.totals.net).toBe(93373094n);
  });

  it("a note with a check runs; a note without one does not", () => {
    const edr = c.sif.text.split(/\r?\n/)[0]!;
    expect(edr).toBeTruthy();
    const withCheck = bankProfiles().map((p) => ({ ...p, notes: [{
      id: "n", text: "Routing must be X", source: "Entered by hand",
      enteredBy: "emp-029", enteredOn: "2026-10-27",
      check: { type: "routing-code" as const, value: "000000000" } }] }));
    const lines = c.sif.text.split(/\r?\n/).find((l) => l.startsWith("EDR"))!;
    const routing = lines.split(",")[2]!;
    const prof = withCheck.map((p) => ({ ...p, routingCode: routing }));
    expect(noteFindings(c.sif.text, prof).length).toBeGreaterThan(0);
    expect(noteFindings(c.sif.text, profiles)).toEqual([]);
  });

  it("proposals never carry the validator's raw words", () => {
    for (const p of proposalsFor(faulty, checkFile(faulty, profiles)
      .findings)) {
      expect(p.plain).not.toMatch(/EDR|SCR|SIF|EVP/);
    }
  });

  it("the sample note says it is not a bank document", () => {
    expect(profiles[0]!.notes[0]!.source).toMatch(/not a bank document/);
    expect(profiles.slice(1).every((p) => p.notes.length === 0)).toBe(true);
  });
});

import {
  applyProposal,
  bankProfiles,
  checkFile,
  sampleFaultyFile,
  type BankProfile,
  type DemoCompany,
  type FileCheck,
} from "@payroll/demo-data";
import type { IpEvent } from "../../../demo/intel-pay-state";
import type { IpSettings } from "../settings";

/**
 * The file check as a screen reads it: the base text (the real file, or
 * the sample with faults), the fixes people applied to the COPY in
 * order, the bank notes people entered, and the check of the result.
 * The pay run and its file are never written.
 */
export interface WpsView {
  sample: boolean;
  base: string;
  text: string;
  before: FileCheck;
  after: FileCheck;
  profiles: BankProfile[];
  applied: number;
}

export function buildWps(c: DemoCompany, log: readonly IpEvent[],
  pasted: string | null): WpsView {
  const profiles = bankProfiles().map((p) => ({ ...p, notes: [...p.notes,
    ...log.flatMap((e) => e.kind === "wps-note" && e.profileId === p.id
      ? [{ id: `note-${String(e.seq)}`, text: e.text, source: e.source,
        enteredBy: e.by, enteredOn: e.on, check: e.check }] : [])] }));
  const sampleOn = [...log].reverse().find((e) => e.kind === "wps-sample");
  const sample = sampleOn?.kind === "wps-sample" && sampleOn.active;
  const base = pasted ?? (sample ? sampleFaultyFile(c) : c.sif.text);
  const before = checkFile(base, profiles);
  let text = base;
  let applied = 0;
  for (const e of log) {
    if (e.kind !== "wps-fix") continue;
    const p = checkFile(text, profiles).proposals
      .find((x) => x.id === e.fixId);
    if (p === undefined) continue;
    text = applyProposal(text, p, e.choice);
    applied += 1;
  }
  return { sample, base, text, before, after: checkFile(text, profiles),
    profiles, applied };
}

/** Wording: the WPS words are used only where the setting says it applies. */
export function wording(applies: IpSettings["wpsApplies"]) {
  const wps = applies !== "no";
  return { wps,
    title: wps ? "Salary file check (WPS)" : "Bank file check",
    file: wps ? "salary file" : "bank file",
    slug: wps ? "salary-file-check" : "bank-file-check" };
}

export const maskIban = (v: string): string => /^AE\d{21}$/.test(v)
  ? `AE** **** **** **** ***${v.slice(-4)}` : v;

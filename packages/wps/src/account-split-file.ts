import { EngineError, fils, type Fils } from "@payroll/engine";
import { checkTime, sifFileName } from "./filename";
import { formatMonth } from "./format";
import { defaultLayout, type SifLayout } from "./layout";
import { generateSif, type SifBatch, type SifEmployee,
  type SifResult } from "./generate";
import {
  edrLine,
  evpLine,
  scrLine,
  type EdrInput,
} from "./records";

/**
 * Pay to several accounts (ROW 3) in the salary file: one EDR line per
 * account for a person whose net is split. Each line carries its share
 * as fixed pay and no EVP, so the file total (fixed plus variable over
 * every line) is the same as the unsplit file. With no splits given,
 * the result is generateSif's output, byte for byte.
 *
 * Known conflict: the validator (validate.ts, DUPLICATE_EMPLOYEE) reads
 * a second EDR for one person as an error, so a file with splits does
 * not pass validateSif until the bank's format allows it. Not changed
 * here.
 */

export interface SplitAccountLine {
  readonly routingCode: string;
  readonly account: string;
  readonly amount: Fils;
}

/** Keyed by person id, the lines that person's net is split into. */
export type AccountSplits = Readonly<Record<string, readonly
  SplitAccountLine[]>>;

const strip = (id: string): string => id.replace(/^0+/, "");

function splitFor(splits: AccountSplits, personId: string)
  : readonly SplitAccountLine[] | undefined {
  const key = Object.keys(splits).find((k) => strip(k) === strip(personId));
  return key === undefined ? undefined : splits[key];
}

export function generateSifWithAccountSplits(batch: SifBatch,
  splits: AccountSplits = {},
  layout: SifLayout = defaultLayout): SifResult {
  if (Object.keys(splits).length === 0) return generateSif(batch, layout);
  if (batch.employees.length === 0) {
    throw new EngineError("EMPTY_BATCH", "Batch has no employees", {});
  }
  checkTime(batch.createdTime);
  const seen = new Set<string>();
  const lines: string[] = [];
  let edrCount = 0;
  let sum = 0n;
  let matched = 0;
  for (const emp of batch.employees) {
    const key = strip(emp.edr.personId);
    if (seen.has(key)) {
      throw new EngineError("DUPLICATE_EMPLOYEE", "Two EDRs for one person",
        { value: emp.edr.personId });
    }
    seen.add(key);
    // Each employee alone goes through generateSif's own checks.
    generateSif({ ...batch, employees: [emp] }, layout);
    const shares = splitFor(splits, emp.edr.personId);
    if (shares !== undefined) matched += 1;
    const edrs = shares === undefined ? [emp] : toLines(emp, shares);
    for (const e of edrs) {
      lines.push(edrLine(e.edr, layout));
      if (e.evp !== undefined) {
        lines.push(evpLine(e.evp, layout));
      }
      edrCount += 1;
      sum += e.edr.fixed + e.edr.variable;
    }
  }
  if (matched !== Object.keys(splits).length) {
    throw new EngineError("SPLIT_UNKNOWN_PERSON",
      "A split names a person who is not in this batch", {});
  }
  const total = fils(sum);
  const ref = batch.reference === undefined ? {}
    : { reference: batch.reference };
  lines.push(scrLine({
    employerId: batch.employerId,
    bankRoutingCode: batch.bankRoutingCode,
    createdDate: batch.createdDate,
    createdTime: batch.createdTime.slice(0, 4),
    month: formatMonth(batch.month.year, batch.month.month),
    edrCount,
    total,
    ...ref,
  }, layout));
  const fileName = sifFileName(batch.employerId, batch.createdDate,
    batch.createdTime, layout);
  const text = lines.join(layout.lineEnding) + layout.lineEnding;
  return { fileName, text, lines, total };
}

/** One SIF employee per account: the share as fixed pay, no EVP. */
function toLines(emp: SifEmployee, shares: readonly SplitAccountLine[])
  : SifEmployee[] {
  const { edr } = emp;
  const net = edr.fixed + edr.variable;
  const sum = shares.reduce((s, x) => s + x.amount, 0n);
  if (sum !== net || shares.some((x) => x.amount <= 0n)) {
    throw new EngineError("SPLIT_SUM_MISMATCH",
      "The account lines must add up to the net pay, each above nothing",
      { value: String(sum), net: String(net) });
  }
  return shares.map((x): SifEmployee => {
    const part: EdrInput = { ...edr, routingCode: x.routingCode,
      account: x.account, fixed: x.amount, variable: fils(0n) };
    return { edr: part };
  });
}

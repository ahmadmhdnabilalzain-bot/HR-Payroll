import { deepFreeze } from "../freeze";
import { GCC_SOURCES } from "../sources-gcc";
import type { ParamValue, RuleParam, RulePack, RuleStatus } from "./types";

function param(
  value: ParamValue,
  status: Exclude<RuleStatus, "unsourced">,
  sourceId: string,
): RuleParam {
  const source = GCC_SOURCES[sourceId];
  if (source === undefined) throw new Error(`no GCC source ${sourceId}`);
  return { value, status, source };
}

const o = "official";
const sec = "secondary";

/** One printed row of a home scheme, private sector (tier 2 page). */
function row(
  prefix: string,
  src: string,
  from: string,
  employerBps: number,
  employeeBps: number,
  basis: string,
): Record<string, RuleParam> {
  return {
    [`${prefix}.from`]: param(from, o, src),
    [`${prefix}.employerBps`]: param(employerBps, o, src),
    [`${prefix}.employeeBps`]: param(employeeBps, o, src),
    [`${prefix}.basis`]: param(basis, o, src),
  };
}

/** Rows of each country, oldest first, as the lookup reads them. */
export const GCC_ROWS: Readonly<Record<string, readonly string[]>> = {
  BH: ["BH2026", "BH2027", "BH2028"],
  OM: ["OM"],
  SA: ["SA"],
  KW: ["KW"],
  QA: ["QA"],
};

/**
 * Home-scheme values for GCC nationals employed by a private-sector
 * UAE employer, as the GPSSA GCC page prints them (retrieved
 * 30 Nov 2026), "as we read it". The employer's share may not exceed
 * the UAE national's employer share; the employee bears the rest.
 */
export const GCC_PARAMS: Record<string, RuleParam> = {
  ...row("BH2026", "GCC_PAGE_BH", "2026-01-01", 1500, 700,
    "basic+fixed-allowance"),
  ...row("BH2027", "GCC_PAGE_BH", "2027-01-01", 1600, 700,
    "basic+fixed-allowance"),
  ...row("BH2028", "GCC_PAGE_BH", "2028-01-01", 1700, 700,
    "basic+fixed-allowance"),
  ...row("OM", "GCC_PAGE_OM", "2024-01-01", 1100, 750, "total-wage"),
  // "Basic salary + Housing allowance + commission or percentage of
  // profits or sales (if any)", from January 2007.
  ...row("SA", "GCC_PAGE_SA", "2007-01-01", 900, 900,
    "basic+housing+commission"),
  // From 1-1-2015 (page); the employee also pays 2.5% more on the
  // part up to KD 1,500. Salary capped KD 2,750, floored KD 230.
  ...row("KW", "GCC_PAGE_KW", "2015-01-01", 1100, 750,
    "all-allowances-capped-kd"),
  "KW.employeeExtraBps": param(250, o, "GCC_PAGE_KW"),
  "KW.ceilingKd": param(2750, o, "GCC_PAGE_KW"),
  "KW.floorKd": param(230, o, "GCC_PAGE_KW"),
  // Printed "3/1/2023": 3 January or 1 March is ambiguous, so the
  // start day is not held. Salary up to QR 6,000.
  "QA.from": { value: null, status: "unsourced", source: null },
  "QA.employerBps": param(1400, o, "GCC_PAGE_QA"),
  "QA.employeeBps": param(700, o, "GCC_PAGE_QA"),
  "QA.basis": param("basic+social+housing-capped-qr", o, "GCC_PAGE_QA"),
  "QA.ceilingQr": param(6000, o, "GCC_PAGE_QA"),
  // Cabinet Resolution 64/2024 Art 2: the lesser of 15% and the home
  // share; the employee bears the difference.
  employerShareCapBps: param(1500, o, "GCC_C64_ART2"),
  dueDay: param(15, sec, "GCC_DUE_DAY"),
  // 0.1% a day from 1 Jul 2025 was not found on the pages re-read
  // on 30 Nov 2026: held as unsourced, never used as a number.
  latePenaltyBpsPerDay: { value: null, status: "unsourced",
    source: GCC_SOURCES["GCC_LATE"] ?? null },
  roundingMode: param("HALF_UP", "convention", "GCC_CONVENTION"),
};

export const GCC_PACKS: readonly RulePack[] = deepFreeze([{
  id: "gcc-home-schemes",
  version: "2026-11-30",
  effectiveFrom: "2007-01-01",
  effectiveTo: null,
  params: GCC_PARAMS,
}]);

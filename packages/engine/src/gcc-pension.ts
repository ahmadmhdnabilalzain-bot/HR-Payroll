import { formatIsoDate } from "./dates";
import { fils, mulDiv, type Fils, type RoundingMode } from "./money";
import { GCC_PACKS, GCC_ROWS } from "./rules/gcc-pack";
import { requireParam, selectPack } from "./rules/select";
import type { RulePack } from "./rules/types";
import { TraceBuilder, traceRule } from "./trace";
import type { Traced, TraceRule } from "./trace-types";

/**
 * Pension contribution for a GCC national, through the home scheme,
 * "as we read it" from the GPSSA GCC page and Cabinet Resolution 64
 * of 2024 Article 2. Pure and exact, in fils. Computed only where
 * the rate row is confirmed, the base can be formed from the figures
 * given, and no ceiling or floor in another currency applies.
 */
export interface GccInput {
  year: number;
  month: number;
  /** ISO alpha-2 of the home country, or null if not recorded. */
  country: string | null;
  monthlyBasic: Fils;
  /** Basic plus allowances, AED fils. */
  monthlyWage: Fils;
  /** Fixed allowance, if the record splits it out (Bahrain). */
  fixedAllowance?: Fils | null;
}

export interface GccResult {
  status: "computed" | "not-computed";
  country: string | null;
  homeEmployerBps: number | null;
  employerBps: number | null;
  employeeBps: number | null;
  employeeExtraBps: number | null;
  salary: Fils;
  employer: Fils;
  employee: Fils;
  reason: string | null;
  dueBy: string;
}

const num = (p: { value: unknown }): number => Number(p.value);

export function computeGccContribution(input: GccInput, pack?: RulePack):
  Traced<GccResult> {
  const first = formatIsoDate({ y: input.year, m: input.month, d: 1 });
  const p = pack ?? selectPack(GCC_PACKS, first);
  const t = new TraceBuilder();
  const dueDay = num(requireParam(p, "dueDay"));
  const dueBy = formatIsoDate({
    y: input.month === 12 ? input.year + 1 : input.year,
    m: input.month === 12 ? 1 : input.month + 1, d: dueDay });
  const cc = input.country === null ? null : input.country.toUpperCase();
  const stop = (reason: string, home: number | null = null):
    Traced<GccResult> => {
    t.add({ id: "gcc.not-computed", label: "GCC pension: not computed",
      formula: "not computed", inputs: { country: cc ?? "none", reason },
      result: "not computed", rules: [] });
    return { value: { status: "not-computed", country: cc,
      homeEmployerBps: home, employerBps: null, employeeBps: null,
      employeeExtraBps: null, salary: fils(0n), employer: fils(0n),
      employee: fils(0n), reason: `${reason}. Not computed.`, dueBy },
    trace: t.lines() };
  };
  if (cc === null) return stop("home country not recorded");
  const prefixes = GCC_ROWS[cc];
  if (prefixes === undefined) {
    return stop(`no confirmed home-scheme row for ${cc}`);
  }
  // Ceilings and floors are held in KD and QR; no official AED
  // conversion exists, so these two never compute.
  if (cc === "KW") return stop("Kuwait salary is capped at KD 2,750 " +
    "and floored at KD 230, and no official AED conversion is held");
  if (cc === "QA") return stop("Qatar salary is capped at QR 6,000 " +
    "and no official AED conversion is held");
  const live = prefixes.filter((k) => {
    const from = requireParam(p, `${k}.from`).value;
    return String(from) <= first;
  });
  const key = live[live.length - 1];
  if (key === undefined) {
    return stop(`${cc} row starts after ${first}`);
  }
  const homeBps = num(requireParam(p, `${key}.employerBps`));
  const basis = String(requireParam(p, `${key}.basis`).value);
  let salary: Fils;
  if (basis === "total-wage") {
    salary = input.monthlyWage;
  } else if (basis === "basic+fixed-allowance") {
    if (input.fixedAllowance === undefined ||
      input.fixedAllowance === null) {
      return stop("the base is basic plus fixed allowance and the " +
        "fixed allowance is not recorded", homeBps);
    }
    salary = fils(input.monthlyBasic + input.fixedAllowance);
  } else {
    return stop("the base is basic plus housing allowance plus any " +
      "commission or profit share, which the record does not split",
      homeBps);
  }
  const mode = String(requireParam(p, "roundingMode").value) as
    RoundingMode;
  const capBps = num(requireParam(p, "employerShareCapBps"));
  const eeHome = num(requireParam(p, `${key}.employeeBps`));
  const employerBps = Math.min(homeBps, capBps);
  const extra = Math.max(0, homeBps - capBps);
  const employer = mulDiv(salary, BigInt(employerBps), 10000n, mode);
  const employee = mulDiv(salary, BigInt(eeHome + extra), 10000n, mode);
  const rules: TraceRule[] = [`${key}.employerBps`, `${key}.employeeBps`,
    `${key}.basis`, `${key}.from`, "employerShareCapBps", "dueDay"]
    .map((k) => traceRule(requireParam(p, k)));
  t.add({ id: "gcc.base", label: "GCC contribution salary",
    formula: basis, inputs: { basic: String(input.monthlyBasic),
      wage: String(input.monthlyWage), country: cc }, result:
    String(salary), rules });
  t.add({ id: "gcc.shares", label: "Employer share capped, employee " +
    "bears the difference", formula: "employer = min(home, cap); " +
    "employee = home employee + (home employer - employer)",
  inputs: { homeEmployerBps: String(homeBps), capBps: String(capBps),
    employeeExtraBps: String(extra), dueBy }, result:
    `${employerBps} / ${eeHome + extra}`, rules });
  t.add({ id: "employer.gcc", label: "GCC contributions", formula:
    "salary x bps / 10000, half up", inputs: { salary: String(salary),
      employerBps: String(employerBps),
      employeeBps: String(eeHome + extra) }, result:
    `${employer} / ${employee}`, rules });
  return { value: { status: "computed", country: cc,
    homeEmployerBps: homeBps, employerBps, employeeBps: eeHome,
    employeeExtraBps: extra, salary, employer, employee, reason: null,
    dueBy }, trace: t.lines() };
}

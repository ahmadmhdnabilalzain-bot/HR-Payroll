/**
 * Builds src/data/sample.json from the repo's own engine and WPS package.
 *
 * Run from the repository root (it needs the workspace's dependencies):
 *   npx tsx site/scripts/generate-sample.ts
 *
 * The website never invents figures: the payslip, its trace, the
 * explanations (English and Arabic), the SIF lines and the validator
 * findings below are all produced here by the product code and committed
 * as data. The person, the employer id and the account are fictional.
 */
import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import {
  calculatePayslip,
  DEFAULT_PAYROLL_PACKS,
  explainTrace,
  fils,
} from "../../packages/engine/src/index";
import {
  generateSif,
  payslipToSifEmployee,
  renderReport,
  validateSif,
} from "../../packages/wps/src/index";

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, "..", "..");
const CASE = "packages/engine/cases/payroll/overtime-day-night.json";

type Json = Record<string, unknown>;
const caseFile = JSON.parse(readFileSync(join(root, CASE), "utf8")) as {
  input: Json & {
    employee: Json & {
      basicMonthly: string;
      allowances: { monthly: string }[];
    };
  };
};
const f = (s: string) => fils(BigInt(s));
const raw = caseFile.input;
const input = {
  ...raw,
  employee: {
    ...raw.employee,
    basicMonthly: f(raw.employee.basicMonthly),
    allowances: raw.employee.allowances.map((a) => ({
      ...a,
      monthly: f(a.monthly),
    })),
  },
};

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const result = calculatePayslip(input as any, DEFAULT_PAYROLL_PACKS);
const slip = result.value;
const en = explainTrace(result.trace, "en").split("\n");
const ar = explainTrace(result.trace, "ar").split("\n");
if (en.length !== result.trace.length || ar.length !== en.length) {
  throw new Error("explanation lines do not match the trace");
}

interface PackParam {
  status: string;
  source?: { url: string; note: string };
}
const params = new Map<string, PackParam>();
for (const packs of Object.values(DEFAULT_PAYROLL_PACKS)) {
  for (const pack of packs as { params: Record<string, PackParam> }[]) {
    for (const [k, v] of Object.entries(pack.params)) params.set(k, v);
  }
}

/** Strip the bidi isolates the engine wraps around amounts. */
const plain = (s: string) => s.replace(/[⁦-⁩]/g, "");

const trace = result.trace.map((t, i) => ({
  id: t.id,
  label: t.label,
  formula: t.formula,
  inputs: t.inputs,
  result: String(t.result),
  explain: { en: plain(en[i] ?? ""), ar: plain(ar[i] ?? "") },
  rules: t.rules.map((r) => {
    const p = params.get(r.key);
    return {
      key: r.key,
      value: String(r.value),
      status: r.status,
      pack: `${r.packId}@${r.packVersion}`,
      source: p?.source?.note ?? "",
      url: p?.source?.url ?? "",
    };
  }),
}));

// Fictional bank details. The IBAN check digits are computed so the
// account passes the validator's mod 97 test; the account does not exist.
function ibanFor(bank: string, account: string): string {
  const bban = bank + account;
  const digits = (bban + "AE00").replace(/[A-Z]/g, (c) =>
    String(c.charCodeAt(0) - 55),
  );
  const check = 98n - (BigInt(digits) % 97n);
  return `AE${String(check).padStart(2, "0")}${bban}`;
}
const routingCode = "802420101";
const bank = {
  personId: "10000000000042",
  routingCode,
  account: ibanFor("024", "0000000000000042"),
};

const batch = (account: string) => ({
  employerId: "1234567",
  bankRoutingCode: routingCode,
  createdDate: "2026-06-28",
  createdTime: "093000",
  month: { year: slip.year, month: slip.month },
  reference: "Sample Trading",
  employees: [payslipToSifEmployee(slip, { ...bank, account })],
});

function sif(account: string) {
  const out = generateSif(batch(account));
  const findings = validateSif(out.text, undefined, "2026-06-28");
  return {
    fileName: out.fileName,
    lines: out.lines,
    total: String(out.total),
    findings: findings.map((x) => ({
      severity: x.severity,
      code: x.code,
      message: x.message,
      line: x.line,
      field: x.field,
      value: x.value,
    })),
    report: renderReport(findings, out.fileName).trimEnd().split("\n"),
  };
}

// One mistyped digit in the account: what the validator says about it.
const typo = bank.account.slice(0, -1) + "3";

// The end-of-service demo, exactly as the engine's own command prints it
// (`pnpm demo` at the repository root), in English and Arabic.
const SETTLEMENT = "packages/engine/samples/settlement.json";
function settlementLines(lang: "en" | "ar"): string[] {
  const out = execFileSync(
    "npx",
    ["tsx", "packages/engine/src/main.ts", SETTLEMENT, "--lang", lang],
    { cwd: root, encoding: "utf8" },
  );
  return plain(out)
    .split("\n")
    .map((l) => l.trim())
    .filter((l) => l !== "");
}
const settlement = {
  sourceSample: SETTLEMENT,
  input: JSON.parse(readFileSync(join(root, SETTLEMENT), "utf8")) as Json,
  en: settlementLines("en"),
  ar: settlementLines("ar"),
};

const data = {
  note:
    "Generated by site/scripts/generate-sample.ts from packages/engine " +
    "and packages/wps. Do not edit by hand.",
  sourceCase: CASE,
  payslip: {
    year: slip.year,
    month: slip.month,
    payStart: slip.payStart,
    payEnd: slip.payEnd,
    daysInPeriod: slip.daysInPeriod,
    earnings: slip.earnings.map((e) => ({
      traceId: e.traceId,
      kind: e.kind,
      amount: String(e.amount),
    })),
    gross: String(slip.gross),
    totalDeductions: String(slip.totalDeductions),
    net: String(slip.net),
    notComputed: slip.notComputed,
    notApplicable: slip.notApplicable,
  },
  trace,
  sif: { clean: sif(bank.account), typo: sif(typo) },
  settlement,
};

const outFile = join(here, "..", "src", "data", "sample.json");
writeFileSync(outFile, JSON.stringify(data, null, 2) + "\n");
console.log(`wrote ${outFile}`);

/**
 * Arabic parity audit (LEDGER 24u).
 *
 *   pnpm i18n:ar-parity                 print the counts
 *   pnpm i18n:ar-parity --report        write docs/arabic/parity-report.md
 *   pnpm i18n:ar-parity --update        rewrite the committed baseline
 *
 * The baseline is the list of gaps that exist today. The vitest
 * (tests/unit/arabic-parity.test.ts) fails on a gap that is not in it
 * and on a baseline line that no longer matches a gap, so the list can
 * only shrink on purpose. This script does not change any catalogue.
 */
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync }
  from "node:fs";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { auditCatalogs, findingId, FORBIDDEN_AR, foldArabic, matchesOf,
  type AuditResult, type Finding } from "@payroll/glossary";
import { auditInput } from "./arabic-audit-input";

const WEB = join(dirname(fileURLToPath(import.meta.url)), "..");
export const BASELINE = join(WEB, "tests", "unit", "fixtures",
  "arabic-parity.baseline.json");
const REPORT = join(WEB, "..", "..", "docs", "arabic", "parity-report.md");

/** One id per line, so merges touch only their own lines. */
export function formatBaseline(open: readonly Finding[]): string {
  const lines = open.map((f) => `  ${JSON.stringify(findingId(f))}`);
  return `[\n${lines.join(",\n")}\n]\n`;
}

function wrapLines(text: string, width: number, first: string,
  rest: string): string[] {
  const lines: string[] = [];
  let line = first;
  let empty = true;
  for (const w of text.split(/\s+/)) {
    if (!empty && line.length + 1 + w.length > width) {
      lines.push(line);
      line = rest;
      empty = true;
    }
    line += empty ? w : ` ${w}`;
    empty = false;
  }
  lines.push(line);
  return lines;
}

const clip = (s: string, n: number): string =>
  s.length <= n ? s : `${s.slice(0, n - 1)}...`;

const KIND_NOTE: Record<string, string> = {
  "missing-key": "English key with no Arabic",
  "extra-key": "Arabic key with no English",
  "shape": "string against plural forms, or plural forms missing",
  "empty": "empty Arabic text",
  "placeholder": "{placeholders} differ between English and Arabic",
  "english-only": "Arabic message that is still English",
  "english-mixed": "Latin words inside Arabic text, not on the list",
  "ar-approved": "Arabic approval wording (sign off, book, decline)",
  "ar-compliant": "Arabic compliance wording",
  "ar-lawful": "Arabic lawfulness wording",
  "ar-law-requires": "Arabic 'the law requires' wording",
  "ar-certified": "Arabic 'certified' wording",
  "ar-guaranteed": "Arabic 'guaranteed' wording",
  "ar-wps": "WPS wording outside the WPS-only messages",
  "en-approved": "English list on the English catalogue (mirror check)",
  "en-compliant": "English list on the English catalogue (mirror check)",
  "en-lawful": "English list on the English catalogue (mirror check)",
  "en-law-requires": "English list on the English catalogue (mirror)",
  "en-certified": "English list on the English catalogue (mirror check)",
  "en-guaranteed": "English list on the English catalogue (mirror check)",
  "en-wps": "English WPS wording outside the WPS-only messages",
};

export interface OutsideFile {
  readonly path: string;
  /** Forbidden Arabic wording found in the file, group and words. */
  readonly hits: readonly string[];
}

const SKIP = new Set(["node_modules", "dist", "dist-offline"]);

function sourceFiles(dir: string): string[] {
  const out: string[] = [];
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    const p = join(dir, e.name);
    if (e.isDirectory()) {
      if (!SKIP.has(e.name)) out.push(...sourceFiles(p));
    } else if (/\.tsx?$/.test(e.name)) out.push(p);
  }
  return out;
}

/**
 * Arabic written outside the Arabic catalogue (navigation labels, demo
 * data, seeds, letter templates, the engine's explanations). The key
 * and placeholder checks cannot see it, so the report names it and
 * runs the forbidden-wording lists over the whole file text. It is not
 * in the baseline and fails nothing.
 */
export function outsideCatalogue(): OutsideFile[] {
  const repo = join(WEB, "..", "..");
  const roots = [join(WEB, "src"), ...readdirSync(join(repo, "packages"))
    .map((p) => join(repo, "packages", p, "src"))
    .filter((p) => existsSync(p))];
  const out: OutsideFile[] = [];
  for (const root of roots) {
    for (const f of sourceFiles(root)) {
      const rel = relative(repo, f);
      if (rel.includes("i18n/ar/") || rel.startsWith("packages/glossary/")) {
        continue;
      }
      const text = readFileSync(f, "utf8");
      if (!/\p{Script=Arabic}/u.test(text)) continue;
      const folded = foldArabic(text);
      const hits: string[] = [];
      for (const g of FORBIDDEN_AR) {
        if (g.wpsRouteOnly === true) continue;
        const m = new Set(matchesOf(g, folded));
        if (m.size > 0) hits.push(`${g.id}: ${[...m].join(" | ")}`);
      }
      out.push({ path: rel, hits });
    }
  }
  return out.sort((a, b) => a.path.localeCompare(b.path));
}

/** Where the catalogue's words differ from the glossary, known today. */
const DIVERGENCES: readonly string[] = [
  "الإجازة بدون راتب (timeoff.unpaid) against the law's " +
    "الإجازة بدون أجر (glossary: unpaid-leave).",
  "محجوزة / حجزها (timeoff.booked, bookedBy) is the glossary's book " +
    "verb; the English is Booked. Keep, and check it by back-translation.",
  "قسيمة الراتب (payslip) is the catalogue's word and is unverified: " +
    "no official Arabic text was opened for it.",
  "ملف الرواتب (salary file) is unverified in the same way.",
  "The labour law says أجر (wage) for basic salary and allowances; the " +
    "catalogue says راتب in places (people.pay). The glossary uses the " +
    "law's word for legal terms; everyday pay screens may keep راتب.",
];

export function reportText(r: AuditResult, total: number,
  outside: readonly OutsideFile[] = []): string {
  const by = new Map<string, Finding[]>();
  for (const f of r.open) by.set(f.kind, [...(by.get(f.kind) ?? []), f]);
  const out: string[] = [
    "# Arabic parity report",
    "",
    "Generated by `pnpm i18n:ar-parity --report` (apps/web/scripts/",
    "arabic-parity.ts). It reports gaps; it fixes none. The Arabic",
    "catalogues are untouched. The committed baseline",
    "(apps/web/tests/unit/fixtures/arabic-parity.baseline.json) holds",
    "these gaps; the test fails on any new one.",
    "",
    `English messages: ${total}. Open gaps: ${r.open.length}.`,
    `Accepted by an allowance: ${r.allowed.length}.`,
    "",
    "## Counts",
    "",
    "| Check | Gaps |",
    "|-------|------|",
    ...Object.keys(KIND_NOTE).map((k) =>
      `| ${k}: ${KIND_NOTE[k] ?? ""} | ${by.get(k)?.length ?? 0} |`),
    "",
  ];
  for (const [kind, list] of [...by.entries()].sort()) {
    out.push(`## ${kind}`, "", KIND_NOTE[kind] ?? "", "");
    for (const f of list) {
      out.push(`- \`${f.key}\`: ${clip(f.detail, 40)}`);
    }
    out.push("");
  }
  if (r.allowed.length > 0) {
    out.push("## Accepted by allowance", "");
    for (const a of r.allowed) {
      out.push(`- ${a.kind} \`${a.key}\``, `  - ${clip(a.reason, 60)}`);
    }
    out.push("");
  }
  out.push("## Arabic outside the catalogue (not covered by the checks)", "",
    `${outside.length} source files hold Arabic outside \`i18n/ar\`. The`,
    "key, placeholder and English-leak checks do not see them. The",
    "forbidden-wording lists were run over each whole file (informational,",
    "not in the baseline). By folder:", "");
  const dirs = new Map<string, number>();
  for (const o of outside) {
    const d = o.path.replace(/\/[^/]+$/, "");
    dirs.set(d, (dirs.get(d) ?? 0) + 1);
  }
  for (const [d, n] of [...dirs].sort()) out.push(`- ${d}: ${n}`);
  out.push("", "Files with forbidden wording inside:", "");
  const bad = outside.filter((o) => o.hits.length > 0);
  if (bad.length === 0) out.push("- none");
  for (const o of bad) {
    out.push(`- \`${o.path}\``);
    for (const h of o.hits) out.push(`  - ${clip(h, 70)}`);
  }
  out.push("", "## Known divergences from the glossary", "");
  for (const d of DIVERGENCES) out.push(...wrapLines(d, 78, "- ", "  "));
  out.push("", "## Reading the approval gaps", "",
    "The glossary (docs/arabic/glossary.md) fixes the decision verbs:",
    "sign off is توقيع, book is حجز (leave only), decline is رفض.",
    "اعتماد and موافقة (and their forms) are out as decision words.",
    "Each gap above is a message that still uses one of them. Fixing",
    "them is a translation change and is not part of this audit.", "");
  return out.join("\n");
}

function main(): void {
  const input = auditInput();
  const r = auditCatalogs(input);
  const kinds = new Map<string, number>();
  for (const f of r.open) kinds.set(f.kind, (kinds.get(f.kind) ?? 0) + 1);
  process.stdout.write(`${r.open.length} open gaps\n`);
  for (const [k, n] of [...kinds].sort()) process.stdout.write(
    `  ${k}: ${n}\n`);
  if (process.argv.includes("--update")) {
    writeFileSync(BASELINE, formatBaseline(r.open));
    process.stdout.write("baseline written\n");
  }
  if (process.argv.includes("--report")) {
    mkdirSync(dirname(REPORT), { recursive: true });
    writeFileSync(REPORT, reportText(r, Object.keys(input.en).length,
      outsideCatalogue()));
    process.stdout.write("report written\n");
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) main();

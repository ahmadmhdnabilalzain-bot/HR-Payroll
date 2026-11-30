import { MONEY_MASK } from "@payroll/ai";
import { TOOL_POLICY } from "../contract";
import { IT_NO_PAY, money, noPay } from "../policy";
import { ANNOTATIONS, done, noExtras, optString, refuse,
  type ToolDef } from "./types";

export const explainPayslip: ToolDef = {
  descriptor: { name: "explain_payslip",
    description: TOOL_POLICY.explain_payslip.reads +
      " Optionally narrow to one line by words in its label.",
    inputSchema: { type: "object", additionalProperties: false,
      properties: { line: { type: "string", maxLength: 100,
        description: "Words from a payslip line label, e.g. housing." } } },
    annotations: ANNOTATIONS },
  run(args, { ctx, backend }) {
    noExtras(args, ["line"]);
    if (noPay(ctx)) return refuse(IT_NO_PAY);
    const want = (optString(args, "line", 100) ?? "").toLowerCase();
    const slip = backend.payslip(ctx.personId);
    if (slip === null) return done("No payslip is on file.", null);
    const lines = slip.lines.filter((l) => want === "" ||
      l.label.toLowerCase().includes(want) ||
      l.id.toLowerCase().includes(want));
    const out = lines.map((l) => ({ id: l.id, group: l.group,
      label: l.label, amount: money(l.fils, ctx), rule: l.rule }));
    const note = ctx.hideAmounts ? ` Amounts show as ${MONEY_MASK}.` : "";
    return done(`${out.length} payslip ${out.length === 1 ? "line" : "lines"}` +
      ` for ${slip.month}.${note}`, { month: slip.month,
      gross: money(slip.grossFils, ctx),
      deductions: money(slip.deductionsFils, ctx),
      net: money(slip.netFils, ctx), lines: out }, ctx.hideAmounts);
  },
};

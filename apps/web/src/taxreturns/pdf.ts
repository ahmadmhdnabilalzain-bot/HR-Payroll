import {
  CT_PACKS,
  VAT_PACKS,
  type Fils,
  type RulePack,
  type TraceLine,
} from "@payroll/engine";
import type { PdfCell, PdfDoc, PdfSection, PdfSigner } from "../pdf";
import { STEPS } from "./chain";
import type { CtView } from "./ct";
import type { CtLine } from "./explain-ct";
import { docLabel, ncWords } from "./explain-vat";
import { vatLines } from "./lines";
import { signOf, stageOf, type RetSign } from "./model";
import { rulesOf } from "./rules";
import type { Tax } from "./useTax";
import type { VatView } from "./vat";

/**
 * The prepared return as a PDF on the letterhead, in the page's
 * language (English or Arabic, the same rows): the figures, problems,
 * warnings, what is not computed, the rules with their source and
 * status, and the sign-off. It says "prepared for filing" and that a
 * named person types the figures into the authority's portal; it never
 * says an authority received, filed or accepted it. Amounts go in as
 * fils cells, which the PDF writer masks while amounts are hidden.
 */
const cell = (x: Fils | null): PdfCell => x === null ? "" : { fils: x };

function signers(t: Tax, r: RetSign): PdfSigner[] {
  return r.signs.flatMap((x, i) => x === null ? [] : [{
    name: t.who(x.by), role: t.say(`chain.${STEPS[i]!}.who`),
    signedOn: t.day(x.on), stamp: i === 2 }]);
}

function meta(t: Tax, r: RetSign, period: string, due: string)
  : [string, PdfCell][] {
  const st = stageOf(r);
  const name = (i: number): string => {
    const x = r.signs[i];
    return x === null || x === undefined ? t.say("pdf.notYet")
      : `${t.who(x.by)}, ${t.day(x.on)}`;
  };
  return [[t.say("f.period"), period], [t.say("f.due"), due],
    [t.say("f.stage"), t.say(`stage.${st}`)],
    ...STEPS.map((s, i): [string, PdfCell] =>
      [t.say(`chain.${s}.who`), name(i)])];
}

function ruleTable(t: Tax, traces: readonly TraceLine[],
  packs: readonly RulePack[], on: string): PdfSection {
  const rows = rulesOf(traces.flatMap((x) => x.rules), packs, on, t.say,
    t.lang);
  return { heading: t.say("pdf.rules"), table: {
    columns: [t.say("pdf.rule"), t.say("pdf.status"), t.say("pdf.source")],
    rows: rows.map((r) => [r.text, t.say(`status.${r.status}`),
      r.citation ?? t.say("status.unsourced")]) } };
}

function note(t: Tax, r: RetSign): PdfSection {
  const x = r.signs[0];
  const name = x === null || x === undefined ? t.say("pdf.noName")
    : t.who(x.by);
  return { heading: t.say("pdf.filing"), paragraphs: [
    t.say("pdf.note", { name }), t.say("filing.note")] };
}

function doc(t: Tax, title: string, period: string, due: string,
  r: RetSign, sections: PdfSection[]): PdfDoc {
  return { kind: "report", title, subtitle: period,
    ...(t.lang === "ar" ? { lang: "ar" as const } : {}),
    meta: meta(t, r, period, due), sections,
    signers: signers(t, r) };
}

export function vatDoc(v: VatView, t: Tax, period: string): PdfDoc {
  const { say } = t;
  const r = signOf(t.state.taxReturns, v.key);
  const res = v.result;
  const label = (id: string): string => {
    const d = v.docs.find((x) => x.id === id);
    return d === undefined ? id : docLabel(d, say);
  };
  const rows = vatLines(v).map((l): PdfCell[] => [
    l.emirate === null ? say("box.title", { n: l.box,
      label: say(`box.${l.box}`) }) : say("box.titleE", { n: l.box,
      label: say(`box.${l.box}`), e: say(`em.${l.emirate}`) }),
    l.cols.includes("amount") ? cell(l.amount) : "",
    l.box === "15" ? say(l.flag === null ? "box15.na" : l.flag
      ? "box15.yes" : "box15.no") : l.cols.includes("vat") ? cell(l.vat)
      : "", l.cols.includes("adjustment") ? cell(l.adj) : "",
    say(`st.${l.status}`)]);
  const sections: PdfSection[] = [
    { heading: say("boxes.title"), table: { columns: [say("col.box"),
      say("col.amount"), say("col.vat"), say("col.adj"),
      say("col.status")], rows, money: [1, 2, 3],
    align: ["start", "end", "end", "end", "start"] } },
    ...(res.problems.length === 0 ? [] : [{ heading: say("problems.title",
      { n: res.problems.length }), paragraphs: res.problems.map((x) =>
      say(`prob.${x.code}`, { box: x.box ?? "" }) + (x.docIds.length === 0
        ? "" : `: ${x.docIds.map(label).join("; ")}`)) }]),
    { heading: say("warn.title"), paragraphs: res.warnings.length === 0
      ? [say("warn.none")] : res.warnings.map((w) =>
        say(`warn.${w.code}`, { box: w.box ?? "" })) },
    { heading: say("nc.title"), paragraphs: [...ncWords(res.notComputed,
      say), say("nc.claims"), say("nc.adjust"), say("nc.holidays")] },
    ruleTable(t, [...v.trace, v.dueTrace], VAT_PACKS, v.period.end),
    note(t, r),
  ];
  return doc(t, say("pdf.vat.title"), period, t.day(v.due.dueDate), r,
    sections);
}

export function ctDoc(v: CtView, lines: readonly CtLine[], t: Tax,
  period: string): PdfDoc {
  const { say } = t;
  const r = signOf(t.state.taxReturns, v.key);
  const rows = lines.map((l): PdfCell[] => [l.sign === "less"
    ? say("less", { what: l.label }) : l.label,
  l.value === null ? l.words ?? say(`st.${l.status}`) : cell(l.value),
  say(`ct.st.${l.status}`)]);
  const sections: PdfSection[] = [
    { heading: say("ct.lines"), table: { columns: [say("col.line"),
      say("col.amount"), say("col.status")], rows, money: [1],
    align: ["start", "end", "start"] } },
    { heading: say("warn.title"), paragraphs: [say("ct.warn.open",
      { date: t.day(v.asOf) }), ...(v.payRunPosted ? []
      : [say("ct.warn.payRun")])] },
    { heading: say("nc.title"), paragraphs: [...ncWords(
      v.result.notComputed, say), say("nc.ctBooks"), say("nc.ctLater")] },
    ruleTable(t, v.trace, CT_PACKS, v.period.end),
    note(t, r),
  ];
  return doc(t, say("pdf.ct.title"), period, t.day(v.result.dueDate), r,
    sections);
}

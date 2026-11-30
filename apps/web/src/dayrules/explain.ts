import type { DayrulesPolicy, DayrulesResult, Fils }
  from "@payroll/engine";
import {
  count,
  money,
  text,
  type Explanation,
  type ExplainStep,
} from "../components/explain/types";
import { hmOf } from "./clock";
import { drText, type DrKey } from "./text";

type Lang = "en" | "ar";

const CLS: Record<DayrulesResult["cls"], DrKey> = {
  full: "days.cFull", half: "days.cHalf", below: "days.cBelow",
  absence: "days.cAbsence", off: "days.cOff" };

const DAY_TYPE: Record<string, DrKey> = { working: "try.working",
  rest: "try.rest", holiday: "try.holiday" };

export const classWord = (lang: Lang, c: DayrulesResult["cls"]): string =>
  drText(lang, CLS[c]);

/** The step trace of the engine in the reader's language. */
export function traceLines(lang: Lang, r: DayrulesResult): string[] {
  return r.trace.map((s) => {
    const v: Record<string, string | number> = { ...s.vars };
    if (s.code === "class") v["cls"] = classWord(lang,
      s.vars["cls"] as DayrulesResult["cls"]);
    if (s.code === "off-day") v["dayType"] = drText(lang,
      DAY_TYPE[String(s.vars["dayType"])] ?? "try.working");
    return drText(lang, `step.${s.code}`, v);
  });
}

/** The explain drawer's content for one classed day: where the clock
 * times and the standard day came from, the client's rule, the working
 * and what the figure leaves out. */
export function dayExplanation(lang: Lang, a: { id: string; name: string;
  date: string; clock: string; result: DayrulesResult; version: number }):
  Explanation {
  const r = a.result;
  const t = (k: DrKey, vars?: Record<string, string | number>): string =>
    drText(lang, k, vars);
  const min = (n: number) => count(n, hmOf(n));
  const sum: ExplainStep[] = [
    { text: t("ex.stepRegular"), value: min(r.regularMinutes),
      op: "add" },
    { text: t("ex.stepOvertime"), value: min(r.overtimeMinutes),
      op: "add" },
    { text: t("ex.stepOutside"), value: min(r.outsideWindowMinutes),
      op: "add" },
    { text: t("ex.stepTotal"), value: min(r.workedMinutes),
      op: "total" }];
  return { id: a.id, title: t("ex.dayTitle"), subject: a.name,
    summary: t("ex.dayWhy", { date: a.date, cls: classWord(lang, r.cls),
      worked: r.workedMinutes, std: r.standardMinutes }),
    result: { label: t("ex.result"), value: min(r.workedMinutes) },
    inputs: [{ label: t("ex.inClock"), value: text(a.clock),
      from: t("ex.fromClock") },
    { label: t("ex.inStd"), value: min(r.standardMinutes),
      from: t("ex.fromPolicy") }],
    rules: [{ text: t("ex.ruleText"), status: "convention",
      statusLabel: t("ex.ruleLabel"),
      citation: t("ex.ruleCite", { n: a.version }) }],
    steps: [...traceLines(lang, r).map((x) => ({ text: x })), ...sum],
    notComputed: [t("ex.notBook"), t("ex.notLaw")],
    scope: t("ex.scope") };
}

/** The pay effect of a month's unjustified days. */
export function payExplanation(lang: Lang, a: { id: string; name: string;
  days: number; centiDays: number; rate: Fils; pay: Fils;
  p: Pick<DayrulesPolicy, "absentPayCentiDays">; version: number }):
  Explanation {
  const t = (k: DrKey, vars?: Record<string, string | number>): string =>
    drText(lang, k, vars);
  const d2 = (c: number): string => String(c / 100);
  return { id: a.id, title: t("ex.payTitle"), subject: a.name,
    summary: t("ex.payWhy", { days: d2(a.centiDays), n: a.days }),
    result: { label: t("ex.payResult"), value: money(a.pay) },
    inputs: [{ label: t("ex.payRate"), value: money(a.rate),
      from: t("ex.payFrom") }],
    rules: [{ text: t("ex.ruleText"), status: "convention",
      statusLabel: t("ex.ruleLabel"),
      citation: t("ex.ruleCite", { n: a.version }) }],
    steps: [
      { text: t("ex.payAbsent"), value: text(t("ex.payCount",
        { n: a.days })) },
      { text: t("ex.payEach"), value: text(t("ex.payCount",
        { n: d2(a.p.absentPayCentiDays) })) },
      { text: t("ex.payTotal"), value: text(t("ex.payCount",
        { n: d2(a.centiDays) })) },
      { text: t("ex.payRate"), value: money(a.rate) },
      { text: t("ex.payResult"), value: money(a.pay) }],
    notComputed: [t("ex.notBook"), t("ex.notLaw")],
    scope: t("ex.scope") };
}

import { Explainable } from "../components/explain";
import type { Explanation } from "../components/explain/types";
import { useLocale } from "../i18n/LocaleProvider";
import s from "../people/Payslip.module.css";
import { dayText } from "../people/words";
import { Card, SectionHeader } from "../ui/kit";
import { Money } from "../ui/Money";
import type { Fils } from "@payroll/engine";
import { DEWS_NATIONAL_REASON, DEWS_UNCONFIRMED_REASON }
  from "@payroll/engine";
import { dewsExplain, gccExplain, pensionExplain, type PensionLine }
  from "./explain";
import type { PensionRow } from "./model";
import { useWords, type Say } from "./words";

/**
 * The payslip's pension and DEWS lines, worked out on top of the run
 * "as we read it" (only with a setting on; the row is null otherwise).
 * Each figure opens its working from the engine's trace.
 */

function Fig(p: { label: string; value: Fils; ex: Explanation }) {
  return (
    <div className={s.line} data-pension-line={p.ex.id}>
      <dt>{p.label}</dt>
      <dd><Explainable explanation={p.ex}>
        <Money value={p.value} tween={false} /></Explainable></dd>
    </div>);
}

function NotComputed(p: { label: string; reason: string }) {
  return (
    <div className={s.line} data-not-computed="">
      <dt>{p.label}</dt>
      <dd><span className={s.notComputed}>{p.reason}</span></dd>
    </div>);
}

/** An engine reason, in words: the two known DEWS reasons are translated. */
export const dewsReason = (r: string, say: Say): string =>
  r === DEWS_NATIONAL_REASON ? say("dews.national")
    : r === DEWS_UNCONFIRMED_REASON ? say("dews.unconfirmed") : r;

/** The footer sentence about pension when a setting is on, else null. */
export function pensionFoot(row: PensionRow | null, say: Say,
  lang: "en" | "ar"): string | null {
  const g = row?.gcc;
  if (g?.status === "computed") return say("slip.foot");
  if (g?.status === "not-computed") return g.reason[lang];
  const o = row?.pension;
  if (o === undefined || o.status === "off" ||
    o.status === "not-applicable") return null;
  return o.status === "computed" ? say("slip.foot") : o.reason[lang];
}

export function PensionSlip(p: { row: PensionRow | null }) {
  const { lang } = useLocale();
  const say = useWords();
  const r = p.row;
  if (r === null) return null;
  const o = r.pension;
  const d = r.dews;
  const g = r.gcc;
  if (o.status !== "computed" && d.status === "off" &&
    g.status !== "computed" && g.status !== "not-computed") return null;
  const who = { id: r.employeeId, name: r.name[lang] };
  const line = (k: PensionLine, key: Parameters<Say>[0], v: Fils) =>
    o.status === "computed" && <Fig label={say(key)} value={v}
      ex={pensionExplain(k, o, who, say)} />;
  return (
    <section aria-labelledby="slip-pension" data-pension-slip="">
      <Card variant="flat" container pad="md">
      <SectionHeader level={2} id="slip-pension" title={say("slip.title")} />
      <p className={s.none}>{say("slip.lede")}</p>
      <dl className={s.lines}>
        {o.status === "computed" && <>
          {line("employee", "slip.employee", o.employee)}
          {line("net", "slip.netAfter", o.netAfter)}
          {line("employer", "slip.employer", o.employerPayable)}
          {line("gov", "slip.gov", o.govSupport)}</>}
        {g.status === "computed" && <>
          <Fig label={say("slip.gccEmployee")} value={g.result.employee}
            ex={gccExplain("employee", g, who, say)} />
          <Fig label={say("slip.gccEmployer")} value={g.result.employer}
            ex={gccExplain("employer", g, who, say)} /></>}
        {g.status === "not-computed" && <NotComputed
          label={say("slip.gccEmployee")} reason={g.reason[lang]} />}
        {d.status === "computed" && <Fig label={say("slip.dews")}
          value={d.result.amount} ex={dewsExplain(d, who, say,
            (iso) => dayText(iso, lang))} />}
        {d.status === "not-computed" && <NotComputed
          label={say("slip.dews")} reason={dewsReason(d.reason, say)} />}
      </dl>
      {g.status === "computed" && <p className={s.none}>{say("gcc.due",
        { date: dayText(g.result.dueBy, lang) })}</p>}
      {d.status === "computed" && <p className={s.none}>{say("slip.due",
        { date: dayText(d.result.dueBy, lang) })}</p>}
      <p className={s.none}>{say("slip.employerNote")}</p>
      </Card>
    </section>
  );
}

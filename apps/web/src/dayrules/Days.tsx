import { useEffect, useState } from "react";
import { ExplainLink } from "../components/explain/Explain";
import { loadTimeSource, peekTime } from "../demo/data/time-load";
import { useDemo } from "../demo/state";
import { useLocale } from "../i18n/LocaleProvider";
import { Money } from "../ui/Money";
import { Card, SectionHeader } from "../ui/kit";
import { PageHead } from "../ui/templates";
import tp from "../ui/templates/templates.module.css";
import { hmOf } from "./clock";
import { classWord, dayExplanation, payExplanation } from "./explain";
import { Facts } from "./Fields";
import { monthOf, monthsOf, payEffectOf, summaryOf } from "./month";
import { dayrulesPolicyOf, dayrulesVersionOf } from "./state";
import { useDr } from "./text";
import { TryDay } from "./TryDay";
import s from "./dayrules.module.css";

/**
 * `#/dayrules/days`: Days from hours. One person's month, each working
 * day classed from the hours worked under the client's day policy,
 * read only from the demo's time data; the pay effect of the
 * unjustified absent days (days of pay and an amount, masked by Hide
 * amounts; the IT manager sees no pay and does not get this page); and
 * a Try a day calculator. Nothing is booked.
 */
export function DaysFromHours() {
  const { lang } = useLocale();
  const t = useDr();
  const { data, state } = useDemo();
  const [ready, setReady] = useState(peekTime() !== null);
  useEffect(() => {
    if (ready) return;
    let live = true;
    void loadTimeSource().then(() => { if (live) setReady(true); });
    return () => { live = false; };
  }, [ready]);
  const people = data.people.people().filter((x) => x.status !== "left");
  const asOf = data.people.asOf;
  const months = ready ? monthsOf(asOf) : [];
  const [who, setWho] = useState<string>(people[0]?.id ?? "");
  const [month, setMonth] = useState<string>(asOf.slice(0, 7));
  if (state.role !== "hr" && state.role !== "gm") {
    return <p className={s.muted}>{t("days.outside")}</p>;
  }
  const p = dayrulesPolicyOf(state);
  const version = dayrulesVersionOf(state)?.version ?? 0;
  const days = ready ? monthOf(data, state, p, who, month) : [];
  const sum = summaryOf(days, p);
  const name = data.people.person(who)?.name[lang] ?? who;
  const pay = payEffectOf(data, who, sum.centiDays);
  const word = (x: typeof days[number]): string => x.result === null
    ? t("days.cLeave") : classWord(lang, x.result.cls);
  const monthList = months.includes(month) ? months : [month, ...months];
  return (
    <div className={tp.page}>
      <PageHead title={t("days.title")} lede={t("days.lede")} />
      <Card pad="sm" informational>
        <p className={s.client}>{t("set.client")}</p>
      </Card>
      <div className={s.fields}>
        <label className={s.field} htmlFor="dd-person">
          <span>{t("days.person")}</span>
          <select id="dd-person" value={who}
            onChange={(e) => setWho(e.target.value)}>
            {people.map((x) => (
              <option key={x.id} value={x.id}>{x.name[lang]}</option>))}
          </select>
        </label>
        <label className={s.field} htmlFor="dd-month">
          <span>{t("days.month")}</span>
          <select id="dd-month" value={month}
            onChange={(e) => setMonth(e.target.value)}>
            {monthList.map((m) => <option key={m} value={m}>{m}</option>)}
          </select>
        </label>
      </div>
      {!ready ? <p className={s.muted}>{t("days.loading")}</p>
        : days.length === 0 ? <p className={s.muted}>{t("days.noData")}</p>
          : (
            <>
              <Card pad="none">
                <div className={s.scroll}>
                  <table className={s.table} data-testid="days-table">
                    <thead><tr>
                      <th scope="col">{t("days.colDate")}</th>
                      <th scope="col">{t("days.colHours")}</th>
                      <th scope="col">{t("days.colClass")}</th>
                      <th scope="col">{t("days.colWhy")}</th>
                    </tr></thead>
                    <tbody>
                      {days.map((x) => (
                        <tr key={x.date}>
                          <td>{x.date}</td>
                          <td>{x.result === null ? "-" : t("days.workedLine",
                            { worked: hmOf(x.result.workedMinutes),
                              std: hmOf(x.result.standardMinutes) })}</td>
                          <td><span className={s.cls}
                            data-cls={x.result?.cls ?? "leave"}>
                            {word(x)}</span></td>
                          <td>{x.result === null ? null : (
                            <ExplainLink explanation={dayExplanation(lang,
                              { id: `dayrules:day:${who}:${x.date}`, name,
                                date: x.date, version, result: x.result,
                                clock: `${x.clockIn ?? "-"} - ` +
                                  `${x.clockOut ?? "-"}` })}>
                              {t("days.why")}</ExplainLink>)}</td>
                        </tr>))}
                    </tbody>
                  </table>
                </div>
              </Card>
              <section aria-labelledby="dd-sum" data-testid="days-summary">
                <Card pad="md">
                  <SectionHeader id="dd-sum" title={t("days.summary")} />
                  <div className={s.cardBody}>
                    <Facts rows={[
                      [t("days.cFull"), t("days.count", { n: sum.full })],
                      [t("days.cHalf"), t("days.count", { n: sum.half })],
                      [t("days.cBelow"), t("days.count", { n: sum.below })],
                      [t("days.cAbsence"), t("days.count",
                        { n: sum.absence })],
                      [t("days.cLeave"), t("days.count", { n: sum.leave })],
                      [t("days.unjust"), t("days.count", {
                        n: sum.unjustified })],
                      [t("days.payDays"), t("days.count", {
                        n: sum.centiDays / 100 })],
                      [t("days.payEffect"), <ExplainLink key="pay"
                        explanation={payExplanation(lang, { id:
                          `dayrules:pay:${who}:${month}`, name, version, p,
                        days: sum.unjustified, centiDays: sum.centiDays,
                        rate: pay.rate, pay: pay.pay })}>
                        <Money value={pay.pay} size="sm" tween={false} />
                      </ExplainLink>]]} />
                    <p className={s.muted}>{t("days.unjustHelp")}</p>
                    <p className={s.note}>{t("days.payNote")}</p>
                  </div>
                </Card>
              </section>
            </>)}
      <TryDay policy={p} version={version} />
    </div>
  );
}

import { useState } from "react";
import { Page } from "./b-Page";
import { RateForm } from "./b-RateForm";
import { RateTable } from "./b-RateTable";
import { RATE_CCYS, filterRates, latestPerCurrency } from "./b-fx";
import { useFx } from "./b-use";
import { Card, SectionHeader, StatTile } from "../ui/kit";
import { allRates, rateText } from "./money";
import s from "./fx.module.css";

/**
 * `#/entities/rates`: the exchange rates the Finance officer keeps.
 * A rate is data a person types from a source they name; nothing is
 * fetched. Newest first, one currency at a time if wanted.
 */
export function Rates() {
  const fx = useFx();
  const { say, es, today, day, access } = fx;
  const [ccy, setCcy] = useState("all");
  const all = allRates(es);
  const latest = latestPerCurrency(all, today);
  return (
    <Page title={say("b.rate.title")}>
      <Card as="div" variant="tinted" tone="info" pad="sm" informational>
        <p className={s.line}>{say("b.rate.honest")}</p>
      </Card>
      <SectionHeader level={2} title={say("b.rate.latest")} />
      <ul className={s.strip} aria-label={say("b.rate.latest")}>
        {latest.map(({ ccy: c, row }) => (
          <li key={c}>
            <StatTile flat label={c} value={row === null
              ? <span className={s.muted}>{say("b.rate.none")}</span>
              : <span dir="ltr">{rateText(row.rateMicro)}</span>}
              {...(row === null ? {} : { sub: say("b.rate.asOf",
                { date: day(row.date) }) })} />
          </li>))}
      </ul>
      {access.money ? <RateForm fx={fx} />
        : <p className={s.muted}>{say("b.rate.readOnly")}</p>}
      <div className={s.bar}>
        <label className={s.field}>{say("b.rate.filter")}
          <select value={ccy} onChange={(e) => setCcy(e.target.value)}>
            <option value="all">{say("b.rate.allCcy")}</option>
            {RATE_CCYS.map((c) => <option key={c} value={c}>{c}</option>)}
          </select></label>
      </div>
      <RateTable fx={fx} all={all} rows={filterRates(all, ccy)} />
    </Page>
  );
}

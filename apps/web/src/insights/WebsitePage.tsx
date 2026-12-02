import { useEffect, useMemo, useState } from "react";
import { formatDayMonth, formatCount } from "../i18n/format";
import { PageFoot, PageHead } from "../ui/templates";
import { Card, SectionHeader } from "../ui/kit";
import { Bars } from "./Bars";
import { hrefOf } from "../demo/route";
import { calcWebsite, type Slice } from "./calc";
import { websiteDoc } from "./docs";
import { explainWebsite, pct } from "./explain";
import { Cell, Kpi, NoData, ReportButtons, SourceLine } from "./parts";
import type { Params } from "./params";
import { PeriodSelect, SaveViewBar } from "./SaveViewBar";
import { useInsights } from "./useInsights";
import { inPeriod, periodOf } from "./views";
import type { WordKey } from "./words";
import s from "./insights.module.css";
import l from "../ledger/ledger.module.css";

/** `#/insights/website`: visits, visitors, sources, pages, devices,
 * countries and the weekly trend, from the data in force. */
export function WebsitePage(p: { params?: Params }) {
  const api = useInsights();
  const { say, lang, web } = api;
  const fromRoute = periodOf(p.params?.["pd"]);
  const [pd, setPd] = useState(fromRoute);
  useEffect(() => { setPd(fromRoute); }, [fromRoute]);
  const rows = useMemo(() => inPeriod(web?.rows ?? [], pd), [web, pd]);
  const c = useMemo(() => calcWebsite(rows), [rows]);
  const sourceText = web === null ? "" : web.origin === "demo"
    ? say("r.src.demo") : say("r.src.csv", { label: web.label });
  const why = (id: string) => web === null ? undefined
    : explainWebsite(id, rows, { source: sourceText, lang });
  const num = (n: number): string => formatCount(n, lang);
  const name = (kind: string, k: string): string => kind === "source"
    ? say(`s.${k}` as WordKey) : k;
  const table = (title: WordKey, head: WordKey, kind: string,
    items: Slice[]) => (
    <Card as="section" ariaLabel={say(title)}>
        <SectionHeader level={2} title={say(title)} />
      <div className={s["scroll"]} role="region" tabIndex={0}
        aria-label={say(title)}>
        <table className={l["table"]}>
          <thead><tr><th scope="col">{say(head)}</th>
            <th scope="col" className={s["num"]}>{say("f.visits")}</th>
            <th scope="col" className={s["num"]}>{say("f.share")}</th>
          </tr></thead>
          <tbody>{items.map((x) => (
            <tr key={x.key}><td>{name(kind, x.key)}</td>
              <td className={s["num"]}>
                <Cell why={why(`${kind}:${x.key}`)}>{num(x.count)}</Cell>
              </td>
              <td className={s["num"]}>{pct(x.share, lang)}</td></tr>
          ))}</tbody>
        </table>
      </div>
    </Card>);
  return (
    <div className={l["page"]}>
      <PageHead title={say("t.website")} lede={say("l.website")}
        actions={web === null ? undefined : <ReportButtons api={api}
          data="website" doc={() => websiteDoc(c, { lang,
            source: sourceText, owner: web.owner,
            demo: web.origin === "demo" })} />} />
      <p className={l["note"]}>
        <a href={hrefOf("insights", "website")}>{say("ws.back")}</a></p>
      <PeriodSelect value={pd} say={say} onChange={setPd} />
      <SaveViewBar page="website" params={pd === "all" ? {} : { pd }} />
      <SourceLine api={api} data={web === null ? null : { ...web, rows }}
        from={c.from} to={c.to} />
      {web === null ? <NoData api={api} /> : (
        <>
          <div className={s["kpis"]}>
            <Kpi label={say("f.visits")} value={num(c.visits)}
              why={why("visits")} />
            <Kpi label={say("f.unique")} value={num(c.unique)}
              why={why("unique")} />
            {c.lastWeekChange !== null && (
              <Kpi label={say("f.lastWeek")} why={why("change")}
                value={`${c.lastWeekChange > 0 ? "+" : c.lastWeekChange < 0
                  ? "−" : ""}${num(Math.abs(c.lastWeekChange))}`} />)}
          </div>
          <p className={l["note"]}>{say("f.uniqueNote")}</p>
          <Bars label={say("f.trend")} valueHead={say("f.visits")}
            dateHead={say("f.date")}
            points={c.weeks.map((w, i) => ({ key: w.start,
              label: formatDayMonth(w.start, lang), value: w.visits,
              focus: i === c.weeks.length - 1 }))} />
          {table("f.sources", "f.source", "source", c.sources)}
          {table("f.pages", "f.page", "page", c.pages)}
          {c.devices.length > 0 && table("f.devices", "f.device",
            "device", c.devices)}
          {c.countries.length > 0 && table("f.countries", "f.country",
            "country", c.countries)}
        </>)}
      <PageFoot />
    </div>
  );
}

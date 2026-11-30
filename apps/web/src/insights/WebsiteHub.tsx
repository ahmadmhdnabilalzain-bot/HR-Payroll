import { useMemo, useState } from "react";
import { Explainable, type Explanation } from "../components/explain";
import { hrefOf } from "../demo/route";
import { formatDayMonth, formatNumber } from "../i18n/format";
import b from "../ui/button.module.css";
import { PageFoot, PageHead } from "../ui/templates";
import { useToast } from "../ui/Toast";
import { Bars } from "./Bars";
import { siteOf, type SiteSlice } from "./calc-site";
import { siteDoc } from "./docs-site";
import { pct } from "./explain";
import { explainSite } from "./explain-site";
import { liveConnections } from "./data";
import { Cell, ReportButtons, SourceLine } from "./parts";
import { readingsOf } from "./readings-site";
import { useInsights } from "./useInsights";
import type { WordKey } from "./words";
import h from "./site-hub.module.css";
import s from "./insights.module.css";
import l from "../ledger/ledger.module.css";

/** `#/insights/website`: connect the company website (a Demo
 * connection), then the plain dashboard: visits, visitors, applications,
 * sources, pages, conversions, devices, countries, the weekly trend. */
export function WebsiteHub() {
  const api = useInsights();
  const { say, lang, web, log, canAct } = api;
  const toast = useToast();
  const [sure, setSure] = useState(false);
  const rows = useMemo(() => web?.rows ?? [], [web]);
  const site = useMemo(() => siteOf(rows), [rows]);
  const viaConnection = liveConnections(log, "website")
    .includes("website");
  const num = (n: number): string => formatNumber(n, lang);
  if (web === null) {
    return (
      <div className={l["page"]}>
        <PageHead title={say("t.website")} lede={say("l.website")} />
        <section className={l["card"]}
          aria-label={say("ws.connect.title")}>
          <h2 className={l["h2"]}>{say("ws.connect.title")}</h2>
          <p className={`${l["note"]} ${h["cardText"]}`}>
            {say("ws.connect.rule")}</p>
          {canAct ? (
            <div className={l["acts"]}>
              <a className={`${b.btn} ${b.primary}`}
                href={hrefOf("insights", "website", "connect")}>
                {say("ws.connect.btn")}</a>
              <a className={`${b.btn} ${b.quiet}`}
                href={hrefOf("insights", "import")}>
                {say("ws.byFile")}</a>
            </div>) : (
            <p className={l["note"]}>{say("ws.note.readOnly")}</p>)}
        </section>
        <PageFoot />
      </div>);
  }
  const sourceText = web.origin === "demo" ? say("r.src.demo")
    : say("r.src.csv", { label: web.label });
  const why = (id: string): Explanation | undefined =>
    explainSite(id, rows, { source: sourceText, lang });
  const apps = (v: number | null): string =>
    v === null ? say("ws.notGiven") : num(v);
  const move = (r: number | null): string => r === null
    ? say("ws.noEarlier")
    : `${r > 0 ? "+" : r < 0 ? "−" : ""}${pct(Math.abs(r), lang)}`;
  const devName = (k: string): string =>
    k === "mobile" || k === "desktop" || k === "tablet"
      ? say(`ws.dev.${k}` as WordKey) : k;
  const names = (kind: string, k: string): string => kind === "source"
    ? say(`s.${k}` as WordKey) : kind === "device" ? devName(k) : k;
  const disconnect = (): void => {
    if (!sure) { setSure(true); return; }
    setSure(false);
    const why2 = api.add({ kind: "disconnect", data: "website",
      platform: "website" });
    toast.show(why2 === null ? say("ws.disconnect.done")
      : say(`why.${why2}` as WordKey));
  };
  const table = (title: WordKey, head: WordKey, kind: string,
    items: SiteSlice[], withApps: boolean) => (
    <section className={l["card"]} aria-label={say(title)}>
      <h2 className={l["h2"]}>{say(title)}</h2>
      <div className={s["scroll"]} role="region" tabIndex={0}
        aria-label={say(title)}>
        <table className={l["table"]}>
          <thead><tr><th scope="col">{say(head)}</th>
            <th scope="col" className={s["num"]}>{say("f.visits")}</th>
            <th scope="col" className={s["num"]}>{say("f.share")}</th>
            {withApps && <th scope="col" className={s["num"]}>
              {say("ws.apps")}</th>}
          </tr></thead>
          <tbody>{items.map((x) => (
            <tr key={x.key}><td>{names(kind, x.key)}</td>
              <td className={s["num"]}>
                <Cell why={why(`${kind}:${x.key}`)}>{num(x.count)}</Cell>
              </td>
              <td className={s["num"]}>{pct(x.share, lang)}</td>
              {withApps && (
                <td className={s["num"]}>
                  <Cell why={kind === "source" || kind === "page"
                    ? why(`${kind}-apps:${x.key}`) : undefined}>
                    {apps(x.applications)}</Cell></td>)}</tr>
          ))}</tbody>
        </table>
      </div>
    </section>);
  const kpi = (label: string, value: string, id: string,
    changeId: string | null, change: number | null) => (
    <div className={s["kpi"]}>
      <span className={s["kpiLabel"]}>{label}</span>
      <span className={s["kpiValue"]}>
        <Cell why={why(id)}>{value}</Cell></span>
      {changeId !== null && (
        <p className={h["change"]}>{say("ws.change")}:{" "}
          <Cell why={why(changeId)}>{move(change)}</Cell></p>)}
    </div>);
  const readings = readingsOf(site, lang);
  const noApps = site.applications === null;
  return (
    <div className={l["page"]}>
      <PageHead title={say("t.website")} lede={say("l.website")}
        actions={<ReportButtons api={api} data="website"
          doc={() => siteDoc(site, { lang, source: sourceText,
            owner: web.owner, demo: web.origin === "demo" })} />} />
      {viaConnection && (
        <p className={l["note"]} role="status">
          {say("ws.status.connected")}</p>)}
      <SourceLine api={api} data={web} from={site.from} to={site.to} />
      {!canAct && <p className={l["note"]}>{say("ws.note.readOnly")}</p>}
      <div className={s["kpis"]}>
        {kpi(say("f.visits"), num(site.visits), "visits",
          "visits:trend", site.trend.visits)}
        {kpi(say("f.unique"), num(site.unique), "unique", null, null)}
        {kpi(say("ws.apps"), apps(site.applications), "apps",
          "apps:trend", site.trend.applications)}
      </div>
      <p className={l["note"]}>{say("f.uniqueNote")}</p>
      {readings.length > 0 && (
        <section className={l["card"]} aria-label={say("ws.read.title")}>
          <h2 className={l["h2"]}>{say("ws.read.title")}</h2>
          <ul className={h["sentences"]}>
            {readings.map((r) => (
              <li key={r.id}>
                <Explainable explanation={why(`read:${r.id}`)}
                  className={`${s["explainBtn"]} ${h["sentence"]}`}>
                  {r.text}</Explainable></li>))}
          </ul>
        </section>)}
      <Bars label={say("f.trend")} valueHead={say("f.visits")}
        dateHead={say("f.date")}
        points={site.weeks.map((w, i) => ({ key: w.start,
          label: formatDayMonth(w.start, lang), value: w.visits,
          focus: i === site.weeks.length - 1 }))} />
      {table("f.sources", "f.source", "source", site.sources, true)}
      {table("f.pages", "f.page", "page", site.pages, true)}
      <section className={l["card"]} aria-label={say("ws.conv.title")}>
        <h2 className={l["h2"]}>{say("ws.conv.title")}</h2>
        {noApps ? (
          <p className={l["note"]}>{say("ws.conv.none")}</p>) : (
          <>
            <p className={l["note"]}>{say("ws.rate")}:{" "}
              <Cell why={why("apps:rate")}>
                {pct(site.applicationsRate, lang)}</Cell></p>
            <div className={h["pair"]}>
              <div className={s["scroll"]} role="region" tabIndex={0}
                aria-label={say("ws.conv.bySource")}>
                <table className={l["table"]}>
                  <caption className={l["note"]}>
                    {say("ws.conv.bySource")}</caption>
                  <thead><tr><th scope="col">{say("f.source")}</th>
                    <th scope="col" className={s["num"]}>
                      {say("ws.apps")}</th></tr></thead>
                  <tbody>{site.sources.filter((x) => x.applications !==
                    null && x.applications > 0).sort((x, y) =>
                    (y.applications ?? 0) - (x.applications ?? 0))
                    .map((x) => (
                      <tr key={x.key}><td>{names("source", x.key)}</td>
                        <td className={s["num"]}>
                          <Cell why={why(`source-apps:${x.key}`)}>
                            {apps(x.applications)}</Cell></td></tr>))}
                  </tbody>
                </table>
              </div>
              <div className={s["scroll"]} role="region" tabIndex={0}
                aria-label={say("ws.conv.byPage")}>
                <table className={l["table"]}>
                  <caption className={l["note"]}>
                    {say("ws.conv.byPage")}</caption>
                  <thead><tr><th scope="col">{say("f.page")}</th>
                    <th scope="col" className={s["num"]}>
                      {say("ws.apps")}</th>
                    <th scope="col" className={s["num"]}>
                      {say("ws.rate")}</th></tr></thead>
                  <tbody>{site.topConverting.map((x) => (
                    <tr key={x.key}><td>{x.key}</td>
                      <td className={s["num"]}>
                        <Cell why={why(`page-apps:${x.key}`)}>
                          {apps(x.applications)}</Cell></td>
                      <td className={s["num"]}>{pct(x.rate, lang)}</td>
                    </tr>))}</tbody>
                </table>
              </div>
            </div>
          </>)}
      </section>
      <div className={h["pair"]}>
        {site.devices.length > 0 && table("f.devices", "f.device",
          "device", site.devices, false)}
        {site.countries.length > 0 && table("f.countries", "f.country",
          "country", site.countries, false)}
      </div>
      <div className={h["links"]}>
        <a className={`${b.btn} ${b.secondary}`}
          href={hrefOf("insights", "website", "detail")}>
          {say("ws.full")}</a>
        {canAct && (
          <a className={`${b.btn} ${b.quiet}`}
            href={hrefOf("insights", "import")}>{say("ws.byFile")}</a>)}
        {canAct && viaConnection && (
          <button type="button" className={`${b.btn} ${b.quiet}`}
            onClick={disconnect}>
            {say(sure ? "ws.disconnect.sure" : "ws.disconnect")}</button>)}
      </div>
      <PageFoot />
    </div>
  );
}

import { useMemo, type ReactNode } from "react";
import type { Fils } from "@payroll/engine";
import { hrefOf, navigate } from "../demo/route";
import { formatDayMonth, formatCount } from "../i18n/format";
import { Money } from "../ui/Money";
import { Card, SectionHeader } from "../ui/kit";
import { PageFoot, PageHead } from "../ui/templates";
import { Bars } from "./Bars";
import { acquisitionOf, campaignsOf, compareOf, contentOf, funnelOf,
  platformOf, presetOf, sortOf, type Preset } from "./calc-deep";
import { analysisDoc, changeText, countText, metricCells, pctText }
  from "./docs-deep";
import { explainAcquisition, explainCampaigns, explainCompare,
  explainContent, explainFunnel, TOTAL_KEY } from "./explain-deep";
import { pct, type Where } from "./explain";
import { PLATFORMS, type SocRow, type WebRow } from "./model";
import { Cell, Kpi, NoData, ReportButtons, SourceLine } from "./parts";
import { encodeParams, type Params } from "./params";
import { SaveViewBar } from "./SaveViewBar";
import { useInsights, type InsightsApi } from "./useInsights";
import { postNameOf } from "./seed-names";
import type { WordKey } from "./words";
import a from "./analysis.module.css";
import s from "./insights.module.css";
import l from "../ledger/ledger.module.css";

const TABS = ["acquisition", "campaigns", "funnel", "content",
  "compare"] as const;
type Tab = (typeof TABS)[number];
type Why = ReturnType<typeof explainAcquisition>;

interface Panel {
  api: InsightsApi;
  tab: Tab;
  params: Params;
  web: WebRow[];
  soc: SocRow[];
  hasWeb: boolean;
  hasSoc: boolean;
  where: Where;
}

const href = (tab: Tab, params: Params): string =>
  hrefOf("insights", "analysis", tab, encodeParams(params));

/** Period or sort choices: links, so each is a real address. */
function Chips(p: { api: InsightsApi; tab: Tab; params: Params;
  name: string; label: string; current: string;
  options: { v: string; text: string }[] }) {
  return (
    <nav className={a["controls"]} aria-label={p.label}>
      <span className={a["controlLabel"]}>{p.label}</span>
      {p.options.map((o) => (
        <a key={o.v} href={href(p.tab, { ...p.params, [p.name]: o.v })}
          className={`${a["chip"]} ${o.v === p.current ? a["chipOn"] : ""}`}
          aria-current={o.v === p.current ? "true" : undefined}>
          {o.text}</a>))}
    </nav>
  );
}

function How(p: Panel) {
  const { say } = p.api;
  return (
    <Card as="section" ariaLabel={say("a.how")}>
      <SectionHeader level={2} title={say("a.how")} />
      <p className={`${l["note"]} ${a["how"]}`}>
        {say(`a.how.${p.tab}` as WordKey)}</p>
    </Card>
  );
}

/** A table in a card; wide ones scroll inside it. */
function Tbl(p: { label: string; head: string[]; children: ReactNode }) {
  return (
    <Card as="section" ariaLabel={p.label}>
      <SectionHeader level={2} title={p.label} />
      <div className={s["scroll"]} role="region" tabIndex={0}
        aria-label={p.label}>
        <table className={l["table"]}>
          <thead><tr>{p.head.map((h, i) => (
            <th key={h} scope="col" className={i === 0 ? undefined
              : s["num"]}>{h}</th>))}</tr></thead>
          <tbody>{p.children}</tbody>
        </table>
      </div>
    </Card>
  );
}

/** A figure in a table: its working opens from it. */
const N = (why: Why, children: ReactNode): ReactNode => (
  <td className={s["num"]}><Cell why={why}>{children}</Cell></td>);

function Missing(p: { api: InsightsApi; has: boolean;
  cap: "website" | "social"; what: WordKey }) {
  return p.has || !p.api.can(p.cap) ? null : (
    <p className={l["note"]}>{p.api.say("a.partNone",
      { what: p.api.say(p.what) })}</p>);
}

/* ---------------------------------------------------------- 1 */

function Acquisition(p: Panel) {
  const { say, lang } = p.api;
  const pd = presetOf(p.params["pd"], ["all", "4w", "lw"], "all");
  const c = acquisitionOf(p.web, pd);
  const why = (id: string) => explainAcquisition(id, p.web, pd, p.where);
  const num = (n: number): string => formatCount(n, lang);
  const none: WordKey = c.enough ? "a.notComputed" : "a.noEarlier";
  return (
    <>
      <Chips api={p.api} tab="acquisition" params={p.params} name="pd"
        label={say("a.pd")} current={pd} options={[
          { v: "all", text: say("a.pd.all") },
          { v: "4w", text: say("a.pd.4w") },
          { v: "lw", text: say("a.pd.lw") }]} />
      {c.a !== null && (
        <p className={a["cmpHead"]}>
          <span>{say("a.period", { from: c.a.from, to: c.a.to })}</span>
          {c.b !== null && <span>{say("a.prevPeriod",
            { from: c.b.from, to: c.b.to })}</span>}
          {!c.enough && <span>{say("a.noEarlier")}</span>}
        </p>)}
      {c.empty ? <p className={l["note"]}>{say("a.d.nothing")}</p> : (
        <>
          <div className={s["kpis"]}>
            <Kpi label={say("f.visits")} value={num(c.visits)}
              why={why("total:visits")} />
            <Kpi label={say("f.unique")} value={num(c.unique)}
              why={why("total:unique")} />
            <Kpi label={say("a.apps")}
              value={countText(c.applications, lang, true)}
              why={why("total:apps")} />
            <Kpi label={say("a.convRate")}
              value={pctText(c.convRate, lang)} why={why("total:rate")} />
            <Kpi label={say("a.change")}
              value={changeText(c.change, lang, none, true)}
              why={why("total:change")} />
            <Kpi label={say("a.changePct")}
              value={pctText(c.changePct, lang, none)}
              why={why("total:pct")} />
          </div>
          <p className={l["note"]}>{say("f.uniqueNote")}</p>
          <Bars label={say("a.chartAcq")} valueHead={say("f.visits")}
            dateHead={say("f.date")}
            points={c.weeks.map((w, i) => ({ key: w.start,
              label: formatDayMonth(w.start, lang), value: w.visits,
              focus: i === c.weeks.length - 1 }))} />
          <Tbl label={say("a.t.acquisition")} head={[say("f.source"),
            say("f.visits"), say("f.unique"), say("f.share"),
            say("a.apps"), say("a.convRate"), say("a.prev"),
            say("a.change"), say("a.changePct")]}>
            {c.sources.map((x) => (
              <tr key={x.key}>
                <td>{say(`s.${x.key}` as WordKey)}</td>
                {N(why(`visits:${x.key}`), num(x.visits))}
                {N(why(`unique:${x.key}`), num(x.unique))}
                {N(why(`share:${x.key}`), pct(x.share, lang))}
                {N(why(`apps:${x.key}`), countText(x.applications, lang, true))}
                {N(why(`rate:${x.key}`), pctText(x.convRate, lang))}
                <td className={s["num"]}>{x.prevVisits === null
                  ? say(none) : num(x.prevVisits)}</td>
                {N(why(`change:${x.key}`),
                  changeText(x.change, lang, none, true))}
                {N(why(`pct:${x.key}`), pctText(x.changePct, lang, none))}
              </tr>))}
          </Tbl>
        </>)}
    </>
  );
}

/* ---------------------------------------------------------- 2 */

function Campaigns(p: Panel) {
  const { say, lang } = p.api;
  const c = campaignsOf(p.web, p.soc);
  const spend = p.hasSoc && p.api.can("spend");
  const why = (id: string) => explainCampaigns(id, p.web, p.soc, p.where);
  const num = (n: number): string => formatCount(n, lang);
  const head = [say("a.campaign"),
    ...(p.hasWeb ? [say("f.visits"), say("f.unique"), say("a.apps"),
      say("a.convRate")] : []),
    ...(p.hasSoc ? [say("f.posts"), say("f.reach"),
      say("f.engagements"), say("a.sRate")] : []),
    ...(spend ? [say("f.spend")] : [])];
  const line = (x: (typeof c.lines)[number], key: string, name: string) => (
    <tr key={key}>
      <td>{name}</td>
      {p.hasWeb && <>
        {N(why(`visits:${key}`), num(x.visits))}
        {N(why(`unique:${key}`), num(x.unique))}
        {N(why(`apps:${key}`), countText(x.applications, lang, true))}
        {N(why(`rate:${key}`), pctText(x.convRate, lang))}</>}
      {p.hasSoc && <>
        {N(why(`posts:${key}`), num(x.posts))}
        {N(why(`reach:${key}`), num(x.reach))}
        {N(why(`eng:${key}`), num(x.engagements))}
        {N(why(`srate:${key}`), pctText(x.rate, lang))}</>}
      {spend && N(why(`spend:${key}`),
        <Money value={BigInt(x.spendFils) as Fils} />)}
    </tr>);
  return c.empty ? <p className={l["note"]}>{say("a.d.nothing")}</p> : (
    <>
      <Missing api={p.api} has={p.hasWeb} cap="website" what="a.web" />
      <Missing api={p.api} has={p.hasSoc} cap="social" what="a.soc" />
      <Tbl label={say("a.t.campaigns")} head={head}>
        {c.lines.map((x) => line(x, x.key, x.key === ""
          ? say("a.noCampaign") : x.key))}
        {line(c.total, TOTAL_KEY, say("x.step.total"))}
      </Tbl>
      {p.hasWeb && c.total.applications === null
        && <p className={l["note"]}>{say("a.noConv")}</p>}
    </>
  );
}

/* ---------------------------------------------------------- 3 */

function Funnel(p: Panel) {
  const { say, lang } = p.api;
  const f = funnelOf(p.web, p.soc);
  const why = (id: string) => explainFunnel(id, p.web, p.soc, p.where);
  const nm = (k: string): string => say(`a.f.${k}` as WordKey);
  const apps = f.web.find((x) => x.id === "apps");
  const gain = f.social.find((x) => x.id === "gain");
  return (
    <>
      <Missing api={p.api} has={p.hasWeb} cap="website" what="a.web" />
      <Missing api={p.api} has={p.hasSoc} cap="social" what="a.soc" />
      {p.hasWeb && !f.empty && (
        <Tbl label={say("a.f.web")} head={[say("a.f.step"),
          say("a.f.count"), say("a.f.rate"), say("a.f.drop")]}>
          {f.web.map((x) => (
            <tr key={x.id}>
              <td>{nm(x.id)}</td>
              {N(why(`step:${x.id}`), countText(x.count, lang, true))}
              {x.id === "visits" ? <td className={s["num"]} /> : (
                N(why(`rate:${x.id}`), pctText(x.stepRate, lang)))}
              {x.id === "visits" ? <td className={s["num"]} /> : (
                N(why(`drop:${x.id}`), countText(x.dropOff, lang, true)))}
            </tr>))}
        </Tbl>)}
      {apps !== undefined && apps.count === null && (
        <p className={l["note"]}>{say("a.f.noApps")}</p>)}
      {p.hasSoc && !f.socialEmpty && (
        <Tbl label={say("a.f.soc")} head={[say("a.f.step"),
          say("a.f.count"), say("a.f.rate"), say("a.f.drop")]}>
          {f.social.map((x) => (
            <tr key={x.id}>
              <td>{nm(x.id)}</td>
              {N(why(`ss:${x.id}`), x.count === null
                ? say("a.notComputed") : x.id === "gain"
                  ? changeText(x.count, lang, undefined, true)
                  : countText(x.count, lang, true))}
              {x.id === "reach" ? <td className={s["num"]} /> : (
                N(why(`sr:${x.id}`), pctText(x.stepRate, lang)))}
              {x.id === "reach" ? <td className={s["num"]} /> : (
                <td className={s["num"]}>
                  {countText(x.dropOff, lang, true)}</td>)}
            </tr>))}
        </Tbl>)}
      {gain !== undefined && gain.count === null && (
        <p className={l["note"]}>{say("a.f.noGain")}</p>)}
      <p className={l["note"]}>{say("a.x.step")}</p>
    </>
  );
}

/* ---------------------------------------------------------- 4 */

function Content(p: Panel) {
  const { say, lang } = p.api;
  const pf = platformOf(p.params["pf"]);
  const sort = sortOf(p.params["sort"]);
  const c = contentOf(p.web, p.soc, pf, sort);
  const why = (id: string) => explainContent(id, p.web, p.soc, pf, sort,
    p.where);
  const num = (n: number): string => formatCount(n, lang);
  const word = (k: string): string => say(`p.${k}` as WordKey);
  return (
    <>
      <Missing api={p.api} has={p.hasWeb} cap="website" what="a.web" />
      <Missing api={p.api} has={p.hasSoc} cap="social" what="a.soc" />
      {p.hasSoc && (
        <div className={a["controls"]}>
          <label className={a["controlLabel"]} htmlFor="a-pf">
            {say("a.pf")}</label>
          <select id="a-pf" className={a["select"]} value={pf}
            onChange={(e) => { navigate("insights", "analysis", "content",
              encodeParams({ ...p.params, pf: e.target.value })); }}>
            <option value="all">{say("a.pf.all")}</option>
            {PLATFORMS.map((k) => (
              <option key={k} value={k}>{word(k)}</option>))}
          </select>
          <Chips api={p.api} tab="content" params={p.params} name="sort"
            label={say("a.sort")} current={sort} options={[
              { v: "reach", text: say("f.reach") },
              { v: "engagements", text: say("f.engagements") },
              { v: "rate", text: say("f.rate") }]} />
        </div>)}
      {p.hasWeb && c.pages.length > 0 && (
        <Tbl label={say("a.pages")} head={[say("f.page"), say("f.visits"),
          say("f.share"), say("a.apps"), say("a.convRate")]}>
          {c.pages.map((x) => (
            <tr key={x.page}>
              <td>{x.page}</td>
              {N(why(`visits:${x.page}`), num(x.visits))}
              {N(why(`share:${x.page}`), pct(x.share, lang))}
              {N(why(`apps:${x.page}`), countText(x.applications, lang, true))}
              {N(why(`rate:${x.page}`), pctText(x.convRate, lang))}
            </tr>))}
        </Tbl>)}
      {p.hasSoc && (c.posts.length === 0
        ? <p className={l["note"]}>{say("a.noPosts")}</p> : (
          <Tbl label={say("a.posts")} head={[say("f.post"),
            say("f.platform"), say("f.date"), say("f.reach"),
            say("f.engagements"), say("f.rate")]}>
            {c.posts.map((x, i) => (
              <tr key={`${x.date}-${x.platform}-${x.post}-${i}`}>
                <td>{postNameOf(x.post, say)}</td><td>{word(x.platform)}</td>
                <td>{x.date}</td>
                {N(why(`preach:${i}`), num(x.reach))}
                {N(why(`peng:${i}`), num(x.engagements))}
                {N(why(`prate:${i}`), pctText(x.rate, lang))}
              </tr>))}
          </Tbl>))}
    </>
  );
}

/* ---------------------------------------------------------- 5 */

function Compare(p: Panel) {
  const { say } = p.api;
  const pd = presetOf(p.params["pd"], ["lw", "4w"], "lw");
  const c = compareOf(p.web, p.soc, pd);
  const why = (id: string) => explainCompare(id, p.web, p.soc, pd,
    p.where);
  const side = (title: WordKey, on: boolean, sd: typeof c.web) => on &&
    !sd.empty && (
    <Tbl key={title} label={say(title)} head={[say("a.cmp.figure"),
      say("a.cmp.a"), say("a.cmp.b"), say("a.change"),
      say("a.changePct")]}>
      {sd.metrics.map((m) => {
        const x = metricCells(m, sd.enough, p.api.lang, true);
        return (
          <tr key={m.key}>
            <td>{say(`a.m.${m.key}` as WordKey)}</td>
            {N(why(`${m.key}:a`), x.a)}
            {N(why(`${m.key}:b`), x.b)}
            {N(why(`${m.key}:change`), x.change)}
            {N(why(`${m.key}:pct`), x.pct)}
          </tr>);
      })}
    </Tbl>);
  const range = (r: { from: string; to: string } | null): string =>
    r === null ? "" : `${r.from} / ${r.to}`;
  const lead = (on: boolean, sd: typeof c.web, title: WordKey) =>
    on && !sd.empty && (
      <p className={a["cmpHead"]} key={title}>
        <span>{say(title)}</span>
        <span>{say("a.cmp.a")}: {range(sd.a)}</span>
        <span>{say("a.cmp.b")}: {range(sd.b)}</span>
        {!sd.enough && <span>{say("a.noEarlier")}</span>}
      </p>);
  return (
    <>
      <Chips api={p.api} tab="compare" params={p.params} name="pd"
        label={say("a.pd")} current={pd} options={[
          { v: "lw", text: say("a.pd.c.lw") },
          { v: "4w", text: say("a.pd.c.4w") }]} />
      <Missing api={p.api} has={p.hasWeb} cap="website" what="a.web" />
      <Missing api={p.api} has={p.hasSoc} cap="social" what="a.soc" />
      {lead(p.hasWeb, c.web, "a.web")}
      {side("a.web", p.hasWeb, c.web)}
      {lead(p.hasSoc, c.soc, "a.soc")}
      {side("a.soc", p.hasSoc, c.soc)}
      <p className={l["note"]}>{say("a.x.window")}</p>
    </>
  );
}

/* ---------------------------------------------------------- page */

const PANELS: Record<Tab, (p: Panel) => ReactNode> = {
  acquisition: Acquisition, campaigns: Campaigns, funnel: Funnel,
  content: Content, compare: Compare };

/** `#/insights/analysis/<tab>/<params>`: one of the five analysis pages.
 * Each part shows only to a seat that may see it. */
export function AnalysisView(p: { tab: string; params: Params }) {
  const api = useInsights();
  const { say, lang } = api;
  const tab: Tab = TABS.find((x) => x === p.tab) ?? "acquisition";
  const webOn = api.can("website");
  const socOn = api.can("social");
  const spendOn = api.can("spend");
  const need = tab === "acquisition" ? webOn : webOn || socOn;
  const web = webOn ? api.web : null;
  const soc = socOn ? api.soc : null;
  const rows = useMemo(() => ({ web: web?.rows ?? [],
    soc: (soc?.rows ?? []).map((r) => spendOn ? r
      : { ...r, spendFils: null }) }), [web, soc, spendOn]);
  const used = tab === "acquisition" ? [web] : [web, soc];
  const src = used.find((x) => x !== null && x !== undefined) ?? null;
  const has = src !== null;
  const dates = [...rows.web, ...rows.soc].map((r) => r.date).sort();
  const sourceText = (d: { origin: string; label: string }): string =>
    d.origin === "demo" ? say("r.src.demo")
      : say("r.src.csv", { label: d.label });
  const facts = { lang, source: src === null ? "" : sourceText(src),
    owner: src?.owner ?? "", spend: spendOn,
    demo: used.some((d) => d?.origin === "demo") };
  const where: Where = { source: facts.source, lang };
  const panel: Panel = { api, tab, params: p.params,
    web: rows.web,
    soc: tab === "acquisition" ? [] : rows.soc,
    hasWeb: web !== null, hasSoc: soc !== null && tab !== "acquisition",
    where };
  const Body = PANELS[tab];
  return (
    <div className={l["page"]}>
      <PageHead title={say(`a.t.${tab}` as WordKey)}
        lede={say(`a.l.${tab}` as WordKey)}
        actions={need && has ? <ReportButtons api={api}
          data={web !== null ? "website" : "social"}
          doc={() => analysisDoc(tab, p.params, { web: panel.web,
            soc: panel.soc }, facts)} /> : undefined} />
      {need ? (
        <>
          <SourceLine api={api} data={src} from={dates[0] ?? ""}
            to={dates[dates.length - 1] ?? ""} />
          {has ? (
            <>
              <SaveViewBar page={`analysis/${tab}`} params={p.params} />
              <Body {...panel} />
              <How {...panel} />
            </>) : <NoData api={api} />}
        </>) : <p className={l["note"]}>{say("a.noAccess")}</p>}
      <PageFoot />
    </div>
  );
}

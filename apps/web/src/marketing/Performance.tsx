import { count, Explainable } from "../components/explain";
import { adapterOf, total, weekStarts, type PerfAdapter,
  type PerfCategory } from "./adapters";
import { DemoNote, Empty, Page, Tabs } from "./bits";
import { ChecksList, CategorySection } from "./PerfCategory";
import { Connections } from "./PerfConn";
import { adName, explain, ItemsTable, itemName, num, perfHref,
  SeriesTable, sumExplain } from "./PerfBits";
import { CATS, liveOf, tenths, type Live } from "./perf-calc";
import type { Mkt } from "./useMarketing";
import type { WordKey } from "./words";
import s from "./marketing.module.css";
import p from "./marketing-performance.module.css";

const METRIC: Record<string, WordKey> = { followers: "prf.m.followers",
  reach: "prf.m.reach", engagements: "prf.m.engagements",
  posts: "prf.m.posts", visits: "prf.m.visits", unique: "prf.m.unique",
  signups: "prf.m.signups", impressions: "prf.m.impressions",
  clicks: "prf.m.clicks", position: "prf.m.position",
  asked: "prf.m.asked", named: "prf.m.named", cited: "prf.m.cited" };

/** One adapter: its weekly series, items and checks. */
function AdapterPage(q: { m: Mkt; ad: PerfAdapter }) {
  const { m, ad } = q;
  const { say } = m;
  const live: Live[] = liveOf(m.w, ad.category, m.today)
    .filter((l) => l.ad.id === ad.id);
  const r = live[0]?.r;
  const keys = Object.keys(r?.series ?? {});
  const first = keys[0];
  const back = <a className={p.link} href={perfHref()}>
    {say("prf.ad.back")}</a>;
  return (
    <Page title={adName(m, ad)} actions={back}>
      <Tabs at="performance" />
      {r === undefined ? <>
        <Empty text={say("prf.ad.off")} />
        <a className={p.link} href={perfHref("connections")}>
          {say("prf.cat.go")}</a>
      </> : <section className={p.section}>
        {first === undefined ? null : <p className={s.tileNum}>
          <Explainable explanation={sumExplain(m, live,
            `mkt-perf-ad-${ad.id}`, say(METRIC[first] ?? "prf.m.reach"),
            first)}>{num(total(r, first))}</Explainable>
          {" "}<span className={s.muted}>
            {say(METRIC[first] ?? "prf.m.reach")}</span></p>}
        {keys.length === 0 ? null : <>
          <h2 className={s.h2}>{say("prf.ad.series")}</h2>
          <SeriesTable m={m} weeks={weekStarts(m.today)}
            cols={keys.map((k) => ({ key: k, label: say(METRIC[k] ??
              "prf.m.reach"), values: r.series[k] ?? [],
            ...(k === "position" ? { fmt: tenths } : {}) }))} />
        </>}
        {r.items.length === 0 ? null : <>
          <h2 className={s.h2}>{say("prf.ad.items")}</h2>
          <ItemsTable title={say("prf.ad.items")}
            head={[say("prf.item.name"), say("prf.item.value"),
              ...(ad.family === "social" ? [say("prf.item.hour")]
                : ad.family === "seo" ? [say("prf.item.pos")] : [])]}
            rows={r.items.map((i) => ({ key: i.id, cells: [itemName(m, i),
              num(i.value), ...(ad.family === "social"
                ? [`${String(i.extra).padStart(2, "0")}:00`]
                : ad.family === "seo" ? [tenths(i.extra)] : [])] }))} />
        </>}
        {r.checks.length === 0 ? null : <>
          <h2 className={s.h2}>{say("prf.ad.checks")}</h2>
          <ChecksList m={m} rows={r.checks} ok={r.checks.filter(
            (c) => c.pass).length} ex={explain(m, live,
            `mkt-perf-ad-${ad.id}`, say("prf.ai.checks"),
            "prf.ex.ruleCount", count(r.checks.filter((c) => c.pass)
              .length, say("prf.ai.passes", { n: r.checks.filter(
              (c) => c.pass).length, m: r.checks.length })),
            [{ text: say("prf.ex.stepChecks", { n: r.checks.filter(
              (c) => c.pass).length, m: r.checks.length }) }])} />
        </>}
        <DemoNote />
      </section>}
    </Page>
  );
}

/** `#/marketing/performance/...`: the main dashboard, the three
 * categories, the connections and one page per adapter. */
export function Performance(q: { mkt: Mkt; rest: string[] }) {
  const m = q.mkt;
  const { say } = m;
  const [a] = q.rest;
  const cat = CATS.find((c) => c === a) as PerfCategory | undefined;
  const ad = a === undefined ? undefined : adapterOf(a);
  if (ad !== undefined) return <AdapterPage m={m} ad={ad} />;
  const known = a === undefined || a === "connections" ||
    cat !== undefined;
  const back = a === undefined ? null : <a className={p.link}
    href={perfHref()}>{say("prf.ad.back")}</a>;
  return (
    <Page title={cat === undefined ? say("core.tab.performance")
      : say(`core.cat.${cat}` as WordKey)} actions={back}>
      <Tabs at="performance" />
      {!known ? <Empty text={say("prf.ad.missing")} /> : null}
      {known && cat === undefined && a === undefined
        ? <p className={s.muted}>{say("prf.intro")}</p> : null}
      {known && (a === undefined || a === "connections")
        ? <Connections m={m} /> : null}
      {known && a === undefined ? CATS.map((c) => (
        <CategorySection key={c} m={m} cat={c} full={false} />)) : null}
      {cat === undefined ? null
        : <CategorySection m={m} cat={cat} full={true} />}
    </Page>
  );
}

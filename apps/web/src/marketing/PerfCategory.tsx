import { count, Explainable, text, type Explanation }
  from "../components/explain";
import { weekStarts, type PerfAdapter, type PerfCategory,
  type PerfCheck }
  from "./adapters";
import { DemoNote, Empty, Pill } from "./bits";
import { adName, explain, ItemsTable, itemName, num, perfHref,
  SeriesTable, Stat, sumExplain, undone, type Col } from "./PerfBits";
import { avgPosition, growthBp, hourText, liveOf, pct, rankItems, rateBp, sumBy,
  sumSeries, tenths, type Live } from "./perf-calc";
import type { Mkt } from "./useMarketing";
import type { WordKey } from "./words";
import s from "./marketing.module.css";
import p from "./marketing-performance.module.css";

const TITLE: Record<PerfCategory, WordKey> = { social: "core.cat.social",
  search: "core.cat.search", ai: "core.cat.ai" };
const platform = (m: Mkt, a: PerfAdapter): string =>
  a.platform === undefined ? adName(m, a)
    : m.say(`core.pl.${a.platform}` as WordKey);

function SocialStats(q: { m: Mkt; live: Live[] }) {
  const { m, live } = q;
  const { say } = m;
  const reach = sumBy(live, "reach");
  const eng = sumBy(live, "engagements");
  const rate = rateBp(eng, reach);
  const g = growthBp(live, "followers");
  const active = [...live].sort((a, b) => sumBy([b], "posts") -
    sumBy([a], "posts"))[0];
  const best = rankItems(live)[0];
  const L = (k: WordKey): string => say(k);
  const rateEx = rate === null
    ? undone(m, live, "mkt-perf-rate", L("prf.soc.rate"), "prf.ex.ruleRate",
      say("prf.why.noReach"))
    : explain(m, live, "mkt-perf-rate", L("prf.soc.rate"),
      "prf.ex.ruleRate", text(pct(rate)), [{ text: say("prf.ex.stepRate",
        { a: eng, b: reach, rate: pct(rate) }) }]);
  const growEx = g.bp === null
    ? undone(m, live, "mkt-perf-grow", L("prf.soc.growth"),
      "prf.ex.ruleGrowth", say("prf.why.noBase"))
    : explain(m, live, "mkt-perf-grow", L("prf.soc.growth"),
      "prf.ex.ruleGrowth", text(pct(g.bp)), [{ text: say(
        "prf.ex.stepGrowth", { a: g.first, b: g.last,
          rate: pct(g.bp) }) }]);
  const bestText = best === undefined ? null
    : `${platform(m, best.ad)}: ` +
      itemName(m, best.item);
  return (
    <ul className={s.tiles}>
      <Stat label={L("prf.soc.active")} value={active === undefined
        ? null : platform(m, active.ad)} note={active === undefined ? ""
        : say("prf.soc.activeNote", { n: sumBy([active], "posts") })}
      why={say("prf.why.noItems")} ex={active === undefined ? undefined
        : explain(m, live, "mkt-perf-active", L("prf.soc.active"),
          "prf.ex.ruleBest", text(platform(m, active.ad)), [{ text: say(
            "prf.ex.stepActive", { name: platform(m, active.ad),
              n: sumBy([active], "posts") }) }])} />
      <Stat label={L("prf.soc.reach")} value={num(reach)} ex={sumExplain(
        m, live, "mkt-perf-reach", L("prf.soc.reach"), "reach")} />
      <Stat label={L("prf.soc.eng")} value={num(eng)} ex={sumExplain(m,
        live, "mkt-perf-eng", L("prf.soc.eng"), "engagements")} />
      <Stat label={L("prf.soc.rate")} value={rate === null ? null
        : pct(rate)} why={say("prf.why.noReach")} ex={rateEx} />
      <Stat label={L("prf.soc.growth")} value={g.bp === null ? null
        : pct(g.bp)} why={say("prf.why.noBase")} ex={growEx} />
      <Stat label={L("prf.soc.best")} value={bestText}
        why={say("prf.why.noItems")} ex={best === undefined ? undefined
          : explain(m, live, "mkt-perf-best", L("prf.soc.best"),
            "prf.ex.ruleBest", text(bestText ?? ""), [{ text: say(
              "prf.ex.stepBest", { n: rankItems(live).length,
                name: bestText ?? "", v: best.item.value }) }])} />
      <Stat label={L("prf.soc.hour")} value={best === undefined ? null
        : hourText(best.item.extra)} note={L("prf.soc.hourNote")}
      why={say("prf.why.noItems")} ex={best === undefined ? undefined
        : explain(m, live, "mkt-perf-hour", L("prf.soc.hour"),
          "prf.ex.ruleBest", text(hourText(best.item.extra)),
          [{ text: say("prf.ex.stepBest", { n: rankItems(live).length,
            name: bestText ?? "", v: best.item.value }) }])} />
    </ul>
  );
}

function SearchStats(q: { m: Mkt; live: Live[] }) {
  const { m, live } = q;
  const { say } = m;
  const site = live.filter((l) => l.ad.family === "site");
  const seo = live.filter((l) => l.ad.family === "seo");
  const pos = avgPosition(seo);
  const sums: [WordKey, Live[], string][] = [
    ["prf.web.visits", site, "visits"], ["prf.web.unique", site, "unique"],
    ["prf.web.signups", site, "signups"],
    ["prf.web.impressions", seo, "impressions"],
    ["prf.web.clicks", seo, "clicks"]];
  return (
    <ul className={s.tiles}>
      {sums.map(([k, xs, metric]) => (
        <Stat key={k} label={say(k)} value={xs.length === 0 ? null
          : num(sumBy(xs, metric))} why={say("prf.cat.empty")}
        ex={xs.length === 0 ? undefined : sumExplain(m, xs,
          `mkt-perf-${metric}`, say(k), metric)} />))}
      <Stat label={say("prf.web.position")} value={pos === null ? null
        : tenths(pos)} why={say("prf.why.noPos")} ex={pos === null
        ? undefined : explain(m, seo, "mkt-perf-pos",
          say("prf.web.position"), "prf.ex.ruleAvg", text(tenths(pos)),
          [{ text: say("prf.ex.stepAvg", { n: seo.length * 8,
            pos: tenths(pos) }) }])} />
    </ul>
  );
}

function AiStats(q: { m: Mkt; live: Live[] }) {
  const { m, live } = q;
  const { say } = m;
  const ans = live.filter((l) => l.ad.family === "ai-answers");
  const asked = sumBy(ans, "asked");
  const named = sumBy(ans, "named");
  const share = rateBp(named, asked);
  const sums: [WordKey, string][] = [["prf.ai.asked", "asked"],
    ["prf.ai.named", "named"], ["prf.ai.cited", "cited"]];
  return (
    <ul className={s.tiles}>
      {sums.map(([k, metric]) => (
        <Stat key={k} label={say(k)} value={ans.length === 0 ? null
          : num(sumBy(ans, metric))} why={say("prf.cat.empty")}
        ex={ans.length === 0 ? undefined : sumExplain(m, ans,
          `mkt-perf-${metric}`, say(k), metric)} />))}
      <Stat label={say("prf.ai.share")} value={share === null ? null
        : pct(share)} why={say("prf.why.noAsked")} ex={share === null
        ? (ans.length === 0 ? undefined : undone(m, ans, "mkt-perf-share",
          say("prf.ai.share"), "prf.ex.ruleRate", say("prf.why.noAsked")))
        : explain(m, ans, "mkt-perf-share", say("prf.ai.share"),
          "prf.ex.ruleRate", text(pct(share)), [{ text: say(
            "prf.ex.stepRate", { a: named, b: asked,
              rate: pct(share) }) }])} />
    </ul>
  );
}

function Checks(q: { m: Mkt; live: Live[] }) {
  const { m } = q;
  const rows = q.live.filter((l) => l.ad.family === "ai-ready")
    .flatMap((l) => l.r.checks);
  if (rows.length === 0) return null;
  const ok = rows.filter((c) => c.pass).length;
  const ex = explain(m, q.live, "mkt-perf-checks", m.say("prf.ai.checks"),
    "prf.ex.ruleCount", count(ok, m.say("prf.ai.passes",
      { n: ok, m: rows.length })), [{ text: m.say("prf.ex.stepChecks",
      { n: ok, m: rows.length }) }]);
  return (
    <>
      <h3 className={p.sub}>{m.say("prf.ai.checks")}</h3>
      <ChecksList m={m} rows={rows} ex={ex} ok={ok} />
    </>
  );
}

/** The pass/fix list with a plain reason line each. */
export function ChecksList(q: { m: Mkt; rows: PerfCheck[]; ok: number;
  ex: Explanation }) {
  const { m } = q;
  return (
    <>
      <p className={s.muted}><Explainable explanation={q.ex}>
        {m.say("prf.ai.passes", { n: q.ok, m: q.rows.length })}
      </Explainable></p>
      <ul className={p.checks}>
        {q.rows.map((c) => (
          <li key={c.id}>
            <Pill kind={c.pass ? "won" : "lost"}>
              {m.say(c.pass ? "prf.ai.pass" : "prf.ai.fix")}</Pill>
            <span>{m.lang === "ar" ? c.labelAr : c.label}</span>
          </li>))}
      </ul>
    </>
  );
}

const COLS: Record<PerfCategory, [string, WordKey, boolean?][]> = {
  social: [["reach", "prf.m.reach"], ["engagements", "prf.m.engagements"],
    ["followers", "prf.m.followers"], ["posts", "prf.m.posts"]],
  search: [["visits", "prf.m.visits"], ["unique", "prf.m.unique"],
    ["signups", "prf.m.signups"], ["impressions", "prf.m.impressions"],
    ["clicks", "prf.m.clicks"]],
  ai: [["asked", "prf.m.asked"], ["named", "prf.m.named"],
    ["cited", "prf.m.cited"]],
};

function Weekly(q: { m: Mkt; live: Live[]; cat: PerfCategory }) {
  const cols: Col[] = COLS[q.cat].filter(([k]) => q.live.some((l) =>
    l.r.series[k] !== undefined)).map(([k, w]) => ({ key: k,
    label: q.m.say(w), values: sumSeries(q.live, k) }));
  if (q.cat === "search" && q.live.some((l) => l.ad.family === "seo")) {
    const pos = q.live.filter((l) => l.ad.family === "seo");
    const n = Math.max(1, pos.length);
    cols.push({ key: "position", label: q.m.say("prf.m.position"),
      values: sumSeries(pos, "position").map((v) => Math.round(v / n)),
      fmt: tenths });
  }
  return cols.length === 0 ? null : <SeriesTable m={q.m}
    weeks={weekStarts(q.m.today)} cols={cols} />;
}

function Tops(q: { m: Mkt; live: Live[] }) {
  const { m } = q;
  const fam = (f: string): Live[] => q.live.filter((l) =>
    l.ad.family === f);
  const pages = fam("site").flatMap((l) => l.r.items);
  const qs = fam("seo").flatMap((l) => l.r.items);
  return (
    <>
      {pages.length === 0 ? null : <ItemsTable
        title={m.say("prf.web.pages")} head={[m.say("prf.item.name"),
          m.say("prf.item.value")]} rows={pages.map((i) => ({ key: i.id,
          cells: [itemName(m, i), num(i.value)] }))} />}
      {qs.length === 0 ? null : <ItemsTable
        title={m.say("prf.web.queries")} head={[m.say("prf.item.name"),
          m.say("prf.item.value"), m.say("prf.item.pos")]}
        rows={qs.map((i) => ({ key: i.id, cells: [itemName(m, i),
          num(i.value), tenths(i.extra)] }))} />}
    </>
  );
}

/** One category: only the connected adapters are totalled. */
export function CategorySection(q: { m: Mkt; cat: PerfCategory;
  full: boolean }) {
  const { m, cat, full } = q;
  const { say } = m;
  const live = liveOf(m.w, cat, m.today);
  const id = `mkt-perf-${cat}`;
  return (
    <section className={p.section} aria-labelledby={id}>
      <h2 id={id} className={s.h2}>{say(TITLE[cat])}</h2>
      {live.length === 0 ? <>
        <Empty text={say("prf.cat.empty")} />
        <a className={p.link} href={perfHref("connections")}>
          {say("prf.cat.go")}</a>
      </> : <>
        <p className={s.muted}>{say("prf.cat.counted", { n: live.length,
          names: live.map((l) => adName(m, l.ad)).join(", ") })}</p>
        {cat === "social" ? <SocialStats m={m} live={live} /> : null}
        {cat === "search" ? <SearchStats m={m} live={live} /> : null}
        {cat === "ai" ? <AiStats m={m} live={live} /> : null}
        {cat === "ai" ? <Checks m={m} live={live} /> : null}
        {full ? <>
          <Weekly m={m} live={live} cat={cat} />
          {cat === "search" ? <Tops m={m} live={live} /> : null}
          <h3 className={p.sub}>{say("prf.cat.adapters")}</h3>
          <ul className={s.list}>{live.map((l) => (
            <li key={l.ad.id}><a className={p.link}
              href={perfHref(l.ad.id)}>{adName(m, l.ad)}</a></li>))}</ul>
        </> : <a className={p.link} href={perfHref(cat)}>
          {say("prf.cat.more")}</a>}
        <DemoNote />
      </>}
    </section>
  );
}

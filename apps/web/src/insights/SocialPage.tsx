import { fils } from "@payroll/engine";
import { useEffect, useMemo, useState } from "react";
import { hrefOf } from "../demo/route";
import { formatDayMonth, formatCount } from "../i18n/format";
import { Money } from "../ui/Money";
import { PageFoot, PageHead } from "../ui/templates";
import { Card, SectionHeader } from "../ui/kit";
import { Bars } from "./Bars";
import { calcSocial } from "./calc";
import { socialDoc } from "./docs";
import { explainSocial, pct } from "./explain";
import { Cell, Kpi, NoData, ReportButtons, SourceLine } from "./parts";
import type { Params } from "./params";
import { PeriodSelect, SaveViewBar } from "./SaveViewBar";
import { useInsights } from "./useInsights";
import { inPeriod, periodOf } from "./views";
import { postNameOf } from "./seed-names";
import type { WordKey } from "./words";
import s from "./insights.module.css";
import l from "../ledger/ledger.module.css";

/** `#/insights/social`: followers, posts, reach and engagement of the
 * company's own accounts, each platform and the top posts. */
export function SocialPage(p: { params?: Params }) {
  const api = useInsights();
  const { say, lang, soc } = api;
  const fromRoute = periodOf(p.params?.["pd"]);
  const [pd, setPd] = useState(fromRoute);
  useEffect(() => { setPd(fromRoute); }, [fromRoute]);
  const rows = useMemo(() => inPeriod(soc?.rows ?? [], pd), [soc, pd]);
  const c = useMemo(() => calcSocial(rows), [rows]);
  const sourceText = soc === null ? "" : soc.origin === "demo"
    ? say("r.src.demo") : say("r.src.csv", { label: soc.label });
  const why = (id: string) => soc === null ? undefined
    : explainSocial(id, rows, { source: sourceText, lang });
  const num = (n: number): string => formatCount(n, lang);
  const plat = (k: string): string => say(`p.${k}` as WordKey);
  const signed = (n: number): string =>
    `${n > 0 ? "+" : n < 0 ? "−" : ""}${num(Math.abs(n))}`;
  return (
    <div className={l["page"]}>
      <PageHead title={say("t.social")} lede={say("l.social")}
        actions={soc === null ? undefined : <ReportButtons api={api}
          data="social" doc={() => socialDoc(c, { lang,
            source: sourceText, owner: soc.owner,
            demo: soc.origin === "demo",
            spend: api.can("spend") })} />} />
      <a className={s["explainBtn"]} href={hrefOf("insights", "social")}>
        {say("sh.back")}</a>
      <PeriodSelect value={pd} say={say} onChange={setPd} />
      <SaveViewBar page="social" params={pd === "all" ? {} : { pd }} />
      <SourceLine api={api} data={soc === null ? null : { ...soc, rows }}
        from={c.from} to={c.to} />
      {soc === null ? <NoData api={api} /> : (
        <>
          <div className={s["kpis"]}>
            <Kpi label={say("f.followers")} value={num(c.followers)}
              why={why("followers")} />
            {c.followerChange !== null && (
              <Kpi label={say("f.followerChange")} why={why("followerChange")}
                value={signed(c.followerChange)} />)}
            <Kpi label={say("f.posts")} value={num(c.posts)}
              why={why("posts")} />
            <Kpi label={say("f.reach")} value={num(c.reach)}
              why={why("reach")} />
            <Kpi label={say("f.engagements")} value={num(c.engagements)}
              why={why("engagements")} />
            <Kpi label={say("f.rate")} value={pct(c.rate, lang)}
              why={why("rate")} />
            {c.spendFils > 0 && api.can("spend") && (
              <Kpi label={say("f.spend")} why={why("spend")}
                value={<Money value={fils(BigInt(c.spendFils))}
                  tween={false} />} />)}
          </div>
          <Bars label={say("f.reachTrend")} valueHead={say("f.reach")}
            dateHead={say("f.date")}
            points={c.weeks.map((w, i) => ({ key: w.start,
              label: formatDayMonth(w.start, lang), value: w.reach,
              focus: i === c.weeks.length - 1 }))} />
          <Card as="section" ariaLabel={say("f.platforms")}>
        <SectionHeader level={2} title={say("f.platforms")} />
            <div className={s["scroll"]} role="region" tabIndex={0}
              aria-label={say("f.platforms")}>
              <table className={l["table"]}>
                <thead><tr><th scope="col">{say("f.platform")}</th>
                  {(["f.followers", "f.posts", "f.reach", "f.engagements",
                    "f.rate"] as const).map((k) => (
                    <th key={k} scope="col" className={s["num"]}>
                      {say(k)}</th>))}
                </tr></thead>
                <tbody>{c.platforms.map((p) => (
                  <tr key={p.platform}><td>{plat(p.platform)}</td>
                    <td className={s["num"]}>{p.followers === null ? ""
                      : num(p.followers)}</td>
                    <td className={s["num"]}>{num(p.posts)}</td>
                    <td className={s["num"]}>{num(p.reach)}</td>
                    <td className={s["num"]}>{num(p.engagements)}</td>
                    <td className={s["num"]}>
                      <Cell why={why(`rate:${p.platform}`)}>
                        {pct(p.rate, lang)}</Cell></td></tr>))}</tbody>
              </table>
            </div>
          </Card>
          <Card as="section" ariaLabel={say("f.topPosts")}>
        <SectionHeader level={2} title={say("f.topPosts")} />
            {c.topPosts.length === 0
              ? <p className={l["note"]}>{say("f.noPosts")}</p> : (
                <div className={s["scroll"]} role="region" tabIndex={0}
                  aria-label={say("f.topPosts")}>
                  <table className={l["table"]}>
                    <thead><tr><th scope="col">{say("f.post")}</th>
                      <th scope="col">{say("f.platform")}</th>
                      <th scope="col">{say("f.date")}</th>
                      <th scope="col" className={s["num"]}>
                        {say("f.engagements")}</th>
                      <th scope="col" className={s["num"]}>
                        {say("f.rate")}</th></tr></thead>
                    <tbody>{c.topPosts.map((p, i) => (
                      <tr key={`${p.date}-${p.platform}-${p.post}`}>
                        <td>{postNameOf(p.post, say)}</td>
                        <td>{plat(p.platform)}</td>
                        <td>{p.date}</td>
                        <td className={s["num"]}>{num(p.engagements)}</td>
                        <td className={s["num"]}>
                          <Cell why={why(`post:${i}`)}>
                            {pct(p.rate, lang)}</Cell></td></tr>))}
                    </tbody>
                  </table>
                </div>)}
          </Card>
        </>)}
      <PageFoot />
    </div>
  );
}

import { useMemo } from "react";
import { hrefOf } from "../demo/route";
import { formatCount } from "../i18n/format";
import b from "../ui/button.module.css";
import { PageFoot, PageHead } from "../ui/templates";
import { Card, SectionHeader, StatusChip } from "../ui/kit";
import { hubOf, platformOf } from "./calc-hub";
import { socialHubDoc } from "./docs-social-hub";
import { explainHub } from "./explain-hub";
import { pct } from "./explain";
import { liveConnections } from "./data";
import type { Platform } from "./model";
import { Cell, ReportButtons, SourceLine } from "./parts";
import { platformReading } from "./readings";
import { Dashboard, DisconnectButton, factsOf } from "./SocialHub";
import { useInsights } from "./useInsights";
import { postNameOf } from "./seed-names";
import type { WordKey } from "./words";
import c from "./social-hub.module.css";
import s from "./insights.module.css";
import l from "../ledger/ledger.module.css";

/** The posts of one platform with a title, the best ten first. */
export function topPostsOf(rows: readonly { platform: string; post: string;
  date: string; reach: number; engagements: number }[], p: Platform) {
  return rows.filter((r) => r.platform === p && r.post !== "")
    .map((r) => ({ ...r, rate: r.reach > 0 ? r.engagements / r.reach
      : null }))
    .sort((a, z) => z.engagements - a.engagements
      || a.date.localeCompare(z.date) || a.post.localeCompare(z.post))
    .slice(0, 10);
}

/** `#/insights/social/<platform>`: the same layout for one platform. */
export function PlatformPage(p: { platform: Platform }) {
  const api = useInsights();
  const { say, lang, soc, log, canAct } = api;
  const platform = p.platform;
  const name = say(`p.${platform}` as WordKey);
  const rows = soc?.rows ?? [];
  const mine = useMemo(() => rows.filter((r) => r.platform === platform),
    [rows, platform]);
  const hub = useMemo(() => hubOf(rows), [rows]);
  const own = useMemo(() => hubOf(mine), [mine]);
  const ph = platformOf(own, platform);
  const connected = liveConnections(log, "social")
    .includes(platform);
  const back = (
    <a className={c["link"]} href={hrefOf("insights", "social")}>
      {say("sh.backAll")}</a>);
  if (ph === null || soc === null) {
    return (
      <div className={l["page"]}>
        <PageHead title={name} lede={say("sh.lede")} />
        <Card as="section">
          <SectionHeader level={2} title={say("sh.offTitle",
            { platform: name })} />
          <p className={l["note"]}>{say("sh.offNote")}</p>
          {canAct ? (
            <div className={l["acts"]}>
              <a className={`${b.btn} ${b.primary}`}
                href={hrefOf("insights", "social", "connect", platform)}>
                {say("sh.connect")}</a></div>)
            : <p className={l["note"]}>{say("sh.readonly")}</p>}
        </Card>
        {back}
        <PageFoot />
      </div>);
  }
  const num = (n: number): string => formatCount(n, lang);
  const why = (id: string) => explainHub(`${id}:${platform}`, rows,
    { source: factsOf(api).source, lang });
  const posts = topPostsOf(mine, platform);
  const reading = platformReading(ph, hub, lang) ?? "";
  const postsCard = (
    <Card as="section" ariaLabel={say("sh.posts")}>
        <SectionHeader level={2} title={say("sh.posts")} />
      {posts.length === 0
        ? <p className={l["note"]}>{say("sh.noTitles")}</p> : (
          <div className={s["scroll"]} role="region" tabIndex={0}
            aria-label={say("sh.posts")}>
            <table className={l["table"]}>
              <thead><tr><th scope="col">{say("f.post")}</th>
                <th scope="col">{say("f.date")}</th>
                <th scope="col" className={s["num"]}>
                  {say("f.reach")}</th>
                <th scope="col" className={s["num"]}>
                  {say("f.engagements")}</th>
                <th scope="col" className={s["num"]}>
                  {say("f.rate")}</th></tr></thead>
              <tbody>{posts.map((r) => (
                <tr key={`${r.date}-${r.post}`}>
                <td>{postNameOf(r.post, say)}</td>
                  <td>{r.date}</td>
                  <td className={s["num"]}>{num(r.reach)}</td>
                  <td className={s["num"]}>{num(r.engagements)}</td>
                  <td className={s["num"]}>
                    <Cell why={why("rate")}>{pct(r.rate, lang)}</Cell>
                  </td></tr>))}</tbody>
            </table>
          </div>)}
    </Card>);
  return (
    <div className={l["page"]}>
      <PageHead title={name} lede={reading}
        actions={<ReportButtons api={api} data="social"
          doc={() => socialHubDoc(own, factsOf(api), platform)} />} />
      {connected && soc.origin === "demo"
        && <p role="note"><StatusChip tone="info">{say("sh.demoConn")}
        </StatusChip></p>}
      <SourceLine api={api} data={{ ...soc, rows: mine }} from={own.from}
        to={own.to} />
      <Dashboard api={api} hub={own} figs={ph} platform={platform}
        readings={reading === "" ? [] : [{ id: `platform:${platform}`,
          text: reading }]} extra={postsCard} />
      <p className={c["quiet"]}>
        {back}
        {connected && <DisconnectButton api={api} platform={platform}
          onDone={() => { location.hash = hrefOf("insights", "social"); }}
        />}
      </p>
      <PageFoot />
    </div>
  );
}

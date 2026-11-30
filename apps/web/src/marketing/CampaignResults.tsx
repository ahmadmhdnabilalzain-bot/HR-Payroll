import type { ReactNode } from "react";
import { Explainable } from "../components/explain";
import { DemoNote } from "./bits";
import { Tile } from "./CampaignBits";
import { countEx, pct, rateEx } from "./CampaignExplain";
import type { CampaignStats } from "./calc";
import type { MktCampaign } from "./model";
import type { Mkt } from "./useMarketing";
import type { WordKey } from "./words";
import s from "./marketing.module.css";

const CAP = 200;

/** What a sent campaign did: counts, rates, skips, the delivery log. */
export function CampaignResults(p: { mkt: Mkt; x: MktCampaign;
  stats: CampaignStats }) {
  const { mkt: m, x, stats: st } = p;
  const { say } = m;
  const social = x.channel === "social";
  const sub = m.name(x);
  const posts = m.w.posts.filter((y) => y.campaignId === x.id);
  const log = m.w.deliveries.filter((d) => d.campaignId === x.id);
  const count = (k: string, label: string, n: number, sum:
    WordKey, from: WordKey,
  rules: WordKey[], demo = true): ReactNode => (
    <Explainable explanation={countEx(m, { id: `cmp-${x.id}-${k}`,
      subject: sub, title: label, n, summary: say(sum), from: say(from),
      rules, demo })}>{n}</Explainable>);
  const rate = (k: string, label: string, part: number, whole: number,
    pl: string, wl: string, from: WordKey): ReactNode =>
    whole <= 0 ? (
      <>{say("core.notComputed")}</>) : (
      <Explainable explanation={rateEx(m, { id: `cmp-${x.id}-${k}`,
        subject: sub, title: label, part, whole, partLabel: pl,
        wholeLabel: wl, from: say(from) })}>{pct(part, whole)}
      </Explainable>);
  const noBase = say("cmp.r.noBase");
  const skipRows = (["no-address", "no-consent", "opted-out"] as const)
    .map((k) => [k, log.filter((d) => d.status === "skipped" &&
      d.reason === k).length] as const).filter(([, n]) => n > 0);
  return (
    <section className={s.panel} aria-label={say("cmp.r.title")}>
      <h2 className={s.h2}>{say("cmp.r.title")}</h2>
      <DemoNote text={say(social ? "cmp.r.honestSocial"
        : "cmp.r.honest")} />
      {social ? (
        posts.length === 0 ? <p className={s.muted}>{say("cmp.r.none")}</p>
          : (
            <ul className={s.tiles}>
              <Tile label={say("cmp.r.reach")}>
                {count("reach", say("cmp.r.reach"), st.reach,
                  "cmp.ex.postSum", "cmp.ex.fromPost", ["cmp.ex.ruleDemo"])}
              </Tile>
              <Tile label={say("cmp.r.engagements")}>
                {count("eng", say("cmp.r.engagements"), st.engagements,
                  "cmp.ex.postSum", "cmp.ex.fromPost", ["cmp.ex.ruleDemo"])}
              </Tile>
              <Tile label={say("cmp.r.postClicks")}>
                {count("pclicks", say("cmp.r.postClicks"),
                  posts.reduce((a, y) => a + y.clicks, 0),
                  "cmp.ex.postSum", "cmp.ex.fromPost", ["cmp.ex.ruleDemo"])}
              </Tile>
              <Tile label={say("cmp.r.engRate")}
                note={st.reach <= 0 ? noBase : undefined}>
                {rate("engrate", say("cmp.r.engRate"), st.engagements,
                  st.reach, say("cmp.r.engagements"), say("cmp.r.reach"),
                  "cmp.ex.fromPost")}</Tile>
              <Tile label={say("cmp.r.postClickRate")}
                note={st.reach <= 0 ? noBase : undefined}>
                {rate("pclickrate", say("cmp.r.postClickRate"),
                  posts.reduce((a, y) => a + y.clicks, 0), st.reach,
                  say("cmp.r.postClicks"), say("cmp.r.reach"),
                  "cmp.ex.fromPost")}</Tile>
            </ul>))
        : (
          <>
            <ul className={s.tiles}>
              <Tile label={say("cmp.r.delivered")}>
                {count("delivered", say("cmp.r.delivered"), st.delivered,
                  "cmp.ex.deliveredSum", "cmp.ex.fromLog",
                  ["cmp.ex.ruleConsent", "cmp.ex.ruleDemo"])}</Tile>
              <Tile label={say("cmp.r.skipped")}>
                {count("skipped", say("cmp.r.skipped"), st.skipped,
                  "cmp.ex.skippedSum", "cmp.ex.fromLog",
                  ["cmp.ex.ruleConsent"], false)}</Tile>
              <Tile label={say("cmp.r.opened")}>
                {count("opened", say("cmp.r.opened"), st.opened,
                  "cmp.ex.openedSum", "cmp.ex.fromLog",
                  ["cmp.ex.ruleDemo"])}</Tile>
              <Tile label={say("cmp.r.clicked")}>
                {count("clicked", say("cmp.r.clicked"), st.clicked,
                  "cmp.ex.clickedSum", "cmp.ex.fromLog",
                  ["cmp.ex.ruleDemo"])}</Tile>
              <Tile label={say("cmp.r.openRate")}
                note={st.delivered <= 0 ? noBase : undefined}>
                {rate("openrate", say("cmp.r.openRate"), st.opened,
                  st.delivered, say("cmp.r.opened"),
                  say("cmp.r.delivered"), "cmp.ex.fromLog")}</Tile>
              <Tile label={say("cmp.r.clickRate")}
                note={st.delivered <= 0 ? noBase : undefined}>
                {rate("clickrate", say("cmp.r.clickRate"), st.clicked,
                  st.delivered, say("cmp.r.clicked"),
                  say("cmp.r.delivered"), "cmp.ex.fromLog")}</Tile>
            </ul>
            <p className={s.muted}>{say("cmp.r.skipBy")}: {skipRows
              .length === 0 ? say("cmp.r.noSkip") : skipRows.map(
                ([k, n]) => say("cmp.aud.reason", { reason:
                  say(`core.skip.${k}`), n })).join("; ")}</p>
            <h3 className={s.h2}>{say("cmp.log.title")}</h3>
            {log.length === 0 ? <p className={s.muted}>{say("cmp.log.empty")}
            </p> : (
              <>
                {log.length > CAP && <p className={s.muted}>
                  {say("cmp.log.capped", { n: CAP, total: log.length })}
                </p>}
                <div className={s.scroll}>
                  <table className={s.table}>
                    <thead><tr>
                      <th scope="col">{say("cmp.log.name")}</th>
                      <th scope="col">{say("cmp.log.to")}</th>
                      <th scope="col">{say("cmp.log.status")}</th>
                      <th scope="col">{say("cmp.log.opened")}</th>
                      <th scope="col">{say("cmp.log.clicked")}</th>
                    </tr></thead>
                    <tbody>
                      {log.slice(0, CAP).map((d) => (
                        <tr key={d.id}>
                          <td>{d.name}</td>
                          <td dir="ltr">{d.to}</td>
                          <td>{d.status === "delivered"
                            ? say("cmp.log.delivered")
                            : say("cmp.log.skipped", { reason: d.reason ===
                              "" ? "" : say(`core.skip.${d.reason}`) })}</td>
                          <td>{say(d.opened ? "cmp.log.yes"
                            : "cmp.log.no")}</td>
                          <td>{say(d.clicked ? "cmp.log.yes"
                            : "cmp.log.no")}</td>
                        </tr>))}
                    </tbody>
                  </table>
                </div>
              </>)}
          </>)}
    </section>
  );
}

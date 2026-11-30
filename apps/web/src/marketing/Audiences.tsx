import { Explainable } from "../components/explain";
import b from "../ui/button.module.css";
import {
  audienceExplain, baseWord, filterSummary, peopleOf, reachOf,
} from "./audience-util";
import { AudienceConsent } from "./AudienceConsent";
import { AudienceNew } from "./AudienceNew";
import { AudienceOwn } from "./AudienceOwn";
import { AudienceSegment } from "./AudienceSegment";
import { Empty, Page, Tabs, mktHref } from "./bits";
import type { Mkt } from "./useMarketing";
import s from "./marketing.module.css";
import a from "./marketing-audiences.module.css";

const jump = (id: string): void => {
  document.getElementById(id)?.scrollIntoView?.({ block: "start" });
};

function Segments(p: { mkt: Mkt }) {
  const { mkt } = p;
  const { say, w } = mkt;
  return (
    <section className={a.section} id="aud-segments"
      aria-labelledby="aud-segments-h">
      <h2 className={s.h2} id="aud-segments-h">{say("aud.seg.h2")}</h2>
      {!mkt.crmOn && <p className={s.honest}>{say("aud.crmOff")}</p>}
      {w.segments.length === 0 ? <Empty text={say("aud.seg.empty")} /> : (
        <div className={s.scroll}>
          <table className={s.table}>
            <thead><tr>
              <th scope="col">{say("aud.seg.name")}</th>
              <th scope="col">{say("aud.seg.base")}</th>
              <th scope="col">{say("aud.seg.filter")}</th>
              <th scope="col" className={s.num}>{say("aud.seg.people")}</th>
              <th scope="col" className={s.num}>{say("aud.seg.email")}</th>
              <th scope="col" className={s.num}>
                {say("aud.seg.message")}</th>
            </tr></thead>
            <tbody>
              {w.segments.map((g) => {
                const people = peopleOf(mkt, g);
                const r = reachOf(mkt, people);
                return (
                  <tr key={g.id}>
                    <td><a className={a.rowName}
                      href={mktHref("audiences", "segments", g.id)}
                      aria-label={say("aud.seg.open",
                        { name: mkt.name(g) })}>{mkt.name(g)}</a></td>
                    <td>{say(baseWord(g.base))}</td>
                    <td>{filterSummary(mkt, g)}</td>
                    <td className={s.num}>
                      <Explainable explanation={audienceExplain(mkt,
                        `aud:${g.id}`, g, mkt.name(g))}>
                        {people.length}</Explainable></td>
                    <td className={s.num}>{r.email}</td>
                    <td className={s.num}>{r.message}</td>
                  </tr>);
              })}
            </tbody>
          </table>
        </div>)}
      <p className={s.muted}>{say("aud.reach.note")}</p>
      <AudienceNew mkt={mkt} />
    </section>
  );
}

function Overview(p: { mkt: Mkt }) {
  const { mkt } = p;
  const { say } = mkt;
  const nav: [string, string][] = [["aud-segments", "aud.nav.segments"],
    ["aud-own", "aud.nav.own"], ["aud-consent", "aud.nav.consent"]];
  return (
    <Page title={say("core.tab.audiences")}>
      <Tabs at="audiences" />
      <p className={s.muted}>{say("aud.intro")}</p>
      {!mkt.canWork && <p className={s.honest}>{say("aud.readonly")}</p>}
      <nav className={a.nav} aria-label={say("aud.nav")}>
        {nav.map(([id, k]) => (
          <button key={id} type="button" className={`${b.btn} ${b.quiet}`}
            onClick={() => jump(id)}>
            {say(k as "aud.nav.segments")}</button>))}
      </nav>
      <Segments mkt={mkt} />
      <AudienceOwn mkt={mkt} />
      <AudienceConsent mkt={mkt} />
    </Page>
  );
}

/** `#/marketing/audiences`: segments, our own list, the consent
 * register; `segments/<id>` is one segment's people. */
export function Audiences(p: { mkt: Mkt; rest: string[] }) {
  const [x, id] = p.rest;
  if (x === "segments" && id !== undefined) {
    return <AudienceSegment mkt={p.mkt} id={id} />;
  }
  return <Overview mkt={p.mkt} />;
}

import { ExplainLink, Explainable } from "../components/explain";
import {
  audienceExplain, baseWord, filterSummary, peopleOf, reachOf,
} from "./audience-util";
import { Empty, Page, mktHref } from "./bits";
import { consentWord } from "./AudienceOwn";
import type { Mkt } from "./useMarketing";
import s from "./marketing.module.css";
import a from "./marketing-audiences.module.css";

/** `#/marketing/audiences/segments/<id>`: who one segment holds. */
export function AudienceSegment(p: { mkt: Mkt; id: string }) {
  const { mkt } = p;
  const { say } = mkt;
  const seg = mkt.w.segments.find((x) => x.id === p.id);
  const back = <a className={a.anchorLink}
    href={mktHref("audiences")}>{say("aud.page.back")}</a>;
  if (seg === undefined) {
    return <Page title={say("core.tab.audiences")} actions={back}>
      <Empty text={say("aud.page.notFound")} /></Page>;
  }
  const people = peopleOf(mkt, seg);
  const r = reachOf(mkt, people);
  const ex = audienceExplain(mkt, `aud:${seg.id}`, seg, mkt.name(seg));
  return (
    <Page title={mkt.name(seg)} actions={back}>
      <p className={s.muted}>{say(baseWord(seg.base))}
        {" · "}{filterSummary(mkt, seg)}</p>
      {!mkt.crmOn && seg.base !== "own" &&
        <p className={s.honest}>{say("aud.crmOff")}</p>}
      <ul className={a.reach}>
        <li><Explainable explanation={ex}>
          <strong>{say("aud.preview.h", { n: people.length })}</strong>
        </Explainable></li>
        <li>{say("aud.reach.email", { n: r.email })}</li>
        <li>{say("aud.reach.message", { n: r.message })}</li>
        <li><ExplainLink explanation={ex}>{say("aud.why")}</ExplainLink>
        </li>
      </ul>
      <p className={s.muted}>{say("aud.reach.note")}</p>
      <h2 className={s.h2}>{say("aud.page.people")}</h2>
      {people.length === 0 ? <Empty text={say("aud.page.empty")} /> : (
        <div className={s.scroll}>
          <table className={s.table}>
            <thead><tr>
              <th scope="col">{say("aud.page.col.name")}</th>
              <th scope="col">{say("aud.page.col.company")}</th>
              <th scope="col">{say("aud.page.col.email")}</th>
              <th scope="col">{say("aud.page.col.message")}</th>
            </tr></thead>
            <tbody>
              {people.map((x) => (
                <tr key={`${x.origin}:${x.ref}`}>
                  <td>{x.name}</td>
                  <td>{x.company}</td>
                  <td>{consentWord(mkt, x, "email")}</td>
                  <td>{consentWord(mkt, x, "message")}</td>
                </tr>))}
            </tbody>
          </table>
        </div>)}
    </Page>
  );
}

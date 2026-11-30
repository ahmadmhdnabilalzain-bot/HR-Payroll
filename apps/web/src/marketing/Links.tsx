import { ExplainLink, Explainable } from "../components/explain";
import b from "../ui/button.module.css";
import { useToast } from "../ui/Toast";
import { mayEdit } from "./access";
import { DemoNote, Empty, Page, Tabs, mktHref } from "./bits";
import { campaignName } from "./form-util";
import { LinkBuilder } from "./LinkBuilder";
import {
  addressExplain, clicksExplain, copyText, paramsOf,
} from "./link-util";
import type { MktLink } from "./model";
import type { Mkt } from "./useMarketing";
import type { WordKey } from "./words";
import s from "./marketing.module.css";
import a from "./marketing-audiences.module.css";

/** Copy and add-a-demo-click for one link. */
function Actions(p: { mkt: Mkt; link: MktLink }) {
  const { mkt, link } = p;
  const { say } = mkt;
  const toast = useToast();
  const copy = (): void => {
    void copyText(link.url, document.getElementById(`lnk-${link.id}`))
      .then((ok) => toast.show(say(ok ? "lnk.copied" : "lnk.copyFail")));
  };
  return (
    <div className={a.btnRow}>
      <button type="button" className={`${b.btn} ${b.small}`}
        aria-label={say("lnk.copyFor", { name: link.label })}
        onClick={copy}>{say("lnk.copy")}</button>
      {mkt.canWork && (
        <button type="button" className={`${b.btn} ${b.small}`}
          aria-label={say("lnk.clickFor", { name: link.label })}
          onClick={() => {
            mkt.act({ type: "mkt-link-click", id: link.id, by: mkt.me,
              on: mkt.today });
            toast.show(say("lnk.clicked"));
          }}>{say("lnk.click")}</button>)}
    </div>
  );
}

function List(p: { mkt: Mkt }) {
  const { mkt } = p;
  const { say, w } = mkt;
  return (
    <Page title={say("core.tab.links")}>
      <Tabs at="links" />
      <p className={s.muted}>{say("lnk.intro")}</p>
      <DemoNote text={say("lnk.demo")} />
      {w.links.length === 0 ? <Empty text={say("lnk.empty")} /> : (
        <div className={s.scroll}>
          <table className={s.table}>
            <thead><tr>
              <th scope="col">{say("lnk.col.label")}</th>
              <th scope="col">{say("lnk.col.campaign")}</th>
              <th scope="col">{say("lnk.col.address")}</th>
              <th scope="col" className={s.num}>
                {say("lnk.col.clicks")}</th>
              <th scope="col">{say("lnk.col.actions")}</th>
            </tr></thead>
            <tbody>
              {w.links.map((l) => (
                <tr key={l.id}>
                  <td><a className={a.rowName}
                    href={mktHref("links", l.id)}
                    aria-label={say("lnk.open", { name: l.label })}>
                    {l.label}</a></td>
                  <td>{campaignName(mkt, l.campaignId) ||
                    say("lnk.none")}</td>
                  <td><code id={`lnk-${l.id}`} dir="ltr"
                    className={a.addr}>{l.url}</code></td>
                  <td className={s.num}>
                    <Explainable explanation={clicksExplain(mkt, l)}>
                      {l.clicks}</Explainable></td>
                  <td><Actions mkt={mkt} link={l} /></td>
                </tr>))}
            </tbody>
          </table>
        </div>)}
      <LinkBuilder mkt={mkt} id="" embedded />
    </Page>
  );
}

function Detail(p: { mkt: Mkt; id: string }) {
  const { mkt } = p;
  const { say } = mkt;
  const l = mkt.w.links.find((x) => x.id === p.id);
  const back = <a className={a.anchorLink} href={mktHref("links")}>
    {say("lnk.back")}</a>;
  if (l === undefined) {
    return <Page title={say("core.tab.links")} actions={back}>
      <Tabs at="links" /><Empty text={say("lnk.notFound")} /></Page>;
  }
  const ex = addressExplain(mkt, l);
  return (
    <Page title={l.label} actions={back}>
      <Tabs at="links" />
      <DemoNote text={say("lnk.demo")} />
      <dl className={a.parts}>
        <dt>{say("lnk.p.campaign")}</dt>
        <dd>{l.campaignId === "" ? say("lnk.none") : (
          <a href={mktHref("campaigns", l.campaignId)}>
            {campaignName(mkt, l.campaignId)}</a>)}</dd>
        <dt>{say("lnk.p.clicks")}</dt>
        <dd><Explainable explanation={clicksExplain(mkt, l)}>
          {l.clicks}</Explainable></dd>
        <dt>{say("lnk.p.address")}</dt>
        <dd><Explainable explanation={ex}>
          <code id={`lnk-${l.id}`} dir="ltr" className={a.addr}>
            {l.url}</code></Explainable></dd>
      </dl>
      <div className={s.actions}>
        <Actions mkt={mkt} link={l} />
        {mayEdit(mkt.access, mkt.me, l.owner) &&
          <a className={`${b.btn} ${b.quiet}`}
            href={mktHref("links", l.id, "edit")}>{say("lnk.edit")}</a>}
        <ExplainLink explanation={ex}>{say("lnk.p.why")}</ExplainLink>
      </div>
      <h2 className={s.h2}>{say("lnk.p.how")}</h2>
      <dl className={a.parts}>
        <dt>{say("lnk.p.part.base")}</dt><dd dir="ltr">{l.base}</dd>
        {(["source", "medium", "campaign", "term", "content"] as const)
          .map((k) => {
            const v = paramsOf(l).find(([n]) => n === `utm_${k}`)?.[1];
            return (
              <div key={k} style={{ display: "contents" }}>
                <dt>{say(`lnk.p.part.${k}` as WordKey)}</dt>
                <dd dir="ltr">{v ?? say("lnk.p.empty")}</dd>
              </div>);
          })}
      </dl>
    </Page>
  );
}

/** `#/marketing/links`: the list and the builder; `<id>` one link;
 * `<id>/edit` the builder on a saved link. */
export function Links(p: { mkt: Mkt; rest: string[] }) {
  const [x, y] = p.rest;
  if (x === undefined) return <List mkt={p.mkt} />;
  if (y === "edit") return <LinkBuilder mkt={p.mkt} id={x} />;
  return <Detail mkt={p.mkt} id={x} />;
}

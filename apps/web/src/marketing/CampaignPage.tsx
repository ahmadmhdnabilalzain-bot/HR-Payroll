import { useState } from "react";
import b from "../ui/button.module.css";
import { mayEdit } from "./access";
import { Empty, mktHref, Page, Tabs } from "./bits";
import { audienceName, channelLine, Preview, StatePill }
  from "./CampaignBits";
import { CampaignActions } from "./CampaignActions";
import { CampaignResults } from "./CampaignResults";
import { CampaignSpend } from "./CampaignSpend";
import { statsOf } from "./calc";
import type { MktCampaign } from "./model";
import { campaignProblems } from "./state";
import type { Mkt } from "./useMarketing";
import type { WordKey } from "./words";
import s from "./marketing.module.css";
import c from "./marketing-campaigns.module.css";

/** `#/marketing/campaigns/<id>`: one campaign, start to results. */
export function CampaignPage(p: { mkt: Mkt; id: string }) {
  const m = p.mkt;
  const { say } = m;
  const x = m.w.campaigns.find((y) => y.id === p.id);
  if (x === undefined) {
    return (
      <Page title={say("core.tab.campaigns")}>
        <Tabs at="campaigns" />
        <Empty text={say("cmp.missing")} />
        <a className={`${b.btn} ${b.quiet}`} href={mktHref("campaigns")}>
          {say("cmp.back")}</a>
      </Page>);
  }
  return <Loaded mkt={m} x={x} />;
}

function Loaded(p: { mkt: Mkt; x: MktCampaign }) {
  const { mkt: m, x } = p;
  const { say } = m;
  const stats = statsOf(m.w, x.id, m.crmLeads);
  const todo = campaignProblems(x, m.w);
  const mine = mayEdit(m.access, m.me, x.owner);
  const form = m.w.forms.find((f) => f.id === x.formId);
  const links = m.w.links.filter((l) => l.campaignId === x.id);
  const hist = m.w.history.filter((h) => h.recordKind === "campaign" &&
    h.recordId === x.id);
  const none = say("cmp.p.none");
  const [status, setStatus] = useState("");
  return (
    <Page title={m.name(x)} actions={<StatePill mkt={m} state={x.state} />}>
      <Tabs at="campaigns" />
      <a className={c.link} href={mktHref("campaigns")}>
        {say("cmp.back")}</a>
      <dl className={c.dl}>
        <dt>{say("cmp.p.owner")}</dt><dd>{m.who(x.owner)}</dd>
        <dt>{say("cmp.p.written")}</dt><dd>{m.day(x.on)}</dd>
        <dt>{say("cmp.p.channel")}</dt><dd>{channelLine(m, x)}</dd>
        <dt>{say("cmp.p.audience")}</dt><dd>{audienceName(m, x)}</dd>
        {x.scheduledOn !== "" && x.state === "scheduled" && (<>
          <dt>{say("cmp.p.scheduledOn")}</dt>
          <dd>{m.day(x.scheduledOn)}</dd></>)}
        {x.sentOn !== "" && (<>
          <dt>{say("cmp.p.sentOn")}</dt><dd>{m.day(x.sentOn)}</dd></>)}
        <dt>{say("cmp.p.utm")}</dt>
        <dd dir="ltr">{[x.utmSource, x.utmMedium, x.utmCampaign]
          .map((v) => v === "" ? "-" : v).join(" / ")}</dd>
        <dt>{say("cmp.p.landing")}</dt>
        <dd dir="ltr">{x.landing === "" ? none : x.landing}</dd>
        {x.note !== "" && (<>
          <dt>{say("cmp.p.note")}</dt><dd>{x.note}</dd></>)}
      </dl>
      {x.decidedBy !== "" && x.state !== "draft" && (
        <p className={s.muted}>{say("cmp.p.signed", {
          name: m.who(x.decidedBy), day: m.day(x.decidedOn) })}</p>)}
      {x.declineNote !== "" && x.state === "draft" && (
        <p className={s.honest} role="note">{say("cmp.p.declined", {
          name: m.who(x.decidedBy), note: x.declineNote })}</p>)}
      <Preview mkt={m} channel={x.channel} subject={x.subject}
        body={x.body} bodyAr={x.bodyAr} />
      {(x.state === "draft" || x.state === "waiting") && (
        <section className={s.panel} aria-label={say("cmp.ready.title")}>
          <h2 className={s.h2}>{say("cmp.ready.title")}</h2>
          {todo.length === 0 ? <span>{say("cmp.ready.ok")}</span> : (
            <>
              <span>{say("cmp.ready.todo")}</span>
              <ul className={c.checks}>
                {todo.map((k) => (
                  <li key={k}>{say(`cmp.ready.${k}` as WordKey)}</li>
                ))}</ul>
            </>)}
        </section>)}
      <CampaignActions mkt={m} x={x} ready={todo.length === 0}
        mine={mine} status={status} setStatus={setStatus} />
      {x.state === "sent" && (
        <CampaignResults mkt={m} x={x} stats={stats} />)}
      <CampaignSpend mkt={m} x={x} stats={stats} />
      <section className={s.panel}>
        <h2 className={s.h2}>{say("cmp.k.title")}</h2>
        <h3 className={s.muted}>{say("cmp.k.links")}</h3>
        {links.length === 0 ? <p className={s.muted}>{say("cmp.k.noLinks")}
        </p> : (
          <ul className={s.list}>
            {links.map((l) => (
              <li key={l.id} className={s.item}>
                <span className={s.itemMain}>
                  <a className={c.link} href={mktHref("links")}>
                    {l.label}</a>
                  <span className={s.when} dir="ltr">{l.url}</span>
                </span>
                <span className={s.when}>{say("cmp.k.clicks",
                  { n: l.clicks })}</span>
              </li>))}
          </ul>)}
        <a className={c.link} href={mktHref("links")}>
          {say("cmp.k.allLinks")}</a>
        <h3 className={s.muted}>{say("cmp.k.form")}</h3>
        {form === undefined ? <p className={s.muted}>{say("cmp.k.noForm")}
        </p> : <a className={c.link} href={mktHref("forms", form.id)}>
          {m.name(form)}</a>}
        <p>{say("cmp.k.captures", { n: stats.captured })}</p>
        <a className={c.link} href={mktHref("leads")}>
          {say("cmp.k.leads")}</a>
      </section>
      <section className={s.panel}>
        <h2 className={s.h2}>{say("cmp.h.title")}</h2>
        {hist.length === 0 ? <p className={s.muted}>{say("cmp.h.empty")}
        </p> : (
          <ol className={c.timeline}>
            {hist.map((h) => {
              const key = `cmp.h.${h.kind}` as WordKey;
              const what = say(key) === key ? h.kind : say(key);
              return (
                <li key={h.id}>{say("cmp.h.line", { day: m.day(h.on),
                  what, who: m.who(h.by) })}
                {h.text === "" ? "" : ` (${/^\d{4}-\d{2}-\d{2}$/
                  .test(h.text) ? m.day(h.text) : h.text})`}</li>);
            })}
          </ol>)}
      </section>
    </Page>
  );
}

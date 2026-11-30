import { useState } from "react";
import b from "../ui/button.module.css";
import { RowLink } from "../ui/RowLink";
import { Empty, mktHref, Page, Tabs } from "./bits";
import { audienceName, channelLine, StatePill } from "./CampaignBits";
import { CampaignForm } from "./CampaignForm";
import { CampaignPage } from "./CampaignPage";
import { CAMPAIGN_STATES, CHANNELS } from "./model";
import type { Mkt } from "./useMarketing";
import s from "./marketing.module.css";
import c from "./marketing-campaigns.module.css";

/** `#/marketing/campaigns/...`: the list, the form and the page. */
export function Campaigns(p: { mkt: Mkt; rest: string[] }) {
  const [a, b2] = p.rest;
  if (a === undefined) return <CampaignList mkt={p.mkt} />;
  if (a === "new") return <CampaignForm mkt={p.mkt}
    {...(b2 === undefined ? {} : { templateId: b2 })} />;
  if (b2 === "edit") return <CampaignForm mkt={p.mkt} id={a} />;
  return <CampaignPage mkt={p.mkt} id={a} />;
}

function CampaignList(p: { mkt: Mkt }) {
  const m = p.mkt;
  const { say } = m;
  const [st, setSt] = useState("");
  const [ch, setCh] = useState("");
  const [note, setNote] = useState("");
  const all = [...m.w.campaigns].sort((x, y) =>
    y.on.localeCompare(x.on) || y.id.localeCompare(x.id));
  const shown = all.filter((x) => (st === "" || x.state === st) &&
    (ch === "" || x.channel === ch));
  const due = m.w.campaigns.filter((x) => x.state === "scheduled" &&
    x.scheduledOn !== "" && x.scheduledOn <= m.today).length;
  const run = (): void => {
    m.act({ type: "mkt-run-due", by: m.me, on: m.today });
    setNote(say("cmp.run.done", { n: due }));
  };
  return (
    <Page title={say("core.tab.campaigns")}
      actions={m.canWork ? <a className={`${b.btn} ${b.primary}`}
        href={mktHref("campaigns", "new")}>{say("cmp.new")}</a> : null}>
      <Tabs at="campaigns" />
      <p className={s.muted}>{say("cmp.intro")}</p>
      {!m.canWork && <p className={s.honest}>{say("cmp.readOnly")}</p>}
      <div className={c.filters}>
        <label>{say("cmp.f.state")}
          <select value={st} onChange={(e) => setSt(e.target.value)}>
            <option value="">{say("cmp.f.all")}</option>
            {CAMPAIGN_STATES.map((x) => (
              <option key={x} value={x}>{say(`core.cs.${x}`)}</option>
            ))}</select></label>
        <label>{say("cmp.f.channel")}
          <select value={ch} onChange={(e) => setCh(e.target.value)}>
            <option value="">{say("cmp.f.all")}</option>
            {CHANNELS.map((x) => (
              <option key={x} value={x}>{say(`core.ch.${x}`)}</option>
            ))}</select></label>
      </div>
      <p className={s.muted} role="status">{say("cmp.count",
        { n: shown.length, total: all.length })}</p>
      {shown.length === 0
        ? <Empty text={say(all.length === 0 ? "cmp.noneAny"
          : "cmp.none")} />
        : <ul className={c.rows}>
          {shown.map((x) => {
            const day = x.state === "sent" && x.sentOn !== ""
              ? say("cmp.row.sent", { day: m.day(x.sentOn) })
              : x.scheduledOn !== "" && x.state === "scheduled"
                ? say("cmp.row.scheduled", { day: m.day(x.scheduledOn) })
                : say("cmp.row.written", { day: m.day(x.on) });
            return (
              <li key={x.id}>
                <RowLink href={mktHref("campaigns", x.id)}
                  className={c.row}>
                  <span className={c.rowMain}>
                    <span className={c.rowName}>{m.name(x)}</span>
                    <span className={c.rowMeta}>{channelLine(m, x)}
                    </span>
                    <span className={c.rowMeta}>{x.channel === "social" ||
                      x.segmentId === "" ? audienceName(m, x)
                      : say("cmp.row.audience",
                        { name: audienceName(m, x) })}</span>
                    <span className={c.rowMeta}>{day}. {say(
                      "cmp.row.owner", { name: m.who(x.owner) })}</span>
                  </span>
                  <StatePill mkt={m} state={x.state} />
                </RowLink>
              </li>);
          })}
        </ul>}
      {m.canManage ? (
        <section className={s.panel}>
          <h2 className={s.h2}>{say("cmp.run.title")}</h2>
          <p className={s.muted}>{say(due > 0 ? "cmp.run.what"
            : "cmp.run.none", { n: due, day: m.day(m.today) })}</p>
          <div className={s.actions}>
            <button type="button" className={`${b.btn} ${b.secondary}`}
              disabled={due === 0} onClick={run}>
              {say("cmp.run.title")}</button>
          </div>
          {note !== "" && <p className={c.status} role="status">{note}
          </p>}
        </section>)
        : m.canWork && <p className={s.muted}>{say("cmp.run.manager")}</p>}
    </Page>
  );
}

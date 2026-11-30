import { useState, type ReactNode } from "react";
import { Explainable } from "../components/explain";
import { Amt, DemoNote, Empty, Page, Tabs, mktHref } from "./bits";
import { attribute, funnelOf, statsOf } from "./calc";
import { cplReason, FUNNEL_KEYS, leadExplain, type FunnelKey } from
  "./LeadExplain";
import type { Mkt } from "./useMarketing";
import { EN, type WordKey } from "./words";
import s from "./marketing.module.css";
import e from "./marketing-events.module.css";

interface Cap {
  id: string; kind: "form" | "event"; who: string; email: string;
  fromId: string; fromName: string; campId: string; utm: string;
  on: string; consent: boolean; crm: string; leadId: string;
  cancelled: boolean;
}

/** Every capture: form submissions and event registrations. A
 * registration belongs to the campaign of its event (as calc.statsOf
 * counts it), so the table and the funnel agree. */
function capturesOf(m: Mkt): Cap[] {
  const { w } = m;
  const subs: Cap[] = w.submissions.map((x) => ({ id: x.id, kind: "form",
    who: x.name, email: x.email, fromId: x.formId,
    fromName: ((f) => f === undefined ? x.formId : m.name(f))(
      w.forms.find((y) => y.id === x.formId)),
    campId: x.campaignId || attribute(w, x.utmCampaign, x.formId),
    utm: [x.utmSource, x.utmMedium, x.utmCampaign].filter((t) =>
      t !== "").join(" / "), on: x.on, consent: x.consent, crm: x.crm,
    leadId: x.leadId, cancelled: false }));
  const regs: Cap[] = w.registrations.map((x) => {
    const ev = w.events.find((y) => y.id === x.eventId);
    return { id: x.id, kind: "event", who: x.name, email: x.email,
      fromId: x.eventId, fromName: ev === undefined ? x.eventId
        : m.title(ev), campId: ev?.campaignId ?? "", utm: x.utmCampaign,
      on: x.on, consent: x.consent, crm: x.crm, leadId: x.leadId,
      cancelled: x.state === "cancelled" };
  });
  return [...subs, ...regs].sort((a, b) => b.on.localeCompare(a.on) ||
    a.id.localeCompare(b.id));
}

function crmCell(m: Mkt, c: Cap): ReactNode {
  const { say } = m;
  const lead = c.leadId === "" ? undefined : m.crmLeads[c.leadId];
  let label: string;
  if (c.crm === "own") label = say("core.ls.kept");
  else if (lead !== undefined) {
    const k = `core.ls.${lead.state}`;
    label = k in EN ? say(k as WordKey) : lead.state;
  } else label = say(c.crm === "pending" ? "led.pending" : "led.inCrm");
  if (m.crmOn && lead !== undefined) {
    return <a className={e.link} href={`#/crm/leads/${c.leadId}`}
      aria-label={`${label}: ${say("led.open")}`}>{label}</a>;
  }
  return label;
}

/** `#/marketing/leads`: the funnel, cost per lead and attribution. */
export function Leads(p: { mkt: Mkt; rest: string[] }) {
  const m = p.mkt;
  const { say, w } = m;
  const [camp, setCamp] = useState("");
  const [src, setSrc] = useState("");
  const f = funnelOf(w, m.crmLeads);
  const why = cplReason(f);
  const caps = capturesOf(m).filter((c) =>
    (camp === "" || c.campId === camp) && (src === "" || c.kind === src));
  const rows = w.campaigns.filter((c) => camp === "" || c.id === camp)
    .map((c) => ({ c, st: statsOf(w, c.id, m.crmLeads) }));
  const tile = (k: FunnelKey): ReactNode => {
    const value = k === "spend" ? <Amt n={f.spend} />
      : k === "cpl" ? (f.cpl === null ? say("core.notComputed")
        : <Amt n={f.cpl} />) : f[k];
    return (
      <li key={k} className={s.tile}>
        <span>{say(`led.t.${k}` as WordKey)}</span>
        <span className={s.tileNum}>
          <Explainable explanation={leadExplain(m, k)}>{value}
          </Explainable></span>
        <span className={s.muted}>{k === "cpl" && why !== ""
          ? say(why) : say(`led.n.${k}` as WordKey)}</span>
      </li>);
  };
  return (
    <Page title={say("core.tab.leads")}>
      <Tabs at="leads" />
      <p className={s.muted}>{say("led.intro")}</p>
      <p className={s.honest}>{say("led.read")}</p>
      {m.crmOn ? null : <p className={s.honest} role="note">
        {say("led.noCrm")}</p>}
      <DemoNote />
      <h2 className={s.h2}>{say("led.funnel")}</h2>
      <ul className={s.tiles} aria-label={say("led.funnel")}>
        {FUNNEL_KEYS.map(tile)}
      </ul>
      <h2 className={s.h2}>{say("led.f.title")}</h2>
      <div className={e.filters}>
        <label className={s.field}>{say("led.f.campaign")}
          <select value={camp} onChange={(x) => setCamp(x.target.value)}>
            <option value="">{say("led.f.allCamp")}</option>
            {w.campaigns.map((c) => <option key={c.id} value={c.id}>
              {m.name(c)}</option>)}
          </select></label>
        <label className={s.field}>{say("led.f.source")}
          <select value={src} onChange={(x) => setSrc(x.target.value)}>
            <option value="">{say("led.f.allSrc")}</option>
            <option value="form">{say("led.f.form")}</option>
            <option value="event">{say("led.f.event")}</option>
          </select></label>
      </div>
      <h2 className={s.h2}>{say("led.by.title")}</h2>
      {rows.length === 0 ? <Empty text={say("led.by.empty")} /> : (
        <div className={s.scroll}>
          <table className={s.table}>
            <caption className="visually-hidden">{say("led.by.title")}
            </caption>
            <thead><tr>
              {(["campaign", "channel", "delivered", "reach", "opened",
                "clicked", "captured", "qualified", "converted", "spend",
                "cpl"] as const).map((k) => <th key={k} scope="col">
                {say(`led.c.${k}` as WordKey)}</th>)}
            </tr></thead>
            <tbody>
              {rows.map(({ c, st }) => (
                <tr key={c.id}>
                  <td><a className={e.link}
                    href={mktHref("campaigns", c.id)}>{m.name(c)}</a></td>
                  <td>{say(`core.ch.${c.channel}` as WordKey)}</td>
                  <td className={e.cellNum}>{st.delivered}</td>
                  <td className={e.cellNum}>{st.reach}</td>
                  <td className={e.cellNum}>{st.opened}</td>
                  <td className={e.cellNum}>{st.clicked}</td>
                  <td className={e.cellNum}>{st.captured}</td>
                  <td className={e.cellNum}>{st.qualified}</td>
                  <td className={e.cellNum}>{st.converted}</td>
                  <td className={e.cellNum}><Amt n={st.spend} /></td>
                  <td className={e.cellNum}>{st.cpl === null
                    ? say("core.notComputed") : <Amt n={st.cpl} />}</td>
                </tr>))}
            </tbody>
          </table>
        </div>)}
      <h2 className={s.h2}>{say("led.cap.title")}</h2>
      <p className={s.muted}>{say("led.cap.intro")}</p>
      {caps.length === 0 ? <Empty text={say(camp === "" && src === ""
        ? "led.cap.empty" : "led.cap.emptyFiltered")} /> : (
        <div className={s.scroll}>
          <table className={s.table}>
            <caption className="visually-hidden">{say("led.cap.title")}
            </caption>
            <thead><tr>
              {(["who", "from", "attr", "utm", "date", "consent",
                "crm"] as const).map((k) => <th key={k} scope="col">
                {say(`led.c.${k}` as WordKey)}</th>)}
            </tr></thead>
            <tbody>
              {caps.map((c) => {
                const cc = w.campaigns.find((x) => x.id === c.campId);
                return (
                  <tr key={c.id}>
                    <td>{c.who}<span className={e.sub}>{c.email}</span>
                    </td>
                    <td><span className={e.sub}>
                      {say(`led.kind.${c.kind}` as WordKey)}</span>
                    <a className={e.link} href={mktHref(c.kind === "form"
                      ? "forms" : "events", c.fromId)}>{c.fromName}</a>
                    {c.cancelled ? <span className={e.sub}>
                      {say("core.rs.cancelled")}</span> : null}</td>
                    <td>{cc === undefined ? say("led.notAttr")
                      : <a className={e.link}
                        href={mktHref("campaigns", cc.id)}>
                        {m.name(cc)}</a>}</td>
                    <td dir="ltr">{c.utm === "" ? say("led.utm.none")
                      : c.utm}</td>
                    <td>{m.day(c.on)}</td>
                    <td>{say(c.consent ? "led.yes" : "led.no")}</td>
                    <td>{crmCell(m, c)}</td>
                  </tr>);
              })}
            </tbody>
          </table>
        </div>)}
    </Page>
  );
}

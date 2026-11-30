import { ExplainLink, Explainable } from "../components/explain";
import b from "../ui/button.module.css";
import { useToast } from "../ui/Toast";
import { mayEdit } from "./access";
import { Empty, Page, Pill, Tabs, mktHref } from "./bits";
import { FormEdit } from "./FormEdit";
import { FormCaptures, FormTest } from "./FormTest";
import {
  campaignName, capturesExplain, capturesOf, eventName,
} from "./form-util";
import type { MktForm, MktSubmission } from "./model";
import type { Mkt } from "./useMarketing";
import type { WordKey } from "./words";
import s from "./marketing.module.css";
import a from "./marketing-audiences.module.css";

const lastOn = (xs: MktSubmission[]): string =>
  xs.reduce((m, x) => x.on > m ? x.on : m, "");

function List(p: { mkt: Mkt }) {
  const { mkt } = p;
  const { say, w } = mkt;
  const add = mkt.canWork ? <a className={`${b.btn} ${b.primary}`}
    href={mktHref("forms", "new")}>{say("frm.b.new")}</a> : null;
  return (
    <Page title={say("core.tab.forms")} actions={add}>
      <Tabs at="forms" />
      <p className={s.muted}>{say("frm.intro")}</p>
      {!mkt.canWork && <p className={s.honest}>{say("frm.readonly")}</p>}
      {w.forms.length === 0 ? <Empty text={say("frm.empty")} /> : (
        <div className={s.scroll}>
          <table className={s.table}>
            <thead><tr>
              <th scope="col">{say("frm.col.name")}</th>
              <th scope="col">{say("frm.col.state")}</th>
              <th scope="col">{say("frm.col.campaign")}</th>
              <th scope="col">{say("frm.col.event")}</th>
              <th scope="col" className={s.num}>
                {say("frm.col.captures")}</th>
              <th scope="col">{say("frm.col.last")}</th>
            </tr></thead>
            <tbody>
              {w.forms.map((f) => {
                const caps = capturesOf(mkt, f.id);
                const last = lastOn(caps);
                return (
                  <tr key={f.id}>
                    <td><a className={a.rowName}
                      href={mktHref("forms", f.id)}
                      aria-label={say("frm.open", { name: mkt.name(f) })}>
                      {mkt.name(f)}</a></td>
                    <td><Pill kind={f.state === "live" ? "won" : "lost"}>
                      {say(f.state === "live" ? "frm.live"
                        : "frm.paused")}</Pill></td>
                    <td>{campaignName(mkt, f.campaignId) ||
                      say("frm.none")}</td>
                    <td>{eventName(mkt, f.eventId) || say("frm.none")}</td>
                    <td className={s.num}>
                      <Explainable explanation={capturesExplain(mkt, f)}>
                        {caps.length}</Explainable></td>
                    <td>{last === "" ? say("frm.noCapture")
                      : mkt.day(last)}</td>
                  </tr>);
              })}
            </tbody>
          </table>
        </div>)}
    </Page>
  );
}

const ASKS: [keyof MktForm | "", WordKey][] = [["", "frm.asks.name"],
  ["", "frm.asks.email"], ["askPhone", "frm.asks.phone"],
  ["askCompany", "frm.asks.company"], ["askMessage", "frm.asks.message"]];

/** The public form as a visitor would see it: a labelled preview. */
function Preview(p: { mkt: Mkt; form: MktForm }) {
  const { say } = p.mkt;
  const f = p.form;
  const text = p.mkt.lang === "ar" && f.consentTextAr !== ""
    ? f.consentTextAr : f.consentText;
  return (
    <div className={a.preBox} role="group"
      aria-label={say("frm.preview.h")}>
      <span className={a.preTag}>{say("frm.preview.h")}</span>
      <p className={s.muted}>{say("frm.preview.note")}</p>
      {ASKS.filter(([k]) => k === "" || f[k] === true).map(([, k]) => (
        <div key={k} className={a.fakeField}>
          <span>{say(k)}</span><span className={a.fakeBox} /></div>))}
      <div className={a.check}>
        <input type="checkbox" disabled aria-label={text} />
        <span>{text}</span></div>
    </div>
  );
}

function Detail(p: { mkt: Mkt; id: string }) {
  const { mkt } = p;
  const { say } = mkt;
  const toast = useToast();
  const f = mkt.w.forms.find((x) => x.id === p.id);
  const back = <a className={a.anchorLink} href={mktHref("forms")}>
    {say("frm.back")}</a>;
  if (f === undefined) {
    return <Page title={say("core.tab.forms")} actions={back}>
      <Tabs at="forms" /><Empty text={say("frm.notFound")} /></Page>;
  }
  const caps = capturesOf(mkt, f.id);
  const setState = (state: "live" | "paused"): void => {
    mkt.act({ type: "mkt-form-state", id: f.id, state, by: mkt.me,
      on: mkt.today });
    toast.show(say(state === "paused" ? "frm.paused.done"
      : "frm.resumed.done"));
  };
  const may = mayEdit(mkt.access, mkt.me, f.owner);
  const camp = campaignName(mkt, f.campaignId);
  const evt = eventName(mkt, f.eventId);
  const ex = capturesExplain(mkt, f);
  return (
    <Page title={mkt.name(f)} actions={back}>
      <Tabs at="forms" />
      <div className={s.actions}>
        <Pill kind={f.state === "live" ? "won" : "lost"}>
          {say(f.state === "live" ? "frm.live" : "frm.paused")}</Pill>
        {may && <a className={`${b.btn} ${b.quiet}`}
          href={mktHref("forms", f.id, "edit")}>{say("frm.b.edit")}</a>}
        {mkt.canManage && <button type="button" className={b.btn}
          onClick={() => setState(f.state === "live" ? "paused"
            : "live")}>
          {say(f.state === "live" ? "frm.pause" : "frm.resume")}
        </button>}
      </div>
      {!mkt.canManage &&
        <p className={s.muted}>{say("frm.managerOnly")}</p>}
      {f.state === "paused" &&
        <p className={s.honest}>{say("frm.pausedNote")}</p>}
      <dl className={a.parts}>
        <dt>{say("frm.col.campaign")}</dt>
        <dd>{f.campaignId === "" ? say("frm.none") : (
          <a href={mktHref("campaigns", f.campaignId)}>{camp}</a>)}</dd>
        <dt>{say("frm.col.event")}</dt>
        <dd>{f.eventId === "" ? say("frm.none") : (
          <a href={mktHref("events", f.eventId)}>{evt}</a>)}</dd>
        <dt>{say("frm.asks")}</dt>
        <dd>{ASKS.filter(([k]) => k === "" || f[k] === true)
          .map(([, k]) => say(k)).join(", ")}</dd>
        <dt>{say("frm.col.captures")}</dt>
        <dd><Explainable explanation={ex}>{caps.length}</Explainable>
          {" "}<ExplainLink explanation={ex}>{say("frm.cap.why")}
          </ExplainLink></dd>
      </dl>
      <h2 className={s.h2}>{say("frm.preview.h")}</h2>
      <Preview mkt={mkt} form={f} />
      <FormTest mkt={mkt} form={f} />
      <FormCaptures mkt={mkt} form={f} />
    </Page>
  );
}

/** `#/marketing/forms`: the list, a form's page, new and edit. */
export function Forms(p: { mkt: Mkt; rest: string[] }) {
  const [x, y] = p.rest;
  if (x === undefined) return <List mkt={p.mkt} />;
  if (x === "new") return <FormEdit mkt={p.mkt} id="" />;
  if (y === "edit") return <FormEdit mkt={p.mkt} id={x} />;
  return <Detail mkt={p.mkt} id={x} />;
}

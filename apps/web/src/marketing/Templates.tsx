import { useState } from "react";
import { navigate } from "../demo/route";
import b from "../ui/button.module.css";
import { Empty, Field, mktHref, Page, Tabs } from "./bits";
import { Preview } from "./CampaignBits";
import type { Channel, MktTemplate } from "./model";
import { CHANNELS } from "./model";
import type { Mkt } from "./useMarketing";
import s from "./marketing.module.css";
import c from "./marketing-campaigns.module.css";

/** `#/marketing/templates/...`: the list, a new one, or one opened. */
export function Templates(p: { mkt: Mkt; rest?: string[] }) {
  const [a] = p.rest ?? [];
  if (a === undefined) return <TemplateList mkt={p.mkt} />;
  return <TemplateEditor mkt={p.mkt} id={a === "new" ? undefined : a} />;
}

function TemplateList(p: { mkt: Mkt }) {
  const m = p.mkt;
  const { say } = m;
  return (
    <Page title={say("core.tab.templates")}
      actions={m.canWork ? <a className={`${b.btn} ${b.primary}`}
        href={mktHref("templates", "new")}>{say("tpl.new")}</a> : null}>
      <Tabs at="templates" />
      <p className={s.muted}>{say("tpl.intro")}</p>
      {!m.canWork && <p className={s.honest}>{say("tpl.readOnly")}</p>}
      {CHANNELS.map((ch) => {
        const list = m.w.templates.filter((t) => t.channel === ch);
        return (
          <section key={ch} className={s.panel}
            aria-label={say(`core.ch.${ch}`)}>
            <h2 className={s.h2}>{say(`core.ch.${ch}`)}</h2>
            {list.length === 0 ? <Empty text={say("tpl.empty")} /> : (
              <ul className={c.rows}>
                {list.map((t) => (
                  <li key={t.id} className={c.tplRow}>
                    <span className={c.rowMain}>
                      <a className={`${c.link} ${c.rowName}`}
                        href={mktHref("templates", t.id)}>{m.name(t)}</a>
                      <span className={c.rowMeta}>{ch === "email"
                        ? t.subject === "" ? say("tpl.noSubject")
                          : t.subject : t.body}</span>
                    </span>
                    {m.canWork && (
                      <a className={`${b.btn} ${b.secondary}`}
                        aria-label={say("tpl.useFor", { name: m.name(t) })}
                        href={mktHref("campaigns", "new", t.id)}>
                        {say("tpl.use")}</a>)}
                  </li>))}
              </ul>)}
          </section>);
      })}
    </Page>
  );
}

interface Draft { name: string; nameAr: string; channel: Channel;
  subject: string; body: string; bodyAr: string }

const fromTemplate = (t: MktTemplate | undefined): Draft => t === undefined
  ? { name: "", nameAr: "", channel: "email", subject: "", body: "",
    bodyAr: "" } : { name: t.name, nameAr: t.nameAr, channel: t.channel,
    subject: t.subject, body: t.body, bodyAr: t.bodyAr };

function TemplateEditor(p: { mkt: Mkt; id: string | undefined }) {
  const m = p.mkt;
  const { say } = m;
  const old = p.id === undefined ? undefined
    : m.w.templates.find((t) => t.id === p.id);
  const [d, setD] = useState<Draft>(fromTemplate(old));
  const [tried, setTried] = useState(false);
  const [saved, setSaved] = useState(false);
  const back = mktHref("templates");
  if (p.id !== undefined && old === undefined) {
    return (
      <Page title={say("core.tab.templates")}><Tabs at="templates" />
        <Empty text={say("tpl.missing")} />
        <a className={`${b.btn} ${b.quiet}`} href={back}>
          {say("tpl.back")}</a></Page>);
  }
  const title = old === undefined ? say("tpl.form.new")
    : say("tpl.form.edit", { name: m.name(old) });
  const errors = [d.name.trim() === "" ? say("tpl.err.name") : "",
    d.body.trim() === "" ? say("tpl.err.body") : ""]
    .filter((x) => x !== "");
  const set = <K extends keyof Draft>(k: K, v: Draft[K]): void => {
    setSaved(false);
    setD((o) => ({ ...o, [k]: v }));
  };
  const save = (): void => {
    setTried(true);
    if (errors.length > 0) return;
    m.act({ type: "mkt-template-save", template: { id: p.id ?? "",
      name: d.name.trim(), nameAr: d.nameAr.trim(), channel: d.channel,
      subject: d.channel === "email" ? d.subject.trim() : "",
      body: d.body.trim(), bodyAr: d.bodyAr.trim() },
    by: m.me, on: m.today });
    if (p.id === undefined) navigate("marketing", "templates");
    else setSaved(true);
  };
  return (
    <Page title={title}>
      <Tabs at="templates" />
      <a className={c.link} href={back}>{say("tpl.back")}</a>
      {m.canWork ? (
        <form className={s.form} noValidate onSubmit={(e) => {
          e.preventDefault(); save(); }}>
          <Field label={say("tpl.l.channel")}>
            <select value={d.channel} onChange={(e) => set("channel",
              e.target.value as Channel)}>
              {CHANNELS.map((x) => (
                <option key={x} value={x}>{say(`core.ch.${x}`)}</option>
              ))}</select></Field>
          <Field label={`${say("tpl.l.name")} *`}>
            <input value={d.name} aria-required
              onChange={(e) => set("name", e.target.value)} /></Field>
          <Field label={say("tpl.l.nameAr")}>
            <input value={d.nameAr} dir="rtl" lang="ar"
              onChange={(e) => set("nameAr", e.target.value)} /></Field>
          {d.channel === "email" && (
            <Field label={say("tpl.l.subject")}>
              <input value={d.subject}
                onChange={(e) => set("subject", e.target.value)} />
            </Field>)}
          <Field label={`${say("tpl.l.body")} *`}
            hint={say("tpl.help")}>
            <textarea value={d.body}
              onChange={(e) => set("body", e.target.value)} /></Field>
          <Field label={say("tpl.l.bodyAr")}>
            <textarea value={d.bodyAr} dir="rtl" lang="ar"
              onChange={(e) => set("bodyAr", e.target.value)} /></Field>
          <p className={s.muted}>{say("tpl.keep")}</p>
          {tried && errors.length > 0 && (
            <div role="alert">
              <strong>{say("tpl.err.title")}</strong>
              <ul className={c.problems}>
                {errors.map((x) => <li key={x}>{x}</li>)}</ul>
            </div>)}
          <div className={s.actions}>
            <button type="submit" className={`${b.btn} ${b.primary}`}>
              {say("tpl.save")}</button>
            <a className={`${b.btn} ${b.quiet}`} href={back}>
              {say("core.cancel")}</a>
          </div>
          {saved && <p className={c.status} role="status">
            {say("tpl.saved")}</p>}
        </form>) : <p className={s.honest}>{say("tpl.readOnly")}</p>}
      <Preview mkt={m} channel={d.channel} subject={d.subject}
        body={d.body} bodyAr={d.bodyAr} />
    </Page>
  );
}

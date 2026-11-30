import { useState } from "react";
import { navigate } from "../demo/route";
import b from "../ui/button.module.css";
import { mayEdit } from "./access";
import { addressOk, audienceOf, ownPeople, planSend } from "./calc";
import { Empty, Field, Page, Tabs } from "./bits";
import { Preview } from "./CampaignBits";
import type { Channel, MktCampaign, Platform } from "./model";
import { CHANNELS, PLATFORMS } from "./model";
import { campaignProblems } from "./state";
import type { Mkt } from "./useMarketing";
import { slug } from "./util";
import type { WordKey } from "./words";
import s from "./marketing.module.css";
import c from "./marketing-campaigns.module.css";

interface Draft {
  name: string; nameAr: string; channel: Channel;
  platform: Platform | ""; templateId: string; segmentId: string;
  formId: string; subject: string; body: string; bodyAr: string;
  utmSource: string; utmMedium: string; utmCampaign: string;
  landing: string; note: string;
}

const BLANK: Draft = { name: "", nameAr: "", channel: "email",
  platform: "", templateId: "", segmentId: "", formId: "", subject: "",
  body: "", bodyAr: "", utmSource: "", utmMedium: "", utmCampaign: "",
  landing: "", note: "" };

/** What the UTM fields hold when left empty. */
function utmDefaults(d: Draft): { source: string; medium: string;
  campaign: string } {
  return {
    source: d.channel === "email" ? "newsletter"
      : d.channel === "message" ? "message"
        : d.platform === "" ? "social" : d.platform,
    medium: d.channel, campaign: slug(d.name) };
}

/** `#/marketing/campaigns/new[/<template>]` and `.../<id>/edit`. */
export function CampaignForm(p: { mkt: Mkt; id?: string;
  templateId?: string }) {
  const m = p.mkt;
  const old = p.id === undefined ? undefined
    : m.w.campaigns.find((x) => x.id === p.id);
  const tpl = p.templateId === undefined ? undefined
    : m.w.templates.find((x) => x.id === p.templateId);
  const start: Draft = old !== undefined ? { name: old.name,
    nameAr: old.nameAr, channel: old.channel, platform: old.platform,
    templateId: old.templateId, segmentId: old.segmentId,
    formId: old.formId, subject: old.subject, body: old.body,
    bodyAr: old.bodyAr, utmSource: old.utmSource,
    utmMedium: old.utmMedium, utmCampaign: old.utmCampaign,
    landing: old.landing, note: old.note }
    : tpl !== undefined ? { ...BLANK, channel: tpl.channel,
      templateId: tpl.id, subject: tpl.subject, body: tpl.body,
      bodyAr: tpl.bodyAr } : BLANK;
  const [d, setD] = useState<Draft>(start);
  const [tried, setTried] = useState(false);
  const { say } = m;
  const title = say(p.id === undefined ? "cmp.form.new" : "cmp.form.edit");
  const back = "#/marketing/campaigns";
  const wall = (text: string) => (
    <Page title={title}><Tabs at="campaigns" />
      <Empty text={text} />
      <a className={`${b.btn} ${b.quiet}`} href={back}>
        {say("cmp.back")}</a></Page>);
  if (p.id !== undefined && old === undefined) return wall(
    say("cmp.missing"));
  if (!m.canWork) return wall(say("cmp.readOnly"));
  if (old !== undefined && old.state !== "draft") return wall(say(
    "cmp.form.notDraft", { state: say(`core.cs.${old.state}`) }));
  if (old !== undefined && !mayEdit(m.access, m.me, old.owner)) {
    return wall(say("cmp.form.notYours"));
  }
  const def = utmDefaults(d);
  const eff = { utmSource: d.utmSource.trim() === "" ? def.source
    : slug(d.utmSource), utmMedium: d.utmMedium.trim() === ""
    ? def.medium : slug(d.utmMedium), utmCampaign:
    d.utmCampaign.trim() === "" ? def.campaign : slug(d.utmCampaign) };
  const social = d.channel === "social";
  const seg = m.w.segments.find((x) => x.id === d.segmentId);
  const plan = seg === undefined || social ? [] : planSend(audienceOf(
    seg, m.crmPeople, ownPeople(m.w)), d.channel, m.w.consents);
  const skipped = plan.filter((r) => r.status === "skipped");
  const reasons = (["no-address", "no-consent", "opted-out"] as const)
    .map((k) => [k, skipped.filter((r) => r.reason === k).length] as const)
    .filter(([, n]) => n > 0).map(([k, n]) => say("cmp.aud.reason",
      { reason: say(`core.skip.${k}`), n })).join("; ");
  const probe: MktCampaign = { id: p.id ?? "", name: d.name.trim(),
    nameAr: d.nameAr, channel: d.channel, platform: social ? d.platform
      : "", subject: d.channel === "email" ? d.subject.trim() : "",
    body: d.body.trim(), bodyAr: d.bodyAr, templateId: d.templateId,
    segmentId: social ? "" : d.segmentId, formId: d.formId,
    ...eff, landing: d.landing.trim(), scheduledOn: "", state: "draft",
    owner: old?.owner ?? m.me, on: old?.on ?? m.today, note: d.note,
    decidedBy: "", decidedOn: "", declineNote: "", sentOn: "" };
  const todo = campaignProblems(probe, m.w);
  const errors = [
    d.name.trim() === "" ? say("cmp.err.name") : "",
    d.landing.trim() !== "" && !addressOk(d.landing)
      ? say("cmp.err.landing") : "",
    eff.utmCampaign !== "" && m.w.campaigns.some((c) =>
      c.utmCampaign === eff.utmCampaign && c.id !== (p.id ?? "") &&
      c.state !== "cancelled")
      ? say("cmp.err.utmDup") : ""].filter((x) => x !== "");
  const set = <K extends keyof Draft>(k: K, v: Draft[K]): void =>
    setD((o) => ({ ...o, [k]: v }));
  const pickTemplate = (id: string): void => {
    const t = m.w.templates.find((x) => x.id === id);
    if (t === undefined) { set("templateId", ""); return; }
    setD((o) => ({ ...o, templateId: id, channel: t.channel,
      subject: t.subject, body: t.body, bodyAr: t.bodyAr }));
  };
  const save = (): void => {
    setTried(true);
    if (errors.length > 0) return;
    m.act({ type: "mkt-campaign-save", campaign: { id: p.id ?? "",
      name: d.name.trim(), nameAr: d.nameAr.trim(), channel: d.channel,
      platform: social ? d.platform : "", subject: d.subject.trim(),
      body: d.body.trim(), bodyAr: d.bodyAr.trim(),
      templateId: d.templateId, segmentId: social ? "" : d.segmentId,
      formId: d.formId, ...eff, landing: d.landing.trim(),
      note: d.note.trim() }, by: m.me, on: m.today });
    if (p.id === undefined) navigate("marketing", "campaigns");
    else navigate("marketing", "campaigns", p.id);
  };
  const templates = m.w.templates.filter((t) => t.channel === d.channel);
  return (
    <Page title={title}>
      <Tabs at="campaigns" />
      <form className={s.form} noValidate onSubmit={(e) => {
        e.preventDefault(); save(); }}>
        <Field label={`${say("cmp.l.name")} *`}>
          <input value={d.name} aria-required
            onChange={(e) => set("name", e.target.value)} /></Field>
        <Field label={say("cmp.l.nameAr")}>
          <input value={d.nameAr} dir="rtl" lang="ar"
            onChange={(e) => set("nameAr", e.target.value)} /></Field>
        <div className={s.grid2}>
          <Field label={say("cmp.l.channel")}>
            <select value={d.channel} onChange={(e) => setD((o) => ({
              ...o, channel: e.target.value as Channel,
              templateId: "" }))}>
              {CHANNELS.map((x) => (
                <option key={x} value={x}>{say(`core.ch.${x}`)}</option>
              ))}</select></Field>
          {social && (
            <Field label={say("cmp.l.platform")}>
              <select value={d.platform} onChange={(e) => set("platform",
                e.target.value as Platform | "")}>
                <option value="">{say("cmp.l.platformPick")}</option>
                {PLATFORMS.map((x) => (
                  <option key={x} value={x}>{say(`core.pl.${x}`)}</option>
                ))}</select></Field>)}
        </div>
        <Field label={say("cmp.l.template")}
          hint={say("cmp.l.templateHint")}>
          <select value={d.templateId}
            onChange={(e) => pickTemplate(e.target.value)}>
            <option value="">{say("cmp.l.templateNone")}</option>
            {templates.map((t) => (
              <option key={t.id} value={t.id}>{m.name(t)}</option>
            ))}</select></Field>
        {social ? <p className={s.muted}>{say("cmp.social.noAudience")}</p>
          : (
            <>
              <Field label={say("cmp.l.audience")}>
                <select value={d.segmentId}
                  onChange={(e) => set("segmentId", e.target.value)}>
                  <option value="">{say("cmp.l.audiencePick")}</option>
                  {m.w.segments.map((x) => (
                    <option key={x.id} value={x.id}>{m.name(x)}</option>
                  ))}</select></Field>
              <div className={s.panel} aria-live="polite">
                <strong>{say("cmp.aud.live")}</strong>
                {seg === undefined
                  ? <span className={s.muted}>{say("cmp.aud.none")}</span>
                  : plan.length === 0
                    ? <span className={s.muted}>{say("cmp.aud.empty")}
                    </span>
                    : (
                      <>
                        <span>{say("cmp.aud.size", { n: plan.length })}
                        </span>
                        <span>{say("cmp.aud.reach",
                          { n: plan.length - skipped.length })}</span>
                        <span>{skipped.length === 0
                          ? say("cmp.aud.allOk")
                          : say("cmp.aud.skip", { n: skipped.length,
                            reasons })}</span>
                      </>)}
                <span className={s.muted}>{say("cmp.aud.demo")}</span>
              </div>
            </>)}
        {d.channel === "email" && (
          <Field label={say("cmp.l.subject")}>
            <input value={d.subject}
              onChange={(e) => set("subject", e.target.value)} /></Field>)}
        <Field label={`${say("cmp.l.body")} *`}>
          <textarea value={d.body}
            onChange={(e) => set("body", e.target.value)} /></Field>
        <Field label={say("cmp.l.bodyAr")}>
          <textarea value={d.bodyAr} dir="rtl" lang="ar"
            onChange={(e) => set("bodyAr", e.target.value)} /></Field>
        <Field label={say("cmp.l.form")}>
          <select value={d.formId}
            onChange={(e) => set("formId", e.target.value)}>
            <option value="">{say("cmp.l.formNone")}</option>
            {m.w.forms.map((x) => (
              <option key={x.id} value={x.id}>{m.name(x)}</option>
            ))}</select></Field>
        <div className={s.grid2}>
          {([["utmSource", "cmp.l.utmSource", def.source],
            ["utmMedium", "cmp.l.utmMedium", def.medium],
            ["utmCampaign", "cmp.l.utmCampaign", def.campaign]] as
            [keyof Draft, WordKey, string][]).map(([k, w, v]) => (
            <Field key={k} label={say(w)}
              hint={say("cmp.l.utmHint", { value: v === "" ? "-" : v })}>
              <input value={d[k]} dir="ltr" onChange={(e) =>
                set(k, e.target.value)} /></Field>))}
        </div>
        <Field label={say("cmp.l.landing")}
          hint={say("cmp.l.landingHint")}>
          <input value={d.landing} dir="ltr" inputMode="url"
            onChange={(e) => set("landing", e.target.value)} /></Field>
        <Field label={say("cmp.l.note")}>
          <textarea value={d.note}
            onChange={(e) => set("note", e.target.value)} /></Field>
        <section className={s.panel} aria-label={say("cmp.ready.title")}>
          <strong>{say("cmp.ready.title")}</strong>
          {todo.length === 0
            ? <span>{say("cmp.ready.ok")}</span>
            : (
              <>
                <span>{say("cmp.ready.todo")}</span>
                <ul className={c.checks}>
                  {todo.map((k) => (
                    <li key={k}>{say(`cmp.ready.${k}` as WordKey)}</li>
                  ))}</ul>
              </>)}
        </section>
        {tried && errors.length > 0 && (
          <div role="alert">
            <strong>{say("cmp.err.title")}</strong>
            <ul className={c.problems}>
              {errors.map((x) => <li key={x}>{x}</li>)}</ul>
          </div>)}
        <div className={s.actions}>
          <button type="submit" className={`${b.btn} ${b.primary}`}>
            {say("cmp.save")}</button>
          <a className={`${b.btn} ${b.quiet}`}
            href={p.id === undefined ? back : `${back}/${p.id}`}>
            {say("core.cancel")}</a>
        </div>
      </form>
      <Preview mkt={m} channel={d.channel} subject={d.subject}
        body={d.body} bodyAr={d.bodyAr} />
    </Page>
  );
}

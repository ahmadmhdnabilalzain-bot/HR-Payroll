import { useState } from "react";
import { navigate } from "../demo/route";
import b from "../ui/button.module.css";
import { useToast } from "../ui/Toast";
import { mayEdit } from "./access";
import { Empty, Field, Page, Tabs, mktHref } from "./bits";
import { addressOk, buildUtm } from "./calc";
import { slug } from "./util";
import type { Mkt } from "./useMarketing";
import s from "./marketing.module.css";
import a from "./marketing-audiences.module.css";

interface Draft {
  label: string; base: string; campaignId: string; source: string;
  medium: string; campaign: string; term: string; content: string;
}

/** The UTM builder: a live preview of the address and the save step.
 * `id` is "" for a new link, else the link being edited. */
export function LinkBuilder(p: { mkt: Mkt; id: string;
  embedded?: boolean }) {
  const { mkt } = p;
  const { say, w } = mkt;
  const toast = useToast();
  const base = w.links.find((x) => x.id === p.id);
  const [f, setF] = useState<Draft>({ label: base?.label ?? "",
    base: base?.base ?? "", campaignId: base?.campaignId ?? "",
    source: base?.source ?? "", medium: base?.medium ?? "",
    campaign: base?.campaign ?? "", term: base?.term ?? "",
    content: base?.content ?? "" });
  const [tried, setTried] = useState(false);
  const set = <K extends keyof Draft>(k: K, v: Draft[K]): void =>
    setF({ ...f, [k]: v });
  const pick = (id: string): void => {
    const c = w.campaigns.find((x) => x.id === id);
    setF(c === undefined ? { ...f, campaignId: "" } : { ...f,
      campaignId: id, source: c.utmSource || f.source,
      medium: c.utmMedium || f.medium,
      campaign: c.utmCampaign || f.campaign,
      base: f.base === "" ? c.landing : f.base });
  };
  const url = buildUtm(f);
  const problems: string[] = [];
  if (f.label.trim() === "") problems.push(say("lnk.b.errLabel"));
  if (!addressOk(f.base)) problems.push(say("lnk.b.errBase"));
  if (slug(f.source) === "") problems.push(say("lnk.b.errSource"));
  if (slug(f.medium) === "") problems.push(say("lnk.b.errMedium"));
  if (slug(f.campaign) === "") problems.push(say("lnk.b.errCampaign"));
  const wrong = problems.filter((x) => x !== say("lnk.b.errLabel"));
  if (p.id !== "" && base === undefined) {
    return <Page title={say("core.tab.links")}><Tabs at="links" />
      <Empty text={say("lnk.notFound")} /></Page>;
  }
  if (!mkt.canWork || (base !== undefined &&
    !mayEdit(mkt.access, mkt.me, base.owner))) {
    return p.embedded === true ? <p className={s.honest}>
      {say("lnk.readonly")}</p> : <Page title={say("lnk.edit")}>
      <Tabs at="links" /><p className={s.honest}>
        {say("lnk.readonly")}</p></Page>;
  }
  const save = (): void => {
    setTried(true);
    if (problems.length > 0) return;
    mkt.act({ type: "mkt-link-save", link: { id: p.id,
      campaignId: f.campaignId, label: f.label.trim(), base: f.base,
      source: f.source, medium: f.medium, campaign: f.campaign,
      term: f.term, content: f.content }, by: mkt.me, on: mkt.today });
    toast.show(say("lnk.b.saved"));
    if (p.id === "") {
      setF({ label: "", base: "", campaignId: "", source: "", medium: "",
        campaign: "", term: "", content: "" });
      setTried(false);
    } else navigate("marketing", "links", p.id);
  };
  const form = (
    <form className={s.form} noValidate onSubmit={(e) => {
      e.preventDefault(); save(); }}>
      <Field label={`${say("lnk.b.label")} *`}>
        <input value={f.label} aria-required
          onChange={(e) => set("label", e.target.value)} /></Field>
      <Field label={say("lnk.b.campaignOf")}>
        <select value={f.campaignId}
          onChange={(e) => pick(e.target.value)}>
          <option value="">{say("lnk.none")}</option>
          {w.campaigns.map((c) => (
            <option key={c.id} value={c.id}>{mkt.name(c)}</option>))}
        </select></Field>
      <Field label={`${say("lnk.b.base")} *`}
        hint={say("lnk.b.baseHint")}>
        <input value={f.base} dir="ltr" inputMode="url"
          onChange={(e) => set("base", e.target.value)} /></Field>
      <div className={s.grid2}>
        <Field label={`${say("lnk.b.source")} *`}>
          <input value={f.source} dir="ltr"
            onChange={(e) => set("source", e.target.value)} /></Field>
        <Field label={`${say("lnk.b.medium")} *`}>
          <input value={f.medium} dir="ltr"
            onChange={(e) => set("medium", e.target.value)} /></Field>
        <Field label={`${say("lnk.b.campaign")} *`}>
          <input value={f.campaign} dir="ltr"
            onChange={(e) => set("campaign", e.target.value)} /></Field>
        <Field label={say("lnk.b.term")}>
          <input value={f.term} dir="ltr"
            onChange={(e) => set("term", e.target.value)} /></Field>
        <Field label={say("lnk.b.content")}>
          <input value={f.content} dir="ltr"
            onChange={(e) => set("content", e.target.value)} /></Field>
      </div>
      <div className={s.panel} aria-live="polite">
        <strong>{say("lnk.b.preview")}</strong>
        {url !== null ? <code className={a.addr} dir="ltr">{url}</code>
          : wrong.map((x) => <p key={x} className={s.muted}>{x}</p>)}
      </div>
      {tried && problems.includes(say("lnk.b.errLabel")) &&
        <p className={s.error} role="alert">{say("lnk.b.errLabel")}</p>}
      <div className={s.actions}>
        <button type="submit" className={`${b.btn} ${b.primary}`}>
          {say("lnk.b.save")}</button>
        {p.id !== "" && <a className={`${b.btn} ${b.quiet}`}
          href={mktHref("links", p.id)}>{say("lnk.b.cancel")}</a>}
      </div>
    </form>);
  return p.embedded === true ? <>
    <h2 className={s.h2}>{say("lnk.b.h")}</h2>{form}</>
    : <Page title={say("lnk.b.hEdit")}><Tabs at="links" />{form}</Page>;
}

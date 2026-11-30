import { useState } from "react";
import { navigate } from "../demo/route";
import b from "../ui/button.module.css";
import { useToast } from "../ui/Toast";
import { mayEdit } from "./access";
import { Empty, Field, Page, Tabs, mktHref } from "./bits";
import type { Mkt } from "./useMarketing";
import s from "./marketing.module.css";
import a from "./marketing-audiences.module.css";

interface Draft {
  name: string; nameAr: string; askPhone: boolean; askCompany: boolean;
  askMessage: boolean; campaignId: string; eventId: string;
  consentText: string; consentTextAr: string;
}

/** The form builder (new when `id` is empty). */
export function FormEdit(p: { mkt: Mkt; id: string }) {
  const { mkt } = p;
  const { say, w } = mkt;
  const toast = useToast();
  const base = w.forms.find((x) => x.id === p.id);
  const [f, setF] = useState<Draft>({
    name: base?.name ?? "", nameAr: base?.nameAr ?? "",
    askPhone: base?.askPhone ?? false,
    askCompany: base?.askCompany ?? false,
    askMessage: base?.askMessage ?? false,
    campaignId: base?.campaignId ?? "", eventId: base?.eventId ?? "",
    consentText: base?.consentText ?? "",
    consentTextAr: base?.consentTextAr ?? "" });
  const [tried, setTried] = useState(false);
  const back = mktHref("forms", ...(p.id === "" ? [] : [p.id]));
  const title = say(p.id === "" ? "frm.b.new" : "frm.b.edit");
  if (p.id !== "" && base === undefined) {
    return <Page title={say("core.tab.forms")}><Tabs at="forms" />
      <Empty text={say("frm.notFound")} /></Page>;
  }
  if (!mkt.canWork || (base !== undefined &&
    !mayEdit(mkt.access, mkt.me, base.owner))) {
    return <Page title={title}><Tabs at="forms" />
      <p className={s.honest}>{say("frm.readonly")}</p>
      <a className={a.anchorLink} href={back}>{say("frm.back")}</a></Page>;
  }
  const problems: string[] = [];
  if (f.name.trim() === "") problems.push(say("frm.b.errName"));
  if (f.consentText.trim() === "") problems.push(say("frm.b.errConsent"));
  const save = (): void => {
    setTried(true);
    if (problems.length > 0) return;
    mkt.act({ type: "mkt-form-save", form: { id: p.id,
      name: f.name.trim(), nameAr: f.nameAr.trim(),
      campaignId: f.campaignId, eventId: f.eventId,
      askPhone: f.askPhone, askCompany: f.askCompany,
      askMessage: f.askMessage, consentText: f.consentText.trim(),
      consentTextAr: f.consentTextAr.trim() },
    by: mkt.me, on: mkt.today });
    toast.show(say("frm.b.saved"));
    if (p.id === "") navigate("marketing", "forms");
    else navigate("marketing", "forms", p.id);
  };
  const set = <K extends keyof Draft>(k: K, v: Draft[K]): void =>
    setF({ ...f, [k]: v });
  const tick = (k: "askPhone" | "askCompany" | "askMessage",
    label: string) => (
    <label className={a.check}>
      <input type="checkbox" checked={f[k]}
        onChange={(e) => set(k, e.target.checked)} />{label}</label>);
  return (
    <Page title={title}>
      <Tabs at="forms" />
      <form className={s.form} noValidate onSubmit={(e) => {
        e.preventDefault(); save(); }}>
        <div className={s.grid2}>
          <Field label={`${say("frm.b.name")} *`}>
            <input value={f.name} aria-required
              onChange={(e) => set("name", e.target.value)} /></Field>
          <Field label={say("frm.b.nameAr")}>
            <input value={f.nameAr} dir="rtl"
              onChange={(e) => set("nameAr", e.target.value)} /></Field>
        </div>
        <fieldset className={a.checks}>
          <legend className={s.muted}>{say("frm.b.asked")}</legend>
          {tick("askPhone", say("frm.b.phone"))}
          {tick("askCompany", say("frm.b.company"))}
          {tick("askMessage", say("frm.b.message"))}
        </fieldset>
        <div className={s.grid2}>
          <Field label={say("frm.b.campaign")}>
            <select value={f.campaignId}
              onChange={(e) => set("campaignId", e.target.value)}>
              <option value="">{say("frm.none")}</option>
              {w.campaigns.map((c) => (
                <option key={c.id} value={c.id}>{mkt.name(c)}</option>))}
            </select></Field>
          <Field label={say("frm.b.event")}>
            <select value={f.eventId}
              onChange={(e) => set("eventId", e.target.value)}>
              <option value="">{say("frm.none")}</option>
              {w.events.map((x) => (
                <option key={x.id} value={x.id}>{mkt.title(x)}</option>))}
            </select></Field>
        </div>
        <Field label={`${say("frm.b.consent")} *`}
          hint={say("frm.b.consentHint")}>
          <textarea value={f.consentText} aria-required
            onChange={(e) => set("consentText", e.target.value)} /></Field>
        <Field label={say("frm.b.consentAr")}>
          <textarea value={f.consentTextAr} dir="rtl"
            onChange={(e) => set("consentTextAr", e.target.value)} />
        </Field>
        {tried && problems.map((x) => (
          <p key={x} className={s.error} role="alert">{x}</p>))}
        <div className={s.actions}>
          <button type="submit" className={`${b.btn} ${b.primary}`}>
            {say("frm.b.save")}</button>
          <a className={`${b.btn} ${b.quiet}`} href={back}>
            {say("frm.b.cancel")}</a>
        </div>
      </form>
    </Page>
  );
}

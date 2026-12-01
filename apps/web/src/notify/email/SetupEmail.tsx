import { useState } from "react";
import { Empty, PageHead } from "../../ui/templates";
import { useLocale } from "../../i18n/LocaleProvider";
import { useToast } from "../../ui/Toast";
import b from "../../ui/button.module.css";
import { chatStatus } from "../chat-hook";
import { noticesOn } from "../gate";
import { ADDRESS_SHAPE } from "./channel";
import { Banner, Block, StateWord, useEmailView } from "./common";
import { COPY, KIND_NAME, reasonText } from "./copy";
import { DIGEST_AT, HHMM, nextDay } from "./quiet";
import type { SendItem } from "./state";
import { EMAIL_KINDS, fill, isEssential, TEMPLATES, type EmailKind }
  from "./templates";
import s from "./email.module.css";

/** `#/notify-email/settings`: the company switch, kinds, log. */
export function SetupEmail() {
  const v = useEmailView();
  const toast = useToast();
  const { t: tl } = useLocale();
  const { ne, lang, t, canEdit, dispatch, by, data, day } = v;
  const [pl, setPl] = useState<"en" | "ar">(lang);
  const [to, setTo] = useState("");
  const [at, setAt] = useState("10:00");
  const [err, setErr] = useState<string | null>(null);
  const [ch, setCh] = useState<"all" | "email" | "chat">("all");
  const chat = chatStatus();
  const notices = noticesOn();
  const address = to.trim() === "" ? v.myAddress : to.trim();
  const name = v.person?.name[pl] ?? "";
  const test = () => {
    if (!ADDRESS_SHAPE.test(address)) return setErr(t("badAddress"));
    if (!HHMM.test(at)) return setErr(t("quietBad"));
    setErr(null);
    const item: SendItem = { kind: "test-notice", employeeId: v.me,
      to: address, params: { name }, day, at };
    dispatch({ type: "notify-email-test", by, item });
    toast.show(t("toastSent"));
  };
  const events = (): SendItem[] => {
    const p = data.people.personas();
    const nm = (id: string): string => data.people.person(id)?.name.en
      ?? "";
    const em = (id: string): string => data.people.person(id)?.email
      ?? "";
    const end = nextDay(nextDay(day));
    const row = (kind: EmailKind, id: string,
      params: Record<string, string>): SendItem => ({ kind,
      employeeId: id, to: em(id), params: { name: nm(id), ...params },
      day, at });
    return [
      row("payslip-ready", p.employeeId, { month: "October 2026",
        link: "#/me/payslips" }),
      row("leave-booked", p.employeeId, { from: day, to: end }),
      row("leave-declined", p.employeeId, { from: day, to: end }),
      row("decision-request", p.managerId, { what: "A leave request",
        link: "#/time-off" }),
      row("expiring-papers", p.employeeId, { paper: "residence visa",
        date: end }),
    ];
  };
  const tpl = (k: EmailKind) => TEMPLATES[k];
  const heldCount = ne.log.filter((e) => e.state === "queued").length;
  const shown = ch === "chat" ? [] : ne.log;
  return (
    <div className={s.page}>
      <PageHead title={t("setupTitle")} lede={t("setupLede") +
        (canEdit ? "" : t("readOnly"))} />
      <Banner />
      <Block title={t("switchLabel")}>
        <label className={s.check}>
          <input type="checkbox" checked={ne.enabled} disabled={!canEdit}
            onChange={(e) => {
              dispatch({ type: "notify-email-setting", by,
                change: { t: "enabled", on: e.target.checked } });
              toast.show(e.target.checked ? t("toastOn") : t("toastOff"));
            }} />
          <span>{t("switchLabel")}</span>
        </label>
        <p className={s.muted}>{ne.enabled ? t("switchOn")
          : t("switchOff")}</p>
      </Block>
      {notices && (
      <Block title={tl("noticesDemo.channelsTitle")}>
        <ul className={s.mails}>
          <li className={s.muted}>{tl("noticesDemo.chInApp")}</li>
          <li className={s.muted}>{tl("noticesDemo.chEmail")}</li>
          {chat.state === "not-connected" && (
            <li className={s.muted}>{tl("noticesDemo.chChat")}{" "}
              ({tl("noticesDemo.demoTag")})</li>)}
          <li className={s.muted}>{tl("noticesDemo.chDigest", {
            time: DIGEST_AT })}</li>
        </ul>
      </Block>
      )}
      <Block title={t("kinds")}>
        {EMAIL_KINDS.map((k) => (
          <label key={k} className={s.check}>
            <input type="checkbox" checked={isEssential(k) ||
              ne.kinds[k]} disabled={!canEdit || isEssential(k)}
              onChange={(e) => dispatch({ type: "notify-email-setting",
                by, change: { t: "kind", kind: k,
                  on: e.target.checked } })} />
            <span>{KIND_NAME[k][lang]}</span>
          </label>
        ))}
      </Block>
      <Block title={t("preview")}>
        <label className={s.field}>{t("previewLang")}
          <select value={pl} onChange={(e) =>
            setPl(e.target.value === "ar" ? "ar" : "en")}>
            <option value="en">{tl("common.english")}</option>
            <option value="ar">العربية</option>
          </select></label>
        <p className={s.muted}>{t("sample")}</p>
        <ul className={s.mails}>
          {EMAIL_KINDS.map((k) => (
            <li key={k} className={s.mail} lang={pl}
              dir={pl === "ar" ? "rtl" : "ltr"}>
              <p className={s.subject}>{fill(tpl(k)[pl].subject,
                tpl(k).sample)}</p>
              <p className={s.body}>{fill(tpl(k)[pl].body,
                tpl(k).sample)}</p>
            </li>
          ))}
        </ul>
      </Block>
      <Block title={t("test")}>
        <label className={s.field}>{t("testTo")}
          <input value={to} dir="ltr" placeholder={v.myAddress}
            onChange={(e) => setTo(e.target.value)} /></label>
        <label className={s.field}>{t("demoTime")}
          <input type="time" value={at} dir="ltr"
            onChange={(e) => setAt(e.target.value)} /></label>
        {err !== null && <p className={s.error} role="alert">{err}</p>}
        {!ne.enabled && <p className={s.muted}>{t("testNeedsOn")}</p>}
        <div className={s.row}>
          <button type="button" className={`${b.btn} ${b.primary}`}
            disabled={!canEdit || !ne.enabled} onClick={test}>
            {t("test")}</button>
        </div>
      </Block>
      <Block title={t("events")}>
        <p className={s.muted}>{t("eventsHelp")}</p>
        <div className={s.row}>
          <button type="button" className={`${b.btn} ${b.secondary}`}
            disabled={!canEdit} onClick={() => {
              if (!HHMM.test(at)) return setErr(t("quietBad"));
              dispatch({ type: "notify-email-batch", by,
                items: events() });
            }}>{t("sendEvents")}</button>
          <button type="button" className={`${b.btn} ${b.secondary}`}
            disabled={!canEdit || heldCount === 0} onClick={() =>
              dispatch({ type: "notify-email-settle", by, day, at })}>
            {t("release")}</button>
        </div>
      </Block>
      <Block title={t("log")}>
        <label className={s.field}>{tl("noticesDemo.logChannel")}
          <select value={ch} onChange={(e) => setCh(e.target.value ===
            "chat" ? "chat" : e.target.value === "email" ? "email"
              : "all")}>
            <option value="all">{tl("noticesDemo.chAll")}</option>
            <option value="email">{tl("noticesDemo.chEmailOnly")}</option>
            <option value="chat">{tl("noticesDemo.chChatOnly")}</option>
          </select></label>
        {shown.length === 0 ? <Empty compact title={ch === "chat"
          ? tl("noticesDemo.chatEmpty") : t("logEmpty")} /> : (
          <div className={s.tableWrap} tabIndex={0} role="region"
            aria-label={t("log")}>
            <table className={s.table}>
              <caption className={s.muted}>{t("log")}</caption>
              <thead><tr><th scope="col">{t("colRef")}</th>
                <th scope="col">{t("colKind")}</th>
                <th scope="col">{t("colTo")}</th>
                <th scope="col">{t("colState")}</th>
                <th scope="col">{t("colReason")}</th>
                <th scope="col">{t("colKeys")}</th>
                <th scope="col">{tl("noticesDemo.logChannel")}</th>
              </tr></thead>
              <tbody>{shown.map((e) => (
                <tr key={e.seq}><td>{e.reference}</td>
                  <td>{KIND_NAME[e.kind][lang]}</td>
                  <td dir="ltr">{e.to}</td>
                  <td><StateWord state={e.state} /></td>
                  <td>{e.reason === "" ? "" : reasonText(lang, e.reason)}
                  </td>
                  <td dir="ltr">{e.paramKeys.join(", ")}</td>
                  <td>{tl("noticesDemo.chEmailOnly")}</td></tr>
              ))}</tbody>
            </table>
          </div>
        )}
      </Block>
      {ne.changes.length > 0 && (
        <Block title={t("changes")}>
          <ul className={s.mails}>{ne.changes.map((c, i) => (
            <li key={i} className={s.muted}>{c.on}: {c.who}, {c.role}:{" "}
              {c.what}</li>))}</ul>
        </Block>
      )}
      <Block title={COPY.explainTitle[lang]}>
        <p className={s.muted}>{t("explain")}</p>
      </Block>
    </div>
  );
}

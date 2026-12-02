import { useState } from "react";
import { hrefOf } from "../../demo/route";
import { useDemo } from "../../demo/state";
import { formatDate } from "../../i18n/format";
import { useLocale } from "../../i18n/LocaleProvider";
import type { MessageKey } from "../../i18n/t";
import { dayCountText } from "../../people/words";
import b from "../../ui/button.module.css";
import { useToast } from "../../ui/Toast";
import { useDeskLite } from "../ctx";
import { Basis, Page, Pill } from "../ui";
import s from "../desk.module.css";
import { checkDraft, parseLeave, type Verdict } from "./model";

const EXAMPLES = ["Annual leave 3 to 7 December",
  "Sick leave tomorrow, I have a fever", "Holiday next week, family trip",
  "Unpaid leave 15 Dec - 17 Dec"];

const OWN_KEY: Record<string, MessageKey> = {
  noDates: "swDesk.pasteNoDates", notForYou: "swDesk.pasteNotForYou",
  needsProof: "swDesk.pasteNeedsProof",
  noApprover: "swDesk.pasteNoApprover" };

/**
 * `#/desk/paste`: write or paste a leave request in your own words. The
 * page shows what it understood, runs the leave request form's own
 * checks on it, and sends it as the form would (it lands with your
 * approver as a waiting request). It sends nothing it is unsure of: a
 * problem is shown in the form's words and nothing goes.
 */
export function Paste(_p: { rest: string[] }) {
  const c = useDeskLite();
  const { state, dispatch } = useDemo();
  const toast = useToast();
  const { lang, t } = useLocale();
  const [text, setText] = useState("");
  /* The reason is the person's choice, never the words' guess: it starts
   * unchosen and Send waits for it. */
  const [reason, setReason] = useState("");
  const parsed = text.trim() === "" ? null : parseLeave(text, c.asOf);
  const v = parsed === null ? null
    : checkDraft(c.d, state, c.viewer.me, parsed);
  const day = (iso: string | null): string => iso === null
    ? t("swDesk.pasteNotFound")
    : formatDate(iso, "en");
  const approver = v?.approverId == null ? null
    : c.d.people.person(v.approverId) ?? null;
  const send = (): void => {
    if (parsed === null || v === null || v.why !== null ||
      approver === null || parsed.start === null ||
      parsed.end === null || reason === "") return;
    const n = state.nextRequest;
    dispatch({ type: "request-leave", draft: { employeeId: c.viewer.me,
      leaveTypeId: parsed.type, startDate: parsed.start,
      endDate: parsed.end, halves: v.halves, reasonKey: reason,
      note: text.trim().slice(0, 240), requestedOn: c.asOf,
      checkerId: approver.id } });
    toast.show(t("timeoff.sent", { name: approver.name[lang] }),
      () => dispatch({ type: "withdraw-leave", id: `lr-new-${n}` }));
    setText("");
  };
  return (
    <Page id="paste" title={t("swDesk.pasteTitle")}
      state={parsed === null || v === null
        ? { word: t("swW2F.pasteWaiting") }
        : v.why !== null || approver === null
          ? { word: t("swW2F.pasteNotReady"), tone: "warning" }
          : { word: t("swW2F.pasteReady") }}
      lede={t("swDesk.pasteLede")}>
      <form className={s.form} onSubmit={(e) => {
        e.preventDefault();
        send();
      }}>
        <label className={s.field}>{t("swDesk.pasteYourWords")}
          <textarea className={s.input} rows={3} value={text}
            maxLength={400} onChange={(e) => setText(e.target.value)} />
        </label>
        <div className={s.actions} aria-label={t("swDesk.pasteExamples")}>
          {EXAMPLES.map((x) => (
            <button key={x} type="button" className={`${b.btn} ${b.quiet}`}
              onClick={() => setText(x)}>{x}</button>))}
        </div>
      </form>
      {parsed !== null && v !== null && (
        <section className={s.section} aria-label={t("swDesk.pasteUnderstood")}>
          <h2 className={s.h2}>{t("swDesk.pasteUnderstood")}</h2>
          <div className={s.tableWrap}>
            <table className={s.table}>
              <tbody>
                <tr><th scope="row">{t("swDesk.pasteLeaveType")}</th>
                  <td>{v.typeName}{parsed.typeAssumed
                    ? ` ${t("swDesk.pasteAssumed")}` : ""}</td></tr>
                <tr><th scope="row">{t("swDesk.pasteFirst")}</th>
                  <td>{day(parsed.start)}</td></tr>
                <tr><th scope="row">{t("swDesk.pasteLast")}</th>
                  <td>{day(parsed.end)}</td></tr>
                <tr><th scope="row">{t("swDesk.pasteDays")}</th>
                  <td>{parsed.start === null ? t("swDesk.pasteNotFound")
                    : dayCountText(v.halves / 2, t, lang)}</td></tr>
                <tr><th scope="row">{t("swDesk.pasteGoesTo")}</th>
                  <td>{approver?.name.en ?? t("swDesk.pasteNoOne")}</td></tr>
              </tbody>
            </table>
          </div>
          <Result v={v} lang={lang} t={t} />
          <label className={s.field}>{t("fixPick.pasteReasonLabel")}
            <select value={reason} onChange={(e) => setReason(e.target.value)}>
              <option value="" disabled>{t("fixPick.pasteReason")}</option>
              {c.d.people.reasons().map((x) => (
                <option key={x.key} value={x.key}>{x.text[lang]}</option>))}
            </select></label>
          {reason === "" && <p role="status">{t("fixPick.pasteReason")}</p>}
          <div className={s.actions}>
            <button type="button" className={`${b.btn} ${b.primary}`}
              disabled={v.why !== null || c.viewer.readOnly || reason === ""}
              onClick={send}>{t("swDesk.pasteSend")}</button>
            <a className={`${b.btn} ${b.secondary}`}
              href={hrefOf("me", "leave")}>{t("swDesk.pasteOpenForm")}</a>
          </div>
        </section>)}
      <Basis>{t("swDesk.pasteBasis")}</Basis>
    </Page>
  );
}

function Result(p: { v: Verdict; lang: "en" | "ar";
  t: ReturnType<typeof useLocale>["t"] }) {
  const { v, t, lang } = p;
  if (v.why === null) {
    return <p role="status"><Pill strong>{t("swDesk.pasteReady")}</Pill>
      {" "}{t("swDesk.pastePasses")}</p>;
  }
  const ownKey = OWN_KEY[v.why];
  const text = ownKey !== undefined ? t(ownKey, {
    a: "3 to 7 December", b: "2026-12-03 to 2026-12-07" })
    : t(`timeoff.${v.why as "errEnd"}`, {
    days: v.why === "errMax" ? dayCountText(v.rule?.maxDays ?? 0, t, lang)
      : v.availableDays === null ? "" : dayCountText(v.availableDays, t,
        lang),
    type: v.typeName, years: v.rule?.minServiceYears ?? 0,
    proof: v.rule?.proof ?? "" });
  return <p className={s.warn} role="alert">{text}</p>;
}

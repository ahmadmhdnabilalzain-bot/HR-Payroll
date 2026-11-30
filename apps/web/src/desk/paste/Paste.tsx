import { useState } from "react";
import { hrefOf } from "../../demo/route";
import { useDemo } from "../../demo/state";
import { formatDate } from "../../i18n/format";
import { useLocale } from "../../i18n/LocaleProvider";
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

const OWN_WORDS = {
  noDates: "I could not find dates in that. Write them like \"3 to 7 " +
    "December\" or \"2026-12-03 to 2026-12-07\".",
  notForYou: "That leave type is not open to you.",
  needsProof: "This leave needs a file with the request. Open the " +
    "request form and attach it there.",
  noApprover: "There is no one set to decide your requests. Ask HR.",
} as const;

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
  const parsed = text.trim() === "" ? null : parseLeave(text, c.asOf);
  const v = parsed === null ? null
    : checkDraft(c.d, state, c.viewer.me, parsed);
  const day = (iso: string | null): string => iso === null ? "Not found"
    : formatDate(iso, "en");
  const approver = v?.approverId == null ? null
    : c.d.people.person(v.approverId) ?? null;
  const send = (): void => {
    if (parsed === null || v === null || v.why !== null ||
      approver === null || parsed.start === null ||
      parsed.end === null) return;
    const n = state.nextRequest;
    dispatch({ type: "request-leave", draft: { employeeId: c.viewer.me,
      leaveTypeId: parsed.type, startDate: parsed.start,
      endDate: parsed.end, halves: v.halves, reasonKey: parsed.reasonKey,
      note: text.trim().slice(0, 240), requestedOn: c.asOf,
      checkerId: approver.id } });
    toast.show(t("timeoff.sent", { name: approver.name[lang] }),
      () => dispatch({ type: "withdraw-leave", id: `lr-new-${n}` }));
    setText("");
  };
  return (
    <Page id="paste" title="Write a leave request"
      state={parsed === null || v === null ? { word: "Waiting for words" }
        : v.why !== null || approver === null ? { word: "Not ready",
          tone: "warning" } : { word: "Ready to send" }}
      lede="Type or paste what you want, such as a message you were about
        to send. The page shows what it understood. Nothing is sent until
        you press Send.">
      <form className={s.form} onSubmit={(e) => {
        e.preventDefault();
        send();
      }}>
        <label className={s.field}>Your words
          <textarea className={s.input} rows={3} value={text}
            maxLength={400} onChange={(e) => setText(e.target.value)} />
        </label>
        <div className={s.actions} aria-label="Examples">
          {EXAMPLES.map((x) => (
            <button key={x} type="button" className={`${b.btn} ${b.quiet}`}
              onClick={() => setText(x)}>{x}</button>))}
        </div>
      </form>
      {parsed !== null && v !== null && (
        <section className={s.section} aria-label="What I understood">
          <h2 className={s.h2}>What I understood</h2>
          <div className={s.tableWrap}>
            <table className={s.table}>
              <tbody>
                <tr><th scope="row">Leave type</th>
                  <td>{v.typeName}{parsed.typeAssumed
                    ? " (assumed: no leave word found)" : ""}</td></tr>
                <tr><th scope="row">First day</th>
                  <td>{day(parsed.start)}</td></tr>
                <tr><th scope="row">Last day</th>
                  <td>{day(parsed.end)}</td></tr>
                <tr><th scope="row">Days counted</th>
                  <td>{parsed.start === null ? "Not found"
                    : dayCountText(v.halves / 2, t, lang)}</td></tr>
                <tr><th scope="row">Goes to</th>
                  <td>{approver?.name.en ?? "No one is set"}</td></tr>
              </tbody>
            </table>
          </div>
          <Result v={v} lang={lang} t={t} />
          <div className={s.actions}>
            <button type="button" className={`${b.btn} ${b.primary}`}
              disabled={v.why !== null || c.viewer.readOnly}
              onClick={send}>Send the request</button>
            <a className={`${b.btn} ${b.secondary}`}
              href={hrefOf("me", "leave")}>Open the request form</a>
          </div>
        </section>)}
      <Basis>Read from: your words, the leave types open to you, your
        balance, the requests you already have, the company's calendar and
        who decides your requests. It reads dates and leave words only,
        keeps nothing, and guesses nothing it can say it does not know.
        Sending adds a waiting request exactly as the request form does.
        Leave only; for letters, use "Leave or letter?".</Basis>
    </Page>
  );
}

function Result(p: { v: Verdict; lang: "en" | "ar";
  t: ReturnType<typeof useLocale>["t"] }) {
  const { v, t, lang } = p;
  if (v.why === null) {
    return <p role="status"><Pill strong>Ready to send</Pill> It passes
      the request form's checks.</p>;
  }
  const own = (OWN_WORDS as Record<string, string>)[v.why];
  const text = own ?? t(`timeoff.${v.why as "errEnd"}`, {
    days: v.why === "errMax" ? dayCountText(v.rule?.maxDays ?? 0, t, lang)
      : v.availableDays === null ? "" : dayCountText(v.availableDays, t,
        lang),
    type: v.typeName, years: v.rule?.minServiceYears ?? 0,
    proof: v.rule?.proof ?? "" });
  return <p className={s.warn} role="alert">{text}</p>;
}

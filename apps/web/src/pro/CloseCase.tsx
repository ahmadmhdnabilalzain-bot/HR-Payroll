import { useState } from "react";
import { useDemo } from "../demo/state";
import { useLocale } from "../i18n/LocaleProvider";
import { dayText } from "../people/words";
import { personFor } from "../demo/time-off";
import b from "../ui/button.module.css";
import { useToast } from "../ui/Toast";
import type { CaseView } from "./model";
import s from "./pro.module.css";
import m from "./money.module.css";
import { useProWords, type WordKey } from "./words";

/** What stops the case closing, in codes the words can say. */
export function closeGapsOf(c: CaseView, date: string, today: string)
  : string[] {
  const out = [...c.money.gaps];
  if (c.status !== "returned") out.push("returned");
  const ends = c.row?.expiresOn ?? "";
  if (date === "") out.push("expiry");
  else if (date <= ends || date <= today) out.push("old");
  return out;
}

/** The close block: the paper's new end date, what is missing, close. */
export function CloseCase(p: { c: CaseView; hr: boolean }) {
  const { data, state, dispatch } = useDemo();
  const toast = useToast();
  const say = useProWords();
  const { lang } = useLocale();
  const [date, setDate] = useState("");
  const { c } = p;
  const done = c.money.renewed;
  if (c.closed) {
    return done === null ? null : (
      <p className={s.line}>{say("close.done",
        { day: dayText(done.expiresOn, lang) })}</p>);
  }
  if (!p.hr || (c.status !== "returned" && c.money.accepted === null)) {
    return null;
  }
  const gaps = closeGapsOf(c, date, data.expiry.asOf);
  const close = (): void => {
    if (gaps.length > 0) return;
    dispatch({ type: "pro-move", move: { caseId: c.case.id,
      step: "closed", by: "hr",
      who: data.employee(personFor(data, state.role)).name[lang],
      on: data.expiry.asOf, expiresOn: date } });
    toast.show(say("close.toast"), () => dispatch({ type: "pro-unmove",
      id: `pv-${state.nextPro}` }));
  };
  return (
    <div className={s.block}>
      <h3>{say("close.title")}</h3>
      <div className={s.field}>
        <label htmlFor="close-date">{say("close.expiry")}</label>
        <input id="close-date" type="date" value={date}
          onChange={(e) => setDate(e.target.value)} />
        <span className={s.meta}>{say("close.expiryHelp")}</span>
      </div>
      {gaps.length > 0 && (
        <ul className={m.gaps} aria-label={say("close.title")}>
          {gaps.map((g) => <li key={g}>
            {say(`close.gap.${g}` as WordKey)}</li>)}
        </ul>
      )}
      <span className={s.row}>
        <button type="button" className={`${b.btn} ${b.primary}`}
          disabled={gaps.length > 0} onClick={close}>
          {say("close.button")}</button>
      </span>
    </div>
  );
}

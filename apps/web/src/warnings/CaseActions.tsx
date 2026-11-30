import { useState } from "react";
import { useDemo } from "../demo/state";
import { personFor } from "../demo/time-off";
import { useLocale } from "../i18n/LocaleProvider";
import b from "../ui/button.module.css";
import { useToast } from "../ui/Toast";
import { mayAct, ownCase } from "./model";
import type { WarnCase } from "./state";
import s from "./warnings.module.css";

/** A labelled text area with a button: the shape of every written step. */
export function Written(p: { id: string; label: string; button: string;
  primary?: boolean; onSend: (text: string) => void }) {
  const [text, setText] = useState("");
  return (
    <form className={s.block} onSubmit={(e) => {
      e.preventDefault();
      if (text.trim() === "") return;
      p.onSend(text);
      setText("");
    }}>
      <div className={s.field}>
        <label className={s.label} htmlFor={p.id}>{p.label}</label>
        <textarea id={p.id} className={s.area} value={text}
          onChange={(e) => setText(e.target.value)} />
      </div>
      <div className={s.row}>
        <button type="submit" disabled={text.trim() === ""}
          className={`${b.btn} ${p.primary === true ? b.primary
            : b.secondary}`}>{p.button}</button>
      </div>
    </form>
  );
}

/**
 * What a person may do on a case, in place (the record page and the
 * item page's fix). The person writes their statement and may file a
 * grievance once the letter is held; HR writes a statement for them,
 * signs the case off (only once a statement is recorded), answers the
 * grievance or takes an issued letter back, always with a reason.
 */
export function CaseActions(p: { k: WarnCase }) {
  const { t } = useLocale();
  const { data, state, dispatch } = useDemo();
  const toast = useToast();
  const k = p.k;
  const me = personFor(data, state.role);
  const on = data.people.asOf;
  const hr = mayAct(data, state, k.employeeId);
  const own = ownCase(data, state, k) && !state.readOnly;
  const say = (key: Parameters<typeof t>[0]): void => toast.show(t(key));
  if (k.status === "booked") {
    return (
      <div className={s.block}>
        {k.statement === null && (own || hr) && (
          <Written id="warn-statement" label={own
            ? t("warnings.statementOwn") : t("warnings.statementFor")}
          button={t("warnings.recordStatement")} onSend={(text) => {
            dispatch({ type: "warn-statement", id: k.id, text, on,
              by: me, forPerson: !own });
            say("warnings.toastStatement");
          }} />)}
        {hr && (
          <div className={s.row}>
            <button type="button" className={`${b.btn} ${b.primary}`}
              disabled={k.statement === null} onClick={() => {
                dispatch({ type: "warn-issue", id: k.id, on, by: me });
                say("warnings.toastIssued");
              }}>{t("warnings.signOff")}</button>
            {k.statement === null && <span className={s.muted}>
              {t("warnings.signOffNeedsStatement")}</span>}
          </div>)}
      </div>
    );
  }
  if (k.status !== "issued") return null;
  return (
    <div className={s.block}>
      {own && k.grievance === null && (
        <Written id="warn-grieve" label={t("warnings.grievanceLabel")}
          button={t("warnings.fileGrievance")} onSend={(text) => {
            dispatch({ type: "warn-grieve", id: k.id, text, on, by: me });
            say("warnings.toastGrievance");
          }} />)}
      {hr && k.grievance !== null && k.outcome === null && (
        <Written id="warn-answer" label={t("warnings.answerLabel")}
          button={t("warnings.sendAnswer")} primary onSend={(text) => {
            dispatch({ type: "warn-answer", id: k.id, text, on, by: me });
            say("warnings.toastAnswered");
          }} />)}
      {hr && (
        <Written id="warn-revoke" label={t("warnings.revokeLabel")}
          button={t("warnings.revoke")} onSend={(reason) => {
            dispatch({ type: "warn-revoke", id: k.id, reason, on,
              by: me });
            say("warnings.toastRevoked");
          }} />)}
    </div>
  );
}

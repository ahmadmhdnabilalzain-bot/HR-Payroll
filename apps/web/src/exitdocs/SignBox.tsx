import { useState } from "react";
import { useDemo } from "../demo/state";
import { personFor } from "../demo/time-off";
import { meOf } from "../payrun/flow/view";
import { formatDate } from "../i18n/format";
import { useLocale } from "../i18n/LocaleProvider";
import b from "../ui/button.module.css";
import t from "../ui/templates/templates.module.css";
import { useToast } from "../ui/Toast";
import p from "../pay/pay.module.css";
import { stateOf } from "./model";
import type { SettleDoc } from "./state";

const same = (a: string, c: string): boolean =>
  a.trim().replace(/\s+/g, " ").toLowerCase() ===
    c.trim().replace(/\s+/g, " ").toLowerCase();

/** Collapsed until needed, so the main action stays one clear button. */
function Fold(p2: { title: string; children: React.ReactNode }) {
  return (
    <details className={p.section}>
      <summary>{p2.title}</summary>
      <div className={t.form}>{p2.children}</div>
    </details>
  );
}

/**
 * The signature on the document. The person signs it themselves (a
 * typed name that matches their record, and a tick that they have read
 * it); HR may record a signed paper copy, or that the person did not
 * sign. Every step has an Undo. Signing says the lines were read: it
 * is not a receipt for payment (that is the separate receipt paper).
 */
export function SignBox(p2: { doc: SettleDoc; name: string;
  /** The leaver's own page: HR's tools are not drawn there. */
  own?: boolean }) {
  const { t: tr } = useLocale();
  const { data, state, dispatch } = useDemo();
  const toast = useToast();
  const doc = p2.doc;
  // Who is signed in, by person (not by role): the leaver is not one of
  // the five personas, so `meId` carries them.
  const viewer = meOf(data, state);
  const me = p2.own === true ? viewer : personFor(data, state.role);
  const isHr = state.role === "hr" && !state.readOnly && p2.own !== true;
  const self = viewer === doc.employeeId && !state.readOnly &&
    state.role !== "it";
  const record = data.people.person(doc.employeeId);
  const names = [p2.name, record?.name.en ?? "", record?.name.ar ?? ""]
    .filter((n) => n !== "");
  const st = stateOf(doc);
  const on = data.people.asOf;
  const [typed, setTyped] = useState("");
  const [agree, setAgree] = useState(false);
  const [note, setNote] = useState("");
  const [reason, setReason] = useState("");
  const [error, setError] = useState<string | null>(null);
  const undo = (): void => {
    dispatch({ type: "settle-doc-undo", id: doc.id });
    toast.show(tr("exitdoc.undoneToast"));
  };
  const who = (id: string): string => data.people.person(id)?.name.en ?? id;
  const when = (iso: string): string => formatDate(iso, "en");
  return (
    <section className={p.section}
      aria-label={tr("exitdoc.signTitle")}>
      <p className={p.note}>{tr("exitdoc.issuedBy", { name: who(doc.issuedBy),
        date: when(doc.issuedOn), ref: doc.reference })}</p>
      {doc.sign !== null && (
        <p role="status">{doc.sign.method === "typed"
          ? tr("exitdoc.signedBy", { name: p2.name,
            date: when(doc.sign.on) })
          : tr("exitdoc.recordedBy", { name: who(doc.sign.by),
            date: when(doc.sign.on) })}</p>)}
      {doc.refusal !== null && (
        <p role="status">{tr("exitdoc.refusedBy", {
          name: who(doc.refusal.by), date: when(doc.refusal.on) })}</p>)}
      {st !== "signed" && self && (
        <form className={t.form} noValidate onSubmit={(e) => {
          e.preventDefault();
          if (!names.some((n) => same(typed, n))) {
            return setError(tr("exitdoc.nameMismatch", { name: p2.name }));
          }
          if (!agree) return setError(tr("exitdoc.consentNeeded"));
          dispatch({ type: "settle-doc-sign", id: doc.id, sign: {
            by: viewer, on, method: "typed", typed: typed.trim() } });
          toast.show(tr("exitdoc.signedToast", { name: p2.name }), undo);
        }}>
          <p className={p.note}>{tr("exitdoc.signHelp")}</p>
          <label className={t.field}>
            <span>{tr("exitdoc.typedLabel")}</span>
            <input value={typed} autoComplete="name"
              onChange={(e) => { setTyped(e.target.value); setError(null); }}
            />
          </label>
          <label>
            <input type="checkbox" checked={agree}
              onChange={(e) => { setAgree(e.target.checked);
                setError(null); }} />{" "}
            {tr("exitdoc.consent")}
          </label>
          {error !== null && <p className={t.error} role="alert">{error}</p>}
          <button type="submit" className={`${b.btn} ${b.primary}`}>
            {tr("exitdoc.signBtn")}</button>
        </form>)}
      {st !== "signed" && isHr && (
        <>
          <Fold title={tr("exitdoc.recordTitle")}>
            <p className={p.note}>{tr("exitdoc.recordHelp")}</p>
            <label className={t.field}>
              <span>{tr("exitdoc.recordNote")}</span>
              <input value={note} onChange={(e) => setNote(e.target.value)} />
            </label>
            <button type="button" className={`${b.btn} ${b.primary}`}
              onClick={() => {
                dispatch({ type: "settle-doc-sign", id: doc.id, sign: {
                  by: me, on, method: "recorded", typed: note.trim() } });
                toast.show(tr("exitdoc.recordedToast", { name: p2.name }),
                  undo);
              }}>{tr("exitdoc.recordBtn")}</button>
          </Fold>
          <Fold title={tr("exitdoc.refuseTitle")}>
            <label className={t.field}>
              <span>{tr("exitdoc.refuseReason")}</span>
              <textarea rows={2} value={reason}
                onChange={(e) => { setReason(e.target.value);
                  setError(null); }} />
            </label>
            <button type="button" className={`${b.btn} ${b.secondary}`}
              onClick={() => {
                if (reason.trim() === "") {
                  return setError(tr("exitdoc.refuseNeeded"));
                }
                dispatch({ type: "settle-doc-refuse", id: doc.id,
                  refusal: { by: me, on, reason: reason.trim() } });
                toast.show(tr("exitdoc.refusedToast", { name: p2.name }),
                  undo);
              }}>{tr("exitdoc.refuseBtn")}</button>
            {error !== null && !self && (
              <p className={t.error} role="alert">{error}</p>)}
          </Fold>
        </>)}
      {isHr && (
        <div className={p.section}>
          {(doc.sign !== null || doc.refusal !== null) && (
            <button type="button" className={`${b.btn} ${b.quiet}`}
              onClick={undo}>{tr("exitdoc.undo")}</button>)}
          {doc.sign === null && (
            <button type="button" className={`${b.btn} ${b.quiet}`}
              onClick={() => {
                dispatch({ type: "settle-doc-withdraw", id: doc.id });
                toast.show(tr("exitdoc.withdrawnToast"));
              }}>{tr("exitdoc.withdraw")}</button>)}
        </div>)}
    </section>
  );
}

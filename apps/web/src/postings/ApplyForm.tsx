import { useState } from "react";
import { useLocale } from "../i18n/LocaleProvider";
import { Card } from "../ui/kit";
import b from "../ui/button.module.css";
import { EMPTY, LIMITS, problems, type Form, type Problem, type Vacancy }
  from "./careers";
import { usePost } from "./usePost";
import s from "./postings.module.css";

/**
 * The application form of the career page: what the form takes is
 * all that is kept (name, email, phone, a short note, the CV as pasted
 * text) and the person agrees to that first. It creates a candidate on
 * the requisition's pipeline and writes an audit line.
 */
export function ApplyForm(p: { v: Vacancy; company: string }) {
  const { t } = useLocale();
  const { data, state, send } = usePost();
  const [f, setF] = useState<Form>(EMPTY);
  const [errs, setErrs] = useState<Problem[]>([]);
  const [sent, setSent] = useState(false);
  const set = (k: keyof Form) => (e: { target: { value: string } }): void =>
    setF({ ...f, [k]: e.target.value });
  if (sent) return (
    <div role="status">
      <Card variant="tinted" tone="positive" pad="md" informational>
        <h2 className={s.h2}>{t("postings.thanksTitle")}</h2>
        <p>{t("postings.thanksBody", { role: p.v.title })}</p>
      </Card>
    </div>);
  const submit = (): void => {
    const found = problems(f, data, state, p.v.key);
    setErrs(found);
    if (found.length > 0) return;
    send({ kind: "apply", reqKey: p.v.key, name: f.name.trim(),
      email: f.email.trim(), phone: f.phone.trim(), note: f.note.trim(),
      cv: f.cv.trim() });
    setSent(true);
  };
  return (
    <form className={s.block} noValidate aria-labelledby="ap-h"
      onSubmit={(e) => { e.preventDefault(); submit(); }}>
      <h2 id="ap-h" className={s.h2}>{t("postings.applyHead")}</h2>
      {errs.length > 0 && <div className={s.error} role="alert">
        {errs.map((x) => <div key={x}>{t(`postings.err.${x}`)}</div>)}
      </div>}
      <label className={s.field}>{t("postings.fName")}
        <input value={f.name} onChange={set("name")} autoComplete="off"
          maxLength={LIMITS.name} /></label>
      <label className={s.field}>{t("postings.fEmail")}
        <input type="email" value={f.email} onChange={set("email")}
          autoComplete="off" /></label>
      <label className={s.field}>{t("postings.fPhone")}
        <input type="tel" value={f.phone} onChange={set("phone")}
          autoComplete="off" /></label>
      <label className={s.field}>{t("postings.fNote")}
        <textarea value={f.note} onChange={set("note")}
          maxLength={LIMITS.note} /></label>
      <label className={s.field}>{t("postings.fCv")}
        <textarea value={f.cv} onChange={set("cv")}
          maxLength={LIMITS.cv} /></label>
      <label className={s.check}>
        <input type="checkbox" checked={f.consent} onChange={(e) =>
          setF({ ...f, consent: e.target.checked })} />
        <span>{t("postings.fConsent", { company: p.company })}</span>
      </label>
      <div className={s.row}>
        <button type="submit" className={`${b.btn} ${b.primary}`}>
          {t("postings.send")}</button>
      </div>
    </form>
  );
}

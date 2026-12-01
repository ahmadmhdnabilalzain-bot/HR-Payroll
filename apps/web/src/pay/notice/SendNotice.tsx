import { useState, type FormEvent } from "react";
import { personOf } from "../../demo/derive";
import { useDemo } from "../../demo/state";
import { useLocale } from "../../i18n/LocaleProvider";
import { noteOk, recipientsFor } from "../../payfx/notices";
import b from "../../ui/button.module.css";
import { useToast } from "../../ui/Toast";
import { Sheet } from "../../ui/templates";
import { Card } from "../../ui/kit";
import s from "../gate/gate.module.css";
import type { NoticeKind } from "../pay-state";

/**
 * "Tell someone" on a held salary, a fine, a bonus run or a commission
 * statement (24aq): pick a named person and write a note. The notice
 * reaches that person's bell and To-do; Take back (the toast) removes
 * it. No amount travels in it.
 */
export function SendNotice(p: { kind: NoticeKind; subject: string;
  href: string; label?: string }) {
  const { t } = useLocale();
  const { data, state, dispatch } = useDemo();
  const toast = useToast();
  const [open, setOpen] = useState(false);
  const [to, setTo] = useState("");
  const [note, setNote] = useState("");
  const [error, setError] = useState<string | null>(null);
  const people = recipientsFor(data, state);
  const submit = (e: FormEvent): void => {
    e.preventDefault();
    if (to === "") return setError(t("payfx.noticeNeedPerson"));
    if (!noteOk(note)) return setError(t("payfx.noticeNeedNote"));
    const id = `pay-note-${state.nextPay}`;
    dispatch({ type: "pay-notice-send", notice: { kind: p.kind,
      subject: p.subject, href: p.href, recipientId: to, note: note.trim(),
      by: personOf(data, state.role), role: state.role,
      on: data.payCalendar().asOf } });
    toast.show(t("payfx.noticeSent", { name: data.employee(to).name.en }),
      () => dispatch({ type: "pay-notice-undo", id }));
    setTo("");
    setNote("");
    setError(null);
    setOpen(false);
  };
  return (
    <>
      <button type="button" className={`${b.btn} ${b.secondary}`}
        onClick={() => setOpen(true)}>
        {p.label ?? t("payfx.noticeSend")}</button>
      <Sheet open={open} title={t("payfx.noticeTitle")}
        onClose={() => setOpen(false)}>
        <form className={s.form} onSubmit={submit} noValidate>
          <p className={s.muted}>{p.subject}</p>
          <Card variant="flat" pad="md">
          <label className={s.field}>
            <span>{t("payfx.noticeTo")}</span>
            <select value={to} onChange={(e) => {
              setTo(e.target.value);
              setError(null);
            }}>
              <option value="">{t("payfx.noticeChoose")}</option>
              {people.map((x) => (
                <option key={x.id} value={x.id}>{x.name}</option>
              ))}
            </select>
          </label>
          <label className={s.field}>
            <span>{t("payfx.noticeNoteLabel")}</span>
            <textarea rows={3} value={note} onChange={(e) => {
              setNote(e.target.value);
              setError(null);
            }} />
            <small>{t("payfx.noticeNoteHelp")}</small>
          </label>
          </Card>
          {error !== null && <p className={s.error} role="alert">{error}</p>}
          <div className={s.actions}>
            <button type="submit" className={`${b.btn} ${b.primary}`}>
              {t("payfx.noticeSubmit")}</button>
            <button type="button" className={`${b.btn} ${b.quiet}`}
              onClick={() => setOpen(false)}>{t("tpl.close")}</button>
          </div>
        </form>
      </Sheet>
    </>
  );
}

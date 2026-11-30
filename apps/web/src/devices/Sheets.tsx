import { useState } from "react";
import { useDemo } from "../demo/state";
import { useLocale } from "../i18n/LocaleProvider";
import b from "../ui/button.module.css";
import { useToast } from "../ui/Toast";
import { Sheet } from "../ui/templates";
import type { PunchRec } from "./state";
import { atText } from "./words";
import s from "./devices.module.css";

/** Picks the person for one punch; the badge holders come first. */
export function PickSheet(p: { punch: PunchRec | null;
  candidates: readonly string[]; onClose(): void }) {
  const { t, lang } = useLocale();
  const { data, dispatch } = useDemo();
  const toast = useToast();
  const [pick, setPick] = useState(p.candidates[0] ?? "");
  const people = data.people.people().filter((x) => x.status !== "left");
  const name = (id: string): string => data.people.person(id)?.name[lang]
    ?? id;
  const done = (): void => {
    if (p.punch === null || pick === "") return;
    const id = p.punch.id;
    dispatch({ type: "dev-match", matches: [{ id, employeeId: pick,
      how: "pick" }] });
    toast.show(t("devices.matchedTo", { name: name(pick) }),
      () => dispatch({ type: "dev-reopen", id }));
    p.onClose();
  };
  return (
    <Sheet open={p.punch !== null} title={t("devices.pickTitle")}
      onClose={p.onClose}>
      {p.punch !== null && (
        <div className={s.form}>
          <p>{p.punch.deviceCode}, {p.punch.badge},{" "}
            {atText(p.punch.at)}</p>
          {p.candidates.length > 0 && (
            <p className={s.muted}>{t("devices.suggested",
              { names: p.candidates.map(name).join(", ") })}</p>)}
          <label className={s.field}>
            <span className={s.label}>{t("devices.who")}</span>
            <select className={s.input} value={pick}
              onChange={(e) => setPick(e.target.value)}>
              <option value="">{t("devices.choose")}</option>
              {people.map((q) => (
                <option key={q.id} value={q.id}>
                  {q.name[lang]} ({q.number})</option>))}
            </select>
          </label>
          <div className={s.row}>
            <button type="button" className={`${b.btn} ${b.primary}`}
              disabled={pick === ""} onClick={done}>
              {t("devices.confirmMatch")}</button>
            <button type="button" className={`${b.btn} ${b.quiet}`}
              onClick={p.onClose}>{t("devices.cancel")}</button>
          </div>
        </div>)}
    </Sheet>
  );
}

/** Declines one punch with a reason, kept with the punch. */
export function DeclineSheet(p: { punch: PunchRec | null;
  onClose(): void }) {
  const { t } = useLocale();
  const { dispatch } = useDemo();
  const toast = useToast();
  const [reason, setReason] = useState("");
  const done = (): void => {
    if (p.punch === null || reason.trim() === "") return;
    const id = p.punch.id;
    dispatch({ type: "dev-decline", id, reason: reason.trim() });
    toast.show(t("devices.declinedToast"),
      () => dispatch({ type: "dev-reopen", id }));
    p.onClose();
  };
  return (
    <Sheet open={p.punch !== null} title={t("devices.declineTitle")}
      onClose={p.onClose}>
      {p.punch !== null && (
        <div className={s.form}>
          <p>{p.punch.deviceCode}, {p.punch.badge},{" "}
            {atText(p.punch.at)}</p>
          <label className={s.field}>
            <span className={s.label}>{t("devices.reason")}</span>
            <input className={s.input} value={reason}
              onChange={(e) => setReason(e.target.value)} />
            <span className={s.muted}>{t("devices.reasonHint")}</span>
          </label>
          <div className={s.row}>
            <button type="button" className={`${b.btn} ${b.primary}`}
              disabled={reason.trim() === ""} onClick={done}>
              {t("devices.confirmDecline")}</button>
            <button type="button" className={`${b.btn} ${b.quiet}`}
              onClick={p.onClose}>{t("devices.cancel")}</button>
          </div>
        </div>)}
    </Sheet>
  );
}

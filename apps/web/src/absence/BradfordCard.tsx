import { useState } from "react";
import { useDemo } from "../demo/state";
import { personFor } from "../demo/time-off";
import { useLocale } from "../i18n/LocaleProvider";
import b from "../ui/button.module.css";
import { BradfordExplain, useBandWord } from "./BradfordExplain";
import { bradfordFor, bradfordSettings } from "./bradfordView";
import s from "./absence.module.css";

/**
 * One person's Bradford score on their absence page. Nothing shows
 * while the setting is off (the default). HR and the General Manager
 * read anyone's; a person reads their own; a line manager reads none.
 */
export function BradfordCard(p: { employeeId: string; name: string }) {
  const { t } = useLocale();
  const { data, state } = useDemo();
  const [open, setOpen] = useState(false);
  const word = useBandWord();
  const { on, bands } = bradfordSettings(state);
  const may = state.role === "hr" || state.role === "gm" ||
    personFor(data, state.role) === p.employeeId;
  if (!on || !may || state.role === "it") return null;
  const r = bradfordFor(data, state, p.employeeId);
  return (
    <section className={s.block} aria-labelledby="bf-title">
      <h2 id="bf-title" className={s.title}>{t("absence.bfTitle")}</h2>
      <p className={s.who}>{t("absence.bfPersonLine",
        { score: r.score, band: word(r.score, bands) })}</p>
      <p className={s.quiet}>{t("absence.bfNoPay")}</p>
      <button type="button" className={`${b.btn} ${b.secondary}`}
        onClick={() => setOpen(true)}>{t("absence.bfWhy")}</button>
      <BradfordExplain employeeId={p.employeeId} name={p.name}
        open={open} onClose={() => setOpen(false)} />
    </section>
  );
}

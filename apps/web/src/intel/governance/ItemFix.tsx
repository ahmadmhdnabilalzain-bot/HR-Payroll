import { useId, useState } from "react";
import { FRAUD_OUTCOMES } from "../../demo/data/governance";
import type { FraudOutcome } from "../../demo/data/governance-types";
import { useDemo } from "../../demo/state";
import { useLocale } from "../../i18n/LocaleProvider";
import b from "../../ui/button.module.css";
import { canAct, viewerOf } from "./access";
import { useGovDo } from "./actions";
import { parseGovRef } from "./ids";
import { findingRows } from "./model";
import { RequestActions } from "./StepUpPage";
import s from "./gov.module.css";

/**
 * The fix on a governance item page, in place: settle a payroll check
 * with a reason, or sign off and confirm a step-up request.
 */
export function IntelFix(p: { id: string }) {
  const ref = parseGovRef(p.id);
  if (ref === null) return null;
  return ref.kind === "f" ? <Settle findingId={ref.id} />
    : <RequestActions requestId={ref.id} />;
}

function Settle(p: { findingId: string }) {
  const { t } = useLocale();
  const { data, state, dispatch } = useDemo();
  const run = useGovDo();
  const id = useId();
  const v = viewerOf(data, state);
  const row = findingRows(data, state).find((r) => r.f.id === p.findingId);
  const [outcome, setOutcome] = useState<FraudOutcome | null>(null);
  const [note, setNote] = useState("");
  const [tried, setTried] = useState(false);
  if (row === undefined) return null;
  if (row.done !== null) {
    const was = FRAUD_OUTCOMES.find((o) => o.id === row.done!.outcome);
    return (
      <div className={s.form}>
        <p>{t("swIntelGov.fixSettled", { what: was?.label ?? "" })}
          {row.done.note === "" ? ""
          : ` ${row.done.note}`}</p>
        {canAct(v, "fraud") && (
          <div className={s.row}>
            <button type="button" className={`${b.btn} ${b.quiet}`}
              onClick={() => dispatch({ type: "gov-unlog",
                seq: row.done!.seq })}>
              {t("swIntelGov.fixTakeBack")}</button>
          </div>)}
      </div>
    );
  }
  if (!canAct(v, "fraud")) {
    return <p className={s.muted}>{t("swIntelGov.fixReadOnly")}</p>;
  }
  const noteBad = note.trim() !== "" && note.trim().length < 10;
  const missing = outcome === null;
  const save = (): void => {
    setTried(true);
    if (missing || noteBad) return;
    run({ kind: "fraud-resolve", findingId: p.findingId, outcome,
      note: note.trim() }, t("swIntelGov.fixToast"));
  };
  return (
    <form className={s.form} aria-label={t("swIntelGov.fixSettleLabel")}
      onSubmit={(e) => { e.preventDefault(); save(); }}>
      <fieldset className={s.field}>
        <legend>{t("swIntelGov.fixWhy")}</legend>
        {FRAUD_OUTCOMES.map((o) => (
          <label key={o.id} className={s.row}>
            <input type="radio" name={`${id}-o`} checked={outcome === o.id}
              onChange={() => setOutcome(o.id)} />{o.label}
          </label>
        ))}
      </fieldset>
      <label className={s.field} htmlFor={`${id}-n`}>
        <span>{t("swIntelGov.fixFound")}</span>
        <textarea id={`${id}-n`} className={`${s.input} ${s.area}`}
          value={note} onChange={(e) => setNote(e.target.value)}
          aria-invalid={noteBad} />
      </label>
      {tried && missing && <p className={s.error} role="alert">
        {t("swIntelGov.fixPickFirst")}</p>}
      {noteBad && <p className={s.error} role="alert">
        {t("swIntelGov.fixAddMore")}</p>}
      <div className={s.row}>
        <button type="submit" className={`${b.btn} ${b.primary}`}>
          {t("swIntelGov.fixSubmit")}</button>
      </div>
    </form>
  );
}

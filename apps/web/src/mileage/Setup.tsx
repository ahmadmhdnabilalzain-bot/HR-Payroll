import { useState } from "react";
import { fils, formatAed } from "@payroll/engine";
import { useDemo } from "../demo/state";
import { personFor } from "../demo/time-off";
import { parseAmountInput } from "../i18n/amount-input";
import { useLocale } from "../i18n/LocaleProvider";
import { Outside } from "../shell/Outside";
import b from "../ui/button.module.css";
import { AmountInput } from "../ui/AmountInput";
import { useMaskText } from "../ui/mask";
import { useToast } from "../ui/Toast";
import { Button } from "../ui/Button";
import { Card, SectionHeader, StatusChip } from "../ui/kit";
import { PageHead } from "../ui/templates";
import { CONNECTOR, PLACES } from "./model";
import { mileageOf } from "./state";
import s from "./mileage.module.css";

const asText = (n: number): string => n === 0 ? ""
  : formatAed(fils(BigInt(n))).replace(/^AED\s*/, "").replace(/,/g, "");

/**
 * `#/mileage/setup`: the company switch (OFF until saved) and the rate
 * per kilometre. Each save is a new version and writes an audit line.
 * Open to HR and the General manager, on or off.
 */
export function MileageSetup() {
  const { t } = useLocale();
  const { data, state, dispatch } = useDemo();
  const toast = useToast();
  const mask = useMaskText();
  const now = mileageOf(state);
  const [on, setOn] = useState(now.enabled);
  const [rate, setRate] = useState(asText(now.perKmFils));
  const [err, setErr] = useState<string | null>(null);
  if (state.role !== "hr" && state.role !== "gm") return <Outside />;
  const may = !state.readOnly;
  // Empty is a rate of 0 (neutral); anything else must be an AED amount.
  let perKm = 0;
  let bad = false;
  if (rate.trim() !== "") {
    try { perKm = Number(parseAmountInput(rate)); } catch { bad = true; }
  }
  const save = (): void => {
    if (bad) return setErr(t("mileage.badRate"));
    setErr(null);
    dispatch({ type: "mileage-save", by: personFor(data, state.role),
      on: data.people.asOf, enabled: on, perKmFils: perKm });
    toast.show(t("mileage.saved"));
  };
  return (
    <div className={s.frame}>
      <PageHead title={t("mileage.title")} lede={t("mileage.lede")} />
      <Card container>
        <form className={s.form} onSubmit={(e) => {
          e.preventDefault();
          save();
        }}>
          <label className={s.check}>
            <input type="checkbox" checked={on} disabled={!may}
              onChange={(e) => setOn(e.target.checked)} />
            <span><strong>{t("mileage.switchLabel")}</strong></span>
          </label>
          <p className={s.muted}>{t("mileage.switchHelp")}</p>
          <AmountInput className={s.field} label={t("mileage.rateLabel")}
            value={rate} disabled={!may} onChange={setRate} />
          <p className={s.muted}>{t("mileage.rateHelp")}</p>
          {perKm === 0 && !bad && (
            <p role="status" className={s.note}>
              <StatusChip tone="attention">{t("mileage.rateWarn")}</StatusChip>
            </p>)}
          {may && (
            <div className={s.actions}>
              <Button type="submit" variant="primary">
                {t("mileage.save")}</Button>
            </div>)}
          {err !== null && (
            <p role="alert">
              <StatusChip tone="critical">{err}</StatusChip>
            </p>)}
        </form>
      </Card>
      <Card as="section" labelledBy="mile-conn" informational>
        <SectionHeader level={2} id="mile-conn"
          title={t("mileage.connectorTitle")} />
        <p className={s.muted}>{t("mileage.connectorText", {
          label: CONNECTOR.label, count: PLACES.length })}</p>
      </Card>
      <Card as="section" labelledBy="mile-vers" informational>
        <SectionHeader level={2} id="mile-vers"
          title={t("mileage.versions")} />
        {state.mileageSettings.length === 0
          ? <p className={s.muted}>{t("mileage.noVersion")}</p> : (
            <ul className={s.hist}>
              {[...state.mileageSettings].reverse().map((v) => (
                <li key={v.version}>{mask(t("mileage.version", {
                  n: v.version, on: v.on, rate: formatAed(fils(
                    BigInt(v.perKmFils))), state: t(v.enabled
                    ? "mileage.stateOn" : "mileage.stateOff") }))}</li>))}
            </ul>)}
      </Card>
    </div>
  );
}

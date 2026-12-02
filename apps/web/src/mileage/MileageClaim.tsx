import { useState } from "react";
import { chainFor, claimRouteText, stepsFor } from "../asks/model";
import { ExplainLink } from "../components/explain/Explain";
import { useDemo, type DemoState } from "../demo/state";
import { personFor } from "../demo/time-off";
import { useLocale } from "../i18n/LocaleProvider";
import type { T } from "../i18n/t";
import b from "../ui/button.module.css";
import { Button } from "../ui/Button";
import { Money } from "../ui/Money";
import { useMaskText } from "../ui/mask";
import { useToast } from "../ui/Toast";
import { Sheet } from "../ui/templates/Sheet";
import f from "../ui/templates/templates.module.css";
import { StatTile, StatusChip } from "../ui/kit";
import { customRoute, customRouteText } from "../workflow/asks-hook";
import { CONNECTOR, mileageExplanation, PLACES, quoteMileage,
  type QuoteError } from "./model";
import { mileageOf } from "./state";
import s from "./mileage.module.css";

/** The claim's kind word on the list ("Mileage"). */
export const MILEAGE_KIND = "Mileage";

/** ", Distance changed by claimant" for a flagged claim, else "". */
export function mileageFlagWord(st: Pick<DemoState, "mileageLines">,
  askId: string, t: T): string {
  return st.mileageLines[askId]?.flag === "distance-adjusted"
    ? `, ${t("mileage.flagName")}` : "";
}

const ERR: Record<QuoteError, "mileage.errPlaces" | "mileage.errSame" |
  "mileage.errUnknown" | "mileage.errKm" | "mileage.errReason" |
  "mileage.errRate"> = { places: "mileage.errPlaces",
  same: "mileage.errSame", unknown: "mileage.errUnknown",
  km: "mileage.errKm", reason: "mileage.errReason",
  rate: "mileage.errRate" };

/**
 * The "Mileage claim" button on My expenses and the sheet it opens. It
 * shows nothing while the company switch is off. The distance is the
 * connector's, read-only; changing it needs a reason and flags the claim
 * for whoever signs off. The claim then follows the same who-signs chain
 * as any expense claim.
 */
export function MileageClaimButton() {
  const { data, state } = useDemo();
  const { t } = useLocale();
  const [open, setOpen] = useState(false);
  if (!mileageOf(state).enabled || state.readOnly) return null;
  return (
    <>
      <button type="button" className={`${b.btn} ${b.secondary}`}
        onClick={() => setOpen(true)}>{t("mileage.add")}</button>
      {open && <MileageSheet asOf={data.people.asOf}
        onClose={() => setOpen(false)} />}
    </>
  );
}

function MileageSheet(p: { asOf: string; onClose(): void }) {
  const { data, state, dispatch } = useDemo();
  const { t } = useLocale();
  const toast = useToast();
  const mask = useMaskText();
  const me = personFor(data, state.role);
  const [date, setDate] = useState(p.asOf);
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [entered, setEntered] = useState("");
  const [reason, setReason] = useState("");
  const [error, setError] = useState<string | null>(null);
  const base = quoteMileage(state, { from, to, entered, reason: "x" });
  const full = quoteMileage(state, { from, to, entered, reason });
  const q = base.ok ? base.q : null;
  const changed = q !== null && q.adjust.adjusted;
  const rate = mileageOf(state);
  const chain = chainFor(data, state, "expense", me);
  const routeText = customRouteText(data, state, "expense", me) ??
    claimRouteText(chain);
  const submit = (e: React.FormEvent): void => {
    e.preventDefault();
    if (!full.ok) return setError(t(ERR[full.error]));
    if (rate.perKmFils <= 0) return setError(t("mileage.errRate"));
    const x = full.q;
    const amount = x.total;
    const custom = customRoute(data, state, "expense", me, amount);
    const sent = custom === null ? data.signing.chain("expense", me,
      stepsFor(data, state, "expense"), amount)
      : { steps: custom.chain, workingDays: custom.workingDays,
        warnings: custom.route.warnings };
    if (sent.steps.length === 0) {
      return setError(sent.warnings[0] ?? t("mileage.errRoute"));
    }
    const note = [t("mileage.noteLine", { from: PLACES.find((c) =>
      c.id === x.from)?.name ?? x.from, to: PLACES.find((c) =>
      c.id === x.to)?.name ?? x.to, km: x.km }),
    ...(x.adjust.adjusted ? [`${t("mileage.flagName")}: ` +
      t("mileage.noteChanged", { computed: x.computedKm,
        reason: reason.trim() })] : [])].join(". ");
    // The new request gets this id in the reducer (ask-<counter>).
    const askId = `ask-${state.nextAsk}`;
    dispatch({ type: "ask-new", draft: { templateId: "expense-claim",
      name: t("swMisc.homeExpenseClaim"), body: "", letterhead: "plain",
      showsPay: false, type: "expense", employeeId: me, choices: {},
      addressee: "", chain: sent.steps, workingDays: sent.workingDays,
      sentOn: data.signing.asOf, by: me, role: state.role,
      claim: { kind: MILEAGE_KIND, date, amount, note },
      ...(custom === null ? {} : { wf: custom.route }) } });
    dispatch({ type: "mileage-claim", line: { askId, from: x.from,
      to: x.to, connector: CONNECTOR.id, computedKm: x.computedKm,
      km: x.km, perKmFils: x.perKmFils, totalFils: Number(amount),
      rateVersion: x.rateVersion,
      flag: x.adjust.adjusted ? "distance-adjusted" : null,
      reason: x.adjust.adjusted ? reason.trim() : "", by: me,
      on: data.signing.asOf } });
    toast.show(t("mileage.sent", { name: sent.steps[0]!.name }));
    p.onClose();
  };
  const places = (id: string, value: string, set: (v: string) => void,
    label: string) => (
    <label className={f.field}>
      <span>{label}</span>
      <select id={id} value={value} required onChange={(e) => {
        set(e.target.value);
        setError(null);
      }}>
        <option value="">{t("mileage.choosePlace")}</option>
        {PLACES.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
      </select>
    </label>);
  return (
    <Sheet open title={t("mileage.formTitle")} onClose={p.onClose}>
      <form className={f.form} onSubmit={submit} noValidate>
        <label className={f.field}>
          <span>{t("mileage.date")}</span>
          <input type="date" value={date} required
            onChange={(e) => setDate(e.target.value)} />
        </label>
        {places("mile-from", from, setFrom, t("mileage.from"))}
        {places("mile-to", to, setTo, t("mileage.to"))}
        <div className={f.field}>
          <label htmlFor="mile-km">{t("mileage.distance")}</label>
          <input id="mile-km" type="text" readOnly dir="ltr"
            aria-describedby="mile-km-h"
            value={q === null ? "" : String(q.computedKm)} />
          <small id="mile-km-h">{t("mileage.distanceHelp",
            { label: CONNECTOR.label })}</small>
        </div>
        {q !== null && (
          <p><ExplainLink explanation={mileageExplanation(q, t)}>
            {t("mileage.why")}</ExplainLink></p>)}
        <div className={f.field}>
          <label htmlFor="mile-adj">{t("mileage.adjust")}</label>
          <input id="mile-adj" type="text" inputMode="numeric" dir="ltr"
            aria-describedby="mile-adj-h" value={entered}
            onChange={(e) => {
              setEntered(e.target.value);
              setError(null);
            }} />
          <small id="mile-adj-h">{t("mileage.adjustHelp")}</small>
        </div>
        <div className={f.field}>
          <label htmlFor="mile-why">{t("mileage.reason")}</label>
          <textarea id="mile-why" rows={3} value={reason}
            required={changed} aria-describedby="mile-why-h"
            onChange={(e) => {
              setReason(e.target.value);
              setError(null);
            }} />
          <small id="mile-why-h">{t("mileage.reasonHelp")}</small>
        </div>
        {q !== null && (
          <StatTile flat label={t("mileage.total")}
            value={<Money value={q.total} size="sm" />} />)}
        {q !== null && rate.perKmFils <= 0 && (
          <p role="status" className={s.note}>
            <StatusChip tone="attention">{t("mileage.noRateNote")}</StatusChip>
          </p>)}
        {changed && (
          <p role="status" className={s.note}>
            <StatusChip tone="attention">{t("mileage.flagName")}</StatusChip>
          </p>)}
        <p className={f.route}>{mask(routeText)}
          {changed && ` ${t("mileage.routeFlag")}`}</p>
        {error !== null && <p className={f.error} role="alert">{error}</p>}
        <div className={f.formActions}>
          <Button type="submit" variant="primary">
            {t("mileage.submit")}</Button>
          <button type="button" className={`${b.btn} ${b.quiet}`}
            onClick={p.onClose}>{t("tpl.cancel")}</button>
        </div>
      </form>
    </Sheet>
  );
}

import { useId, useState } from "react";
import {
  PAYROLL_PACKS,
  type LeaveBandSpan,
  type NextBand,
} from "@payroll/engine";
import { useDemo } from "../demo/state";
import { personFor, visibleIds } from "../demo/time-off";
import { useLocale } from "../i18n/LocaleProvider";
import type { T } from "../i18n/t";
import b from "../ui/button.module.css";
import { Card, SectionHeader } from "../ui/kit";
import { useToast } from "../ui/Toast";
import { PageHead } from "../ui/templates";
import tp from "../ui/templates/templates.module.css";
import { mayRecord } from "./actions";
import { DEFAULTS, type DayPolicyKey } from "./classify";
import { balancesOf, KIND_WORD, type BalanceRow } from "./rules";
import { policyOf } from "./state";
import s from "./absence.module.css";

/** The pay band of the next day, in words. */
export const bandWord = (t: T, band: NextBand): string => ({
  full: t("absence.bandFull"), half: t("absence.bandHalf"),
  unpaid: t("absence.bandUnpaid"), beyond: t("absence.bandBeyond"),
  probation: t("absence.bandProbation") })[band];

/** "15 days full pay, then 30 days half pay, then unpaid". */
function bandsText(t: T, bands: readonly LeaveBandSpan[]): string {
  return bands.map((x) => {
    const n = x.toDay === null ? 0 : x.toDay - x.fromDay + 1;
    const w = x.band === "full" ? "absence.spanFull"
      : x.band === "half" ? "absence.spanHalf" : "absence.spanUnpaid";
    return t(w, { count: n });
  }).join(", ");
}

function Row(p: { r: BalanceRow }) {
  const { t } = useLocale();
  const { r } = p;
  const x = r.balance;
  const word = KIND_WORD[r.kind];
  if (r.kind === "hajj") {
    return (
      <tr><th scope="row">{word}</th>
        <td colSpan={5}>{t("absence.hajjNone")}</td></tr>
    );
  }
  return (
    <tr>
      <th scope="row">{word}</th>
      <td>{r.kind === "unpaid" ? t("absence.unpaidRule")
        : bandsText(t, r.rule.bands)}</td>
      <td className={s.num}>{x.usedDays}</td>
      <td className={s.num}>{x.remainingDays === null ? "-"
        : x.remainingDays}</td>
      <td>{bandWord(t, x.nextBand)}</td>
      <td>{r.rule.whose === "law" ? t("absence.whoseLaw")
        : t("absence.whoseCompany")}
      {r.rule.belowLaw.length > 0 && ` (${t("absence.belowLaw")})`}</td>
    </tr>
  );
}

/** One person's balances for the leave year: days used, days left and
 * the pay band the next day falls into, with whose rule applies. */
export function BalanceTable(p: { employeeId: string }) {
  const { t } = useLocale();
  const { data, state } = useDemo();
  const captionId = useId();
  const rows = balancesOf(data, state, p.employeeId);
  return (
    <Card informational pad="md">
      <div className={s.scroll} role="region" tabIndex={0}
        aria-labelledby={captionId}>
        <table className={s.table}>
          <caption id={captionId} className={s.caption}>
            {t("absence.balancesCaption",
              { year: data.people.asOf.slice(0, 4) })}</caption>
          <thead><tr>
            <th scope="col">{t("absence.colType")}</th>
            <th scope="col">{t("absence.colRule")}</th>
            <th scope="col">{t("absence.colUsed")}</th>
            <th scope="col">{t("absence.colLeft")}</th>
            <th scope="col">{t("absence.colNext")}</th>
            <th scope="col">{t("absence.colWhose")}</th>
          </tr></thead>
          <tbody>{rows.map((r) => <Row key={r.kind} r={r} />)}</tbody>
        </table>
      </div>
    </Card>
  );
}

/** The company's own values, versioned. A value under the law's is
 * saved and flagged, not refused. */
const FIELDS: readonly { key: string; label: string; pack: string }[] = [
  { key: "sickFullPayDays", label: "absence.fSickFull", pack: "pay" },
  { key: "sickHalfPayDays", label: "absence.fSickHalf", pack: "pay" },
  { key: "sickMaxDays", label: "absence.fSickMax", pack: "pay" },
  { key: "maternityFullPayDays", label: "absence.fMatFull",
    pack: "pay" },
  { key: "maternityHalfPayDays", label: "absence.fMatHalf",
    pack: "pay" },
  // The company's own day rules (24bk): no law value, a default.
  { key: "standardHours", label: "absence.fStandard", pack: "own" },
  { key: "breakMinutes", label: "absence.fBreak", pack: "own" },
  { key: "halfDayHours", label: "absence.fHalfDay", pack: "own" },
  { key: "halfDayMinHours", label: "absence.fHalfMin", pack: "own" },
  { key: "unjustifiedDeductionDays", label: "absence.fUnjust",
    pack: "own" },
];

const OWN = new Set<string>(FIELDS.filter((f) => f.pack === "own")
  .map((f) => f.key));
const isOwn = (key: string): key is DayPolicyKey => OWN.has(key);

const lawValue = (key: string): number => {
  if (isOwn(key)) return DEFAULTS[key];
  const v = PAYROLL_PACKS[0]?.params[key]?.value;
  return typeof v === "number" ? v : 0;
};

function Policy() {
  const { t } = useLocale();
  const { data, state, dispatch } = useDemo();
  const toast = useToast();
  const now = policyOf(state);
  const [vals, setVals] = useState<Record<string, string>>({});
  const shown = (k: string): string => vals[k] ??
    String(typeof now[k] === "number" ? now[k] : lawValue(k));
  const save = (): void => {
    // Keys this form does not show carry over to the new version.
    const values: Record<string, number | boolean> = { ...now };
    for (const f of FIELDS) {
      const n = Number(shown(f.key));
      const ok = isOwn(f.key) ? Number.isFinite(n) && n >= 0
        : Number.isInteger(n) && n >= 0;
      if (!ok) continue;
      if (n !== lawValue(f.key)) values[f.key] = n;
      else Reflect.deleteProperty(values, f.key);
    }
    dispatch({ type: "absence-policy", by: personFor(data, state.role),
      on: data.people.asOf, values });
    setVals({});
    toast.show(t("absence.policySaved"));
  };
  const last = state.absencePolicy.at(-1);
  return (
    <Card as="section" labelledBy="policy-title" pad="md" container>
      <SectionHeader id="policy-title" title={t("absence.policyTitle")} />
      <p className={s.lede}>{t("absence.policyLede")}</p>
      <form className={s.form} onSubmit={(e) => {
        e.preventDefault();
        save();
      }}>
        {FIELDS.map((f) => (
          <label key={f.key} className={s.field}>
            {t(f.label as never)}
            <input inputMode="numeric" value={shown(f.key)}
              onChange={(e) => setVals({ ...vals,
                [f.key]: e.target.value })} />
            <small>{t(isOwn(f.key) ? "absence.ownDefault"
              : "absence.lawSays", { n: lawValue(f.key) })}</small>
          </label>))}
        <button type="submit" className={`${b.btn} ${b.primary}`}>
          {t("absence.policySave")}</button>
      </form>
      <p className={s.quiet}>{last === undefined
        ? t("absence.policyNone")
        : t("absence.policyVersion", { n: last.version,
          name: data.people.person(last.by)?.name.en ?? last.by,
          date: last.on })}</p>
    </Card>
  );
}

/** `#/absence/balances`: pick a person you may see; HR sets policy. */
export function Balances() {
  const { t } = useLocale();
  const { data, state } = useDemo();
  const ids = visibleIds(data, state);
  const me = personFor(data, state.role);
  const [who, setWho] = useState(ids.includes(me) ? me : ids[0] ?? me);
  return (
    <div className={tp.page}>
      <PageHead title={t("absence.balancesTitle")}
        lede={t("absence.balancesLede")} />
      <label className={s.field}>{t("absence.person")}
        <select value={who} onChange={(e) => setWho(e.target.value)}>
          {ids.map((id) => <option key={id} value={id}>
            {data.people.person(id)?.name.en ?? id}</option>)}
        </select></label>
      <BalanceTable employeeId={who} />
      <p className={s.quiet}>{t("absence.verify")}</p>
      {mayRecord(state) && <Policy />}
    </div>
  );
}

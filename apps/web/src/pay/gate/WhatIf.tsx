import { useMemo, useState, type FormEvent } from "react";
import type { Fils } from "@payroll/engine";
import { NoManualEdits } from "../../hrflags/GoesInto";
import { useExtras } from "../../demo/data/payroll-extras-load";
import type { WhatIfChange } from "../../demo/data/payroll-extras-types";
import { useDemo } from "../../demo/state";
import { amountsHidden } from "../../ui/mask";
import { formatMoney } from "../../i18n/format";
import { useLocale } from "../../i18n/LocaleProvider";
import b from "../../ui/button.module.css";
import { Money } from "../../ui/Money";
import { Card, StatTile } from "../../ui/kit";
import { PageHead } from "../../ui/templates";
import { filsOfInput } from "../derive";
import s from "./gate.module.css";
import { Footnote } from "../../components/explain";

const aedOf = (f: Fils): string => {
  const v = f as bigint;
  return `${v / 100n}.${String(v % 100n).padStart(2, "0")}`;
};

/** One figure as run, with the change, and the difference. */
function Row(p: { label: string; before: Fils; after: Fils }) {
  const { t } = useLocale();
  const diff = (p.after - p.before) as Fils;
  return (
    <tr>
      <th scope="row">{p.label}</th>
      <td data-label={t("swPay.wifAsRun")}>
        <Money value={p.before} size="sm" tween={false} /></td>
      <td data-label={t("swPay.wifWith")}>
        <Money value={p.after} size="sm" tween={false} /></td>
      <td data-label={t("swPay.wifDiff")}>
        {diff === 0n
          ? <span className={s.muted}>{t("swPay.runNoChange")}</span>
          : <Money value={diff} size="sm" tween={false} signed />}</td>
    </tr>
  );
}

function Compare(p: { title: string; rows: { label: string;
  before: Fils; after: Fils }[] }) {
  const { t } = useLocale();
  return (
    <table className={s.compare}>
      <caption>{p.title}</caption>
      <thead>
        <tr>
          <td />
          <th scope="col">{t("swPay.wifAsRun")}</th>
          <th scope="col">{t("swPay.wifWith")}</th>
          <th scope="col">{t("swPay.wifDiff")}</th>
        </tr>
      </thead>
      <tbody>
        {p.rows.map((x) => <Row key={x.label} {...x} />)}
      </tbody>
    </table>
  );
}

/**
 * R09: change one person's October basic or add overtime hours and
 * see the engine work the run out again. Nothing is saved.
 */
export function WhatIf() {
  const { lang, t } = useLocale();
  const x = useExtras();
  const { state } = useDemo();
  const first = x.people.find((p) => p.hasOvertime) ?? x.people[0]!;
  const [who, setWho] = useState(first.id);
  const person = x.people.find((p) => p.id === who) ?? first;
  const [basic, setBasic] = useState(aedOf(first.basic));
  const [hours, setHours] = useState("0");
  const [asked, setAsked] = useState<WhatIfChange>({ employeeId: first.id });
  const [error, setError] = useState<string | null>(null);
  const r = useMemo(() => x.whatIf(asked, state.ibans),
    [x, asked, state.ibans]);
  const pick = (id: string): void => {
    const p = x.people.find((y) => y.id === id) ?? first;
    setWho(p.id);
    setBasic(aedOf(p.basic));
    setHours("0");
    setError(null);
    setAsked({ employeeId: p.id });
  };
  const submit = (e: FormEvent): void => {
    e.preventDefault();
    const f = filsOfInput(basic);
    const h = Number(hours);
    const max = x.whatIfMaxMinutes / 60;
    if (f === null || f <= 0n) {
      setError(t("swPay.wifEnterBasic"));
      return;
    }
    if (!Number.isFinite(h) || h < 0 || h > max || h * 4 % 1 !== 0) {
      setError(t("swPay.wifEnterHours", { max }));
      return;
    }
    setError(null);
    setAsked({ employeeId: who, basic: f,
      extraOvertimeMinutes: Math.round(h * 60) });
  };
  const reset = (): void => pick(who);
  const changed = r.asked.length > 0;
  const netDiff = (r.after.net - r.before.net) as Fils;
  const netLine = netDiff === 0n ? t("swPay.wifNetSame")
    : t(netDiff > 0n ? "swPay.wifNetRises" : "swPay.wifNetFalls", {
      amount: formatMoney((netDiff > 0n ? netDiff : -netDiff) as Fils, lang) });
  if (amountsHidden(state)) {
    return (
      <div className={s.page}>
        <PageHead title={t("swPay.wifTitle")} lede={t("swPay.wifHidden")} />
      </div>
    );
  }
  return (
    <div className={s.page}>
      <PageHead title={t("swPay.wifTitle")} lede={t("swPay.wifLede")} />
      <NoManualEdits />
      <Card variant="flat" pad="md">
      <form className={s.tryCard} onSubmit={submit} noValidate
        aria-label={t("swPay.wifTry")}>
        <div className={s.fields}>
          <label className={s.field}>
            <span>{t("swPay.shPerson")}</span>
            <select value={who} onChange={(e) => pick(e.target.value)}>
              {x.people.map((p) => (
                <option key={p.id} value={p.id}>{p.name}, {p.department}
                </option>
              ))}
            </select>
          </label>
          <label className={s.field}>
            <span>{t("swPay.wifBasicLabel")}</span>
            <input inputMode="decimal" value={basic}
              onChange={(e) => setBasic(e.target.value)} />
            <small>{t("swPay.wifAsRunMoney",
              { amount: formatMoney(person.basic, "en") })}</small>
          </label>
          <label className={s.field}>
            <span>{t("swPay.wifHoursLabel")}</span>
            <input inputMode="decimal" value={hours}
              onChange={(e) => setHours(e.target.value)} />
            <small>{t("swPay.wifHoursHelp")}</small>
          </label>
        </div>
        {error !== null && <p className={s.error} role="alert">{error}</p>}
        <div className={s.actions}>
          <button type="submit" className={`${b.btn} ${b.primary}`}>
            {t("swPay.wifWork")}</button>
          <button type="button" className={`${b.btn} ${b.quiet}`}
            onClick={reset} disabled={!changed}>
            {t("swPay.wifBack")}</button>
        </div>
      </form>
      </Card>
      <Card pad="none" container className={s.panel}>
      <section className={s.result} aria-live="polite"
        aria-label={t("swPay.wifChanges")}>
        <p className={s.lead}>{changed ? r.asked.join(". ") + "."
          : t("swPay.wifNoChange", { name: r.name })}
        </p>
        <div className={s.pair}>
          <StatTile flat label={t("swPay.wifNetAsRun", { name: r.name })}
            value={<Money value={r.before.net} tween={false} />} />
          <span className={s.arrow} aria-hidden="true">→</span>
          <div data-after={changed} className={s.afterFig}>
            <StatTile flat label={t("swPay.wifWith")} tone="accent"
              value={<Money value={r.after.net} />} />
          </div>
        </div>
        <p className={s.diffLine}>{netLine}</p>
        <Card variant="flat" pad="none" className={s.tableCard}>
        <Compare title={r.name} rows={[
          { label: t("swPay.shGrossPay"), before: r.before.gross,
            after: r.after.gross },
          { label: t("swPay.shDeductions"), before: r.before.deductions,
            after: r.after.deductions },
          { label: t("swPay.shNetPay"), before: r.before.net,
            after: r.after.net },
        ]} />
        </Card>
        <Card variant="flat" pad="none" className={s.tableCard}>
        <Compare title={t("swPay.wifOctRun")} rows={[
          { label: t("swPay.shGrossPay"), before: r.run.before.gross,
            after: r.run.after.gross },
          { label: t("swPay.shNetPay"), before: r.run.before.net,
            after: r.run.after.net },
          { label: t("swPay.wifFileRow"), before: r.run.before.inFile,
            after: r.run.after.inFile },
        ]} />
        </Card>
        <p className={s.muted}>{t("swPay.wifNote")}</p>
      </section>
      </Card>
      <Footnote />
    </div>
  );
}

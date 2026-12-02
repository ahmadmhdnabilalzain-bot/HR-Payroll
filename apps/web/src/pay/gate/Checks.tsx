import { useExtras } from "../../demo/data/payroll-extras-load";
import { approvalBlockedBy } from "../../demo/derive";
import { hrefOf } from "../../demo/route";
import { useDemo } from "../../demo/state";
import { useRunDetail } from "../../demo/useRunDetail";
import { DecideFirst, usePayImpact } from "../../absence/PayImpact";
import { formatList } from "../../i18n/format";
import { useLocale } from "../../i18n/LocaleProvider";
import { Card } from "../../ui/kit";
import b from "../../ui/button.module.css";
import { FilterList } from "../../ui/templates";
import s from "./gate.module.css";
import { waitingOf } from "../derive";
import { usePay } from "../load";
import { Status } from "../parts";
import fl from "../../hrflags/flags.module.css";
import { RedFlag, useAccountPolicyText } from "../../hrflags/RedFlag";
import { gateChecks, type GateCheck } from "./checks";

const go = (c: GateCheck): string => {
  const [section, ...rest] = c.to;
  return hrefOf(section as Parameters<typeof hrefOf>[0], ...rest);
};

/** R15: what must hold before pay goes out, each pass or stop. */
export function Checks() {
  const { data, state } = useDemo();
  const { lang, t } = useLocale();
  const impact = usePayImpact();
  const d = useRunDetail();
  const x = useExtras();
  const pay = usePay();
  const blocked = approvalBlockedBy(data, state).map((id) =>
    data.employee(id).name.en);
  const checks = gateChecks({
    blocked,
    people: d.people, filePeople: d.file.people,
    limitPct: x.varianceLimitPct, limitText: x.varianceLimitText,
    correctionsWaiting: waitingOf(state, ["correction"]),
    correctionsBooked: pay.corrections.length, nextRun: pay.nextRun,
    contracts: x.contracts, holds: state.salaryHolds.length,
    list: (names) => formatList(names, lang),
    notFull: { people: impact.rows.length,
      decide: impact.decideFirst.length,
      text: impact.rows.length === 0 ? t("absence.checkNotFullNone")
        : t("absence.checkNotFullSome", { n: impact.rows.length,
          m: impact.decideFirst.length }) },
  });
  const policy = useAccountPolicyText();
  const stop = checks.find((c) => !c.pass);
  const stops = checks.filter((c) => !c.pass).length;
  return (
    <>
    <DecideFirst impact={impact} />
    {checks.some((c) => c.flag === true && !c.pass) && (
      <div className={fl.panel} role="alert" data-testid="account-stop">
        <RedFlag big>{t("flags.checkStop", { n: blocked.length })}</RedFlag>
        <p className={fl.note}>{blocked.join(", ")}. {policy}</p>
      </div>)}
    <Card variant="flat" pad="none" className={s.tableCard}>
    <FilterList title={t("swPay.chkTitle")}
      lede={stops === 0 ? t("swPay.chkLedeOk")
        : t("swPay.chkLedeStop", { stops, total: checks.length })}
      rows={checks} rowKey={(c) => c.id} rowHref={go}
      segments={[{ id: "all", label: t("swPay.shAll"), match: () => true },
        { id: "stop", label: t("swPay.chkStop"), match: (c) => !c.pass }]}
      actions={stop !== undefined ? (
        <a className={`${b.btn} ${b.primary}`} href={go(stop)}>
          {t("swPay.chkOpenFirst")}</a>
      ) : (
        <a className={`${b.btn} ${b.primary}`}
          href={hrefOf("pay-run", "approve")}>
          {t("swPay.chkGoSign")}</a>
      )}
      columns={[
        { key: "check", label: t("swPay.chkCheck"), render: (c) =>
          c.labelKey === undefined ? c.label : t(c.labelKey) },
        { key: "result", label: t("swPay.chkResult"), render: (c) => (
          c.flag === true && !c.pass
            ? <RedFlag>{t("swPay.chkStop")}</RedFlag> : (
          <Status tone={c.pass ? "done" : "bad"}>
            {c.pass ? t("swPay.chkPass") : t("swPay.chkStop")}</Status>)) },
        { key: "detail", label: t("swPay.chkFound"), render: (c) =>
          c.detailKey === undefined ? c.detail ?? ""
            : t(c.detailKey, c.detailParams) },
      ]}
      empty={t("swPay.chkEmpty")} />
    </Card>
    </>
  );
}

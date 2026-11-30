import { useDemo } from "../../demo/state";
import { useLocale } from "../../i18n/LocaleProvider";
import type { MessageKey } from "../../i18n/t";
import { demoCompany } from "../../tenant/company";
import { hrefOf } from "../../demo/route";
import { buildControls } from "./controls";
import type { AccessData } from "./data";
import { Status } from "./ui";
import s from "./access.module.css";

const RULE: Record<string, MessageKey> = {
  "pay-run": "controls.rulePayRun", "salary-pay": "controls.ruleSalaryPay",
  "access-pay": "controls.ruleAccessPay",
  "file-approve": "controls.ruleFileApprove" };
const REASON: Record<string, MessageKey> = {
  NEVER_SIGNED_IN: "controls.reasonNever", STALE: "controls.reasonStale",
  NOT_REVIEWED: "controls.reasonNotReviewed" };

/**
 * Read only: conflicts of duties people hold today and accounts due for
 * review, from the controls engine. Shown under "Duties kept apart".
 */
export function ControlsPanel(p: { d: AccessData }) {
  const { state } = useDemo();
  const { t } = useLocale();
  const f = buildControls(p.d, demoCompany(), Object.keys(state.accessKept));
  const rule = (id: string): string => t(RULE[id] ?? "controls.ruleOther");
  const why = (r: string, days: number): string =>
    t(REASON[r] ?? "controls.reasonNotReviewed", { days });
  return (
    <div className={s.group}>
      <p className={s.note}>{t("controls.lede")}</p>
      <section aria-label={t("controls.conflictsTitle")}>
        <h2 className={s.blockTitle}>{t("controls.conflictsTitle")}</h2>
        <ul className={s.panel}>
          {f.conflicts.length === 0 && (
            <li className={s.item}>{t("controls.conflictsNone")}</li>)}
          {f.conflicts.map((x) => (
            <li key={x.key} className={s.item}>
              <span className={s.itemMain}>{x.name}
                <small>{rule(x.ruleId)}</small></span>
              <Status tone={x.action === "BLOCK" ? "danger" : "warn"}>
                {t(x.action === "BLOCK" ? "controls.block"
                  : "controls.warn")}</Status>
            </li>))}
        </ul>
      </section>
      <section aria-label={t("controls.dueTitle")}>
        <h2 className={s.blockTitle}>{t("controls.dueTitle")}</h2>
        <ul className={s.panel}>
          {f.due.length === 0 && (
            <li className={s.item}>{t("controls.dueNone")}</li>)}
          {f.due.map((x) => (
            <li key={x.userId}>
              <a className={s.item}
                href={hrefOf("setup", "access", "users", x.userId)}>
                <span className={s.itemMain}>{x.name}
                  <small>{why(x.reason, x.days)}</small></span>
                <Status tone={x.reason === "NOT_REVIEWED" ? "none"
                  : "warn"}>{t("controls.open")}</Status>
              </a>
            </li>))}
        </ul>
      </section>
    </div>
  );
}

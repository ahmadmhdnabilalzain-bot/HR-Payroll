import { Suspense } from "react";
import type { LeaverChecklistView } from "../../demo/data/moves-types";
import { Explainable } from "../../components/explain";
import { SETTLEMENT_NOTE, settlementLabel, settlementTotal }
  from "../../demo/figures";
import { useDemo } from "../../demo/state";
import { useLocale } from "../../i18n/LocaleProvider";
import { useRunDetail } from "../../demo/useRunDetail";
import { Money } from "../../ui/Money";
import s from "./moves.module.css";

/**
 * The leaver's final settlement: the total from the run's settlement
 * (paid outside the pay run and the salary file), the gratuity inside
 * it opens its working, and what is not worked out is said plainly.
 */
export function Settlement(p: { leaver: LeaverChecklistView }) {
  const l = p.leaver;
  const { state } = useDemo();
  const { t } = useLocale();
  return (
    <div className={s.settle}>
      <div className={s.settleTotal}>
        <span>{settlementLabel(state, l.employeeId)}</span>
        <Money value={settlementTotal(l.settlement.total.value, state,
          l.employeeId)} size="hero" />
        <span className={s.quiet}>
          {state.otherDues[l.employeeId] === undefined
            ? SETTLEMENT_NOTE : t("swHiring.stOther")}
        </span>
        <span className={s.quiet}>{l.settlement.statusText}</span>
      </div>
      <Suspense fallback={<p className={s.quiet}>{t("swHiring.stLoading")}</p>}>
        <Working leaver={l} />
      </Suspense>
    </div>
  );
}

function Working(p: { leaver: LeaverChecklistView }) {
  const detail = useRunDetail();
  const { t } = useLocale();
  const e = detail.explain[`gratuity:${p.leaver.employeeId}`];
  if (e === undefined) return null;
  const gratuity = e.result.value;
  return (
    <div className={s.stack}>
      <ul className={s.group} aria-label={t("swHiring.stParts")}>
        <li>
          <div className={s.item}>
            <div className={s.itemMain}>
              <span className={s.itemTitle}>{t("swHiring.stGratuity")}</span>
              <span className={s.itemMeta}>
                {t("swHiring.stSelect")}
              </span>
            </div>
            <Explainable explanation={e}>
              {gratuity.kind === "money" ? <Money value={gratuity.fils} />
                : null}
            </Explainable>
          </div>
        </li>
      </ul>
      {e.notComputed.length > 0 && (
        <div className={s.notice}>
          <strong>{t("swHiring.stNotWorked")}</strong>
          <ul className={s.lines}>
            {e.notComputed.map((x) => <li key={x}>{x}</li>)}
          </ul>
        </div>
      )}
    </div>
  );
}

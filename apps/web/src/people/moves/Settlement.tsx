import { Suspense } from "react";
import type { LeaverChecklistView } from "../../demo/data/moves-types";
import { Explainable } from "../../components/explain";
import { SETTLEMENT_NOTE, settlementLabel, settlementTotal }
  from "../../demo/figures";
import { useDemo } from "../../demo/state";
import { useLocale } from "../../i18n/LocaleProvider";
import { useRunDetail } from "../../demo/useRunDetail";
import { Money } from "../../ui/Money";
import { Card, StatTile } from "../../ui/kit";
import { Banknote } from "../../ui/kit/icons";
import s from "./moves.module.css";

/**
 * The leaver's final settlement: the total from the run's settlement
 * (paid outside the pay run and the salary file) as a headline tile,
 * the gratuity inside it opens its working, and what is not worked out
 * is said plainly.
 */
export function Settlement(p: { leaver: LeaverChecklistView }) {
  const l = p.leaver;
  const { state } = useDemo();
  const { t } = useLocale();
  const note = state.otherDues[l.employeeId] === undefined
    ? SETTLEMENT_NOTE : t("swHiring.stOther");
  return (
    <div className={s.settle}>
      <StatTile flat icon={Banknote}
        label={settlementLabel(state, l.employeeId)}
        value={<Money value={settlementTotal(l.settlement.total.value, state,
          l.employeeId)} size="hero" />}
        sub={<>{note}<br />{l.settlement.statusText}</>} />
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
      <Card pad="none" container>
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
      </Card>
      {e.notComputed.length > 0 && (
        <Card variant="tinted" tone="attention" pad="md" informational>
          <strong>{t("swHiring.stNotWorked")}</strong>
          <ul className={s.lines}>
            {e.notComputed.map((x) => <li key={x}>{x}</li>)}
          </ul>
        </Card>
      )}
    </div>
  );
}

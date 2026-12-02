import { useDemo } from "../demo/state";
import { useLocale } from "../i18n/LocaleProvider";
import { DownloadDoc } from "../ui/DownloadDoc";
import { Card } from "../ui/kit";
import { Money } from "../ui/Money";
import { VarList, VarRow } from "../pay/variable/rows";
import s from "../asks/asks.module.css";
import { statementDoc } from "./docs";
import { useMonth } from "./Month";
import { AGENT_NOT_MODELLED, statementOf, windowDays } from "./source";

/**
 * The item page's block for one payee's statement: the lines, the
 * policies that gave commission back, what is recorded as owed and the
 * month's steps. The steps are the batch's, taken for every statement
 * at once. PDF, CSV and Excel come from the same document.
 */
export function StatementFix(p: { f: { id: string } }) {
  const { state } = useDemo();
  const { t } = useLocale();
  const { month, actions } = useMonth();
  const days = windowDays(state);
  const st = statementOf(days, p.f.id);
  if (st === null) return null;
  return (
    <Card as="section" container pad="md"
      ariaLabel={t("swMisc.comStatement")}>
      <div className={s.stack ?? ""}>
        <VarList label={t("swMisc.comStatement")}>
          {st.lines.map((l) => (
            <VarRow key={l.line} title={l.label}
              note={t("swMisc.comRateNote",
                { rate: Number(l.rateBps) / 100 })}
              end={<Money value={l.commission} size="sm" />} />
          ))}
          <VarRow title={t("swMisc.comColCommission")}
            note={t("swMisc.comBeforeGivenBack")}
            end={<Money value={st.commission} size="sm" />} />
          <VarRow title={t("swMisc.comGivenBackOn")}
            note={st.clawbacks.length === 0
              ? t("swMisc.comNoneCancelledShort")
              : t("swMisc.comNettedNote", { count: st.clawbacks.length })}
            end={st.clawback === 0n ? t("swMisc.comNone")
              : <Money value={st.clawback} size="sm" />} />
          <VarRow title={t("swMisc.comBalanceIn")}
            note={t("swMisc.comFromEarlier")}
            end={st.carriedIn === 0n ? t("swMisc.comNone")
              : <Money value={st.carriedIn} size="sm" />} />
          <VarRow title={t("swMisc.comColOwed")}
            note={st.carriedOut > 0n ? t("swMisc.comCarriedNext")
              : AGENT_NOT_MODELLED}
            end={<Money value={st.payable} size="sm" />} />
        </VarList>
        {!state.readOnly && (
          <div className={s.actions}>
            {actions}
            <DownloadDoc menu={false}
              doc={() => statementDoc(st, month, days)} />
          </div>
        )}
      </div>
    </Card>
  );
}

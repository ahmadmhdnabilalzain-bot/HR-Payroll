import { useDemo } from "../demo/state";
import { DownloadDoc } from "../ui/DownloadDoc";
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
  const { month, actions } = useMonth();
  const days = windowDays(state);
  const st = statementOf(days, p.f.id);
  if (st === null) return null;
  return (
    <div className={s.stack ?? ""}>
      <VarList label="Statement">
        {st.lines.map((l) => (
          <VarRow key={l.line} title={l.label}
            note={`${Number(l.rateBps) / 100}% of the premium collected`}
            end={<Money value={l.commission} size="sm" />} />
        ))}
        <VarRow title="Commission"
          note="Before any commission given back"
          end={<Money value={st.commission} size="sm" />} />
        <VarRow title="Given back on cancelled policies"
          note={st.clawbacks.length === 0 ? "No policy was cancelled"
            : `${st.clawbacks.length} cancelled; netted against commission`}
          end={st.clawback === 0n ? "None"
            : <Money value={st.clawback} size="sm" />} />
        <VarRow title="Balance carried in"
          note="From the earlier statements"
          end={st.carriedIn === 0n ? "None"
            : <Money value={st.carriedIn} size="sm" />} />
        <VarRow title="Recorded as owed"
          note={st.carriedOut > 0n ? "The balance is carried to the " +
            "next statement" : AGENT_NOT_MODELLED}
          end={<Money value={st.payable} size="sm" />} />
      </VarList>
      {!state.readOnly && (
        <div className={s.actions}>
          {actions}
          <DownloadDoc menu={false} doc={() => statementDoc(st, month, days)} />
        </div>
      )}
    </div>
  );
}

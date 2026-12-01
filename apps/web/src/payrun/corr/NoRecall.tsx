import { Card } from "../../ui/kit";
import f from "../flow/flow.module.css";
import { useCorr } from "./useCorr";
import s from "../PayRun.module.css";

/**
 * "No recall once a file exists, a correction instead" (LEDGER 24az):
 * the same words on the list, the form and the correction itself.
 */
export function NoRecall() {
  const { say } = useCorr();
  return (
    <Card variant="tinted" tone="info" pad="sm" className={f.card}>
      <div className={s.why} data-tone="info" role="note"
        data-testid="no-recall">
        <span className={s.whyText}>
          <strong>{say("norecall.title")}</strong>
          <span>{say("norecall.body")}</span>
        </span>
      </div>
    </Card>
  );
}

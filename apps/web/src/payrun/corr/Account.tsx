import { hrefOf } from "../../demo/route";
import { Card, SectionHeader } from "../../ui/kit";
import f from "../flow/flow.module.css";
import { useCorr } from "./useCorr";
import s from "../PayRun.module.css";

/**
 * The older account correction (LEDGER 24ac), entered from the same
 * page: before a file exists a wrong account number is put right on
 * the Fix step; once one exists the refusal says so, in the words of
 * the API's CORRECTION_FILE_ISSUED.
 */
export function Account() {
  const { say, fileOut, refusal } = useCorr();
  return (
    <div data-testid="account-correction">
    <Card variant="flat" as="section" labelledBy="acct-title"
      className={f.card}>
      <SectionHeader id="acct-title" title={say("acct.title")} />
      {fileOut ? (
        <p className={s.why} role="status">
          {refusal("CORRECTION_FILE_ISSUED")}</p>
      ) : (
        <>
          <p className={s.blockSub}>{say("acct.before")}</p>
          <a className={s.inlineLink} href={hrefOf("pay-run", "fix")}>
            {say("acct.open")}</a>
        </>
      )}
    </Card>
    </div>
  );
}

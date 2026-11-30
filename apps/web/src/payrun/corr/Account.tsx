import { hrefOf } from "../../demo/route";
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
    <section className={s.block} aria-labelledby="acct-title"
      data-testid="account-correction">
      <h2 id="acct-title" className={s.blockTitle}>{say("acct.title")}</h2>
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
    </section>
  );
}

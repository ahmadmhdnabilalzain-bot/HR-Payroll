import { hrefOf } from "../../demo/route";
import { useDemo } from "../../demo/state";
import { useFlowWords } from "./words";
import s from "../PayRun.module.css";

/** True once the pay file is issued: from then on an account number or
 * a salary hold no longer edits the run (LEDGER 24az, 24ba). */
export function useFileIssued(): boolean {
  return useDemo().state.runFlow.file !== null;
}

/**
 * Said in place of the control that would change the issued run: the
 * change is a rectification, an Other payment linked to the run, never
 * an edit of the run.
 */
export function IssuedNote() {
  const say = useFlowWords();
  return (
    <p className={s.muted} role="note" data-issued-note="">
      {say("locked.issued")}{" "}
      <a className={s.inlineLink} href={hrefOf("otherpay", "new")}>
        {say("locked.go")}</a>
    </p>
  );
}

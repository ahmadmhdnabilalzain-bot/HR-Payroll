import { useRunApproval } from "../demo/actions";
import { hrefOf } from "../demo/route";
import { useDemo } from "../demo/state";
import { payStage } from "./payStage";
import { useLocale } from "../i18n/LocaleProvider";
import type { MessageKey } from "../i18n/t";
import { Spine, type SpineState, type SpineStep } from "../ui/Spine";

/**
 * Where each of the five steps stands: while the run is held (a
 * payment account to fix) or sent back, Review is current; once it
 * waits for the sign-off, Sign off is; once signed, File.
 */
const HELD: SpineState[] = ["done", "now", "next", "later", "later"];
const SIGN: SpineState[] = ["done", "done", "now", "next", "later"];
const FILE: SpineState[] = ["done", "done", "done", "now", "next"];
const ISSUED: SpineState[] = ["done", "done", "done", "done", "now"];
const PAID: SpineState[] = ["done", "done", "done", "done", "done"];

const WORD: Record<SpineState, MessageKey> = {
  done: "home.spineDone", now: "home.spineHere", next: "home.spineNext",
  later: "home.spineLater",
};

/**
 * The five steps of the pay run in the product's own words: Check,
 * Review, Sign off, File, Paid. The states come from the run's one
 * phase (useRunApproval), the same as the pay run page. While a held
 * payment stops the run, the word under Review says how many.
 */
export function usePaySpine(): SpineStep[] {
  const { t } = useLocale();
  const run = useRunApproval();
  const { state } = useDemo();
  const stage = payStage(state);
  const at = run.phase === "file"
    ? (stage === "paid" ? PAID : stage === "issued" ? ISSUED : FILE)
    : run.phase === "approve" ? SIGN : HELD;
  const held = run.blockedBy.length;
  const ids = ["check", "review", "approve", "file", "paid"] as const;
  const label: Record<typeof ids[number], MessageKey> = {
    check: "home.spineCheck", review: "payrun.review",
    approve: "payrun.approve", file: "home.spineFile",
    paid: "home.spinePaid",
  };
  const href: Record<typeof ids[number], string> = {
    check: hrefOf("pay-run", "check"),
    review: hrefOf("pay-run", "review"),
    approve: hrefOf("pay-run", "approve"),
    file: hrefOf("pay-run", "pay"), paid: hrefOf("pay-run", "pay"),
  };
  return ids.map((id, i) => {
    const state = at[i] ?? "later";
    const word = id === "review" && state === "now" && held > 0
      ? t("home.spineFix", { count: held }) : t(WORD[state]);
    return { id, label: t(label[id]), word, state, href: href[id] };
  });
}

export function PaySpine() {
  const { t } = useLocale();
  return <Spine steps={usePaySpine()} label={t("home.progress")} />;
}

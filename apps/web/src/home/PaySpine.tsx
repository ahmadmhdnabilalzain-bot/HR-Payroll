import { useRunApproval } from "../demo/actions";
import { hrefOf } from "../demo/route";
import { useLocale } from "../i18n/LocaleProvider";
import type { MessageKey } from "../i18n/t";
import { Spine, type SpineState, type SpineStep } from "../ui/Spine";

type Phase = "bank-details" | "approve" | "declined" | "file";

/** Where each of the five steps stands, for each phase of the run. */
const AT: Record<Phase, SpineState[]> = {
  "bank-details": ["done", "now", "next", "later", "later"],
  approve: ["done", "done", "now", "next", "later"],
  declined: ["done", "now", "next", "later", "later"],
  file: ["done", "done", "done", "now", "next"],
};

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
  const at = AT[run.phase];
  const held = run.blockedBy.length;
  const ids = ["check", "review", "approve", "file", "paid"] as const;
  const label: Record<typeof ids[number], MessageKey> = {
    check: "home.spineCheck", review: "payrun.review",
    approve: "payrun.approve", file: "home.spineFile",
    paid: "home.spinePaid",
  };
  const href: Record<typeof ids[number], string> = {
    check: hrefOf("pay-run", "check"),
    review: hrefOf("pay-run", held > 0 ? "fix" : "review"),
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

import { useRunApproval } from "../demo/actions";
import { runApprovalId } from "../demo/derive";
import { hrefOf } from "../demo/route";
import { useDemo } from "../demo/state";
import { useRunDetail } from "../demo/useRunDetail";
import { formatDayMonth, formatMonthName } from "../i18n/format";
import { useLocale } from "../i18n/LocaleProvider";
import type { MessageKey } from "../i18n/t";
import { usePaySpine } from "../home/PaySpine";
import { Spine } from "../ui/Spine";
import { PageHeader } from "../ui/templates/PageHeader";
import type { StepId } from "./model";
import type { Go } from "./PayRun";
import { Primary } from "./RunBar";
import s from "./RunHead.module.css";

const TITLE: Record<StepId, MessageKey> = {
  review: "payrun.titleReview", fix: "payrun.titleFix",
  approve: "payrun.titleApprove", pay: "payrun.titlePay",
};

/**
 * The pay run's one header (design D): where am I (Pay / Pay run /
 * October), the step's title with its state in a word, the five-step
 * spine under it, and, on the steps that have one, the step's primary
 * action at the end. Sign off keeps its primary in its own panel.
 */
export function RunHead(p: { step: StepId; go: Go }) {
  const { lang, t } = useLocale();
  const { data, state } = useDemo();
  const a = useRunApproval();
  const d = useRunDetail();
  const steps = usePaySpine();
  const h = data.headline();
  const cal = data.payCalendar();
  const month = formatMonthName(h.runMonth, lang);
  const signed = runApprovalId(data) !== null &&
    state.decided[runApprovalId(data) ?? ""] === "approve";
  const word = a.blockedBy.length > 0
    ? t("payrun.stateToFix", { count: a.blockedBy.length })
    : p.step === "approve"
      ? (signed ? t("payrun.titleSigned")
        : a.isChecker ? t("payrun.waitYou")
          : t("payrun.waitName", { name: data.employee(
            data.runPeople().checkerId).name[lang] }))
      : t("payrun.sub", { date: formatDayMonth(cal.payday, lang) });
  void d;
  return (
    <div className={s.head}>
      <PageHeader crumbs={[{ label: t("payrun.crumbPay"),
        href: hrefOf("pay") }, { label: t("payrun.crumbRun"),
        href: hrefOf("pay-run", "review") }]}
      title={t(TITLE[p.step], { month })}
      state={{ word, tone: a.blockedBy.length > 0 ? "warning" : "neutral" }}
      actions={<Primary step={p.step} go={p.go} />} />
      <Spine steps={steps.map((x) => ({ ...x,
        href: x.id === "review" && p.step === "fix"
          ? hrefOf("pay-run", "fix") : x.href }))}
      label={t("payrun.steps")} />
    </div>
  );
}

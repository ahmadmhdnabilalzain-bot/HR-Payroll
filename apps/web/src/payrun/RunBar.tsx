import { Suspense, useEffect, useRef, useState } from "react";
import { useRunApproval } from "../demo/actions";
import { isBlocking, openIssues, runApprovalId, runPhase }
  from "../demo/derive";
import { hrefOf } from "../demo/route";
import { useDemo } from "../demo/state";
import { beforeApproval } from "../reports/dash/model";
import { useRunDetail } from "../demo/useRunDetail";
import { formatDayMonth, formatMonth } from "../i18n/format";
import { useLocale } from "../i18n/LocaleProvider";
import { downloadText } from "../lib/download";
import { reducedMotion } from "../demo/motion";
import { Icon } from "../ui/Icon";
import { amountsHidden } from "../ui/mask";
import { dur } from "../ui/templates/listEnter";
import b from "../ui/button.module.css";
import {
  STEP_LABEL,
  STEPS,
  stepStates,
  type StepId,
  type StepState,
} from "./model";
import type { Go } from "./PayRun";
import s from "./RunBar.module.css";
import { SignAnyway } from "./SignAnyway";
import { useSecondStep } from "../second-step/useSecondStep";
import { useDecide } from "./useDecide";

const STATE_WORD: Record<StepState, "payrun.stateDone" | "payrun.stateNow" |
  "payrun.stateNext" | "payrun.stateWaiting" | null> = {
  done: "payrun.stateDone", now: "payrun.stateNow", next: "payrun.stateNext",
  waiting: "payrun.stateWaiting", tofix: null,
};

/** A label with a shorter twin for the phone row. */
function Label(p: { full: string; short: string }) {
  return (
    <>
      <span className={s.full}>{p.full}</span>
      <span className={s.short} aria-hidden="true">{p.short}</span>
    </>
  );
}

const btn = `${b.btn} ${b.primary} ${s.act}`;

/** The step's one primary action (Sign off has its own panel). */
export function Primary(p: { step: StepId; go: Go }) {
  const { t } = useLocale();
  if (p.step === "approve") return null;
  if (p.step === "pay") {
    return (
      <Suspense fallback={<button type="button" className={btn} disabled>
        <Label full={t("payrun.download")} short={t("payrun.actDownload")} />
      </button>}>
        <DownloadAction />
      </Suspense>
    );
  }
  const next = STEPS[STEPS.indexOf(p.step) + 1] ?? "approve";
  if (p.step === "fix") return <FixAction go={p.go} next={next} />;
  return <Continue go={p.go} next={next} />;
}

/**
 * Fix: while anything stops pay, Sign off cannot be opened, so the
 * header says so (a disabled button with the reason) instead of a live
 * black "Continue". The count is the shared beforeApproval().
 */
function FixAction(p: { go: Go; next: StepId }) {
  const { t } = useLocale();
  const { data, state } = useDemo();
  const { stops } = beforeApproval(data, state);
  if (runPhase(data, state) === "file") {
    return <Continue go={p.go} next="pay" />;
  }
  if (stops === 0) return <Continue go={p.go} next={p.next} />;
  const full = t("payrun.fixFirst", { count: stops });
  return (
    <button type="button" className={`${b.btn} ${b.secondary} ${s.act}`}
      disabled aria-label={full}>
      <Label full={full}
        short={t("payrun.actFixFirst", { count: stops })} />
    </button>
  );
}

function Continue(p: { go: Go; next: StepId }) {
  const { t } = useLocale();
  const next = p.next;
  const full = t("payrun.continueTo", { step: t(STEP_LABEL[next]) });
  return (
    <a href={hrefOf("pay-run", next)} className={btn} aria-label={full}
      onClick={(e) => {
        e.preventDefault();
        p.go(next);
      }}>
      <Label full={full} short={t("payrun.actContinue")} />
      <Icon name="arrowEnd" size={18} />
    </a>
  );
}

/**
 * Approve: only through the shared useRunApproval (as on Home). The
 * reason it is not open yet is said on the page, under the decision.
 */
export function ApproveAction(p: { go: Go; acked?: boolean }) {
  const { data, state } = useDemo();
  const { decide } = useDecide();
  const second = useSecondStep("pay-run-sign-off");
  const [ask, setAsk] = useState(false);
  // Checks not marked reviewed: the same list the card counts.
  const checks = openIssues(data, state).filter((i) => !isBlocking(i));
  // The sheet slides out first; what it chose happens once it has
  // gone, so the stamp never lands under the scrim. The sheet stays
  // mounted above the header's states, so the decision cannot cut its
  // exit short.
  const after = (then: () => void): void => {
    setAsk(false);
    setTimeout(then, reducedMotion() ? 0 : dur("--dur-base"));
  };
  return (
    <>
      <ApproveState go={p.go} acked={p.acked ?? true} ask={() => {
        if (checks.length > 0) setAsk(true);
        else second.gate(() => decide("approve"));
      }} anyChecks={checks.length > 0} />
      <SignAnyway open={ask} checks={checks} onClose={() => setAsk(false)}
        onSign={() => after(() => second.gate(() => decide("approve")))}
        onReview={() => after(() => p.go("fix"))} />
      {second.dialog}
    </>
  );
}

/** The header's action at sign-off: Sign off, who signs, or Continue. */
function ApproveState(p: { go: Go; ask(): void; anyChecks: boolean;
  acked: boolean }) {
  const { lang, t } = useLocale();
  const { data, state } = useDemo();
  const a = useRunApproval();
  const id = runApprovalId(data);
  const verdict = id === null ? undefined : state.decided[id];
  if (verdict === "approve") {
    const full = t("payrun.continueTo", { step: t("payrun.pay") });
    return (
      <a href={hrefOf("pay-run", "pay")} className={btn} aria-label={full}
        onClick={(e) => {
          e.preventDefault();
          p.go("pay");
        }}>
        <Label full={full} short={t("payrun.actContinue")} />
        <Icon name="arrowEnd" size={18} />
      </a>
    );
  }
  if (verdict === "decline") return null;
  if (!a.isChecker) {
    const who = data.employee(data.runPeople().checkerId).name[lang];
    return (
      <p className={s.waiting}>
        {t("payrun.waitingFor", { name: who })}
      </p>
    );
  }
  const full = t("payrun.approveBtn");
  return (
    <button type="button" className={btn}
      disabled={!a.canDecide || !p.acked} aria-label={full}
      aria-describedby={a.canDecide ? undefined : "approve-why"}
      aria-haspopup={p.anyChecks ? "dialog" : undefined}
      onClick={p.ask}>
      <Label full={full} short={t("payrun.actApprove")} />
    </button>
  );
}

/** Fired on window when the salary file is downloaded (Pay listens). */
export const FILE_DOWNLOADED = "mubinflow:file-downloaded";

/**
 * Pay: the salary file, open only once the run is approved. The file
 * is every person's pay and account in plain text, so while
 * amounts are hidden (or for the IT role) it does not download at all:
 * "Hide amounts masks everywhere, PDFs and exports included" (owner
 * rule), and a masked copy would not be the file. The
 * button says why and waits until amounts are shown, as the
 * reconciliation CSV does.
 */
export function DownloadAction() {
  const { t } = useLocale();
  const a = useRunApproval();
  const { state } = useDemo();
  const f = useRunDetail().file;
  const full = t("payrun.download");
  const hidden = amountsHidden(state);
  // The reason is a visible line on the Pay step (id "file-why").
  return (
    <button type="button" className={btn} disabled={a.phase !== "file" ||
      hidden} aria-label={full}
    aria-describedby={hidden ? "file-why" : undefined}
    onClick={() => {
      if (hidden) return;
      downloadText(f.fileName, f.text, "text/plain");
      dispatchEvent(new Event(FILE_DOWNLOADED));
    }}>
      <Label full={full} short={t("payrun.actDownload")} />
    </button>
  );
}

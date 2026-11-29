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
import { useDecide } from "./useDecide";

const STATE_WORD: Record<StepState, "payrun.stateDone" | "payrun.stateNow" |
  "payrun.stateNext" | "payrun.stateWaiting" | null> = {
  done: "payrun.stateDone", now: "payrun.stateNow", next: "payrun.stateNext",
  waiting: "payrun.stateWaiting", tofix: null,
};

/**
 * Keeps the row under the shell's sticky top bar, whatever its height
 * (the bar is the shell's; this only reads it).
 */
function useBarOffset(ref: React.RefObject<HTMLElement | null>): void {
  useEffect(() => {
    const el = ref.current;
    const bar = [...document.querySelectorAll<HTMLElement>("header")]
      .find((h) => getComputedStyle(h).position === "sticky");
    if (el === null || bar === undefined) return undefined;
    // On the parent, so the step's own pinned card can sit under it.
    const host = el.parentElement ?? el;
    const set = (): void => {
      host.style.setProperty("--run-top", `${bar.offsetHeight}px`);
    };
    set();
    const ro = new ResizeObserver(set);
    ro.observe(bar);
    return () => {
      ro.disconnect();
      host.style.removeProperty("--run-top");
    };
  }, [ref]);
}

/** True once the page has scrolled the row into its stuck place. */
function useStuck(sentinel: React.RefObject<HTMLElement | null>): boolean {
  const [stuck, setStuck] = useState(false);
  useEffect(() => {
    const el = sentinel.current;
    if (el === null || typeof IntersectionObserver !== "function") {
      return undefined;
    }
    const io = new IntersectionObserver(([e]) => {
      setStuck(e !== undefined && !e.isIntersecting);
    }, { rootMargin: "-160px 0px 0px 0px" });
    io.observe(el);
    return () => io.disconnect();
  }, [sentinel]);
  return stuck;
}

/**
 * The pay run's one header: a 64 px row that stays under the top bar
 * while the step scrolls. The title and payday on the left; four dots
 * with the current step named (a 24 x 8 pill for the step on screen);
 * on the right, the step's one primary action. On a phone the same
 * row, with the four steps as a thin bar along its bottom edge.
 */
export function RunBar(p: { step: StepId; go: Go }) {
  const { lang, t } = useLocale();
  const { data } = useDemo();
  const a = useRunApproval();
  const row = useRef<HTMLDivElement>(null);
  const sentinel = useRef<HTMLDivElement>(null);
  useBarOffset(row);
  const stuck = useStuck(sentinel);
  const h = data.headline();
  const cal = data.payCalendar();
  const states = stepStates(p.step, a);
  const at = STEPS.indexOf(p.step);
  const word = (id: StepId): string => {
    const w = STATE_WORD[states[id]];
    return w === null ? t("payrun.stateToFix", { count: a.blockedBy.length })
      : t(w);
  };
  return (
    <>
      <div ref={sentinel} className={s.sentinel} aria-hidden="true" />
      <div ref={row} className={s.bar} data-stuck={stuck}>
        <div className={s.inner}>
          <div className={s.titleBox}>
            <h1 className={s.title}>
              {t("payrun.title", { month: formatMonth(h.runMonth, lang) })}
            </h1>
            <p className={s.payday}>
              {t("payrun.sub", { date: formatDayMonth(cal.payday, lang) })}
            </p>
          </div>
          <nav className={s.steps} aria-label={t("payrun.steps")}>
            <ol className={s.dots}>
              {STEPS.map((id, i) => (
                <li key={id} className={s.dotItem}>
                  <a href={hrefOf("pay-run", id)} className={s.dotLink}
                    data-state={states[id]} data-current={id === p.step}
                    aria-current={id === p.step ? "step" : undefined}
                    onClick={(e) => {
                      // The step on screen: its own address, from the
                      // top (#/pay-run shows Review). Another: travel.
                      e.preventDefault();
                      if (id !== p.step) p.go(id);
                      else if (location.hash !== hrefOf("pay-run", id)) {
                        p.go(id);
                      } else scrollTo({ top: 0, behavior: "smooth" });
                    }}>
                    <span className={s.dot} aria-hidden="true" />
                    <span className={s.dotName} aria-hidden="true">
                      {t(STEP_LABEL[id])}
                    </span>
                    <span className="visually-hidden">
                      {t("payrun.stepOf", { n: i + 1 })}:{" "}
                      {t(STEP_LABEL[id])}, {word(id)}
                    </span>
                  </a>
                </li>
              ))}
            </ol>
            <p className={s.named} aria-hidden="true">
              <span className={s.namedStep}>{t(STEP_LABEL[p.step])}</span>
              <span className={s.namedState} data-state={states[p.step]}>
                {word(p.step)}
              </span>
            </p>
            <span className={s.thin} aria-hidden="true"
              style={{ "--at": at } as object}>
              {STEPS.map((id) => (
                <span key={id} data-state={states[id]}
                  data-current={id === p.step} />
              ))}
            </span>
          </nav>
          <div className={s.action}>
            <Primary step={p.step} go={p.go} />
          </div>
        </div>
      </div>
    </>
  );
}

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

/** The step's one primary action. */
function Primary(p: { step: StepId; go: Go }) {
  const { t } = useLocale();
  if (p.step === "approve") return <ApproveAction go={p.go} />;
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
function ApproveAction(p: { go: Go }) {
  const { data, state } = useDemo();
  const { decide } = useDecide();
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
      <ApproveState go={p.go} ask={() => {
        if (checks.length > 0) setAsk(true);
        else decide("approve");
      }} anyChecks={checks.length > 0} />
      <SignAnyway open={ask} checks={checks} onClose={() => setAsk(false)}
        onSign={() => after(() => decide("approve"))}
        onReview={() => after(() => p.go("fix"))} />
    </>
  );
}

/** The header's action at sign-off: Sign off, who signs, or Continue. */
function ApproveState(p: { go: Go; ask(): void; anyChecks: boolean }) {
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
    <button type="button" className={btn} disabled={!a.canDecide}
      aria-label={full}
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
  const why = t("tpl.hiddenCsv");
  return (
    <button type="button" className={btn} disabled={a.phase !== "file" ||
      hidden} aria-label={hidden ? `${full}: ${why}` : full}
    title={hidden ? why : undefined} data-hidden-block={hidden || undefined}
    onClick={() => {
      if (hidden) return;
      downloadText(f.fileName, f.text, "text/plain");
      dispatchEvent(new Event(FILE_DOWNLOADED));
    }}>
      <Label full={full} short={t("payrun.actDownload")} />
    </button>
  );
}

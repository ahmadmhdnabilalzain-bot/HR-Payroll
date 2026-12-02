import { useEffect, useRef, useState } from "react";
import { useRunApproval } from "../demo/actions";
import type { Approval, ApprovalKind } from "../demo/data/types";
import {
  approvalHref,
  approvalsShown,
  decideAction,
  mayDecide,
  undoAction,
} from "../demo/approvals";
import { reducedMotion, useFlip } from "../demo/motion";
import { hrefOf, useRoute } from "../demo/route";
import { useDemo } from "../demo/state";
import { formatDayMonth, formatList } from "../i18n/format";
import { itemHref } from "../item/href";
import type { MessageKey } from "../i18n/t";
import { useLocale } from "../i18n/LocaleProvider";
import b from "../ui/button.module.css";
import { Money } from "../ui/Money";
import { useRowLink } from "../ui/RowLink";
import { useToast } from "../ui/Toast";
import s from "./Side.module.css";
import { waitingRows } from "./waiting";
import { Avatar } from "../ui/Avatar";
import { GradeChip, ReportsToLine } from "../ui/GradeChip";
import { SignOffSheet } from "../ux/flow/SignOffSheet";
import { DeclineLeave } from "../timeoff/DeclineLeave";
import { DeclineControl } from "../ui/decline/DeclineControl";

export const KIND: Record<ApprovalKind, MessageKey> = {
  leave: "home.kindLeave", expense: "home.kindExpense",
  "pay-run": "home.kindPayRun", overtime: "home.kindOvertime",
  access: "home.kindAccess",
};

/**
 * Everything waiting for a decision, the viewer's own first. Only the
 * checker can decide; everyone else sees who it waits for. The pay run
 * uses the shared run approval, so Home and the Pay run page agree.
 */
export function Approvals() {
  const { t } = useLocale();
  const { data, state } = useDemo();
  const list = approvalsShown(data, state);
  const box = useRef<HTMLUListElement>(null);
  useFlip(box, [list.map((a) => a.id).join(), state.role]);
  // `#/home/decisions` (a dashboard's "Waiting for a decision"): Home,
  // with Decisions brought to view, marked and focused.
  const route = useRoute();
  const asked = route.section === "home" && route.rest[0] === "decisions";
  useEffect(() => {
    if (!asked) return;
    const id = requestAnimationFrame(() => showDecisions());
    return () => cancelAnimationFrame(id);
  }, [asked]);
  return (
    <section className={`${s.panel} ${s.decisions}`}
      aria-labelledby="approvals-title">
      <header className={s.head}>
        <h2 id="approvals-title" className={s.title}>
          {t("home.approvalsTitle")}
        </h2>
      </header>
      {list.length === 0 ? (
        <p className={s.empty}>{t("home.approvalsEmpty")}</p>
      ) : (
        <ul className={s.list} ref={box}>
          {list.map((a) => <ApprovalRow key={a.id} a={a} />)}
        </ul>
      )}
    </section>
  );
}

export { approvalHref };

/** Where Home's Decisions is, for a link from another page. */
export const DECISIONS_HREF = hrefOf("home", "decisions");

let unflash: ReturnType<typeof setTimeout> | undefined;

/** Focus an element, trying again on the next frames while the page
 * is still settling (a route change can leave it unfocusable for a
 * moment, and a focus that never lands leaves the keys behind). */
function focusSoon(el: HTMLElement, tries: number): void {
  el.focus({ preventScroll: true });
  if (document.activeElement === el || tries <= 0) return;
  requestAnimationFrame(() => focusSoon(el, tries - 1));
}

/**
 * Bring Decisions into view, outline it for a second (no movement, so
 * the same with reduced motion) and give its title the focus, so the
 * keys carry on from there.
 */
export function showDecisions(): void {
  const to = document.getElementById("approvals-title");
  if (to === null) return;
  const panel = to.closest("section");
  // A collapsed group cannot take focus or be scrolled to: open it.
  const group = to.closest("details");
  if (group !== null) group.open = true;
  const smooth = !reducedMotion();
  (panel ?? to).scrollIntoView({ block: "start",
    behavior: smooth ? "smooth" : "auto" });
  to.tabIndex = -1;
  focusSoon(to, 30);
  if (panel === null) return;
  // The mark stays a second after the page comes to rest.
  const later = (): void => {
    clearTimeout(unflash);
    unflash = setTimeout(() => panel.removeAttribute("data-flash"), 1000);
  };
  panel.setAttribute("data-flash", "");
  later();
  if (smooth) addEventListener("scrollend", later, { once: true });
}

function ApprovalRow(p: { a: Approval }) {
  const { lang, t } = useLocale();
  const { data, state, dispatch } = useDemo();
  const run = useRunApproval();
  const toast = useToast();
  const a = p.a;
  const isRun = a.kind === "pay-run";
  const mine = mayDecide(data, state.role, a);
  const who = data.employee(a.employeeId ?? a.makerId).name[lang];
  const ce = data.employee(a.checkerId);
  const checker = `${ce.name[lang]}, ${ce.role[lang]}`;
  const blocked = isRun && !run.canDecide;
  const [confirming, setConfirming] = useState(false);
  const what = `${t(KIND[a.kind])} · ${who}`;
  const notify = (): void => {
    toast.show(t("home.decided", { title: what }),
      () => dispatch(undoAction(a)));
  };
  // The pay run goes through useRunApproval, the same decision API.
  const approve = (): void => {
    if (isRun) run.decide({ verdict: "approve" });
    else dispatch(decideAction(data, state.role, a, { verdict: "approve" }));
    notify();
  };
  // A decline is given its reason first (DeclineControl), for every kind.
  const declineWith = (reason: string): void => {
    if (isRun) run.decide({ verdict: "decline", reason });
    else dispatch(decideAction(data, state.role, a, { verdict: "decline",
      reason }));
    notify();
  };
  const why = isRun && blocked && run.blockedBy.length > 0
    ? t("home.approveWaits", { names: formatList(run.blockedBy.map((id) =>
      data.employee(id).name[lang]), lang) }) : undefined;
  // The whole row opens its record; Sign off and Decline keep theirs.
  const link = useRowLink({ href: itemHref("decision", a.id) });
  const waiting = waitingRows(data, state).total;
  return (
    <li data-flip={a.id} id={`approval-${a.id}`}>
      <div {...link}
        className={`${s.row} ${s.linkRow} ${link.className}`}>
      <Avatar id={a.employeeId ?? a.makerId} name={data.employee(
        a.employeeId ?? a.makerId).name.en} />
      <div className={s.main}>
        <span className={s.kind}>{t(KIND[a.kind])}</span>
        <span className={s.what}>{isRun ? t("home.preparedBy",
          { name: who }) : who}<GradeChip id={a.employeeId} /></span>
        <span className={s.meta}>
          {isRun ? null : `${a.title[lang]} · `}
          {t("home.requested", { date: formatDayMonth(a.requestedOn,
            lang) })}
        </span>
        <ReportsToLine id={a.employeeId} links={false} />
      </div>
      <div className={s.end}>
        {a.amountFils !== null && <Money value={a.amountFils} size="sm" />}
        {isRun && run.blockedBy.length > 0 ? (
          <span className={s.waitingFor}>{t("home.notSent")}</span>
        ) : mine ? (
          <div className={s.buttons}>
            {a.kind === "leave" ? (
              <DeclineLeave approvalId={a.id} name={who}
                className={`${b.btn} ${b.secondary}`} />
            ) : isRun && blocked ? (
              <button type="button" className={`${b.btn} ${b.secondary}`}
                disabled>{t("home.decline")}</button>
            ) : (
              <DeclineControl label={t("home.decline")}
                className={`${b.btn} ${b.secondary}`}
                title={t("home.declineTitle", { what })}
                submitLabel={t("home.decline")} onDecline={declineWith} />
            )}
            <button type="button" className={`${b.btn} ${b.primary}`}
              disabled={blocked} title={why}
              onClick={() => setConfirming(true)}>
              {t("home.approve")}
            </button>
          </div>
        ) : (
          <span className={s.waitingFor}>
            {t("home.waitingFor", { name: checker })}
          </span>
        )}
      </div>
      {mine && why !== undefined && run.blockedBy.length === 0 &&
        <p className={s.why}>{why}</p>}
      </div>
      {mine && (
        <SignOffSheet open={confirming} a={a} count={waiting}
          what={what}
          onClose={() => setConfirming(false)}
          onConfirm={() => {
            setConfirming(false);
            approve();
          }} />
      )}
    </li>
  );
}

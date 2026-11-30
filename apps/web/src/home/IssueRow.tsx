import { useEffect, useRef, useState } from "react";
import type { FixKind, Issue } from "../demo/data/types";
import { reducedMotion } from "../demo/motion";
import { useMaskText } from "../ui/mask";
import { hrefOf } from "../demo/route";
import { itemHref } from "../item/href";
import { useDemo, type Resolution } from "../demo/state";
import type { MessageKey } from "../i18n/t";
import { formatDayMonth } from "../i18n/format";
import { useLocale } from "../i18n/LocaleProvider";
import { B, fill } from "./board/words";
import b from "../ui/button.module.css";
import { Icon } from "../ui/Icon";
import { isBlocking } from "../demo/derive";
import { RedFlag } from "../hrflags/RedFlag";
import { useRowLink } from "../ui/RowLink";
import { useToast } from "../ui/Toast";
import { IbanForm } from "./IbanForm";
import { useIbanFlight } from "./useIbanFlight";
import { useSaveIban } from "./useSaveIban";
import s from "./IssueList.module.css";

const DONE: Record<Resolution, MessageKey> = {
  reviewed: "home.doneReviewed", renewal: "home.doneRenewal",
};

/** The one-tap step per fix kind (an IBAN takes the form instead). */
const ONE_TAP: Partial<Record<FixKind, [Resolution, MessageKey]>> = {
  review: ["reviewed", "home.markReviewed"],
  "renew-document": ["renewal", "home.startRenewal"],
};

/**
 * Where the whole line of an issue goes: overtime to the overtime
 * claims, a document to the person's documents, the pension to its
 * page, everything else (bank details, the salary file) to Fix.
 */
export function issueHref(i: Pick<Issue, "code" | "fixKind" |
  "employeeId">): string {
  if (i.code.startsWith("OVERTIME")) return hrefOf("time-off", "overtime");
  if (i.fixKind === "renew-document" && i.employeeId !== null) {
    return hrefOf("people", "files", "documents", i.employeeId);
  }
  if (i.fixKind === "confirm-pension" || i.code.startsWith("PENSION")) {
    return hrefOf("people", "papers", "pension");
  }
  return hrefOf("pay-run", "fix");
}

/** One issue: a short title, one plain sentence, one next step. */
export function IssueRow(p: { issue: Issue; delay: number | null;
  busy?: boolean; setBusy?(b: boolean): void }) {
  const { lang, t } = useLocale();
  const { data, state, dispatch } = useDemo();
  const toast = useToast();
  const [editing, setEditing] = useState(false);
  const row = useRef<HTMLLIElement>(null);
  const i = p.issue;
  const who = i.employeeId === null ? null : data.employee(i.employeeId);
  const name = who?.name[lang] ?? "";
  useEffect(() => {
    if (state.focusIssue !== i.id || row.current === null) return;
    row.current.scrollIntoView({ block: "center",
      behavior: reducedMotion() ? "auto" : "smooth" });
    if (i.fixKind === "enter-iban") setEditing(true);
    else row.current.focus({ preventScroll: true });
    dispatch({ type: "focus-issue", id: null });
  }, [state.focusIssue, i.id, i.fixKind, dispatch]);
  const settle = (how: Resolution): void => {
    dispatch({ type: "resolve", id: i.id, how });
    toast.show(t(DONE[how], { name }),
      () => dispatch({ type: "reopen", id: i.id }));
  };
  const save = useSaveIban();
  const flight = useIbanFlight();
  // Saved and in flight: the form closes and no action shows.
  const [flying, setFlying] = useState(false);
  // The pay it releases flies up into the salary-file total first.
  const saveIban = (value: string): void => {
    const id = i.employeeId ?? "";
    const from = row.current?.querySelector("input") ?? null;
    p.setBusy?.(true);
    flight({ from, id, value, finish: () => {
      p.setBusy?.(false);
      save(id, value);
    } });
    setFlying(true);
    setEditing(false);
  };
  const step = ONE_TAP[i.fixKind];
  const mask = useMaskText();
  const canAct = state.role === "hr" && i.employeeId !== null;
  // The whole line opens where the issue is fixed; the side button
  // keeps its own step. While the bank form is open or its pay is in
  // flight the line is not a link (a stray click must not leave).
  // (No aria-disabled then: it would disable the form inside it.)
  // The GM does not fix it: the line opens the item (who, since when).
  const link = useRowLink({ href: state.role === "gm"
    ? itemHref("pay-issue", i.id) : issueHref(i) });
  const asLink = !(editing || flying);
  // The GM sees who is fixing what HR owns, since when, and can nudge.
  const hrFixing = state.role === "gm" && i.employeeId !== null &&
    i.kind === "issue";
  const hr = data.employee(data.people.personas().hrId);
  const nudge = (): void => toast.show(fill(B.nudged,
    { name: hr.name[lang], role: hr.role[lang], what: i.title[lang] }));
  return (
    <li className={s.item} data-key={i.id} ref={row} tabIndex={-1}
      data-reveal={p.delay !== null ? "" : undefined}
      style={p.delay !== null ? { animationDelay: `${p.delay}ms` }
        : undefined}>
      <div {...(asLink ? link : {})}
        className={`${s.row} ${asLink ? link.className : ""}`}>
      <span className={s.icon} data-tone={i.severity}>
        <Icon name={i.severity === "info" ? "info" : "alert"} />
      </span>
      <div className={s.body}>
        <p className={s.titleRow}>
          <span className={s.name}>{i.title[lang]}</span>
          {isBlocking(i) && <RedFlag>{t("flags.wStop")}</RedFlag>}
        </p>
        <p className={s.reason}>{mask(i.reason[lang])}</p>
        {hrFixing && (
          <p className={s.reason}>{fill(B.hrFixingRow, { name:
            hr.name[lang], date: formatDayMonth(data.payCalendar().asOf,
            lang) })}</p>
        )}
        {canAct && editing && (
          <IbanForm employeeId={i.employeeId ?? ""} name={name}
            onCancel={() => setEditing(false)} onSave={saveIban} />
        )}
      </div>
      {hrFixing && (
        <div className={s.actions}>
          <button type="button" className={`${b.btn} ${b.secondary}`}
            onClick={nudge}>{B.nudge}</button>
        </div>
      )}
      {canAct && !editing && !flying && (
        <div className={s.actions}>
          {i.fixKind === "enter-iban" ? (
            <button type="button" className={`${b.btn} ${b.secondary}`}
              disabled={p.busy === true}
              onClick={() => setEditing(true)}>{t("home.enterIban")}</button>
          ) : step !== undefined ? (
            <button type="button" className={`${b.btn} ${b.secondary}`}
              onClick={() => settle(step[0])}>{t(step[1])}</button>
          ) : null}
        </div>
      )}
      </div>
    </li>
  );
}

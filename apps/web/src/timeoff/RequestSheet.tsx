import { useEffect, useId, useRef, useState } from "react";
import type { LeaveTypeId } from "../demo/data/people-types";
import { DUR, reducedMotion } from "../demo/motion";
import { useDemo } from "../demo/state";
import { annualNow, personFor, requestRows } from "../demo/time-off";
import { useLocale } from "../i18n/LocaleProvider";
import { dayCountText, dayVars, rangeText } from "../people/words";
import b from "../ui/button.module.css";
import { Icon } from "../ui/Icon";
import { useToast } from "../ui/Toast";
import { LeavePicker } from "../ux/flow/LeavePicker";
import { typesFor } from "./eligibility";
import { daysOf, needsProof, plusDays, problemOf, YEAR,
  yearsBetween } from "./draft";
import p from "../people/page.module.css";
import s from "./timeoff.module.css";

/**
 * Request time off for yourself: type, first and last day (the
 * engine counts working days as you choose), reason, an optional note,
 * and who it goes to. Sending adds a waiting request that lands in the
 * approver's inbox on Home and here.
 */
const NO_DAYS = { halves: 0, weekendDays: 0, holidayDays: 0 };

export function RequestSheet(q: { open: boolean; onClose(): void;
  onSent(id: string): void }) {
  const { lang, t } = useLocale();
  const { data, state, dispatch } = useDemo();
  const toast = useToast();
  const ref = useRef<HTMLDialogElement>(null);
  const [leaving, setLeaving] = useState(false);
  const me = personFor(data, state.role);
  const asOf = data.people.asOf;
  // Type keeps its default (annual leave). The dates and the reason
  // start empty: the person chooses them, so nothing is sent unseen.
  const [type, setType] = useState<LeaveTypeId>("lt-annual");
  const [start, setStart] = useState("");
  const [end, setEnd] = useState("");
  const [reason, setReason] = useState("");
  const [note, setNote] = useState("");
  const [file, setFile] = useState<string | null>(null);
  const [tried, setTried] = useState(false);
  const ids = { start: useId(), end: useId(), reason: useId(),
    note: useId(), title: useId(), type: useId(), sum: useId(),
    rule: useId(), needStart: useId(), needEnd: useId(),
    needReason: useId() };
  const hasDates = start !== "" && end !== "";
  useEffect(() => {
    const d = ref.current;
    if (d === null) return;
    if (q.open && !d.open) {
      setLeaving(false);
      d.showModal();
    }
    if (!q.open && d.open) d.close();
  }, [q.open]);
  const close = (): void => {
    if (reducedMotion()) {
      q.onClose();
      return;
    }
    setLeaving(true);
    setTimeout(q.onClose, DUR.base);
  };
  const approver = data.people.person(data.people.approverOf(me));
  const hr = data.people.person(data.people.personas().hrId);
  const all = typesFor(data.people.leaveTypes(), data.people.person(me));
  const types = all.open;
  const kind = types.find((x) => x.id === type) ?? types[0];
  const rule = kind?.rule;
  const joined = data.people.person(me)?.joinedOn ?? asOf;
  const count = end >= start && start !== "" && end !== ""
    ? data.people.countDays(start, end) : NO_DAYS;
  const bal = annualNow(data, state, me);
  const taken = requestRows(data, state).filter((r) => r.employeeId === me
    && (r.state === "booked" || r.state === "waiting"));
  const check = (proofAdded: boolean) => problemOf(type, start, end, count,
    bal, taken, rule === undefined ? undefined : { rule, proofAdded,
      serviceYears: yearsBetween(joined, asOf) });
  // A missing file holds Send back; the file row says what it needs,
  // so the summary only shows the other problems.
  const problem = hasDates ? check(true) : null;
  // Missing dates or reason: Send stays off and says what is missing.
  const missing = !hasDates || reason === "";
  const blocked = missing || (hasDates && check(file !== null) !== null);
  const used = rule === undefined || start === "" || end === "" ||
    end < start ? 0 : daysOf(rule, start, end, count);
  const short = rule !== undefined && rule.noticeDays > 0 &&
    used > rule.noticeOverDays && start < plusDays(asOf, rule.noticeDays);
  const proof = rule !== undefined && start !== "" && end !== "" &&
    needsProof(rule, start, end, count);
  const left = bal === null ? null : bal.availableDays - count.halves / 2;
  const send = (): void => {
    if (approver === null) return;
    const n = state.nextRequest;
    dispatch({ type: "request-leave", draft: { employeeId: me,
      leaveTypeId: type, startDate: start, endDate: end,
      halves: count.halves, reasonKey: reason, note: note.trim(),
      ...(file === null ? {} : { files: [file] }),
      requestedOn: asOf, checkerId: approver.id } });
    q.onSent(`lr-new-${n}`);
    toast.show(t("timeoff.sent", { name: approver.name[lang] }),
      () => dispatch({ type: "withdraw-leave", id: `lr-new-${n}` }));
    setNote("");
    setFile(null);
    close();
  };
  return (
    <dialog ref={ref} className={s.sheet} data-leaving={leaving}
      aria-labelledby={ids.title}
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}>
      <form className={s.form} method="dialog" noValidate
        onSubmit={(e) => {
        e.preventDefault();
        // Send is aria-disabled, not removed: a tap explains what is
        // missing instead of doing nothing.
        if (blocked) return setTried(true);
        send();
      }}>
        <header className={s.sheetHead}>
          <h2 id={ids.title} className={s.sheetTitle}>
            {t("timeoff.sheetTitle")}
          </h2>
          <button type="button" className={s.close} onClick={close}
            aria-label={t("timeoff.cancel")}>
            <Icon name="x" size={20} />
          </button>
        </header>
        <div className={s.field}>
          <label htmlFor={ids.type} className={s.label}>
            {t("timeoff.type")}
          </label>
          <select id={ids.type} className={s.input} value={type}
            aria-describedby={ids.rule}
            onChange={(e) => {
              setType(e.target.value as LeaveTypeId);
              setFile(null);
              if (e.target.value === "lt-sick") setReason("reason.medical");
            }}>
            {types.map((x) => (
              <option key={x.id} value={x.id}>{x.name[lang]}</option>
            ))}
          </select>
          {all.closed.map((x) => (
            <p key={x.id} className={s.countSub}>
              {t("timeoff.notForYou", { type: x.name[lang],
                who: x.rule.who?.[lang] ?? "" })}
            </p>
          ))}
          {rule !== undefined && (
            <div id={ids.rule} className={s.rule}>
              <p>{rule.text[lang]}</p>
              {rule.who !== null && <p>{rule.who[lang]}</p>}
              {rule.proof !== null && (
                <p>{t("timeoff.ruleProof", { proof: rule.proof[lang] })}</p>
              )}
              <p className={s.countSub}>{rule.source[lang]}</p>
            </div>
          )}
        </div>
        <div className={s.dates}>
          <div className={s.field}>
            <label htmlFor={ids.start} className={s.label}>
              {t("timeoff.firstDay")}
            </label>
            <input id={ids.start} type="date" className={s.input}
              value={start} required aria-describedby={ids.sum}
              aria-invalid={tried && start === "" || undefined}
              min={`${YEAR}-01-01`} max={`${YEAR}-12-31`}
              onChange={(e) => {
                setStart(e.target.value);
                if (end < e.target.value) setEnd(e.target.value);
              }} />
          </div>
          <div className={s.field}>
            <label htmlFor={ids.end} className={s.label}>
              {t("timeoff.lastDay")}
            </label>
            <input id={ids.end} type="date" className={s.input}
              value={end} min={start} max={`${YEAR}-12-31`} required
              aria-describedby={ids.sum}
              aria-invalid={tried && end === "" || undefined}
              onChange={(e) => setEnd(e.target.value)} />
          </div>
        </div>
        {tried && start === "" && (
          <p id={ids.needStart} className={s.problem}>
            {t("timeoff.needStart")}</p>)}
        {tried && end === "" && (
          <p id={ids.needEnd} className={s.problem}>
            {t("timeoff.needEnd")}</p>)}
        <LeavePicker start={start} end={end} onChange={(a, z) => {
          setStart(a);
          setEnd(z);
        }} />
        <div id={ids.sum} className={s.summary} aria-live="polite"
          data-problem={problem !== null}>
          {!hasDates ? (
            <p className={s.countSub}>{t("timeoff.pickDates")}</p>
          ) : problem === null ? (
            <>
              <p className={`${s.count} tabular`}>
                {rule?.basis === "calendar" ? t("timeoff.calendarDays",
                  dayVars(used * 2, lang))
                  : t("timeoff.workingDays", dayVars(count.halves, lang))}
              </p>
              <p className={s.countRange}>{rangeText(start, end, lang)}</p>
              <p className={s.countSub}>
                {[count.weekendDays > 0 && rule?.basis !== "calendar"
                  ? t("timeoff.weekendsSkipped",
                  { count: count.weekendDays }) : "",
                count.holidayDays > 0 && rule?.basis !== "calendar"
                  ? t("timeoff.holidaysSkipped",
                  { count: count.holidayDays }) : "",
                type === "lt-annual" && left !== null ? t(
                  "timeoff.afterThis", { days: dayCountText(left, t,
                    lang) }) : rule?.maxDays != null && type !== "lt-sick"
                  // Sick days are capped a year, not a request: no
                  // "left" figure without the year's sick days.
                  ? t("timeoff.afterThis",
                  { days: dayCountText(rule.maxDays - used, t, lang) })
                  : ""].filter((x) => x !== "").join(" · ")}
              </p>
              {short && (
                <p className={s.countSub}>{t("timeoff.shortNotice",
                  { days: rule?.noticeDays ?? 0 })}</p>
              )}
            </>
          ) : (
            <p className={s.problem}>
              {t(`timeoff.${problem}`, { days: problem === "errMax"
                ? dayCountText(rule?.maxDays ?? 0, t, lang) : bal === null
                  ? "" : dayCountText(bal.availableDays, t, lang),
              type: kind?.name[lang] ?? "",
              years: rule?.minServiceYears ?? 0,
              proof: rule?.proof?.[lang] ?? "" })}
            </p>
          )}
          {rule?.basis !== "calendar" && (
            <p className={s.countSub}>{t("timeoff.holidayNote")}</p>
          )}
        </div>
        {proof && rule?.proof != null && (
          <div className={s.field}>
            <span className={s.label}>{rule.proof[lang]}</span>
            {file === null ? (
              <button type="button" className={`${b.btn} ${b.secondary}
                ${p.tall}`} onClick={() => setFile(rule.proofFile ??
                  "file.pdf")}>
                <Icon name="file" size={18} />
                {t("timeoff.attach")}
              </button>
            ) : (
              <p className={s.chip}>
                <Icon name="file" size={18} />
                <span className={s.chipText}>
                  <span dir="ltr">{file}</span>
                  <span className={s.countSub}>
                    {t("timeoff.attachSample")}</span>
                </span>
                <button type="button" className={s.close}
                  aria-label={t("timeoff.removeFile", { file })}
                  onClick={() => setFile(null)}>
                  <Icon name="x" size={18} />
                </button>
              </p>
            )}
          </div>
        )}
        <div className={s.field}>
          <label htmlFor={ids.reason} className={s.label}>
            {t("timeoff.reason")}
          </label>
          <select id={ids.reason} className={s.input} value={reason}
            aria-invalid={tried && reason === "" || undefined}
            aria-describedby={tried && reason === "" ? ids.needReason
              : undefined}
            onChange={(e) => setReason(e.target.value)}>
            <option value="" disabled>{t("timeoff.pickReason")}</option>
            {data.people.reasons().map((r) => (
              <option key={r.key} value={r.key}>{r.text[lang]}</option>
            ))}
          </select>
          {tried && reason === "" && (
            <p id={ids.needReason} className={s.problem}>
              {t("timeoff.needReason")}</p>)}
        </div>
        {approver !== null && (
          <div className={s.field}>
            <label htmlFor={ids.note} className={s.label}>
              {t("timeoff.note", { name: approver.name[lang]
                .split(" ")[0] ?? "" })}
            </label>
            <textarea id={ids.note} className={s.input} rows={2}
              value={note} maxLength={200}
              placeholder={t("timeoff.notePlaceholder")}
              onChange={(e) => setNote(e.target.value)} />
          </div>
        )}
        {approver !== null && (
          <p className={s.goesTo}>
            {hr === null || hr.id === approver.id
              ? t("timeoff.goesTo", { name: approver.name[lang],
                role: approver.role[lang] })
              : t("timeoff.goesChain", { manager: approver.name[lang],
                role: approver.role[lang], hr: hr.name[lang] })}
          </p>
        )}
        <div className={s.sheetActions}>
          <button type="button" className={`${b.btn} ${b.secondary} ${p.tall}`}
            onClick={close}>{t("timeoff.cancel")}</button>
          <button type="submit" className={`${b.btn} ${b.primary} ${p.tall}`}
            aria-disabled={blocked || undefined}>{t("timeoff.send")}</button>
        </div>
      </form>
    </dialog>
  );
}

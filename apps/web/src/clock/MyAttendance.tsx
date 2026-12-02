import { Suspense, useState } from "react";
import { useDemo } from "../demo/state";
import { useLocale } from "../i18n/LocaleProvider";
import { hrefOf } from "../demo/route";
import { fill, X } from "../home/extra/words";
import { dayText } from "../people/words";
import { useTimeData } from "../time/shared";
import b from "../ui/button.module.css";
import { Card, SectionHeader, StatTile, StatusChip } from "../ui/kit";
import { ApprovalForm, Loading, PageHead, Sheet } from "../ui/templates";
import { useToast } from "../ui/Toast";
import { meOf, todayOf } from "./model";
import { MARK, monthOf, sheetFor, type MonthDay } from "./month";
import { StreakBlock } from "../streaks/StreakBlock";
import s from "./clock.module.css";
import m from "./MyAttendance.module.css";

const hm = (m: number): string => `${Math.floor(m / 60)} h ${String(
  m % 60).padStart(2, "0")} min`;
const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;
const LETTER = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

/** My attendance: the month in words and marks, hours, overtime, fixes. */
export function MyAttendance() {
  return (
    <Suspense fallback={<Loading label={useLocale().t("swMisc.clockLoading")}
      />}><Month /></Suspense>
  );
}

function Month() {
  const t = useTimeData();
  const { data, state, dispatch } = useDemo();
  const toast = useToast();
  const { t: tr } = useLocale();
  const me = meOf(data, state);
  const month = todayOf(data).slice(0, 7);
  const days = monthOf(data, state, t, me, month);
  const [open, setOpen] = useState<MonthDay | null>(null);
  const [fix, setFix] = useState<MonthDay | null>(null);
  const [explain, setExplain] = useState(false);
  const upTo = days.filter((x) => x.date <= todayOf(data));
  const worked = upTo.reduce((n, x) => n + x.worked, 0);
  const sched = upTo.filter((x) => x.mark !== "leave" && x.mark !== "rest" &&
    x.mark !== "holiday").reduce((n, x) => n + x.scheduled, 0);
  const ot = days.reduce((n, x) => n + x.overtimeMinutes, 0);
  const checker = data.people.approverOf(me);
  const fixes = state.timeFixes.filter((f) => f.employeeId === me &&
    !f.withdrawn);
  const nameOf = (id: string): string => data.people.person(id)?.name.en
    ?? id;
  const state_ = (id: string): string => {
    const v = state.decided[id];
    return v === undefined ? "Waiting" : v === "approve" ? "Agreed"
      : "Declined";
  };
  const first = new Date(`${month}-01T00:00:00Z`).getUTCDay();
  const pad = (first + 6) % 7;
  const pending = (date: string): boolean => fixes.some((f) =>
    f.date === date && state.decided[f.approvalId] === undefined);
  const overtimeDays = days.filter((x) => x.overtimeMinutes > 0);
  const C = X.card;
  return (
    <div className={s.page}>
      <PageHead title={tr("swMisc.clockMyAttendance")}
        lede={tr("swMisc.clockMonthLede", { month: new Date(
          `${month}-01T00:00:00Z`).toLocaleString("en-GB",
          { month: "long", year: "numeric", timeZone: "UTC" }) })}
      />
      <div className={s.stack}>
        <div className={s.sums}>
          <StatTile flat label={tr("swMisc.clockWorked")}
            value={hm(worked)} />
          <StatTile flat label={tr("swMisc.clockScheduledSoFar")}
            value={hm(sched)} />
          <StatTile flat label={tr("swMisc.clockOvertimeAccrued")}
            value={hm(ot)} />
        </div>
        <div className={s.row}>
          <button type="button" className={`${b.btn} ${b.quiet}`}
            onClick={() => setExplain(true)}>
            {tr("swMisc.clockHowWorkedOut")}</button>
        </div>
      </div>
      <StreakBlock days={days} today={todayOf(data)} me={me} />
      <Card pad="md" className={s.stack}>
        <ul className={s.legend} aria-label={tr("swMisc.clockKey")}>
          {(["present", "late", "leave", "holiday", "rest", "absent"] as
            const).map((k) => <li key={k}>{MARK[k][0]} {MARK[k][1]}</li>)}
        </ul>
        <div className={m.calScroll} tabIndex={0} role="region"
          aria-label={tr("swMisc.clockDaysOfMonth")}>
        <ol className={`${s.cal} ${m.calFit}`}
          aria-label={tr("swMisc.clockDaysOfMonth")}>
          {LETTER.map((l) => <li key={l} className={s.calHead}>{l}</li>)}
          {Array.from({ length: pad }, (_, i) => (
            <li key={`p${String(i)}`} className={s.empty} />))}
          {days.map((x) => (
            <li key={x.date}>
              <button type="button" className={s.cell} data-kind={x.mark}
                aria-haspopup="dialog"
                data-today={x.date === todayOf(data)}
                aria-label={`${dayText(x.date, "en")}: ${MARK[x.mark][1]}${
                  x.lateMinutes > 0 ? `, ${String(x.lateMinutes)} minutes late`
                    : ""}`}
                onClick={() => setOpen(x)}>
                <span className={s.cellNum}>{Number(x.date.slice(8))}</span>
                <span>{MARK[x.mark][0]} {MARK[x.mark][1]}</span>
              </button>
            </li>))}
        </ol>
        </div>
      </Card>
      <Card as="section" labelledBy="fixes-h" pad="md">
        <div className={s.stack}>
          <SectionHeader level={2} id="fixes-h"
            title={tr("swMisc.clockCorrections")} />
          {fixes.length === 0 ? <p
            className={s.muted}>{tr("swMisc.clockNoneYet")}</p> : (
            <ul className={s.events}>
              {fixes.map((f) => (
                <li key={f.id}><span>{dayText(f.date, "en")}: {f.reason}
                </span><StatusChip tone={state.decided[f.approvalId] ===
                  undefined ? "attention" : state.decided[f.approvalId] ===
                  "approve" ? "positive" : "neutral"}>
                  {state_(f.approvalId) === "Waiting"
                    ? `Waiting for ${nameOf(f.checkerId)}`
                    : state_(f.approvalId)}</StatusChip></li>))}
            </ul>)}
          <div className={s.row}>
            <a className={`${b.btn} ${b.quiet}`} href={hrefOf("me", "clock")}>
              {tr("swMisc.clockBackToClock")}</a>
          </div>
        </div>
      </Card>
      <Sheet open={open !== null} title={open === null ? "" :
        dayText(open.date, "en")} onClose={() => setOpen(null)}>
        {open !== null && (
          <div className={s.stack}>
            <p className={s.big}>{MARK[open.mark][0]} {MARK[open.mark][1]}
            </p>
            {open.times !== "" && <p className={s.muted}>{open.times}</p>}
            {open.detail !== "" && <p className={s.muted}>{open.detail}</p>}
            <p className={s.muted}>{tr("swMisc.clockWorkedOf",
              { worked: hm(open.worked), scheduled: hm(open.scheduled) })}
              {open.lateMinutes > 0 ? ` ${tr("swMisc.clockLateBy",
                { minutes: String(open.lateMinutes) })}` : ""}</p>
            {open.overtimeMinutes > 0 && <p className={s.muted}>
              {tr("swMisc.clockOvertimeOf",
                { time: hm(open.overtimeMinutes) })}</p>}
            {open.mark !== "rest" && open.mark !== "holiday" &&
              open.mark !== "leave" && open.mark !== "upcoming" && (
              <button type="button" disabled={pending(open.date)}
                className={`${b.btn} ${b.primary} ${s.tall}`}
                onClick={() => { setFix(open); setOpen(null); }}>
                {pending(open.date) ? tr("swMisc.clockFixWaiting")
                  : tr("swMisc.clockFixThisDay")}</button>)}
          </div>)}
      </Sheet>
      <Sheet open={explain} title={tr("swMisc.clockHowOvertime")}
        onClose={() => setExplain(false)}>
        <div className={s.stack}>
          <p className={s.muted}>{tr("swMisc.clockOvertimeSheetNote")}</p>
          {overtimeDays.length === 0 && <p className={s.muted}>
            {tr("swMisc.clockNoOvertime")}</p>}
          {overtimeDays.map((x) => {
            const sheet = sheetFor(data, me, x);
            return (
              <Card key={x.date} variant="flat" pad="sm">
                <strong>{dayText(x.date, "en")}: {hm(x.overtimeMinutes)}
                </strong>
                <ul className={s.events}>
                  {(sheet?.trace ?? []).filter((l) =>
                    l.id.startsWith("time.overtime") ||
                    l.id === "time.worked" || l.id === "time.scheduled")
                    .map((l) => (
                      <li key={l.id}><span>{l.label}: {l.formula}</span>
                        <span>{l.result}</span></li>))}
                </ul>
              </Card>);
          })}
        </div>
      </Sheet>
      {fix !== null && (
        <ApprovalForm open title={fill(C.form, { date: dayText(fix.date,
          "en") })} maker={nameOf(me)} checker={nameOf(checker)}
        submitLabel="Ask for the fix" onClose={() => setFix(null)}
        fields={[
          { key: "part", label: C.part, kind: "select", required: true,
            initial: fix.clockOut === null ? "out" : "both",
            options: [{ value: "in", label: C.partIn },
              { value: "out", label: C.partOut },
              { value: "both", label: C.partBoth },
              { value: "absent", label: C.partAbsent }] },
          { key: "in", label: C.clockIn, kind: "text", help: C.timeHelp,
            initial: fix.clockIn === null ? "08:00" : `${String(Math.floor(
              fix.clockIn / 60)).padStart(2, "0")}:${String(
              fix.clockIn % 60).padStart(2, "0")}` },
          { key: "out", label: C.clockOut, kind: "text",
            initial: fix.clockOut === null ? "17:00" : `${String(Math.floor(
              fix.clockOut / 60)).padStart(2, "0")}:${String(
              fix.clockOut % 60).padStart(2, "0")}` },
          { key: "reason", label: C.reason, kind: "select",
            required: true, options: data.clock.fixReasons.map((r) => ({
              value: r.label, label: r.label })) },
        ]}
        onSubmit={(v) => {
          const part = v["part"] as "in" | "out" | "both" | "absent";
          const cin = (v["in"] ?? "").trim();
          const cout = (v["out"] ?? "").trim();
          const needIn = part !== "out";
          const needOut = part !== "in";
          if ((needIn && !TIME.test(cin)) || (needOut &&
            !TIME.test(cout))) return C.badTime;
          if (needIn && needOut && cout <= cin) return C.outBefore;
          dispatch({ type: "more-fix", draft: { employeeId: me,
            date: fix.date, part, clockIn: needIn ? cin : "",
            clockOut: needOut ? cout : "", reason: v["reason"] ?? "",
            checkerId: checker, requestedOn: data.people.asOf } });
          toast.show(fill(C.sent, { name: nameOf(checker) }));
          return null;
        }} />)}
    </div>
  );
}

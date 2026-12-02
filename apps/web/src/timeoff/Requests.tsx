import type { LeaveTypeId } from "../demo/data/people-types";
import { GradeChip, ReportsToLine } from "../ui/GradeChip";
import { hrefOf } from "../demo/route";
import { useDemo } from "../demo/state";
import {
  personFor,
  requestRows,
  leaveIds,
  overlapsOf,
  ownLeaveOnly,
  type RequestRow,
} from "../demo/time-off";
import { formatList } from "../i18n/format";
import type { MessageKey } from "../i18n/t";
import { useLocale } from "../i18n/LocaleProvider";
import { dayText, daysText, rangeText, type Tone } from "../people/words";
import b from "../ui/button.module.css";
import { Avatar, Card, SectionHeader, StatusChip } from "../ui/kit";
import { useToast } from "../ui/Toast";
import p from "../people/page.module.css";
import { useItemLink } from "../ui/RowLink";
import { kitTone } from "../time/more/kitTone";
import { DeclineLeave } from "./DeclineLeave";
import { lengthHalves } from "./draft";
import { leaveHref } from "./leaveHref";
import s from "./timeoff.module.css";
import v from "./TimeOffV2.module.css";

const TYPE: Record<LeaveTypeId, MessageKey> = {
  "lt-annual": "timeoff.annual", "lt-sick": "timeoff.sick",
  "lt-unpaid": "timeoff.unpaid", "lt-maternity": "timeoff.maternity",
  "lt-parental": "timeoff.parental", "lt-bereavement": "timeoff.bereavement",
  "lt-study": "timeoff.study",
};

/** The status as words, with the named person, role and date. */
export function statusOf(r: RequestRow, d: ReturnType<typeof useDemo>,
  t: ReturnType<typeof useLocale>["t"], lang: "en" | "ar")
  : [string, Tone] {
  const who = d.data.people.person(r.approverId);
  const name = who?.name[lang] ?? "";
  const role = who?.role[lang] ?? "";
  const date = r.decidedOn === null ? "" : dayText(r.decidedOn, lang);
  switch (r.state) {
    case "waiting": return [t("timeoff.waitingFor", { name, role }), "warn"];
    case "booked": return [r.decidedOn === null ? t("timeoff.booked")
      : t("timeoff.bookedBy", { name, role, date }), "done"];
    case "declined": return [r.decidedOn === null ? t("timeoff.declined")
      : t("timeoff.declinedBy", { name, role, date }), "danger"];
    case "withdrawn": return [t("timeoff.withdrawn"), "neutral"];
  }
}

/**
 * The requests this role may see. What waits for the current person's
 * decision comes first, with Approve and Decline; everyone else sees
 * who it waits for. A new request can be withdrawn while it waits.
 */
export function Requests(q: { fresh: string | null }) {
  const { lang, t } = useLocale();
  const demo = useDemo();
  const { data, state } = demo;
  const me = personFor(data, state.role);
  const ids = new Set(leaveIds(data, state));
  const rows = requestRows(data, state).filter((r) => ids.has(r.employeeId));
  const mine = (r: RequestRow): boolean =>
    r.state === "waiting" && r.approverId === me;
  const ordered = [...rows.filter(mine), ...rows.filter((r) => !mine(r))];
  const forMe = rows.filter(mine).length;
  const onlyOwn = ownLeaveOnly(state);
  const nameOf = (id: string): string =>
    data.people.person(id)?.name[lang] ?? "";
  const overlap = (r: RequestRow): string => {
    const xs = overlapsOf(rows, r, ids);
    // Each person once, with all their ranges.
    const who = [...new Set(xs.map((x) => x.employeeId))];
    return xs.length === 0 ? "" : t("timeoff.overlapsWith", {
      names: formatList(who.map((id) => `${nameOf(id)} (` +
        xs.filter((x) => x.employeeId === id).map((x) =>
          rangeText(x.startDate, x.endDate, lang)).join(", ") + ")"),
      lang) });
  };
  return (
    <Card as="section" labelledBy="req-title" className={v.card}
      informational={ordered.length === 0}>
      <SectionHeader level={2} id="req-title"
        title={onlyOwn ? t("timeoff.requestsMine") : t("timeoff.requests")}
        sub={forMe > 0 ? (
          <span className={s.needs} aria-live="polite">
            {t("timeoff.needsYou", { count: forMe })}
          </span>
        ) : undefined} />
      {ordered.length === 0 ? (
        <p className={p.empty}>{t(onlyOwn ? "timeoff.requestsEmpty"
          : "timeoff.requestsEmptyAll")}</p>
      ) : (
        <ul className={v.list}>
          {ordered.map((r) => (
            <Row key={r.id} r={r} showName={!onlyOwn} mine={mine(r)}
              fresh={r.id === q.fresh} me={me} overlap={overlap(r)} />
          ))}
        </ul>
      )}
    </Card>
  );
}

function Row(q: { r: RequestRow; showName: boolean; mine: boolean;
  fresh: boolean; me: string; overlap: string }) {
  const { lang, t } = useLocale();
  const demo = useDemo();
  const { data, dispatch } = demo;
  const toast = useToast();
  const r = q.r;
  const who = data.people.person(r.employeeId);
  const [said, tone] = statusOf(r, demo, t, lang);
  const status = q.mine ? t("timeoff.waitingForYou") : said;
  const name = who?.name[lang] ?? "";
  // Only a sign-off is one click here; a decline asks for its reason in
  // DeclineLeave.
  const approve = (): void => {
    if (r.approvalId === null) return;
    const id = r.approvalId;
    dispatch({ type: "decide", id, verdict: "approve" });
    toast.show(t("timeoff.bookedToast", { name }),
    () => dispatch({ type: "undecide", id }));
  };
  const withdraw = (): void => {
    dispatch({ type: "withdraw-leave", id: r.id });
    toast.show(t("timeoff.withdrew"),
      () => dispatch({ type: "restore-leave", id: r.id }));
  };
  const own = r.employeeId === q.me;
  const row = useItemLink({ href: leaveHref(data, demo.state,
    r.employeeId) });
  return (
    <li {...row} className={`${s.request} ${v.reqRow} ${row.className}`}
      data-fresh={q.fresh} data-state={r.state}>
      {q.showName && (
        <Avatar id={r.employeeId} name={name} size={32} className={v.avatar} />
      )}
      <div className={s.reqMain}>
        {q.showName && (
          <span>
            <a className={s.reqName} href={hrefOf("people", r.employeeId)}>
              {name}
            </a>
            <GradeChip id={r.employeeId} />
          </span>
        )}
        {q.showName && !own && (
          <ReportsToLine id={r.employeeId} links={false} />)}
        <span className={s.reqWhat}>
          <span>{t(TYPE[r.leaveTypeId])}</span>
          <span className={s.reqDates}>
            {rangeText(r.startDate, r.endDate, lang)}
          </span>
          <span className={`${s.reqDays} tabular`}>
            {daysText(lengthHalves(data.people.leaveTypes().find((x) =>
              x.id === r.leaveTypeId)?.rule, r), t, lang)}
          </span>
        </span>
        {q.mine && q.overlap !== "" && (
          <span className={s.reqReason} data-overlap="">{q.overlap}</span>
        )}
        {r.declineReason !== null && (
          <span className={s.reqReason} data-decline-reason="">
            {t("timeoff.reasonShown", { reason: r.declineReason })}
          </span>
        )}
        {(r.reason.en !== "" || r.note !== "") && (
          <span className={s.reqReason}>
            {[r.reason[lang], r.note].filter((x) => x !== "").join(" · ")}
          </span>
        )}
      </div>
      <div className={s.reqEnd}>
        <StatusChip tone={kitTone(tone)} className={`${s.reqStatus} ${
          v.status}`}>
          {status}
        </StatusChip>
        {q.mine && (
          <div className={s.buttons}>
            {r.approvalId !== null && (
              <DeclineLeave approvalId={r.approvalId} name={name}
                className={`${b.btn} ${b.secondary} ${p.tall}`} />
            )}
            <button type="button" className={`${b.btn} ${b.primary} ${p.tall}`}
              onClick={approve}>{t("timeoff.approve")}</button>
          </div>
        )}
        {own && r.isNew && r.state === "waiting" && (
          <button type="button" className={`${b.btn} ${b.quiet} ${p.tall}`}
            onClick={withdraw}>{t("timeoff.withdraw")}</button>
        )}
      </div>
    </li>
  );
}

import { mayDecide } from "../demo/approvals";
import { hrefOf } from "../demo/route";
import { canSeePay } from "../demo/time-off";
import type { ClaimRow, CrewRequest } from "../demo/data/time-types";
import type { TimeDecision } from "../demo/time-state";
import { useDemo } from "../demo/state";
import { useLocale } from "../i18n/LocaleProvider";
import type { T } from "../i18n/t";
import { dayText, type Tone } from "../people/words";
import { Money } from "../ui/Money";
import b from "../ui/button.module.css";
import { DeclineControl } from "../ui/decline/DeclineControl";
import { DeclineReason } from "../ui/decline/DeclineReason";
import { useToast } from "../ui/Toast";
import {
  FilterList,
  KeyValues,
  RecordTabs,
  RowDecision,
} from "../ui/templates";
import { crewPhase, decidedLine, phaseOf, phaseWord, type Phase }
  from "./decisions";
import { Outside } from "./Outside";
import { Status, useTimeData, useWho, type Who } from "./shared";
import s from "./time.module.css";
import { hm } from "./words";

const NOTE = "swShifts.otNote" as const;

/** Accept, Decline and Undo for one item, with who and a plain result.
 * A decline is given with its reason (the sheet asks for it). */
function useDecide(id: string, text: string) {
  const { t } = useLocale();
  const { state, dispatch } = useDemo();
  const who = useWho();
  const toast = useToast();
  const made = state.timeDecided[id];
  const claim = text === "The claim";
  const shown = (verdict: "accepted" | "declined") => t(
    `timeoff.${verdict}${claim ? "Claim" : "Request"}` as
    "timeoff.acceptedClaim");
  const accept = (): void => {
    dispatch({ type: "time-decide", id, verdict: "accept", by: who.me });
    toast.show(shown("accepted"), () => dispatch({ type: "time-undo", id }));
  };
  const decline = (reason: string): void => {
    dispatch({ type: "time-decide", id, verdict: "decline", by: who.me,
      reason });
    toast.show(shown("declined"), () => dispatch({ type: "time-undo", id }));
  };
  const undo = (): void => dispatch({ type: "time-undo", id });
  return { made, accept, decline, undo, who };
}

/** The reason a claim or request was declined with, or null. */
const reasonOf = (m: TimeDecision | undefined): string | null =>
  m?.verdict === "decline" ? m.reason : null;

/** The Decline sheet for one item, with the page's own verb. */
function DeclineFor(q: { text: string; className: string;
  onDecline(reason: string): void }) {
  const { t } = useLocale();
  const claim = q.text === "The claim";
  return (
    <DeclineControl label={t("swShifts.otDecline")}
      title={t(claim ? "swShifts.otDeclineTitle"
        : "swShifts.otDeclineCrewTitle")}
      submitLabel={t("swShifts.otDeclineSubmit")} className={q.className}
      onDecline={q.onDecline} />
  );
}

function Buttons(q: { id: string; text: string; phase: Phase;
  allowed: boolean; row?: boolean }) {
  const { t } = useLocale();
  const d = useDecide(q.id, q.text);
  const fill = q.row === true ? b.secondary : b.primary;
  if (q.phase === "waiting" && q.allowed) {
    return (
      <span className={s.inline}>
        <DeclineFor text={q.text} onDecline={d.decline}
          className={`${b.btn} ${b.secondary} ${s.rowBtn}`} />
        <button type="button" className={`${b.btn} ${fill} `
          + s.rowBtn} onClick={d.accept}>{t(
          "swShifts.otAccept")}</button>
      </span>
    );
  }
  if (d.made !== undefined) {
    return (
      <button type="button" className={`${b.btn} ${b.quiet} ${s.rowBtn}`}
        onClick={d.undo}>{t("swShifts.otUndo")}</button>
    );
  }
  return null;
}

/** The decision on a claim's row: the same rule as its record. The
 * Decline sheet takes the place of the one-click button. */
function RowButtons(q: { id: string; text: string; phase: Phase;
  allowed: boolean; decider: string }) {
  const { t } = useLocale();
  const d = useDecide(q.id, q.text);
  if (q.phase === "waiting" && q.allowed) {
    return (
      <span className={s.inline}>
        <DeclineFor text={q.text} onDecline={d.decline}
          className={`${b.btn} ${b.secondary} ${s.rowBtn}`} />
        <button type="button" className={`${b.btn} ${b.secondary} `
          + s.rowBtn} onClick={d.accept}>{t(
          "swShifts.otAccept")}</button>
      </span>
    );
  }
  return (
    <RowDecision open={q.phase === "waiting"} mine={q.allowed}
      waitingFor={d.who.name(q.decider)}
      yes={{ label: t("swShifts.otAccept"), run: d.accept }}
      undo={d.made !== undefined && q.allowed ? d.undo : undefined} />
  );
}

/** "Waiting for Arjun Menon or you" when HR may decide it too. */
function waitWord(p: Phase, who: Who, decider: string, forId: string)
  : [string, Tone] {
  const [word, tone] = phaseWord(p, who, decider);
  return p === "waiting" && decider !== who.me && who.canDecide(forId)
    ? [`${word} or you`, tone] : [word, tone];
}

function claimsFor(t: { claims: ClaimRow[] }, who: Who): ClaimRow[] {
  return t.claims.filter((c) => who.visible.has(c.employeeId));
}

/** The time of a claim: "1 h 30 min", with the night part named. */
const timeOf = (c: ClaimRow, t: T): string => c.nightMinutes > 0
  ? t("swShifts.otTimeNight", { time: hm(c.minutes),
    night: hm(c.nightMinutes) }) : hm(c.minutes);

/** T30, Overtime to decide, with what each claim adds to pay (LF). */
export function Overtime() {
  const { t: tr } = useLocale();
  const t = useTimeData();
  const { data, state } = useDemo();
  const who = useWho();
  const rows = claimsFor(t, who);
  const pay = rows.every((c) => canSeePay(data, state, c.employeeId));
  const ph = (c: ClaimRow): Phase => phaseOf(c, state);
  return (
    <FilterList title={tr("swShifts.otTitle")}
      lede={pay ? tr("swShifts.otLedePay") : tr("swShifts.otLedeNoPay")}
      rows={rows} rowKey={(c) => c.id}
      searchText={(c) => who.name(c.employeeId)}
      rowHref={(c) => hrefOf("time-off", "overtime", c.id)}
      avatar={(c) => ({ id: c.employeeId,
        name: who.name(c.employeeId) })}
      rowActions={(c) => (
        <RowButtons id={c.id} text="The claim" phase={ph(c)}
          allowed={who.canDecide(c.employeeId)}
          decider={who.approverOf(c.employeeId)} />
      )}
      segments={[
        { id: "wait", label: tr("swShifts.otSegWait"),
          match: (c) => ph(c) === "waiting" },
        { id: "done", label: tr("swShifts.otSegDone"),
          match: (c) => ph(c) === "accepted" || ph(c) === "declined" },
        { id: "paid", label: tr("swShifts.otSegPaid"), match: (c) =>
          ph(c) === "paid" },
        { id: "all", label: tr("swShifts.otSegAll"), match: () => true },
      ]}
      columns={[
        { key: "n", label: tr("swShifts.otColPerson"),
          render: (c) => who.name(c.employeeId) },
        { key: "d", label: tr("swShifts.otColDay"),
          render: (c) => dayText(c.date, who.lang) },
        { key: "t", label: tr("swShifts.otColTime"), end: true,
          render: (c) => timeOf(c, tr) },
        // What a claim adds to pay is a colleague's pay figure: only
        // those who see that person's pay see it.
        ...(pay ? [{ key: "v", label: tr("swShifts.otColAdds"), end: true,
          render: (c: ClaimRow) => ph(c) === "declined"
            ? tr("swShifts.otNone")
            : <Money value={c.value} size="sm" /> }] : []),
        { key: "s", label: tr("swShifts.otColStatus"), render: (c) => {
          const [word, tone] = waitWord(ph(c), who,
            who.approverOf(c.employeeId), c.employeeId);
          return <Status tone={tone}>{word}</Status>;
        } },
      ]}
      empty={tr("swShifts.otEmpty")} />
  );
}

/** One claim: the figures, who decides, and the decision. */
export function OvertimeRecord(q: { id: string }) {
  const { t: tr } = useLocale();
  const t = useTimeData();
  const { data, state } = useDemo();
  const who = useWho();
  const c = claimsFor(t, who).find((x) => x.id === q.id);
  if (c === undefined) return <Outside />;
  const phase = phaseOf(c, state);
  const decider = who.approverOf(c.employeeId);
  const [word, tone] = waitWord(phase, who, decider, c.employeeId);
  const made = state.timeDecided[c.id];
  const mine = claimsFor(t, who).filter((x) => x.employeeId === c.employeeId);
  const pay = canSeePay(data, state, c.employeeId);
  return (
    <RecordTabs title={`${who.name(c.employeeId)}, ${dayText(c.date,
      who.lang)}`} lede={`${who.jobOf(c.employeeId)}.`}
    back={{ label: tr("swShifts.otTitle"), href: hrefOf("time-off",
      "overtime") }}
    avatar={{ id: c.employeeId, name: who.name(c.employeeId) }}
    status={{ word, tone: tone === "danger" ? "stop" : tone === "info"
      ? "neutral" : tone }}
    history={[{ when: dayText(c.date, who.lang),
      what: tr("swShifts.otWorked", { time: timeOf(c, tr) }) },
    ...(made === undefined ? [] : [{ when: dayText(t.asOf, who.lang),
      what: decidedLine(made, who, dayText(t.asOf, who.lang)) }])]}
    actions={<Buttons id={c.id} text="The claim" phase={phase}
      allowed={who.canDecide(c.employeeId)} />}
    stats={[
      { label: tr("swShifts.otStatOt"), value: hm(c.minutes) },
      ...(pay ? [{ label: phase === "paid" ? tr("swShifts.otStatAdded")
        : tr("swShifts.otStatEst"), value: phase === "declined"
        ? tr("swShifts.otNone") : <Money value={c.value} size="lg" /> }]
        : []),
      { label: tr("swShifts.otColDay"), value: dayText(c.date, who.lang) },
    ]}
    tabs={[
      { id: "claim", label: tr("swShifts.otTabClaim"), render: () => (
        <>
          <KeyValues items={[
            { label: tr("swShifts.otColPerson"), value: <a
              className={s.tapLink}
              href={hrefOf("people", c.employeeId)}>
              {who.name(c.employeeId)}</a> },
            { label: tr("swShifts.otColDay"),
              value: dayText(c.date, who.lang) },
            { label: tr("swShifts.otColTime"), value: timeOf(c, tr) },
            { label: tr("swShifts.otDecidedBy"),
              value: `${who.name(decider)}, ${who.jobOf(decider)}` },
            { label: tr("swShifts.otPaidIn"), value: c.phase === "paid"
              ? tr("swShifts.otRunOct") : tr("swShifts.otRunNov") },
            ...(made === undefined ? [] : [{
              label: tr("swShifts.otDecision"),
              value: decidedLine(made, who, dayText(t.asOf, who.lang)) }]),
          ]} />
          <DeclineReason reason={reasonOf(made)} className={s.note} />
          <p className={s.note}>{tr(NOTE)}</p>
        </>) },
      { id: "month", label: tr("swShifts.otTabTheirs"), render: () => (
        <ul className={s.dayList} aria-label={tr("swShifts.otTabTheirs")}>
          {mine.map((x) => (
            <li key={x.id} className={s.dayRow}>
              <a href={hrefOf("time-off", "overtime", x.id)}>
                {dayText(x.date, who.lang)}</a>
              <span>{timeOf(x, tr)}</span>
              {pay && <span className={s.num}>
                <Money value={x.value} size="sm" /></span>}
            </li>
          ))}
        </ul>) },
    ]} />
  );
}

const crewFor = (t: { crew: CrewRequest[] }, who: Who): CrewRequest[] =>
  t.crew.filter((c) => who.role === "hr" || who.role === "gm" ||
    c.requestedBy === who.me);

/** T31, Crew overtime asked for in advance (LF). */
export function Crew() {
  const { t: tr } = useLocale();
  const t = useTimeData();
  const { state } = useDemo();
  // A crew's estimate is the sum of colleagues' pay: HR and the GM only.
  const pay = state.role === "hr" || state.role === "gm";
  const who = useWho();
  return (
    <FilterList title={tr("swShifts.otCrewTitle")}
      lede={tr("swShifts.otCrewLede")}
      rows={crewFor(t, who)} rowKey={(c) => c.id}
      rowHref={(c) => hrefOf("time-off", "overtime", "crew", c.id)}
      avatar={(c) => ({ id: c.requestedBy, name: who.name(c.requestedBy) })}
      rowActions={(c) => (
        <RowButtons id={c.id} text="The request" phase={crewPhase(c, state)}
          allowed={who.canDecide(c.requestedBy)}
          decider={who.approverOf(c.requestedBy)} />
      )}
      columns={[
        { key: "r", label: tr("swShifts.otColAsked"), render: (c) =>
          who.name(c.requestedBy) },
        { key: "d", label: tr("swShifts.otColDay"),
          render: (c) => dayText(c.date, who.lang) },
        { key: "p", label: tr("swShifts.otColPeople"), end: true,
          render: (c) => tr("swShifts.otPeople", {
            count: c.people.length }) },
        ...(pay ? [{ key: "v", label: tr("swShifts.otColEstimate"),
          end: true,
          render: (c: CrewRequest) =>
            <Money value={c.estimate} size="sm" /> }] : []),
        { key: "s", label: tr("swShifts.otColStatus"), render: (c) => {
          const [word, tone] = waitWord(crewPhase(c, state), who,
            who.approverOf(c.requestedBy), c.requestedBy);
          return <Status tone={tone}>{word}</Status>;
        } },
      ]}
      empty={tr("swShifts.otCrewEmpty")} />
  );
}

export function CrewRecord(q: { id: string }) {
  const { t: tr } = useLocale();
  const t = useTimeData();
  const { data, state } = useDemo();
  const who = useWho();
  const c = crewFor(t, who).find((x) => x.id === q.id);
  if (c === undefined) return <Outside />;
  const phase = crewPhase(c, state);
  const decider = who.approverOf(c.requestedBy);
  const made = state.timeDecided[c.id];
  const [word] = phaseWord(phase, who, decider);
  return (
    <RecordTabs title={tr("swShifts.otCrewRec", {
      day: dayText(c.date, who.lang) })}
      lede={tr("swShifts.otCrewRecLede", { name: who.name(c.requestedBy),
        job: who.jobOf(c.requestedBy), word })}
      back={{ label: tr("swShifts.otCrewTitle"), href: hrefOf("time-off",
        "overtime", "crew") }}
      actions={<Buttons id={c.id} text="The request" phase={phase}
        allowed={data.crewApprovals().some((a) => a.id === c.id &&
          mayDecide(data, state.role, a))} />}
      stats={[
        { label: tr("swShifts.otColPeople"),
          value: String(c.people.length) },
        { label: tr("swShifts.otStatEach"), value: hm(c.minutesEach) },
        ...(state.role === "hr" || state.role === "gm"
          ? [{ label: tr("swShifts.otStatEstNov"), value: <Money
            value={c.estimate} size="lg" /> }] : []),
      ]}
      tabs={[
        { id: "request", label: tr("swShifts.otTabRequest"), render: () => (
          <>
            <KeyValues items={[
              { label: tr("swShifts.otWhy"), value: c.reason },
              { label: tr("swShifts.otColDay"),
                value: dayText(c.date, who.lang) },
              { label: tr("swShifts.otDecidedBy"),
                value: `${who.name(decider)}, ${who.jobOf(decider)}` },
              { label: tr("swShifts.otColStatus"), value: word },
              ...(made === undefined ? [] : [{
                label: tr("swShifts.otDecision"),
                value: decidedLine(made, who, dayText(t.asOf,
                  who.lang)) }]),
            ]} />
            <DeclineReason reason={reasonOf(made)} className={s.note} />
            <p className={s.note}>{tr(NOTE)}</p>
          </>) },
        { id: "people", label: tr("swShifts.otColPeople"), render: () => (
          <ul className={s.dayList} aria-label={tr("swShifts.otColPeople")}>
            {c.people.map((id) => (
              <li key={id} className={s.dayRow}>
                <a className={s.tapLink}
                  href={hrefOf("people", id)}>{who.name(id)}</a>
                <span>{who.jobOf(id)}</span>
                <span className={s.num}>{hm(c.minutesEach)}</span>
              </li>
            ))}
          </ul>) },
      ]} />
  );
}

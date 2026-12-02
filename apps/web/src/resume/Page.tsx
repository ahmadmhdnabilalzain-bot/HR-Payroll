import { useId, useState } from "react";
import { Explainable, text, type Explanation }
  from "../components/explain";
import { hrefOf } from "../demo/route";
import { useDemo } from "../demo/state";
import { personFor } from "../demo/time-off";
import { formatDayMonth } from "../i18n/format";
import { useLocale } from "../i18n/LocaleProvider";
import type { MessageKey } from "../i18n/t";
import b from "../ui/button.module.css";
import { Avatar, Card, SectionHeader, StatusChip, type KitTone }
  from "../ui/kit";
import { useToast } from "../ui/Toast";
import { PageHead } from "../ui/templates";
import type { ViewProps } from "../views";
import { longLeaves, notBack, type LongLeave, type ResumeStatus }
  from "./model";
import { MIN_DAYS_RANGE, minDaysOf } from "./state";
import { Outside } from "../shell/Outside";
import s from "./resume.module.css";

/** The kit tone of each status: the word says it, the tone helps. */
const TONE: Record<ResumeStatus, KitTone> = { "not-back": "critical",
  seen: "info", back: "positive", away: "neutral" };

/** Why a person is expected back on that day (the explain drawer). */
function backExplain(x: LongLeave, name: string, min: number,
  t: (k: MessageKey) => string): Explanation {
  return { id: `resume:${x.key}`, title: t("swW2G.rsExpectedBack"),
    subject: name, summary: "The first working day after the last day " +
      "of leave.", result: { label: t("swW2G.rsExpectedBack"),
      value: text(x.expectedOn) },
    inputs: [
      { label: t("swW2G.rsLeave"),
        value: text(`${x.startDate} to ${x.endDate}`),
        from: x.source === "leave" ? "Leave request, booked"
          : "Absence record" },
      { label: t("swW2G.rsCalDays"), value: { kind: "count", n: x.days,
        text: `${x.days} days` }, from: "Leave dates" },
      { label: t("swW2G.rsLongFrom"), value: { kind: "count", n: min,
        text: `${min} days` }, from: "Company setting" },
      { label: t("swW2G.rsFirstAtt"), value: text(x.seenOn ??
        "None yet"), from: "Attendance log" },
    ],
    rules: [{ text: "Long leave starts at the company's number of " +
      "calendar days; it is a company setting, not a legal rule.",
    status: "convention", statusLabel: null, citation: null }],
    steps: [{ text: `Last day of leave: ${x.endDate}` },
      { text: t("swW2G.rsWeekend") },
      { text: `Expected back: ${x.expectedOn}` }],
    notComputed: ["Public holidays are not read when the date is set."],
    scope: "Company setting" };
}

/**
 * `#/resume`: duty resumption after long leave (gap 15). The expected
 * return day of every long leave, HR's record of the return, and a red
 * flag (a word, weight and border, never colour alone) for a person who
 * is not back. HR records; the General manager reads; IT has no page.
 */
export function BackFromLeave(_p: ViewProps) {
  const { t, lang } = useLocale();
  const { data, state, dispatch } = useDemo();
  const toast = useToast();
  const min = minDaysOf(state);
  const [minText, setMinText] = useState(String(min));
  const headId = useId();
  const helpId = useId();
  if (state.role !== "hr" && state.role !== "gm") {
    return <Outside />;
  }
  const may = state.role === "hr" && !state.readOnly;
  const rows = longLeaves(data, state);
  const late = notBack(rows);
  const last = state.resumePolicy.at(-1);
  const me = personFor(data, state.role);
  const day = (iso: string) => formatDayMonth(iso, lang);
  return (
    <div className={s.frame}>
      <PageHead title={t("resume.title")}
        lede={t("resume.lede", { n: min })} />
      {late.length > 0 && (
        <Card variant="tinted" tone="critical" informational pad="sm">
          <p className={s.flag} role="status" data-testid="resume-flag">
            <StatusChip tone="critical">
              {t("resume.notBack", { n: late.length })}</StatusChip></p>
        </Card>)}
      <Card as="section" labelledBy={headId} container pad="md">
        <SectionHeader id={headId} title={t("resume.minLabel")} />
        {!may && <p className={s.muted}>{t("resume.readOnly")}</p>}
        <form className={s.form} onSubmit={(e) => {
          e.preventDefault();
          dispatch({ type: "resume-policy", minDays: Number(minText),
            by: me, on: data.people.asOf });
          toast.show(t("resume.saved"));
        }}>
          <div className={s.field}>
            <input type="number" inputMode="numeric" min={MIN_DAYS_RANGE.min}
              max={MIN_DAYS_RANGE.max} value={minText} disabled={!may}
              aria-labelledby={`${headId} ${helpId}`}
              onChange={(e) => setMinText(e.target.value)} />
            <span id={helpId} className={s.muted}>
              {t("resume.minHelp")}</span>
          </div>
          {may && <button type="submit" className={`${b.btn} ${b.secondary}`}>
            {t("resume.save")}</button>}
        </form>
        <p className={s.muted}>{last === undefined ? t("resume.noVersion")
          : t("resume.version", { n: last.version, on: last.on })}</p>
      </Card>
      {rows.length === 0 ? (
        <Card variant="flat" informational pad="md">
          <p className={s.muted}>{t("resume.none")}</p>
        </Card>
      ) : (
        <ul className={s.list} data-testid="resume-list">
          {rows.map((x) => (
            <Row key={x.key} x={x} may={may} min={min} day={day} />))}
        </ul>
      )}
    </div>
  );
}

function Row(p: { x: LongLeave; may: boolean; min: number;
  day: (iso: string) => string }) {
  const { t, lang } = useLocale();
  const { data, state, dispatch } = useDemo();
  const toast = useToast();
  const { x } = p;
  const [on, setOn] = useState(x.seenOn ?? x.expectedOn);
  const [note, setNote] = useState("");
  const name = data.employee(x.employeeId).name;
  const me = personFor(data, state.role);
  const status = x.status === "back" ? t("resume.statusBack",
    { date: p.day(x.mark!.on) }) : x.status === "seen"
    ? t("resume.statusSeen", { date: p.day(x.seenOn!) })
    : x.status === "away" ? t("resume.statusAway")
      : t("resume.statusNotBack");
  return (
    <li className={s.item} data-testid={`resume-row-${x.key}`}
      data-status={x.status}>
      <Card container variant="flat" pad="sm" className={s.row}>
        <div className={s.who}>
          <Avatar id={x.employeeId} name={name[lang]} size={32} />
          <a className={s.name} href={hrefOf("people", x.employeeId)}>
            {name[lang]}</a>
        </div>
        <span>{t("resume.leaveDates", { from: p.day(x.startDate),
          to: p.day(x.endDate), days: x.days })}</span>
        <span>{t("resume.colBack")}:{" "}
          <Explainable explanation={backExplain(x, name.en, p.min, t)}>
            {p.day(x.expectedOn)}</Explainable></span>
        <StatusChip tone={TONE[x.status]}>{status}</StatusChip>
        {p.may && x.status !== "back" && x.status !== "away" && (
          <form className={s.act} onSubmit={(e) => {
            e.preventDefault();
            dispatch({ type: "resume-confirm", key: x.key,
              employeeId: x.employeeId, on, note, by: me, role: state.role,
              at: data.people.asOf });
            toast.show(t("resume.confirmed"));
          }}>
            <label className={s.field}>{t("resume.backOn")}
              <input type="date" value={on} min={x.startDate}
                max={data.people.asOf}
                onChange={(e) => setOn(e.target.value)} /></label>
            <label className={s.field}>{t("resume.note")}
              <input type="text" value={note} maxLength={200}
                onChange={(e) => setNote(e.target.value)} /></label>
            <button type="submit" className={`${b.btn} ${b.primary}`}>
              {t("resume.confirm")}</button>
          </form>
        )}
        {p.may && x.status === "back" && (
          <div className={s.act}>
            <button type="button" className={`${b.btn} ${b.secondary}`}
              onClick={() => {
                dispatch({ type: "resume-undo", key: x.key, by: me,
                  at: data.people.asOf });
                toast.show(t("resume.undone"));
              }}>{t("resume.undo")}</button>
          </div>
        )}
      </Card>
    </li>
  );
}

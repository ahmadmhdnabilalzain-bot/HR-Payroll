import { useState } from "react";
import { hrefOf } from "../../demo/route";
import { useLocale } from "../../i18n/LocaleProvider";
import type { MessageKey } from "../../i18n/t";
import { checkClash, type ClashKind } from "./clash";
import { clashRulesOf } from "./source";
import { Card, SectionHeader } from "../../ui/kit";
import { Basis, ClashNotes, Page, Strip, useOps } from "./ui";
import s from "./ops.module.css";

const KINDS: readonly { id: ClashKind; label: MessageKey }[] = [
  { id: "meeting", label: "swIntelOps.clashKindMeeting" },
  { id: "shift", label: "swIntelOps.clashKindShift" },
  { id: "deadline", label: "swIntelOps.clashKindDeadline" },
  { id: "drill", label: "swIntelOps.clashKindDrill" }];

/**
 * `#/intel/clash`: try a date, a time and the people, and see what the
 * company's own calendar says. The same function sits behind the
 * 1-on-1 date, the task deadline and the roll-call drill.
 */
export function ClashPage() {
  const c = useOps();
  const { t } = useLocale();
  const rules = clashRulesOf(c);
  const [kind, setKind] = useState<ClashKind>("meeting");
  const [date, setDate] = useState("");
  const [start, setStart] = useState("");
  const [end, setEnd] = useState("");
  const [who, setWho] = useState<string[]>([]);
  const people = c.viewer.role === "manager"
    ? c.staff.filter((p) => c.viewer.reports.has(p.id)) : c.staff;
  const warnings = date === "" ? [] : checkClash({ date,
    start: start || undefined, end: end || undefined, kind, who }, rules);
  const r = rules.ramadan;
  const setupWord = t("swIntelOps.clashSetup");
  const [basisA, basisB] = t("swIntelOps.clashBasis",
    { setup: "\u0001" }).split("\u0001");
  return (
    <Page id="intel-clash" title={t("swIntelOps.clashTitle")}
      lede={t("swIntelOps.clashLede")}>
      <Strip items={[[t("swIntelOps.clashStripHolidays"),
        rules.holidays.length],
      [t("swIntelOps.ramadanDates"), r === null
        ? t("swIntelOps.clashNone") : t("swIntelOps.cmnRange",
          { from: r.from, to: r.to })],
      [t("swIntelOps.prayerWindow"), rules.prayer.on &&
        rules.prayer.start !== "" ? t("swIntelOps.cmnRange",
          { from: rules.prayer.start, to: rules.prayer.end })
        : t("swIntelOps.clashNotSet")]]} />
      <Card as="section" labelledBy="clash-try" container>
        <SectionHeader level={2} id="clash-try"
          title={t("swIntelOps.clashTry")} />
        <div className={s.row}>
          <label className={s.field}><span>{t("swIntelOps.clashWhat")}</span>
            <select className={s.input} value={kind}
              onChange={(e) => setKind(e.target.value as ClashKind)}>
              {KINDS.map((k) => (
                <option key={k.id} value={k.id}>{t(k.label)}</option>))}
            </select></label>
          <label className={s.field}><span>{t("swIntelOps.cmnDate")}</span>
            <input type="date" className={s.input} value={date}
              onChange={(e) => setDate(e.target.value)} /></label>
          <label className={s.field}><span>{t("swIntelOps.clashStarts")}</span>
            <input type="time" className={s.input} value={start}
              onChange={(e) => setStart(e.target.value)} /></label>
          <label className={s.field}><span>{t("swIntelOps.clashEnds")}</span>
            <input type="time" className={s.input} value={end}
              onChange={(e) => setEnd(e.target.value)} /></label>
        </div>
        <fieldset className={s.group}>
          <legend className={s.groupTitle}>
            {t("swIntelOps.clashPeople")}</legend>
          <ul className={s.names}>
            {people.slice(0, 12).map((p) => (
              <li key={p.id}>
                <label className={s.check}>
                  <input type="checkbox" checked={who.includes(p.id)}
                    onChange={(e) => setWho(e.target.checked
                      ? [...who, p.id] : who.filter((x) => x !== p.id))} />
                  {p.name.en}
                </label>
              </li>))}
          </ul>
        </fieldset>
        {date === "" ? <p className={s.muted}>{t("swIntelOps.clashPick")}</p>
          : warnings.length === 0 ? (
            <p role="status">{t("swIntelOps.clashNothing")}</p>)
            : <ClashNotes warnings={warnings} name={c.name} />}
      </Card>
      <Basis linked={c.viewer.role === "hr"}>{c.viewer.role === "hr" ? (
        <>{basisA}<a href={hrefOf("intel", "ops-settings")}>{setupWord}</a>
          {basisB}</>)
        : t("swIntelOps.clashBasis", { setup: setupWord })}</Basis>
    </Page>
  );
}

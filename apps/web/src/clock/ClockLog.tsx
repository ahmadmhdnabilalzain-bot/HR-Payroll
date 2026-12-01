import { useState } from "react";
import type { CaptureMode } from "@payroll/time-client/clock";
import { hhmmOf, type ClockEvent, type PhotoAccess }
  from "../demo/clock-state";
import { useDemo } from "../demo/state";
import { useLocale } from "../i18n/LocaleProvider";
import type { MessageKey } from "../i18n/t";
import { hrefOf } from "../demo/route";
import { personFor } from "../demo/time-off";
import { useWho } from "../time/shared";
import b from "../ui/button.module.css";
import { Avatar } from "../ui/Avatar";
import { Card, SectionHeader } from "../ui/kit";
import { LinkItem } from "../ui/RowLink";
import { PageHead, Sheet } from "../ui/templates";
import { VAULT } from "./ports";
import { mayOpenPhoto, todayOf } from "./model";
import s from "./clock.module.css";
import v from "./ClockLog.module.css";

const MODES: [CaptureMode, MessageKey][] = [["off", "swMisc.clockModeOff"],
  ["photo", "swMisc.clockModePhoto"],
  ["photo+location", "swMisc.clockModePhotoPlace"]];
const ACCESS: [PhotoAccess, MessageKey][] = [
  ["hr", "swMisc.clockAccessHr"], ["hr-gm", "swMisc.clockAccessHrGm"],
  ["hr-manager", "swMisc.clockAccessHrManager"]];
const KIND = { in: "swMisc.clockKindIn", out: "swMisc.clockKindOut",
  "break-start": "swMisc.clockKindBreakStart",
  "break-end": "swMisc.clockKindBreakEnd" } as const satisfies
  Record<string, MessageKey>;

/** Settings for the capture: off, photo, or photo and location. */
function Settings() {
  const { data, state, dispatch } = useDemo();
  const { t } = useLocale();
  const cur = state.clockSetting;
  const [mode, setMode] = useState<CaptureMode>(cur.mode);
  const [days, setDays] = useState(cur.retentionDays === null ? ""
    : String(cur.retentionDays));
  const [access, setAccess] = useState<PhotoAccess>(cur.access);
  const [err, setErr] = useState<string | null>(null);
  const save = (): void => {
    if (mode !== "off" && days === "") {
      setErr(t("swMisc.clockChooseRetention"));
      return;
    }
    setErr(null);
    dispatch({ type: "clock-setting", setting: { mode, access,
      retentionDays: days === "" ? null : Number(days) } });
  };
  return (
    <Card as="section" labelledBy="clk-set" pad="md" className={v.settings}>
      <SectionHeader level={2} id="clk-set"
        title={t("swMisc.clockCaptureTitle")} />
      <p className={s.muted}>{t("swMisc.clockCaptureNote")}</p>
      <label className={s.field}>{t("swMisc.clockCapture")}
        <select value={mode} onChange={(e) =>
          setMode(e.target.value as CaptureMode)}>
          {MODES.map(([v, l]) => (
            <option key={v} value={v}>{t(l)}</option>))}
        </select></label>
      <label className={s.field}>{t("swMisc.clockKeepPhotos")}
        <select value={days} onChange={(e) => setDays(e.target.value)}>
          <option value="">{t("swMisc.clockChooseRetentionOption")}</option>
          {data.clock.retentionChoices.map((d) => (
            <option key={d} value={d}>
              {t("swMisc.clockDays", { count: d })}</option>))}
        </select></label>
      <label className={s.field}>{t("swMisc.clockWhoMayOpen")}
        <select value={access} onChange={(e) =>
          setAccess(e.target.value as PhotoAccess)}>
          {ACCESS.map(([v, l]) => (
            <option key={v} value={v}>{t(l)}</option>))}
        </select></label>
      {err !== null && <p className={s.note} role="alert">{err}</p>}
      <div className={s.row}>
        <button type="button" className={`${b.btn} ${b.primary}`}
          onClick={save}>{t("swMisc.clockSaveSetting")}</button>
      </div>
    </Card>
  );
}

/**
 * Clock events today. HR sees the exceptions (away from a site, no photo
 * or place) and, by default, the photos; a manager sees the team's
 * events with the site's name and nothing else; every opening of a
 * photo is written to the audit trail.
 */
export function ClockLog() {
  const { data, state, dispatch } = useDemo();
  const { t } = useLocale();
  const who = useWho();
  const [shown, setShown] = useState<{ url: string; label: string } | null>(
    null);
  const hr = state.role === "hr";
  const may = mayOpenPhoto(state.role, state.clockSetting.access);
  const me = personFor(data, state.role);
  const date = todayOf(data);
  const rows = state.clockEvents.filter((e) => !e.undone && !e.queued &&
    e.date === date && who.visible.has(e.employeeId));
  const open = async (e: ClockEvent): Promise<void> => {
    if (e.photoRef === null) return;
    const got = await VAULT.get(e.photoRef);
    if (got === null) return;
    dispatch({ type: "clock-photo-view", eventId: e.id, by: me, on: date });
    setShown({ url: got.dataUrl, label: got.meta.label });
  };
  const flag = (e: ClockEvent): string => [
    e.away ? t("swMisc.clockFlagAway") : "",
    e.gaps.length > 0 ? t("swMisc.clockFlagGaps") : "",
    e.queued ? t("swMisc.clockWaitingToSend") : ""].filter((x) => x !==
      "").join(", ");
  return (
    <div className={s.page}>
      <PageHead title={t("swMisc.clockLogTitle")}
        lede={t("swMisc.clockLogLede")} />
      <div className={v.cols}>
      {hr && <Settings />}
      <Card as="section" labelledBy="clk-rows" pad="md"
        className={v.events} informational={rows.length === 0}>
        <SectionHeader level={2} id="clk-rows" title={t("swMisc.clockToday")} />
        {rows.length === 0 ? <p className={s.muted}>
          {t("swMisc.clockNoEvents")}</p> : (
          <ul className={`${s.events} ${v.list}`}>
            {rows.map((e) => (
              <LinkItem key={e.id} className={v.row}
                href={hrefOf("time-off", "attendance")}>
                <Avatar id={e.employeeId} name={who.name(e.employeeId)}
                  size={32} />
                <span>{who.name(e.employeeId)}: {t(KIND[e.kind])}{" "}
                  {hhmmOf(e.minute)}{e.placeName !== null
                    ? `, at ${e.placeName}` : ""}
                {hr && flag(e) !== "" ? ` (${flag(e)})` : ""}</span>
                {may && e.photoRef !== null && (
                  <button type="button" className={`${b.btn} ${b.quiet}`}
                    onClick={() => void open(e)}>
                    {t("swMisc.clockOpenPhoto")}</button>)}
              </LinkItem>))}
          </ul>)}
        {!may && <p className={s.muted}>{t("swMisc.clockPhotosHrOnly")}</p>}
      </Card>
      </div>
      <Sheet open={shown !== null} title={t("swMisc.clockPhotoTitle")}
        onClose={() => setShown(null)}>
        {shown !== null && (
          <div className={s.stack}>
            <img className={s.shot} src={shown.url} alt={shown.label} />
            <p className={s.muted}>{t("swMisc.clockOpeningLogged",
              { label: shown.label })}</p>
          </div>)}
      </Sheet>
    </div>
  );
}

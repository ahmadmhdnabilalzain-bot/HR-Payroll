import { useEffect, useRef, useState } from "react";
import type { ClockKind, Gap, Geofence } from "@payroll/time-client/clock";
import { useDemo } from "../demo/state";
import { useLocale } from "../i18n/LocaleProvider";
import type { MessageKey } from "../i18n/t";
import b from "../ui/button.module.css";
import { Sheet } from "../ui/templates";
import { captureOnce, type Captured } from "./flow";
import { captureRules, todayOf } from "./model";
import { browserCamera, browserPlace, DeviceError, VAULT,
  type CameraSession } from "./ports";
import { hhmmOf, minuteOf, type DemoFix } from "../demo/clock-state";
import { decideClockIn } from "@payroll/time-client/clock";
import { distanceBand as bandOf } from "@payroll/contract";
import { demoFixToFix } from "./demo-fix";
import { checkAgainst, effectiveRule, sitePlan, whoFor, type GeoCheck,
  type GeoFields } from "./geo-rules";
import s from "./clock.module.css";

/** The first-use notice: what is recorded, who sees it, how to say no. */
export function NoticeSheet(p: { open: boolean; employeeId: string;
  onDone(agreed: boolean): void; onClose(): void }) {
  const { data, state, dispatch } = useDemo();
  const { t } = useLocale();
  const set = state.clockSetting;
  const lines = data.clock.notice(set.retentionDays ??
    data.clock.defaultRetentionDays, set.mode);
  const answer = (agreed: boolean): void => {
    dispatch({ type: "clock-consent", employeeId: p.employeeId, agreed,
      on: todayOf(data), noticeVersion: data.clock.noticeVersion });
    p.onDone(agreed);
  };
  return (
    <Sheet open={p.open} title={t("swMisc.clockNoticeTitle")}
      onClose={p.onClose}>
      <div className={s.stack}>
        {lines.map((l) => <p key={l} className={s.muted}>{l}</p>)}
        <p className={s.note}>{t("swMisc.clockQuestions", {
          review: data.clock.noticeReview,
          questions: data.clock.questions.join(" ") })}</p>
        <div className={s.row}>
          <button type="button" className={`${b.btn} ${b.primary} ${s.tall}`}
            onClick={() => answer(true)}>
            {t("swMisc.clockAgree")}</button>
          {set.mode !== "off" && (
            <button type="button"
              className={`${b.btn} ${b.secondary} ${s.tall}`}
              onClick={() => answer(false)}>
              {t("swMisc.clockWithoutPhoto")}</button>)}
        </div>
      </div>
    </Sheet>
  );
}

export interface Taken { captured: Captured; time: string }

const WORD: Record<ClockKind, MessageKey> = {
  in: "swMisc.clockWordIn", out: "swMisc.clockWordOut",
  "break-start": "swMisc.clockWordBreakStart",
  "break-end": "swMisc.clockWordBreakEnd" };

const DEMO_FIXES: readonly DemoFix[] = ["hq-inside", "hq-180m",
  "branch-inside", "denied"];
const FIX_WORD: Record<DemoFix, MessageKey> = {
  "hq-inside": "geofence.demoInside", "hq-180m": "geofence.demoHq180",
  "branch-inside": "geofence.demoBranch", denied: "geofence.demoDenied" };

/** Where the fix put the person, in the words the screen uses. */
export function placeWords(g: Geofence,
  t: (k: "geofence.placeAt" | "geofence.placeAway" |
    "geofence.placeNone", v?: Record<string, string>) => string): string {
  return g.kind === "at" ? t("geofence.placeAt", { site: g.place.name })
    : g.kind === "away" ? t("geofence.placeAway")
    : t("geofence.placeNone");
}

/**
 * The live front camera for one logged arrival or departure: a still with
 * the time and site written on it, one location fix, then a reason
 * from a list when the person is away from a site or something was
 * missing. The clock event is recorded whatever the camera or the
 * location said. With geofence on, the place is the demo's choice, checked
 * against the sites the person's rules cover, before anything is kept.
 */
export function CaptureSheet(p: { kind: ClockKind; employeeId: string;
  onClose(): void; onRecord(t: {
    captured: Captured; time: string; awayReason: string | null;
    gapReason: string | null; geo?: GeoFields | null; gaps?: Gap[] }): void }) {
  const { data, state, dispatch } = useDemo();
  const { t } = useLocale();
  const rules = captureRules(state, p.employeeId);
  const wantsCamera = rules.photo(p.kind);
  const cam = useRef<CameraSession | null>(null);
  const video = useRef<HTMLVideoElement>(null);
  const [cameraGap, setCameraGap] = useState<Gap | null>(null);
  const [live, setLive] = useState(false);
  const [busy, setBusy] = useState(false);
  const [taken, setTaken] = useState<Captured | null>(null);
  const [still, setStill] = useState<string | null>(null);
  const [away, setAway] = useState("");
  const [gap, setGap] = useState("");
  const time = hhmmOf(minuteOf(state.clockNow));
  const online = state.clockOnline;
  // Geofence (spec C5): only arrivals and departures are checked.
  const geoOn = state.featureOn.geofence &&
    (p.kind === "in" || p.kind === "out");
  const fix = geoOn ? demoFixToFix(state.clockGeo.demoFix,
    data.clock.places) : null;
  const check: GeoCheck | null = geoOn ? checkAgainst(fix, sitePlan(
    data.clock.places, state.clockGeo.rules, whoFor(data, p.employeeId,
      todayOf(data)))) : null;
  const ruleNow = check === null ? "flag" : effectiveRule(check.rule,
    state.clockGeo.refuseOutside);
  const decision = check === null ? null : decideClockIn(ruleNow,
    check.placement, away !== "");
  const geoGaps: Gap[] = check !== null && fix === null
    ? ["location-refused"] : [];
  const geoReason = check !== null && check.placement.kind !== "inside" &&
    ruleNow === "reason";
  const geoFields: GeoFields | null = check === null || decision === null
    ? null : {
      placeId: check.placeId, placeName: check.placeName,
      away: check.outcome === "outside",
      awayReason: geoReason && away !== "" ? away : null,
      distanceBand: check.placement.kind === "outside"
        ? bandOf(check.placement.distanceM) : null,
      accuracyM: check.accuracyM, geoRule: ruleNow,
      geoOutcome: check.outcome,
      geoFlagged: decision.action === "allow" && decision.flagged,
    };
  useEffect(() => {
    if (!wantsCamera) return undefined;
    let dead = false;
    browserCamera.open().then((c) => {
      if (dead) { c.stop(); return; }
      cam.current = c;
      setLive(true);
      if (video.current !== null) video.current.srcObject = c.stream;
    }).catch((e: unknown) => setCameraGap(e instanceof DeviceError &&
      e.why === "refused" ? "camera-refused" : "no-camera"));
    return () => {
      dead = true;
      cam.current?.stop();
      cam.current = null;
    };
  }, [wantsCamera]);
  useEffect(() => {
    if (live && video.current !== null && cam.current !== null) {
      video.current.srcObject = cam.current.stream;
    }
  }, [live]);
  const take = async (): Promise<void> => {
    setBusy(true);
    const c = await captureOnce({ kind: p.kind,
      rules: geoOn ? { ...rules, place: () => false } : rules,
      places: data.clock.places, time, deviceTime: !online,
      camera: cam.current, cameraGap,
      ...(geoOn ? { geoSite: check !== null &&
        check.placement.kind === "inside" ? check.placeName : null }
        : {}) },
    rules.place(p.kind) && !geoOn ? browserPlace : null, VAULT);
    if (c.photoRef !== null) {
      setStill((await VAULT.get(c.photoRef))?.dataUrl ?? null);
    }
    cam.current?.stop();
    setLive(false);
    setTaken(c);
    setBusy(false);
  };
  const needAway = !geoOn && taken?.geo.kind === "away";
  const needGap = taken !== null && (taken.gaps.length > 0 ||
    geoGaps.length > 0);
  const geoReady = decision !== null && decision.action === "allow";
  const ready = taken !== null && (check !== null ? geoReady
    : (!needAway || away !== "")) && (!needGap || gap !== "");
  const geoText = (c: GeoCheck): string => {
    const site = c.placeName;
    const pl = c.placement;
    if (pl.kind === "inside") return t("geofence.youAreAt", { site });
    if (pl.kind === "outside") {
      const band = bandOf(pl.distanceM);
      const word = band === "under-50" ? t("geofence.bandUnder50")
        : band === "50-200" ? t("geofence.band50to200")
        : band === "200-500" ? t("geofence.band200to500")
        : t("geofence.bandOver500");
      return t("geofence.youAreOutside", { band: word, site });
    }
    if (pl.kind === "unreliable") return t("geofence.unreliable", { site });
    return t("geofence.noRead", { site });
  };
  return (
    <Sheet open title={t(WORD[p.kind])} onClose={p.onClose}>
      <div className={s.stack}>
        <p className={s.muted}>{t(online ? "swMisc.clockPhotoTimeDemo"
          : "swMisc.clockPhotoTimeNoSignal", { time })}</p>
        {geoOn && check !== null && (
          <p className={s.big} role="status">{geoText(check)}</p>)}
        {geoOn && check !== null && decision?.action === "refuse" && (
          <>
            <p className={s.note} role="alert">{t("geofence.refused",
              { site: check.placeName })}</p>
            <div className={s.row}>
              <button type="button"
                className={`${b.btn} ${b.secondary} ${s.tall}`}
                onClick={() => { p.onClose();
                  location.hash = "#/me/attendance"; }}>
                {t("geofence.requestCorrection")}</button>
            </div>
          </>)}
        {geoOn && geoReason && (
          <label className={s.field}>{t("geofence.reasonLabel",
            { site: check?.placeName ?? "" })}
            <select value={away} onChange={(e) =>
              setAway(e.target.value)}>
              <option value="">{t("geofence.chooseReason")}</option>
              {data.clock.awayReasons.map((r) => (
                <option key={r.id} value={r.id}>{r.label}</option>))}
            </select></label>)}
        {geoOn && check !== null && decision?.action === "allow" &&
          decision.flagged && (
          <p className={s.note} role="status">{t("geofence.flagNote")}</p>)}
        {geoOn && (
          <>
            <label className={s.field}>{t("geofence.demoLocation")}
              <select value={state.clockGeo.demoFix} onChange={(e) =>
                dispatch({ type: "geo-demo-fix",
                  demoFix: e.target.value as DemoFix })}>
                {DEMO_FIXES.map((f) => (
                  <option key={f} value={f}>{t(FIX_WORD[f])}</option>))}
              </select></label>
            <p className={s.muted}>{t("geofence.privacy")}</p>
          </>)}
        {wantsCamera && taken === null && (
          <>
            {live && <video ref={video} className={s.video} autoPlay muted
              playsInline aria-label={t("swMisc.clockLiveCamera")} />}
            {!live && cameraGap === null && <p className={s.muted}
              role="status">{t("swMisc.clockOpeningCamera")}</p>}
            {cameraGap !== null && <p className={s.note} role="status">
              {t(cameraGap === "camera-refused"
                ? "swMisc.clockCameraRefused" : "swMisc.clockNoCamera")}
              {" "}{t("swMisc.clockStillLog")}</p>}
          </>)}
        {still !== null && <img className={s.shot} src={still}
          alt={t("swMisc.clockPhotoAlt")} />}
        {taken !== null && (
          <p className={s.note} role="status">{geoOn ? "" :
            `${placeWords(taken.geo, t)}.`}{" "}
            {taken.photoRef !== null ? t("swMisc.clockPhotoTaken")
              : t("swMisc.clockNoPhoto")}</p>)}
        <p className={s.muted}>{t("swMisc.clockPhotoRecord")}</p>
        {taken === null ? (
          <div className={s.row}>
            <button type="button" disabled={busy ||
              (wantsCamera && !live && cameraGap === null)}
            className={`${b.btn} ${b.primary} ${s.tall}`}
            onClick={() => void take()}>
              {wantsCamera && cameraGap === null
                ? t("swMisc.clockTakePhotoAnd",
                  { action: t(WORD[p.kind]).toLowerCase() })
                : t(WORD[p.kind])}</button>
          </div>) : (
          <>
            {needAway && (
              <label className={s.field}>{t("swMisc.clockAwayReason")}
                <select value={away} onChange={(e) =>
                  setAway(e.target.value)}>
                  <option value="">{t("swMisc.clockChooseReason")}</option>
                  {data.clock.awayReasons.map((r) => (
                    <option key={r.id} value={r.id}>{r.label}</option>))}
                </select></label>)}
            {needGap && (
              <label className={s.field}>{t("swMisc.clockGapReason")}
                <select value={gap} onChange={(e) =>
                  setGap(e.target.value)}>
                  <option value="">{t("swMisc.clockChooseReason")}</option>
                  {data.clock.gapReasons.map((r) => (
                    <option key={r.id} value={r.id}>{r.label}</option>))}
                </select></label>)}
            <div className={s.row}>
              <button type="button" disabled={!ready}
                className={`${b.btn} ${b.primary} ${s.tall}`}
                onClick={() => p.onRecord({ captured: taken, time,
                  awayReason: needAway || geoReason ? away : null,
                  gapReason: needGap ? gap : null,
                  geo: geoFields,
                  gaps: [...taken.gaps, ...geoGaps] })}>
                {t("swMisc.clockConfirmAction",
                  { action: t(WORD[p.kind]).toLowerCase() })}</button>
            </div>
          </>)}
      </div>
    </Sheet>
  );
}

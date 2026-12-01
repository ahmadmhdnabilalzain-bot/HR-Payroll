import { useEffect, useState, type ReactNode } from "react";
import { distanceBand as bandOf } from "@payroll/contract";
import {
  nextKinds,
  undoOpen,
  undoSecondsLeft,
  type ClockKind,
} from "@payroll/time-client/clock";
import { minuteOf, type ClockDraft } from "../demo/clock-state";
import { useDemo } from "../demo/state";
import { useToast } from "../ui/Toast";
import { captureRules, dayView, meOf, todayOf, type DayView } from "./model";
import { CaptureSheet, NoticeSheet } from "./Sheets";

export const WORDS: Record<ClockKind, string> = { in: "Log arrival",
  out: "Log departure", "break-start": "Start break",
  "break-end": "End break" };

const PAST: Record<ClockKind, string> = { in: "Arrival logged",
  out: "Departure logged", "break-start": "Break started",
  "break-end": "Break ended" };

/** Wall-clock ms, ticking each second only while something may be undone. */
function useNowMs(active: boolean): number {
  const [now, setNow] = useState(() => performance.now());
  useEffect(() => {
    if (!active) return undefined;
    setNow(performance.now());
    const t = setInterval(() => setNow(performance.now()), 1000);
    return () => clearInterval(t);
  }, [active]);
  return now;
}

export interface ClockActions {
  me: string;
  view: DayView;
  kinds: readonly ClockKind[];
  begin(kind: ClockKind): void;
  /** The last event, when it may still be taken back, and seconds left. */
  undo: { id: string; seconds: number } | null;
  takeBack(): void;
  sheets: ReactNode;
}

/**
 * Everything the card and the phone button share: the day, the next
 * allowed events, the notice at first use, the capture sheet and the
 * two-minute undo. One path, so both places behave the same.
 */
export function useClockActions(): ClockActions {
  const { data, state, dispatch } = useDemo();
  const toast = useToast();
  const me = meOf(data, state);
  const date = todayOf(data);
  const view = dayView(data, state, me, date);
  const last = state.clockEvents.find((e) => e.employeeId === me &&
    !e.undone);
  const openUndo = last !== undefined && undoOpen(last.madeMs,
    performance.now(), data.clock.undoSeconds);
  const now = useNowMs(openUndo);
  const [notice, setNotice] = useState<ClockKind | null>(null);
  const [capture, setCapture] = useState<ClockKind | null>(null);
  const record = (kind: ClockKind, x: Partial<ClockDraft>): void => {
    dispatch({ type: "clock-event", draft: { employeeId: me, date, kind,
      minute: minuteOf(state.clockNow), madeMs: performance.now(),
      via: matchMedia("(max-width: 767px)").matches ? "phone" : "laptop",
      placeId: null, placeName: null, away: false, awayReason: null,
      distanceBand: null, accuracyM: null, photoRef: null, gaps: [],
      gapReason: null, geoRule: null, geoOutcome: null, geoFlagged: false,
      ...x } });
    toast.show(`${PAST[kind]}, ${state.clockNow}.`);
  };
  const go = (kind: ClockKind, answered?: boolean): void => {
    const r = captureRules(state, me, answered);
    if (r.photo(kind) || r.place(kind)) setCapture(kind);
    else {
      // A wanted photo with no agreement is flagged for HR, not blocked.
      const wanted = state.clockSetting.mode !== "off" &&
        (kind === "in" || kind === "out") && !r.agreed;
      record(kind, wanted ? { gaps: ["not-agreed"],
        gapReason: "not-agreed" } : {});
    }
  };
  const begin = (kind: ClockKind): void => {
    if (state.clockConsent[me] === undefined) setNotice(kind);
    else go(kind);
  };
  const sheets = (
    <>
      {notice !== null && (
        <NoticeSheet open employeeId={me} onClose={() => setNotice(null)}
          onDone={(agreed) => { const k = notice; setNotice(null);
            go(k, agreed); }} />)}
      {capture !== null && (
        <CaptureSheet kind={capture} employeeId={me}
          onClose={() => setCapture(null)}
          onRecord={(t) => {
            const g = t.captured.geo;
            // With geofence on the sheet has checked the place already;
            // only what it decided is kept, never the reading itself.
            record(capture, t.geo !== undefined && t.geo !== null
              ? { photoRef: t.captured.photoRef, ...t.geo,
                gaps: t.gaps ?? [], gapReason: t.gapReason }
              : { photoRef: t.captured.photoRef,
                placeId: g.kind === "at" ? g.place.id : null,
                placeName: g.kind === "at" ? g.place.name : null,
                away: g.kind === "away", awayReason: t.awayReason,
                distanceBand: g.kind === "unknown" ? null
                  : bandOf(g.distanceM),
                accuracyM: t.captured.accuracyM,
                gaps: t.captured.gaps, gapReason: t.gapReason });
            setCapture(null);
          }} />)}
    </>
  );
  return { me, view, kinds: nextKinds(view.phase), begin, sheets,
    undo: last !== undefined && openUndo ? { id: last.id,
      seconds: undoSecondsLeft(last.madeMs, now, data.clock.undoSeconds) }
      : null,
    takeBack: () => {
      if (last === undefined) return;
      dispatch({ type: "clock-undo", id: last.id,
        nowMs: performance.now() });
      toast.show("Taken back.");
    } };
}

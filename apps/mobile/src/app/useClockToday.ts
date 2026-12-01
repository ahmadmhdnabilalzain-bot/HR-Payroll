import { useState } from "react";
import { minuteOfDay } from "../core/clock";
import type { ClockKind, TodayView } from "../core/views";
import { useApp, usePersonId } from "./AppContext";
import { useCached, type Loaded } from "./useCached";

export interface ClockToday {
  /** The fresh punch result if any, else the cached or live day. */
  view: TodayView | null;
  /** The kind being punched right now, or null. */
  busy: ClockKind | null;
  /** The message of the last failed punch, or null. */
  error: string | null;
  punch: (kind: ClockKind) => Promise<void>;
  /** True when the day came from the saved copy and nothing punched. */
  offline: boolean;
  /** The load state, for LoadState (loading and load errors). */
  load: Loaded<TodayView>;
}

/** The signed-in person's day, with punches; shared by Home and Today. */
export function useClockToday(): ClockToday {
  const { api, clock } = useApp();
  const personId = usePersonId();
  const load = useCached(`today:${personId}`, () => api.today(personId));
  const [fresh, setFresh] = useState<
    { personId: string; view: TodayView } | null>(null);
  const [busy, setBusy] = useState<ClockKind | null>(null);
  const [error, setError] = useState<string | null>(null);

  const own = fresh !== null && fresh.personId === personId
    ? fresh.view : null;
  const view = own ?? (load.status === "ready" ? load.data : null);
  const offline = load.status === "ready" && load.offline && own === null;

  async function punch(kind: ClockKind): Promise<void> {
    setBusy(kind);
    setError(null);
    try {
      const next = await api.punch(personId, kind, minuteOfDay(clock));
      setFresh({ personId, view: next });
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(null);
    }
  }

  return { view, busy, error, punch, offline, load };
}

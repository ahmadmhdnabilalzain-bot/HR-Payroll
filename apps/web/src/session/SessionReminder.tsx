import { useCallback, useEffect, useMemo, useRef } from "react";
import { useOptionalApi } from "../api/ApiProvider";
import { useSignOut } from "../demo/actions";
import { useDemo } from "../demo/state";
import { useSessionClock } from "./clock";
import { IdleDialog } from "./IdleDialog";
import type { EndReason } from "./machine";
import { clearSince, ensureSince } from "./since";
import { sessionSettings } from "./settings";
import { useIdle } from "./useIdle";

/**
 * The idle reminder. Mounted once, above the whole app (main.tsx), and
 * silent unless a person is signed in and the tenant has it on.
 *
 * After a stretch with no activity it asks "Still there?". While that
 * is up, amounts are hidden (the Hide amounts switch, turned on only if
 * it was off); staying turns it back to what it was. When the countdown
 * runs out, or the person says so, the app signs out: the demo state
 * as the Sign out menu item does, and, where an API client is mounted,
 * its `logout` too (a failed logout never holds the sign-out back).
 * Another tab ending the session ends this one without a second logout.
 * The mask goes back to what it was on every way out, so the next
 * person to sign in finds the switch as the last person set it.
 */
export function SessionReminder(p: {
  /** Clears the session at the server; default: the mounted API's. */
  logout?: () => Promise<void>;
}) {
  const { state, dispatch } = useDemo();
  const signOut = useSignOut();
  const api = useOptionalApi();
  const cfg = useMemo(() => sessionSettings(), []);
  const clock = useSessionClock();
  const on = state.signedIn && cfg.enabled && clock !== null;
  const logout = p.logout ?? (api === null ? undefined
    : () => api.logout());

  const hide = useRef(state.hideAmounts);
  hide.current = state.hideAmounts;
  const masked = useRef(false);
  const unmask = useCallback((): void => {
    if (!masked.current) return;
    masked.current = false;
    if (hide.current) dispatch({ type: "toggle-amounts" });
  }, [dispatch]);

  const latest = useRef({ signOut, logout, unmask });
  latest.current = { signOut, logout, unmask };
  const onEnd = useCallback((reason: EndReason): void => {
    const l = latest.current;
    l.unmask();
    if (reason !== "remote" && l.logout !== undefined) {
      try {
        Promise.resolve(l.logout()).catch(() => undefined);
      } catch {
        // The sign-out here goes ahead; the server's own limit covers
        // a session that could not be cleared.
      }
    }
    l.signOut();
  }, []);

  const idle = useIdle(cfg, on ? clock : null, onEnd);
  const warning = on && idle.phase === "warning";
  // "Stay signed in" (and Escape) restores the amounts in the same event
  // that closes the dialog, so both change in one render. Left to the
  // effect below, the amounts came back one whole-app render later, which
  // on the phone layout was long enough to read as still hidden.
  const stay = (): void => {
    unmask();
    idle.stay();
  };
  useEffect(() => {
    if (warning) {
      if (!hide.current) {
        masked.current = true;
        dispatch({ type: "toggle-amounts" });
      }
      return undefined;
    }
    unmask();
    return undefined;
  }, [warning, dispatch, unmask]);

  // The sign-in time for the long-session notice.
  useEffect(() => {
    if (!state.signedIn) clearSince();
    else if (clock !== null) ensureSince(clock.now());
  }, [state.signedIn, clock]);

  return warning ? (
    <IdleDialog secs={idle.secs} said={idle.said} onStay={stay}
      onSignOut={idle.signOutNow} />
  ) : null;
}

import { flushSync } from "react-dom";
import {
  approvalBlockedBy,
  personOf,
  runApprovalId,
  runPhase,
  type RunPhase,
} from "./derive";
import { reducedMotion } from "./motion";
import { runView } from "../payrun/flow/view";
import { canMove, moveWithin } from "../ui/routeMotion";
import { mayOpen } from "../nav/registry";
import { hrefOf, parseHash } from "./route";
import { writeSignedIn, type SignedIn } from "./sign-in";
import { useDemo, type Role } from "./state";
import type { Decision } from "./approvals";
import { reasonOf } from "./decline-reason";

export interface RunApproval {
  phase: RunPhase;
  /** True for the checker (the GM); everyone else only sees it. */
  isChecker: boolean;
  /** People whose missing bank details hold the whole run back. */
  blockedBy: string[];
  canDecide: boolean;
  /** The chain wants the Finance check first (payrun/flow, 24bf). */
  financeWaiting: boolean;
  /** A sign-off, or a decline with the reason it is given with. */
  decide(decision: Decision): void;
  /** The reason the run was declined with, or null. */
  declineReason: string | null;
}

/**
 * The pay run's approval, shared by Home and the Pay run page so a
 * decision in one shows in the other. The real API refuses a whole run
 * while a payslip has no bank account: `canDecide` is false then.
 */
export function useRunApproval(): RunApproval {
  const { data, state, dispatch } = useDemo();
  const id = runApprovalId(data);
  const blockedBy = approvalBlockedBy(data, state);
  const isChecker = personOf(data, state.role) === data.runPeople()
    .checkerId;
  const financeWaiting = runView(data, state).financeWaiting;
  return { phase: runPhase(data, state), isChecker, blockedBy,
    financeWaiting,
    canDecide: id !== null && isChecker && blockedBy.length === 0 &&
      !financeWaiting && state.decided[id] === undefined,
    declineReason: id === null ? null
      : reasonOf(state.declineReasons, id),
    decide: (decision) => {
      if (id === null) return;
      dispatch(decision.verdict === "approve"
        ? { type: "decide", id, verdict: "approve" }
        : { type: "decide", id, verdict: "decline", reason: decision.reason });
    } };
}

/**
 * Switches role as a quick fade-through of the page (ui/routeMotion:
 * the page fades out over 120 ms, then the new one in over 200 ms;
 * the top bar holds still), or at once when motion is reduced. The page
 * goes to its top before the old frame is taken, so no scrolled list
 * ghosts over the new Home.
 */
export function useSwitchRole(): (role: Role) => void {
  const { dispatch } = useDemo();
  return (role) => {
    // The new role's Home opens at its top, status sentence in view.
    // A page the new role may not open gives way to its Home, so a
    // switch never lands on "outside your view". Decided at the click:
    // a navigation made while the crossfade starts is left alone.
    const from = location.hash;
    const away = !mayOpen(role, parseHash(from));
    const run = (): void => {
      if (away && location.hash === from) {
        const oldURL = location.href;
        history.pushState(null, "", hrefOf("home"));
        dispatchEvent(new HashChangeEvent("hashchange",
          { oldURL, newURL: location.href }));
      }
      writeSignedIn({ role, meId: null });
      flushSync(() => dispatch({ type: "role", role }));
      // Not { behavior: "instant" }: Safari before 16.4 throws on it.
      scrollTo(0, 0);
    };
    if (!canMove()) {
      run();
      return;
    }
    scrollTo(0, 0);
    moveWithin(0, run);
  };
}

interface Transition { ready?: Promise<unknown>; finished?: Promise<unknown> }

/**
 * A transition skipped by the next one rejects its promises; nothing
 * waits on them here, so they are caught to keep the console clean.
 */
export function quiet(vt: Transition | undefined): void {
  vt?.ready?.catch(() => undefined);
  vt?.finished?.catch(() => undefined);
}

/** Signs in as a person (the sign-in screen): role and identity, kept
 * for the next load. The page stays where the link pointed. */
export function useSignIn(): (who: SignedIn) => void {
  const { dispatch } = useDemo();
  return (who) => {
    writeSignedIn(who);
    dispatch({ type: "sign-in", role: who.role, meId: who.meId,
      readOnly: who.readOnly === true, grants: who.grants ?? [] });
    scrollTo({ top: 0, left: 0, behavior: "instant" });
  };
}

/** Signs out: back to the sign-in screen. The story (requests made,
 * decisions) stays, so the next person picks it up. */
export function useSignOut(): () => void {
  const { dispatch } = useDemo();
  return () => {
    writeSignedIn(null);
    dispatch({ type: "sign-out" });
    scrollTo({ top: 0, left: 0, behavior: "instant" });
  };
}

import { isDeclineReason } from "../demo/decline-reason";
import type { MessageKey, Vars } from "../i18n/t";
import {
  canAddCert, canAssignAny, canAssignCompany, canDecide, canManage,
  type Viewer,
} from "./access";
import { isIsoDay } from "./dates";
import { lapsed, type LearnView } from "./model";

/**
 * The refusals, in plain words, before anything is written: each check
 * returns the message to show (a key and its fill-ins) or null when the
 * step may go ahead. The same rules guard the screens and the tests, so
 * a hand-typed link cannot do what the buttons would not.
 */
export interface Problem { key: MessageKey; vars?: Vars }

const no = (key: MessageKey, vars?: Vars): Problem =>
  vars === undefined ? { key } : { key, vars };

export interface AssignIn {
  courseIds: readonly string[];
  personIds: readonly string[];
  scope: "person" | "team" | "company";
  dueOn: string;
}

export function checkAssign(v: Viewer, view: LearnView, a: AssignIn)
  : Problem | null {
  if (!canAssignAny(v)) return no("learning.errNotAllowed");
  if (a.scope === "company" && !canAssignCompany(v)) {
    return no("learning.errCompanyOnly");
  }
  if (a.courseIds.length === 0 || a.courseIds.some((c) =>
    view.course(c) === undefined)) return no("learning.errNoCourse");
  if (a.personIds.length === 0) return no("learning.errNoPeople");
  if (a.personIds.some((id) => !canManage(v, id))) {
    return no("learning.errNotYourTeam");
  }
  if (!isIsoDay(a.dueOn)) return no("learning.errDueDay");
  if (a.dueOn < view.asOf) return no("learning.errDuePast");
  return null;
}

export interface ClaimIn { courseId: string; completedOn: string;
  score: number | null; proof: string }

export function checkClaim(v: Viewer, view: LearnView, a: ClaimIn)
  : Problem | null {
  const e = view.enrol(v.me, a.courseId);
  const c = view.course(a.courseId);
  if (v.readOnly || e === undefined || c === undefined ||
    (e.state !== "assigned" && e.state !== "declined")) {
    return no("learning.errNotOpen");
  }
  if (!isIsoDay(a.completedOn) || a.completedOn > view.asOf) {
    return no("learning.errDoneDay");
  }
  if (c.passMark !== null) {
    if (a.score === null || !Number.isFinite(a.score) || a.score < 0 ||
      a.score > 100) return no("learning.errScore");
    if (a.score < c.passMark) {
      return no("learning.errBelowPass", { mark: c.passMark });
    }
  }
  if (a.proof.trim() === "") return no("learning.errProof");
  return null;
}

export function checkDecide(v: Viewer, view: LearnView, personId: string,
  courseId: string, decision: "confirm" | "decline", note: string)
  : Problem | null {
  const e = view.enrol(personId, courseId);
  if (e === undefined || e.state !== "review") {
    return no("learning.errNothingToDecide");
  }
  if (personId === v.me) return no("learning.errOwnClaim");
  if (!canDecide(v, personId)) return no("learning.errNotAllowed");
  if (decision === "decline" && !isDeclineReason(note)) {
    return no("learning.errReason");
  }
  return null;
}

export interface CertIn { personId: string; title: string;
  issuedOn: string; expiresOn: string | null; fileName: string }

export function checkCert(v: Viewer, view: LearnView, a: CertIn)
  : Problem | null {
  if (!canAddCert(v, a.personId)) return no("learning.errNotAllowed");
  if (a.title.trim() === "") return no("learning.errCertTitle");
  if (!isIsoDay(a.issuedOn) || a.issuedOn > view.asOf) {
    return no("learning.errIssued");
  }
  if (a.expiresOn !== null && (!isIsoDay(a.expiresOn) ||
    a.expiresOn <= a.issuedOn)) return no("learning.errExpires");
  if (a.fileName.trim() === "") return no("learning.errCertFile");
  return null;
}

export function checkNudge(v: Viewer, view: LearnView, personId: string,
  courseId: string): Problem | null {
  if (!canManage(v, personId) || personId === v.me) {
    return no("learning.errNotAllowed");
  }
  if (view.course(courseId) === undefined) return no("learning.errNoCourse");
  if (view.nudges.some((n) => n.personId === personId &&
    n.courseId === courseId && n.on === view.asOf)) {
    return no("learning.errNudged");
  }
  return null;
}

export function checkEnrol(v: Viewer, view: LearnView, courseId: string)
  : Problem | null {
  const c = view.course(courseId);
  if (v.readOnly || c === undefined) return no("learning.errNoCourse");
  if (c.mandatory) return no("learning.errMandatory");
  const old = view.enrol(v.me, courseId);
  return old === undefined || lapsed(old, view.asOf) ? null
    : no("learning.errAlreadyIn");
}

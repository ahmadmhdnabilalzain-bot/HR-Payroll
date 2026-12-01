/**
 * Candidate portal (B3-P2). Pure logic for what a candidate sees behind
 * a private link: application status, upcoming interviews with their
 * join link, recruiter messages, papers HR asked for, and withdrawal.
 * Every write returns a new record and an audit line; nothing reads a
 * clock (`today` is passed in).
 */

export type CandStatus =
  | "applied"
  | "in-review"
  | "interviewing"
  | "offer-made"
  | "hired"
  | "declined"
  | "withdrawn";

export interface CandInterview {
  id: string;
  /** ISO date. */
  date: string;
  time: string;
  /** Join link shown to the candidate; a Demo connector sets it. */
  joinLink: string | null;
  status: "booked" | "done" | "cancelled";
}

export interface CandMessage {
  id: string;
  on: string;
  from: string;
  text: string;
}

export interface PaperRequest {
  id: string;
  label: string;
  on: string;
  /** Null until the candidate uploads a file. */
  fileName: string | null;
}

export interface CandidateRecord {
  id: string;
  status: CandStatus;
  interviews: CandInterview[];
  messages: CandMessage[];
  requests: PaperRequest[];
  /** Set once the candidate answers the offer. */
  offerAnswer?: {
    decision: OfferDecision;
    on: string;
    /** The typed name on an accept; null on a decline. */
    typedName: string | null;
  };
  audit: { on: string; by: string; action: string }[];
}

export function candidateView(
  c: CandidateRecord,
  today: string,
): {
  status: CandStatus;
  upcoming: CandInterview[];
  messages: CandMessage[];
  openRequests: PaperRequest[];
  canWithdraw: boolean;
} {
  const upcoming = c.interviews
    .filter((i) => i.status === "booked" && i.date >= today)
    .sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));
  return {
    status: c.status,
    upcoming,
    messages: [...c.messages].sort((a, b) => b.on.localeCompare(a.on)),
    openRequests: c.requests.filter((r) => r.fileName === null),
    canWithdraw: c.status !== "hired" && c.status !== "withdrawn"
      && c.status !== "declined",
  };
}

export function withdraw(
  c: CandidateRecord,
  on: string,
  reason: string,
): CandidateRecord {
  if (c.status === "hired" || c.status === "withdrawn"
    || c.status === "declined") {
    throw new Error("application cannot be withdrawn");
  }
  return {
    ...c,
    status: "withdrawn",
    audit: [...c.audit, {
      on, by: "candidate", action: `withdrawn: ${reason || "no reason"}`,
    }],
  };
}

export function uploadRequested(
  c: CandidateRecord,
  requestId: string,
  fileName: string,
  on: string,
): CandidateRecord {
  if (fileName.trim() === "") throw new Error("file name required");
  const found = c.requests.find((r) => r.id === requestId);
  if (!found) throw new Error("no such request");
  return {
    ...c,
    requests: c.requests.map((r) =>
      r.id === requestId ? { ...r, fileName, on } : r),
    audit: [...c.audit, {
      on, by: "candidate", action: `paper uploaded: ${found.label}`,
    }],
  };
}

export function askForPaper(
  c: CandidateRecord,
  req: { id: string; label: string },
  by: string,
  on: string,
): CandidateRecord {
  return {
    ...c,
    requests: [...c.requests, {
      id: req.id, label: req.label, on, fileName: null,
    }],
    audit: [...c.audit, { on, by, action: `paper asked: ${req.label}` }],
  };
}

/** The candidate's answer to an offer. Only these two exist. */
export type OfferDecision = "accept" | "decline";

/**
 * Answers the offer made to the candidate, once. Accepting needs the
 * candidate's own typed name; declining needs no reason.
 */
export function decideOffer(
  c: CandidateRecord,
  decision: OfferDecision,
  on: string,
  typedName = "",
): CandidateRecord {
  if (decision !== "accept" && decision !== "decline") {
    throw new Error("only accept or decline");
  }
  if (c.status !== "offer-made") throw new Error("no offer to answer");
  const name = typedName.trim();
  if (decision === "accept" && name === "") {
    throw new Error("typed name required to accept");
  }
  return {
    ...c,
    status: decision === "accept" ? "hired" : "declined",
    offerAnswer: { decision, on,
      typedName: decision === "accept" ? name : null },
    audit: [...c.audit, {
      on, by: "candidate",
      action: decision === "accept" ? "offer accepted" : "offer declined",
    }],
  };
}

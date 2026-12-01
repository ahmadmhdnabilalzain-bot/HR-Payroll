import {
  askForPaper,
  type CandInterview,
  type CandMessage,
  type CandStatus,
  type CandidateRecord,
  decideOffer,
  type OfferDecision,
  uploadRequested,
} from "./model";
import {
  CAND_SWITCH_INITIAL,
  candEnabled,
  type CandSwitchAction,
  type CandSwitchSlice,
  reduceCandSwitch,
} from "./switch";

/** One candidate's private link. Only the token's hash is stored. */
export interface CandLink {
  id: string;
  candId: string;
  /** The candidate's name, for audit lines only. */
  name: string;
  tokenHash: string;
  /** ISO date; the link works up to and including this day. */
  expiresOn: string;
  stopped: boolean;
  record: CandidateRecord;
}

export interface CandSlice extends CandSwitchSlice {
  candLinks: CandLink[];
}

export type CandLinkAction =
  | { type: "cand-link"; candId: string; name: string; by: string;
    on: string; expiresOn: string; tokenHash: string; status: CandStatus;
    interviews: CandInterview[]; messages: CandMessage[] }
  | { type: "cand-sync"; id: string; by: string; on: string;
    status: CandStatus; interviews: CandInterview[] }
  | { type: "cand-stop"; id: string; by: string; on: string }
  | { type: "cand-ask"; id: string; label: string; by: string; on: string }
  | { type: "cand-upload"; id: string; requestId: string; fileName: string;
    on: string }
  | { type: "cand-offer"; id: string; decision: OfferDecision; on: string };

export type CandAction = CandSwitchAction | CandLinkAction;

export const CAND_INITIAL: CandSlice = { ...CAND_SWITCH_INITIAL,
  candLinks: [] };

/** Statuses the candidate has settled; HR's sync does not undo them. */
const SETTLED: readonly CandStatus[] = ["hired", "declined", "withdrawn"];

/**
 * Applies one action. A rejected step (a second live link, an offer
 * answered twice) returns the slice unchanged. No clock, no randomness:
 * the caller passes every date and the token hash.
 */
export function reduceCand<S extends CandSlice>(s: S,
  a: CandAction): S {
  if (a.type === "cand-settings") return reduceCandSwitch(s, a);
  const upd = (id: string, f: (r: CandidateRecord) => CandidateRecord): S =>
    ({ ...s, candLinks: s.candLinks.map((l) => l.id === id
      ? { ...l, record: f(l.record) } : l) });
  try {
    switch (a.type) {
      case "cand-link": {
        if (s.candLinks.some((l) => l.candId === a.candId && !l.stopped)) {
          return s;
        }
        const id = `cl-${s.candLinks.length + 1}`;
        const link: CandLink = { id, candId: a.candId, name: a.name,
          tokenHash: a.tokenHash, expiresOn: a.expiresOn, stopped: false,
          record: { id, status: a.status, interviews: a.interviews,
            messages: a.messages, requests: [], audit: [{ on: a.on,
              by: a.by, action: "link created" }] } };
        return { ...s, candLinks: [...s.candLinks, link] };
      }
      case "cand-sync":
        return upd(a.id, (r) => ({ ...r, interviews: a.interviews,
          status: SETTLED.includes(r.status) ? r.status : a.status }));
      case "cand-stop":
        return { ...s, candLinks: s.candLinks.map((l) => l.id === a.id
          ? { ...l, stopped: true } : l) };
      case "cand-ask":
        return upd(a.id, (r) => askForPaper(r, { id: `${a.id}-r${
          r.requests.length + 1}`, label: a.label }, a.by, a.on));
      case "cand-upload":
        return upd(a.id, (r) => uploadRequested(r, a.requestId,
          a.fileName, a.on));
      case "cand-offer":
        return upd(a.id, (r) => decideOffer(r, a.decision, a.on));
    }
  } catch {
    return s;
  }
}


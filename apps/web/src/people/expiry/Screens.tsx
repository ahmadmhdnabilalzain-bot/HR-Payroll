import { seatOf } from "../../nav/seats";
import type { ExpiryBand } from "../../demo/data/expiry-types";
import { isHr } from "./model";
import { useDemo } from "../../demo/state";
import { hrefOf } from "../../demo/route";
import { NotFound, Outside } from "../papers/Outside";
import { Expiring } from "./Expiring";
import { ExpiryRecord } from "./ExpiryRecord";
import { GovLetterRecord, GovLetters } from "./GovLetters";
import { Waiting } from "./Waiting";
import { CaseList } from "../../pro/CaseList";
import { CaseRecord } from "../../pro/CaseRecord";

/** The bb6 screens under People > Papers. */
export const BB6_SCREENS: ReadonlySet<string> = new Set(["expiring",
  "gov-letters", "waiting", "pro"]);

/**
 * `#/people/papers/expiring|gov-letters|waiting[/<id>]`. Documents
 * expiring opens for every role (anyone but HR and the GM sees their
 * own papers); the other two are HR's (the GM sees one line).
 */
export function Bb6Screens(p: { screen: string; id: string | undefined;
  band?: ExpiryBand | undefined }) {
  const { state } = useDemo();
  const staff = !isHr(seatOf(state)) && state.role !== "gm";
  if (p.screen === "expiring") {
    return p.id === undefined ? <Expiring band={p.band} />
      : <ExpiryRecord id={p.id} />;
  }
  if (staff) return <Outside />;
  if (p.screen === "gov-letters") {
    return p.id === undefined ? <GovLetters />
      : <GovLetterRecord id={p.id} />;
  }
  if (p.screen === "pro") {
    return p.id === undefined ? <CaseList /> : <CaseRecord id={p.id} />;
  }
  if (p.screen === "waiting" && p.id === undefined) return <Waiting />;
  return <NotFound what="page" back="People" href={hrefOf("people")} />;
}

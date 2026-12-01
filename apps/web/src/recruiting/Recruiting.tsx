import { tagsOn } from "../candtags/access";
import { TagsScreen } from "../candtags/TagsScreen";
import { HirePlusGate } from "../hireplus/Gate";
import { useDemo } from "../demo/state";
import { Outside } from "../shell/Outside";
import { mayRecruit, mayRefer } from "./access";
import { CvReader } from "./ats/CvReader";
import { Ranking } from "./ats/Ranking";
import { Slots } from "./ats/Slots";
import { Board } from "./Board";
import { Hub } from "./Hub";
import { Interviews, Offers, Requisitions } from "./Lists";
import { Pool, Referrals } from "./Pool";
import { Reports } from "./Reports";

/**
 * Recruiting: `#/people/recruiting/<screen>[/<id>]`. HR, the General
 * manager and a manager (their own positions and interviews) work in
 * it; anyone but IT may refer a candidate. Records open on the shared
 * item page, never here. Every other role, and any deep link a role may
 * not open, gets a plain "outside your view".
 */
export function Recruiting(p: { rest: string[] }) {
  const { state } = useDemo();
  const [screen, id] = p.rest;
  const role = state.role;
  if (screen === "referrals") {
    return mayRefer(role) ? <Referrals /> : <Outside />;
  }
  if (!mayRecruit(role)) return <Outside />;
  const office = role === "hr" || role === "gm";
  switch (screen) {
    case undefined: return <Hub />;
    case "requisitions": return <Requisitions />;
    case "board": return <Board reqKey={id} />;
    case "interviews": return <Interviews />;
    case "offers": return office ? <Offers /> : <Outside />;
    case "pool": return role === "hr" ? <Pool /> : <Outside />;
    case "reports": return office ? <Reports /> : <Outside />;
    case "cv": return office ? <CvReader /> : <Outside />;
    case "ranking": return <Ranking reqKey={id} />;
    case "slots": return <Slots />;
    case "tags": return tagsOn(state) ? (
      <HirePlusGate id="tags"><TagsScreen /></HirePlusGate>
    ) : <Outside missing />;
    default: return <Outside missing />;
  }
}

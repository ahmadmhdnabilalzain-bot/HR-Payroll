import type { ReactNode } from "react";
import { useDemo } from "../../demo/state";
import { NotOn } from "../../tenant/NotOn";
import type { TalentId } from "./mirror";

/**
 * Wraps the screen of a talent extra: while its switch is off (the
 * default), a typed or bookmarked route shows the standard "not on for
 * your company" page with a heading, never a blank page. Data kept
 * while the switch was on stays in the store and is not shown.
 */
export function TalentGate(p: { id: TalentId; title: string;
  children: ReactNode }) {
  const { state } = useDemo();
  return state.talentOn[p.id] ? <>{p.children}</> : <NotOn title={p.title} />;
}

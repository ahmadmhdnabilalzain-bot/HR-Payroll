import type { Role } from "../../demo/state";
import { mirrorTalent, TALENT_OFF, type TalentId, type TalentOn }
  from "./mirror";

/**
 * The switches of the talent extras (interviews and assessments,
 * background checks, succession, pay proposals). One slice; every
 * change names who, their role and the demo's date, and has an undo.
 * Off by default, so the sample company's pages, goldens and headline
 * figures never move. HR and the General manager flip them.
 */
export interface TalentSwitchEdit {
  id: number;
  feature: TalentId;
  on: boolean;
  by: string;
  role: Role;
  /** ISO date: the demo's today. */
  at: string;
  undone: boolean;
}

export interface TalentSwitchSlice {
  talentOn: TalentOn;
  talentLog: TalentSwitchEdit[];
  nextTalentEdit: number;
}

export type TalentSwitchAction =
  | { type: "talent-switch"; feature: TalentId; on: boolean; by: string;
    role: Role; at: string }
  | { type: "talent-switch-undo"; id: number; by: string; role: Role;
    at: string };

export const TALENT_SWITCH_INITIAL: TalentSwitchSlice = {
  talentOn: { ...TALENT_OFF }, talentLog: [], nextTalentEdit: 1 };

export function reduceTalentSwitch<S extends TalentSwitchSlice>(s: S,
  a: TalentSwitchAction): S {
  if (a.type === "talent-switch") {
    if (s.talentOn[a.feature] === a.on) return s;
    if (a.role !== "hr" && a.role !== "gm") return s;
    const talentOn = { ...s.talentOn, [a.feature]: a.on };
    mirrorTalent(talentOn);
    return { ...s, talentOn, nextTalentEdit: s.nextTalentEdit + 1,
      talentLog: [{ id: s.nextTalentEdit, feature: a.feature, on: a.on,
        by: a.by, role: a.role, at: a.at, undone: false },
      ...s.talentLog] };
  }
  if (a.role !== "hr" && a.role !== "gm") return s;
  const e = s.talentLog.find((x) => x.id === a.id);
  if (e === undefined || e.undone) return s;
  const latest = s.talentLog.find((x) => x.feature === e.feature &&
    !x.undone);
  if (latest?.id !== e.id) return s;
  const talentOn = { ...s.talentOn, [e.feature]: !e.on };
  mirrorTalent(talentOn);
  return { ...s, talentOn, talentLog: s.talentLog.map((x) =>
    x.id === a.id ? { ...x, undone: true } : x) };
}

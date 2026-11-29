import { audit, defineModule, slice } from "../kernel/define";
import { AREAS } from "./areas";
import { regRoleAudit } from "./audit";
import { regulatedRole } from "./resolve";
import {
  REGROLE_INITIAL,
  type RegRoleAction,
  type RegRoleSlice,
  reduceRegRole,
} from "./state";
import { rolesTile } from "./tile";

declare module "../demo/state" {
  interface DemoState extends RegRoleSlice {}
  interface ActionMap { regrole: RegRoleAction }
  interface SectionMap { "regulated-roles": true }
}
declare module "../item/href" {
  interface ItemKindMap { "regulated-role": true }
}
declare module "../item/types" {
  interface FixMap {
    regrole: { kind: "regrole"; id: string };
  }
}

const TYPES = { "regrole-signoff": true, "regrole-unsign": true,
  "regrole-list": true, "regrole-list-undo": true } as const;

/**
 * The regulated-role register (insurer module). On by default for an
 * insurer (`sectors`), hidden for every other sector. The company
 * lists the roles it keeps a record for (`regulated.roles`) and enters
 * each record's reference and dates; the register holds the fact of a
 * record and a sign-off that it is complete as entered. It ships no
 * list of roles, runs no check and states nothing about what a
 * regulator requires (register IN02, P01, P02, G05).
 */
export default defineModule({
  id: "regulated-roles",
  title: "Regulated roles",
  sectors: ["insurer"],
  sections: ["regulated-roles"],
  itemKinds: ["regulated-role"],
  slices: () => [
    slice<RegRoleAction>({ id: "regrole", initial: REGROLE_INITIAL,
      types: TYPES, reduce: reduceRegRole }),
  ],
  areas: () => [{ group: "regulated-roles", areas: AREAS }],
  resolvers: () => ({ "regulated-role": regulatedRole }),
  audit: () => [audit<RegRoleAction>(TYPES, (a, c) =>
    regRoleAudit(a, c))],
  tiles: () => [{ id: "regulated", boards: ["hr", "gm"],
    provide: (d, s) => rolesTile(d, s) }],
});

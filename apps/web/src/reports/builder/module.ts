import { audit, defineModule, slice } from "../../kernel/define";
import { AREAS as BUILDER_AREAS } from "./areas";
import { builderAudit } from "./audit";
import { reduceBuilder } from "./state";
import {
  BUILDER_INITIAL,
  type BuilderAction,
  type BuilderSlice,
} from "./types";

declare module "../../demo/state" {
  interface DemoState extends BuilderSlice {}
  interface ActionMap { builder: BuilderAction }
}

/**
 * The report builder (REP-018), BI feed (REP-020) and statutory
 * templates (REP-021). The pages sit in the Reports section; the
 * setting is ON by default (owner ruling 24dm; gate-on.ts) and a seat
 * may switch it off.
 */
export default defineModule({
  id: "reports-builder",
  slices: () => [
    slice<BuilderAction>({ id: "rbuilder", initial: BUILDER_INITIAL,
      types: { "rb-set": true, "rb-view-save": true,
        "rb-view-remove": true, "rb-view-share": true,
        "rb-token-add": true, "rb-token-revoke": true,
        "rb-export": true },
      reduce: reduceBuilder }),
  ],
  areas: () => [{ group: "reports-builder", areas: BUILDER_AREAS }],
  audit: () => [
    audit<BuilderAction>({ "rb-set": true, "rb-view-save": true,
      "rb-view-remove": true, "rb-view-share": true,
      "rb-token-add": true, "rb-token-revoke": true, "rb-export": true },
    (a, c) => builderAudit(a, c.s, c.make, c.who)),
  ],
});

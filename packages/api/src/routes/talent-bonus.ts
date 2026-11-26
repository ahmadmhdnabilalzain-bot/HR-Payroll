import type { AppDeps } from "../deps";
import { register, type App } from "../http/context";
import { markIncluded, payInputs } from "../talent/bonus-pay";
import { getBonusPlan, putBonusPlan } from "../talent/bonus-plans";
import {
  approveProposal,
  editProposal,
  generateProposals,
  listProposals,
  rejectProposal,
} from "../talent/bonus-proposals";

/** Plan 10 Task 6: bonus proposals (owner and hr only). */
export function registerTalentBonusRoutes(app: App, deps: AppDeps) {
  register(app, deps, "getBonusPlan", getBonusPlan);
  register(app, deps, "putBonusPlan", putBonusPlan);
  register(app, deps, "generateBonusProposals", generateProposals);
  register(app, deps, "listBonusProposals", listProposals);
  register(app, deps, "updateBonusProposal", editProposal);
  register(app, deps, "approveBonusProposal", approveProposal);
  register(app, deps, "rejectBonusProposal", rejectProposal);
  register(app, deps, "listBonusPayInputs", payInputs);
  register(app, deps, "markBonusIncluded", markIncluded);
}

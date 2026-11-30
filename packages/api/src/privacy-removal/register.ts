import type { AppDeps } from "../deps";
import { register, type App } from "../http/context";
import {
  createRemoval,
  decideRemoval,
  getSettings,
  listRemovals,
} from "./service";

/** Removal on request (24dc): off unless the client's policy is on. */
export function registerPrivacyRoutes(app: App, deps: AppDeps): void {
  register(app, deps, "getPrivacyRemovalSettings", getSettings);
  register(app, deps, "createPrivacyRemoval", createRemoval);
  register(app, deps, "listPrivacyRemovals", listRemovals);
  register(app, deps, "decidePrivacyRemoval", decideRemoval);
}

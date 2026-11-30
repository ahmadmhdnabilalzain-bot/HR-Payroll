import type { AppDeps } from "../deps";
import { register, type App } from "../http/context";
import {
  demoSend,
  getOptIn,
  getSettings,
  listSendLog,
  putSettings,
  setOptIn,
} from "./service";

/** The messaging channel (24cw): a demo channel, nothing is sent. */
export function registerMessagingRoutes(app: App, deps: AppDeps): void {
  register(app, deps, "getMessagingOptIn", getOptIn);
  register(app, deps, "setMessagingOptIn", setOptIn);
  register(app, deps, "getMessagingSettings", getSettings);
  register(app, deps, "putMessagingSettings", putSettings);
  register(app, deps, "listMessagingLog", listSendLog);
  register(app, deps, "sendDemoMessage", demoSend);
}

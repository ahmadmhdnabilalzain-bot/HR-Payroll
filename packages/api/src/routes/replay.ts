import type { AppDeps } from "../deps";
import { register, type App } from "../http/context";
import { replayPayRun } from "../replay/service";

export function registerReplayRoutes(app: App, deps: AppDeps): void {
  register(app, deps, "replayPayRun", replayPayRun);
}

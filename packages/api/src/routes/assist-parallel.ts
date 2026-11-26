import type { AppDeps } from "../deps";
import { register, type App } from "../http/context";
import {
  createParallelRun,
  downloadParallelRun,
  getParallelRun,
  listParallelRuns,
} from "../parallel/runs";

/** Plan 17 parallel-run routes (Task 4). */
export function registerParallelRoutes(app: App, deps: AppDeps): void {
  register(app, deps, "createParallelRun", createParallelRun);
  register(app, deps, "listParallelRuns", listParallelRuns);
  register(app, deps, "getParallelRun", getParallelRun);
  register(app, deps, "downloadParallelRun", downloadParallelRun);
}

import { monitor } from "./run";
import type { Env } from "./types";

/** No routes and no workers.dev address: it only runs on its cron. */
export default {
  scheduled(_controller: unknown, env: Env, ctx: { waitUntil(work: Promise<unknown>): void }): void {
    ctx.waitUntil(monitor(env, fetch, Date.now()));
  },
};

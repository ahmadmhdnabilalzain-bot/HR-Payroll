import { handleRequest } from "./handler";
import { runSweep } from "./scheduled";
import type { Env } from "./types";

/**
 * Reachable only through the Pages service binding: no route, no
 * subdomain. The cron (every 5 minutes) delivers held messages.
 */
export default {
  fetch(request: Request, env: Env): Promise<Response> {
    return handleRequest(request, env);
  },
  scheduled(_controller: unknown, env: Env, ctx: { waitUntil(work: Promise<unknown>): void }): void {
    ctx.waitUntil(runSweep(env, Date.now()));
  },
};

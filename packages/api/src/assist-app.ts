import type { AppDeps } from "./deps";
import type { App } from "./http/context";
import { registerImportRoutes } from "./routes/assist-imports";
import { registerParallelRoutes } from "./routes/assist-parallel";
import { registerIntranetRoutes } from "./routes/assist-intranet";
import { registerChatRoutes } from "./routes/assist-chat";

/**
 * Plan 17 routes: import and parallel run, intranet, chat and the
 * assistant (one call from `app.ts`; each task adds its routes here).
 */
export function registerAssistApp(app: App, deps: AppDeps): void {
  registerImportRoutes(app, deps);
  registerParallelRoutes(app, deps);
  registerIntranetRoutes(app, deps);
  registerChatRoutes(app, deps);
}

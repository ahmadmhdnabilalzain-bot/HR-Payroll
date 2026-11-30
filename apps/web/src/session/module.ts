import { z } from "zod";
import { defineModule } from "../kernel/define";
import { DEFAULTS } from "./defaults";

/**
 * The idle reminder and the long-session notice. On for every tenant
 * unless its configuration switches the module off (a demo tenant is
 * held off in settings.ts so a presenter is not signed out). It owns
 * no section, state or item page: it only listens and shows a dialog, so the
 * registry has nothing of it to merge. The settings, all optional:
 *
 *   idleMinutes       no activity for this long asks "Still there?"
 *                     (default 10; never above the tenant's
 *                     security.sessionIdleMinutes)
 *   countdownSeconds  time to answer before the app signs out (60)
 *   longSessionHours  signed in this long shows the quiet notice (8;
 *                     never above security.sessionAbsoluteMinutes)
 *
 * A pack sets them like any module setting:
 *   modules: { session: { enabled: true, flags: {},
 *     settings: { idleMinutes: 10 } } }
 */
export default defineModule({
  id: "session",
  title: "Sign-out reminder",
  settings: z.object({
    idleMinutes: z.number().positive().optional(),
    countdownSeconds: z.number().positive().optional(),
    longSessionHours: z.number().positive().optional(),
  }),
  defaults: { base: { idleMinutes: DEFAULTS.idleMinutes,
    countdownSeconds: DEFAULTS.countdownSeconds,
    longSessionHours: DEFAULTS.longSessionHours } },
});

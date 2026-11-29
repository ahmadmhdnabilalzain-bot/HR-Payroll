import { defineUi } from "../kernel/ui";

/**
 * The module has no page of its own, so it adds no view or fix panel.
 * Its two parts are mounted by the shell: `SessionReminder` once above
 * the app (main.tsx), `LongSessionNotice` in the shell (App.tsx).
 */
export default defineUi({ id: "session" });
